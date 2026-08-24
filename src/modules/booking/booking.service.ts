import * as chrono from 'chrono-node';
import {
  addMinutes,
  subMinutes,
  startOfDay,
  format,
  parseISO,
} from 'date-fns';
import type { Booking, BookingStatus } from '@prisma/client';
import prisma from '../../lib/prisma.js';
import { AppError } from '../../errors/AppError.js';
import { config } from '../../config/index.js';
import { PaymentServices } from '../payment/payment.service.js';
import type {
  ICreateBookingPayload,
  IAvailabilityQuery,
  IAvailabilityResponse,
  IBookingFilter,
  ISlot,
} from './booking.interface.js';
import type { INormalizedMessage } from '../channel/channel.interface.js';

interface IBookingProcessInput extends INormalizedMessage {
  customerId: string;
}

interface IConversationSession {
  lastQueriedDate?: string; // 'YYYY-MM-DD'
  lastWorkArea?: string | null;
  updatedAt: Date;
}

// In-memory conversation state for multi-turn chatbot sessions
const sessionStore = new Map<string, IConversationSession>();

const getSession = (key: string): IConversationSession => {
  return sessionStore.get(key) || { updatedAt: new Date() };
};

const setSession = (keys: (string | undefined)[], data: Partial<IConversationSession>) => {
  const validKeys = keys.filter((k): k is string => !!k);
  if (validKeys.length === 0) return;

  const existing = getSession(validKeys[0]);
  const updated: IConversationSession = {
    ...existing,
    ...data,
    updatedAt: new Date(),
  };

  for (const k of validKeys) {
    sessionStore.set(k, updated);
  }
};

// Helper: Format UTC time as HH:mm
const formatTimeUtc = (d: Date): string => {
  const h = String(d.getUTCHours()).padStart(2, '0');
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
};

// Helper: retrieve the default trader (first trader in system)
const getDefaultTraderId = async (): Promise<string> => {
  const trader = await prisma.trader.findFirst({
    select: { id: true },
  });
  if (!trader) {
    throw new AppError('No active trader found. Please run seed script first.', 404);
  }
  return trader.id;
};

// Check if a specific [slotStart, slotEnd] window conflicts with existing bookings + buffer
const checkSlotAvailability = async ({
  traderId,
  slotStart,
  slotEnd,
  bufferMinutes = 30,
  excludeBookingId,
}: {
  traderId: string;
  slotStart: Date;
  slotEnd: Date;
  bufferMinutes?: number;
  excludeBookingId?: string;
}): Promise<{ isAvailable: boolean; conflictingBooking?: Booking; reason?: string }> => {
  if (slotStart.getTime() >= slotEnd.getTime()) {
    return { isAvailable: false, reason: 'Slot start time must be before end time' };
  }

  const bufferMs = bufferMinutes * 60 * 1000;
  const reqStartMs = slotStart.getTime();
  const reqEndMs = slotEnd.getTime();

  // Search for bookings within 24 hours around requested slot
  const windowStart = subMinutes(slotStart, 24 * 60);
  const windowEnd = addMinutes(slotEnd, 24 * 60);

  const existingBookings = await prisma.booking.findMany({
    where: {
      traderId,
      status: { in: ['PENDING', 'CONFIRMED'] },
      slotStart: { gte: windowStart, lte: windowEnd },
      ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
    },
  });

  for (const booking of existingBookings) {
    const existStartMs = new Date(booking.slotStart).getTime();
    const existEndMs = new Date(booking.slotEnd).getTime();

    // Symmetrical two-way interval overlap check with buffer:
    // (A_start < B_end + buffer) AND (A_end + buffer > B_start)
    const hasOverlap =
      reqStartMs < existEndMs + bufferMs &&
      reqEndMs + bufferMs > existStartMs;

    if (hasOverlap) {
      const formattedConflict = `${formatTimeUtc(booking.slotStart)} - ${formatTimeUtc(booking.slotEnd)}`;
      return {
        isAvailable: false,
        conflictingBooking: booking,
        reason: `Conflicts with existing booking (${formattedConflict}) including ${bufferMinutes}-min travel buffer`,
      };
    }
  }

  return { isAvailable: true };
};

// Calculate all available slots for a given day
const getAvailableSlots = async (query: IAvailabilityQuery): Promise<IAvailabilityResponse> => {
  const traderId = query.traderId || (await getDefaultTraderId());
  const [year, month, day] = query.date.split('-').map(Number);
  const targetDateUtc = new Date(Date.UTC(year, month - 1, day));

  const jobDurationMinutes = query.durationMinutes || 60;
  const bufferMinutes = query.bufferMinutes !== undefined ? query.bufferMinutes : 30;
  const slotIntervalMinutes = jobDurationMinutes + bufferMinutes; // e.g. 60 + 30 = 90 min intervals

  // Check if trader has set a work area for this date
  const workArea = await prisma.workArea.findUnique({
    where: {
      traderId_date: {
        traderId,
        date: targetDateUtc,
      },
    },
  });

  // Working Hours: 08:00 to 18:00 UTC
  const startHour = 8;
  const endHour = 18;

  const slots: ISlot[] = [];
  let currentHour = startHour;
  let currentMin = 0;

  while (currentHour * 60 + currentMin + jobDurationMinutes <= endHour * 60) {
    const currentSlotStart = new Date(Date.UTC(year, month - 1, day, currentHour, currentMin, 0));
    const slotEnd = addMinutes(currentSlotStart, jobDurationMinutes);

    const availability = await checkSlotAvailability({
      traderId,
      slotStart: currentSlotStart,
      slotEnd,
      bufferMinutes,
    });

    slots.push({
      slotStart: currentSlotStart.toISOString(),
      slotEnd: slotEnd.toISOString(),
      formattedStart: formatTimeUtc(currentSlotStart),
      formattedEnd: formatTimeUtc(slotEnd),
      isAvailable: availability.isAvailable,
      ...(availability.reason && { conflictingReason: availability.reason }),
    });

    // Advance to next slot with buffer
    const nextTotalMin = currentHour * 60 + currentMin + slotIntervalMinutes;
    currentHour = Math.floor(nextTotalMin / 60);
    currentMin = nextTotalMin % 60;
  }

  return {
    date: query.date,
    workArea: workArea ? workArea.areaLabel : null,
    workingHours: { start: '08:00', end: '18:00' },
    jobDurationMinutes,
    bufferMinutes,
    slots,
  };
};

// Create a new Booking
const createBooking = async (payload: ICreateBookingPayload): Promise<Booking> => {
  const traderId = payload.traderId || (await getDefaultTraderId());
  const slotStart = typeof payload.slotStart === 'string' ? parseISO(payload.slotStart) : payload.slotStart;
  const durationMinutes = payload.durationMinutes || 60;
  const slotEnd = payload.slotEnd
    ? typeof payload.slotEnd === 'string'
      ? parseISO(payload.slotEnd)
      : payload.slotEnd
    : addMinutes(slotStart, durationMinutes);

  const bufferMinutes = payload.bufferMinutes !== undefined ? payload.bufferMinutes : 30;
  const requestedTime = payload.requestedTime
    ? typeof payload.requestedTime === 'string'
      ? parseISO(payload.requestedTime)
      : payload.requestedTime
    : new Date();

  // Verify trader exists
  const trader = await prisma.trader.findUnique({
    where: { id: traderId },
  });
  if (!trader) {
    throw new AppError('Trader not found', 404);
  }

  // Verify customer exists
  const customer = await prisma.customer.findUnique({
    where: { id: payload.customerId },
  });
  if (!customer) {
    throw new AppError('Customer not found', 404);
  }

  // Check slot availability with travel-time buffer
  const availability = await checkSlotAvailability({
    traderId,
    slotStart,
    slotEnd,
    bufferMinutes,
  });

  if (!availability.isAvailable) {
    throw new AppError(
      `Slot unavailable: ${availability.reason || 'Conflicts with existing booking/travel buffer'}`,
      409
    );
  }

  // Create booking in PENDING status
  const booking = await prisma.booking.create({
    data: {
      traderId,
      customerId: payload.customerId,
      channel: payload.channel,
      requestedTime,
      slotStart,
      slotEnd,
      bufferMinutes,
      status: 'PENDING',
    },
    include: {
      customer: true,
      trader: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
  });

  return booking;
};

// Helper: Natural language date and time extraction
const extractDateTimeFromText = (
  text: string,
  fallbackDate?: string
): {
  targetDateStr: string;
  hasExplicitDate: boolean;
  time?: { hours: number; minutes: number; formatted: string };
} => {
  const normalizedText = text.trim();

  // 1. Check explicit ISO YYYY-MM-DD
  const isoDateMatch = normalizedText.match(/\b(\d{4}-\d{2}-\d{2})\b/);

  // 2. Check time regex (e.g. "09:30 - 10:30", "09:30", "14:00", "2pm", "2:30 pm")
  let extractedTime: { hours: number; minutes: number; formatted: string } | undefined;

  const timeRangeMatch = normalizedText.match(/\b([01]?[0-9]|2[0-3]):([0-5][0-9])\b/);
  const ampmMatch = normalizedText.match(/\b(\d{1,2})(?::([0-5][0-9]))?\s*(am|pm)\b/i);

  if (timeRangeMatch) {
    const hours = parseInt(timeRangeMatch[1], 10);
    const minutes = parseInt(timeRangeMatch[2], 10);
    extractedTime = {
      hours,
      minutes,
      formatted: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
    };
  } else if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = ampmMatch[2] ? parseInt(ampmMatch[2], 10) : 0;
    const period = ampmMatch[3].toLowerCase();

    if (period === 'pm' && hours < 12) hours += 12;
    if (period === 'am' && hours === 12) hours = 0;

    extractedTime = {
      hours,
      minutes,
      formatted: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
    };
  }

  // 3. Chrono Natural Language Parsing for dates
  const chronoResults = chrono.parse(normalizedText, new Date());
  let targetDateStr = fallbackDate || format(new Date(), 'yyyy-MM-dd');
  let hasExplicitDate = false;

  if (isoDateMatch) {
    targetDateStr = isoDateMatch[1];
    hasExplicitDate = true;
  } else if (chronoResults.length > 0) {
    const firstResult = chronoResults[0];
    const isCertainDay = firstResult.start.isCertain('day');
    const isCertainMonth = firstResult.start.isCertain('month');

    if (isCertainDay || isCertainMonth) {
      const parsedDate = firstResult.start.date();
      targetDateStr = format(parsedDate, 'yyyy-MM-dd');
      hasExplicitDate = true;
    }

    if (!extractedTime && firstResult.start.isCertain('hour')) {
      const hours = firstResult.start.get('hour') || 0;
      const minutes = firstResult.start.get('minute') || 0;
      extractedTime = {
        hours,
        minutes,
        formatted: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
      };
    }
  }

  return {
    targetDateStr,
    hasExplicitDate,
    time: extractedTime,
  };
};

// Channel-agnostic booking request processor with multi-turn conversation memory
const processBookingRequest = async (data: IBookingProcessInput) => {
  const traderId = await getDefaultTraderId();
  const text = data.content.trim();

  // Retrieve existing conversation state for multi-turn context
  const session = getSession(data.customerId).lastQueriedDate
    ? getSession(data.customerId)
    : getSession(data.sender);

  const fallbackDate = session.lastQueriedDate;
  const parsed = extractDateTimeFromText(text, fallbackDate);
  const targetDateStr = parsed.targetDateStr;

  // Save current active date in conversation context
  setSession([data.customerId, data.sender], { lastQueriedDate: targetDateStr });

  // 1. If a specific time is requested (e.g. "09:30" or "09:30 - 10:30" or "2pm")
  if (parsed.time) {
    const [year, month, day] = targetDateStr.split('-').map(Number);
    const requestedSlotStart = new Date(
      Date.UTC(year, month - 1, day, parsed.time.hours, parsed.time.minutes, 0)
    );
    const requestedSlotEnd = addMinutes(requestedSlotStart, 60);

    const availability = await checkSlotAvailability({
      traderId,
      slotStart: requestedSlotStart,
      slotEnd: requestedSlotEnd,
      bufferMinutes: 30,
    });

    if (availability.isAvailable) {
      const booking = await createBooking({
        traderId,
        customerId: data.customerId,
        channel: data.channel,
        slotStart: requestedSlotStart,
        slotEnd: requestedSlotEnd,
        durationMinutes: 60,
        bufferMinutes: 30,
      });

      let paymentLink = `${config.clientUrl}/booking/pay/${booking.id}`;
      try {
        const traderObj = await prisma.trader.findUnique({ where: { id: traderId } });
        if (traderObj?.stripeAccountId) {
          const checkout = await PaymentServices.createCheckoutSession({
            bookingId: booking.id,
          });
          if (checkout.checkoutUrl) {
            paymentLink = checkout.checkoutUrl;
          }
        }
      } catch (err: any) {
        console.log('[Stripe Link Notice]:', err.message);
      }

      const customer = await prisma.customer.findUnique({
        where: { id: data.customerId },
      });

      const formattedTime = parsed.time.formatted;

      return {
        reply: `Great news! Your booking (#${booking.id.slice(
          -6
        )}) for ${targetDateStr} at ${formattedTime} is placed.\n\n💳 Complete your deposit payment to confirm your booking:\n${paymentLink}`,
        bookingId: booking.id,
        checkoutUrl: paymentLink,
        booking: {
          id: booking.id,
          customerName: customer?.name || 'Customer',
          customerPhone: customer?.phone || null,
          customerEmail: customer?.email || null,
          startTime: booking.slotStart.toISOString(),
          endTime: booking.slotEnd.toISOString(),
          date: targetDateStr,
          amount: config.stripe.jobFlatFeeCents,
          bookingFee: config.stripe.jobFlatFeeCents,
          fee: config.stripe.jobFlatFeeCents,
          status: booking.status,
          channel: data.channel,
        },
        slot: {
          date: targetDateStr,
          slotStart: booking.slotStart.toISOString(),
          slotEnd: booking.slotEnd.toISOString(),
          bufferMinutes: booking.bufferMinutes,
        },
        status: booking.status,
      };
    } else {
      const openSlots = await getAvailableSlots({ traderId, date: targetDateStr });
      const availableOnly = openSlots.slots
        .filter((s) => s.isAvailable)
        .map((s) => s.formattedStart)
        .join(', ');

      return {
        reply: `Sorry, ${parsed.time.formatted} on ${targetDateStr} is unavailable (${availability.reason}). Available alternative slots: ${
          availableOnly || 'None left for this date'
        }.`,
        availableAlternatives: openSlots.slots.filter((s) => s.isAvailable),
      };
    }
  }

  // 2. Date inquiry / General slot list inquiry
  const openSlots = await getAvailableSlots({ traderId, date: targetDateStr });

  // If no work area is set for this date, inform customer and suggest active scheduled dates
  if (!openSlots.workArea) {
    const upcomingWorkAreas = await prisma.workArea.findMany({
      where: {
        traderId,
        date: { gte: startOfDay(new Date()) },
      },
      orderBy: { date: 'asc' },
      take: 4,
    });

    if (upcomingWorkAreas.length > 0) {
      const scheduledList = upcomingWorkAreas
        .map((wa) => `${format(wa.date, 'yyyy-MM-dd')} (${wa.areaLabel})`)
        .join(', ');

      return {
        reply: `The trader has not scheduled a service zone for ${targetDateStr} yet. Currently active scheduled dates and zones: ${scheduledList}. Which date would you like to check?`,
        activeWorkAreas: upcomingWorkAreas.map((wa) => ({
          date: format(wa.date, 'yyyy-MM-dd'),
          workArea: wa.areaLabel,
        })),
      };
    }
  }

  const availableSlotsList = openSlots.slots
    .filter((s) => s.isAvailable)
    .map((s) => `${s.formattedStart} - ${s.formattedEnd}`)
    .slice(0, 4)
    .join(', ');

  const workAreaNotice = openSlots.workArea ? ` (Service Zone: ${openSlots.workArea})` : '';

  return {
    reply: `Hello! For ${targetDateStr}${workAreaNotice}, here are some available slots: ${
      availableSlotsList || 'Fully booked'
    }. Reply with your preferred time (e.g. "09:30" or "${targetDateStr} 14:00") to book.`,
    availableSlots: openSlots.slots.filter((s) => s.isAvailable),
    workArea: openSlots.workArea,
  };
};

// Helper to enrich booking responses with normalized payment and status information
const formatBookingResponse = <T extends Record<string, any>>(booking: T): T & {
  paymentStatus: string;
  amount: number;
  fee: number;
  bookingFee: number;
  platformFee: number;
  stripePaymentIntentId: string | null;
} => {
  if (!booking) return booking as any;
  const paymentStatus = booking.payment
    ? booking.payment.status === 'SUCCEEDED'
      ? 'PAID'
      : booking.payment.status
    : 'UNPAID';

  const amount = booking.payment?.amount
    ? booking.payment.amount >= 100
      ? Math.round(booking.payment.amount / 100)
      : booking.payment.amount
    : 50;

  const platformFee = booking.payment?.applicationFeeAmount
    ? booking.payment.applicationFeeAmount >= 100
      ? Math.round(booking.payment.applicationFeeAmount / 100)
      : booking.payment.applicationFeeAmount
    : 5;

  return {
    ...booking,
    paymentStatus,
    amount,
    fee: amount,
    bookingFee: amount,
    platformFee,
    stripePaymentIntentId: booking.payment?.stripePaymentIntentId || null,
  };
};

// Update booking status
const updateBookingStatus = async (
  bookingId: string,
  status: BookingStatus,
  traderId?: string
) => {
  const existing = await prisma.booking.findUnique({
    where: { id: bookingId },
  });

  if (!existing) {
    throw new AppError('Booking not found', 404);
  }

  if (traderId && existing.traderId !== traderId) {
    throw new AppError('Unauthorized to update this booking', 403);
  }

  // Validate state transitions
  if (existing.status === 'COMPLETED' && status !== 'COMPLETED') {
    throw new AppError('Completed bookings cannot be changed to another status', 400);
  }

  if (existing.status === 'CANCELLED' && status !== 'CANCELLED') {
    throw new AppError('Cancelled bookings cannot be reactivated', 400);
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { status },
    include: {
      customer: true,
      payment: true,
    },
  });

  return formatBookingResponse(updated);
};

const getBookingById = async (bookingId: string, traderId?: string) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      customer: true,
      trader: {
        select: { id: true, name: true, email: true, phone: true },
      },
      payment: true,
    },
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (traderId && booking.traderId !== traderId) {
    throw new AppError('Unauthorized', 403);
  }

  return formatBookingResponse(booking);
};

const listBookings = async (filters: IBookingFilter = {}) => {
  const whereClause: {
    traderId?: string;
    customerId?: string;
    status?: BookingStatus;
    slotStart?: { gte: Date; lte: Date };
  } = {};

  if (filters.traderId) whereClause.traderId = filters.traderId;
  if (filters.customerId) whereClause.customerId = filters.customerId;
  if (filters.status) whereClause.status = filters.status;

  if (filters.date) {
    const [year, month, day] = filters.date.split('-').map(Number);
    const start = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
    const end = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
    whereClause.slotStart = {
      gte: start,
      lte: end,
    };
  }

  const bookings = await prisma.booking.findMany({
    where: whereClause,
    include: {
      customer: true,
      payment: true,
    },
    orderBy: { slotStart: 'asc' },
  });

  return bookings.map(formatBookingResponse);
};

export const BookingServices = {
  checkSlotAvailability,
  getAvailableSlots,
  createBooking,
  processBookingRequest,
  updateBookingStatus,
  getBookingById,
  listBookings,
};
