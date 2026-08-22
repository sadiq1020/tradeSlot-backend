import type { BookingStatus, Channel } from '@prisma/client';

export interface ICreateBookingPayload {
  traderId?: string;
  customerId: string;
  channel: Channel;
  requestedTime?: string | Date;
  slotStart: string | Date;
  slotEnd?: string | Date;
  durationMinutes?: number;
  bufferMinutes?: number;
}

export interface IAvailabilityQuery {
  traderId?: string;
  date: string; // YYYY-MM-DD
  durationMinutes?: number;
  bufferMinutes?: number;
}

export interface IBookingFilter {
  traderId?: string;
  customerId?: string;
  date?: string;
  status?: BookingStatus;
}

export interface ISlot {
  slotStart: string;
  slotEnd: string;
  formattedStart: string;
  formattedEnd: string;
  isAvailable: boolean;
  conflictingReason?: string;
}

export interface IAvailabilityResponse {
  date: string;
  workArea: string | null;
  workingHours: { start: string; end: string };
  jobDurationMinutes: number;
  bufferMinutes: number;
  slots: ISlot[];
}
