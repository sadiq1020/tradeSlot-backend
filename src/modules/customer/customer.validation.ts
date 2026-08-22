import { z } from 'zod';

const createCustomerSchema = z.object({
  body: z.object({
    name: z.string({ message: 'Customer name is required' }).min(2, 'Name must be at least 2 characters'),
    phone: z.string().optional(),
    email: z.string().email('Invalid email address').optional(),
  }),
});

export const CustomerValidation = {
  createCustomerSchema,
};
