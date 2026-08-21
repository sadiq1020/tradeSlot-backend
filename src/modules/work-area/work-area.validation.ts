import { z } from 'zod';

const setWorkAreaSchema = z.object({
  body: z.object({
    date: z
      .string({ message: 'Date is required' })
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format (e.g. 2026-08-25)'),
    areaLabel: z
      .string({ message: 'Area label is required' })
      .min(2, 'Area label must be at least 2 characters long')
      .trim(),
  }),
});

const getWorkAreaByDateSchema = z.object({
  params: z.object({
    date: z
      .string({ message: 'Date parameter is required' })
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date param must be in YYYY-MM-DD format (e.g. 2026-08-25)'),
  }),
});

export const WorkAreaValidation = {
  setWorkAreaSchema,
  getWorkAreaByDateSchema,
};
