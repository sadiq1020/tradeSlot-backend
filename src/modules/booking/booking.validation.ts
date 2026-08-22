import { z } from 'zod';

const createBookingSchema = z.object({
  body: z.object({
    traderId: z.string().optional(),
    customerId: z.string({ message: 'Customer ID is required' }),
    channel: z.enum(['WHATSAPP', 'WEBCHAT']).default('WEBCHAT'),
    requestedTime: z.string().optional(),
    slotStart: z.string({ message: 'Slot start time is required' }),
    slotEnd: z.string().optional(),
    durationMinutes: z.number().min(15).max(480).default(60),
    bufferMinutes: z.number().min(0).max(180).default(30),
  }),
});

const getAvailabilitySchema = z.object({
  query: z.object({
    traderId: z.string().optional(),
    date: z
      .string({ message: 'Date is required' })
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    durationMinutes: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : 60)),
    bufferMinutes: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : 30)),
  }),
});

const updateStatusSchema = z.object({
  body: z.object({
    status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'], {
      message: 'Status must be PENDING, CONFIRMED, CANCELLED, or COMPLETED',
    }),
  }),
});

export const BookingValidation = {
  createBookingSchema,
  getAvailabilitySchema,
  updateStatusSchema,
};
