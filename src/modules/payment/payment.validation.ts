import { z } from 'zod';

const createCheckoutSchema = z.object({
  body: z.object({
    bookingId: z.string({ message: 'Booking ID is required' }),
    successUrl: z.string().url('Invalid success URL').optional(),
    cancelUrl: z.string().url('Invalid cancel URL').optional(),
  }),
});

export const PaymentValidation = {
  createCheckoutSchema,
};
