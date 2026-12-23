import { z } from 'zod';
import { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT } from '#lib/password.ts';

export const databaseSetupSchema = z.object({
  disclaimerAccepted: z.boolean().refine((val) => val, {
    message: 'You must accept the disclaimer to proceed.'
  })
});

export const adminUser = z.object({
  email: z.email('Invalid email address.'),
  password: z.string().min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT),
  username: z.string().min(3, 'Username must be at least 3 characters long.')
});
