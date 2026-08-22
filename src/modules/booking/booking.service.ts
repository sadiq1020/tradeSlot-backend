import {
  addMinutes,
  subMinutes,
  startOfDay,
  endOfDay,
  setHours,
  setMinutes,
  format,
  isBefore,
  isAfter,
  parseISO,
} from 'date-fns';
import type { Booking, BookingStatus } from '@prisma/client';
import prisma from '../../lib/prisma.js';
import { AppError } from '../../errors/AppError.js';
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
  if (isAfter(slotStart, slotEnd) || slotStart.getTime() === slotEnd.getTime()) {
    return { isAvailable: false, reason: 'Slot start time must be before end time' };
  }

  // Fetch all active bookings for this trader on that date
  const dayStart = startOfDay(slotStart);
  const dayEnd = endOfDay(slotStart);

  const existingBookings = await prisma.booking.findMany({
    where: {
      traderId,
      status: { in: ['PENDING', 'CONFIRMED'] },
      slotStart: { gte: subMinutes(dayStart, 180), lte: addMinutes(dayEnd, 180) },
      ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
    },
  });

  for (const booking of existingBookings) {
    // A conflict occurs if requested slot overlaps with existing booking plus buffer window
    const blockedStart = subMinutes(booking.slotStart, bufferMinutes);
    const blockedEnd = addMinutes(booking.slotEnd, bufferMinutes);

    // Overlap condition: requested.start < blocked.end AND requested.end > blocked.start
    const hasOverlap = isBefore(slotStart, blockedEnd) && isAfter(slotEnd, blockedStart);

    if (hasOverlap) {
      const formattedConflict = `${format(booking.slotStart, 'HH:mm')} - ${format(
        booking.slotEnd,
        'HH:mm'
      )}`;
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
  const targetDate = new Date(Date.UTC(year, month - 1, day));

  const jobDurationMinutes = query.durationMinutes || 60;
  const bufferMinutes = query.bufferMinutes !== undefined ? query.bufferMinutes : 30;
  const slotIntervalMinutes = jobDurationMinutes + bufferMinutes; // e.g. 60 + 30 = 90 min intervals

  // Check if trader has set a work area for this date
  const workArea = await prisma.workArea.findUnique({
    where: {
      traderId_date: {
        traderId,
        date: targetDate,
      },
    },
  });

  // Default Working Hours: 08:00 AM to 06:00 PM (18:00)
  const workDayStartHour = 8;
  const workDayEndHour = 18;

  let currentSlotStart = setMinutes(setHours(startOfDay(targetDate), workDayStartHour), 0);
  const workDayEnd = setMinutes(setHours(startOfDay(targetDate), workDayEndHour), 0);

  const slots: ISlot[] = [];

  while (isBefore(addMinutes(currentSlotStart, jobDurationMinutes), addMinutes(workDayEnd, 1))) {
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
      formattedStart: format(currentSlotStart, 'HH:mm'),
      formattedEnd: format(slotEnd, 'HH:mm'),
      isAvailable: availability.isAvailable,
      ...(availability.reason && { conflictingReason: availability.reason }),
    });

    // Advance to next slot with buffer
    currentSlotStart = addMinutes(currentSlotStart, slotIntervalMinutes);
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

// Channel-agnostic booking request processor
const processBookingRequest = async (data: IBookingProcessInput) => {
  const traderId = await getDefaultTraderId();
  const text = data.content.trim();

  // Check if customer is requesting a specific date (e.g. YYYY-MM-DD or specific time)
  const dateMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  const targetDateStr = dateMatch ? dateMatch[1] : format(new Date(), 'yyyy-MM-dd');

  // Check if text has a time pattern (e.g. "14:00" or "2pm" or "10:30")
  const timeMatch = text.match(/\b([01]?[0-9]|2[0-3]):([0-5][0-9])\b/);

  if (dateMatch && timeMatch) {
    const hours = parseInt(timeMatch[1], 10);
    const minutes = parseInt(timeMatch[2], 10);
    const [year, month, day] = targetDateStr.split('-').map(Number);
    const requestedSlotStart = new Date(Date.UTC(year, month - 1, day, hours, minutes));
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

      return {
        reply: `Great news! Your requested slot on ${targetDateStr} at ${timeMatch[0]} is available. We have placed a provisional booking (#${booking.id.slice(
          -6
        )}) for you. Next step: complete payment to confirm your booking.`,
        bookingId: booking.id,
        slot: {
          date: targetDateStr,
          slotStart: booking.slotStart,
          slotEnd: booking.slotEnd,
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
        reply: `Sorry, ${timeMatch[0]} on ${targetDateStr} is unavailable (${availability.reason}). Available alternative slots for that date: ${
          availableOnly || 'None left for this date'
        }.`,
        availableAlternatives: openSlots.slots.filter((s) => s.isAvailable),
      };
    }
  }

  // Default: Return available slots for the date
  const openSlots = await getAvailableSlots({ traderId, date: targetDateStr });
  const availableSlotsList = openSlots.slots
    .filter((s) => s.isAvailable)
    .map((s) => `${s.formattedStart} - ${s.formattedEnd}`)
    .slice(0, 4)
    .join(', ');

  const workAreaNotice = openSlots.workArea ? ` (Service Zone: ${openSlots.workArea})` : '';

  return {
    reply: `Hello! For ${targetDateStr}${workAreaNotice}, here are some available slots: ${
      availableSlotsList || 'Fully booked'
    }. Reply with your preferred date & time (e.g. "${targetDateStr} 14:00") to book.`,
    availableSlots: openSlots.slots.filter((s) => s.isAvailable),
    workArea: openSlots.workArea,
  };
};

// Update booking status
const updateBookingStatus = async (
  bookingId: string,
  status: BookingStatus,
  traderId?: string
): Promise<Booking> => {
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

  return prisma.booking.update({
    where: { id: bookingId },
    data: { status },
    include: {
      customer: true,
      payment: true,
    },
  });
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

  return booking;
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
    const start = new Date(Date.UTC(year, month - 1, day));
    whereClause.slotStart = {
      gte: startOfDay(start),
      lte: endOfDay(start),
    };
  }

  return prisma.booking.findMany({
    where: whereClause,
    include: {
      customer: true,
      payment: true,
    },
    orderBy: { slotStart: 'asc' },
  });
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
