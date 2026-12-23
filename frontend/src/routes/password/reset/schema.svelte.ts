import { z } from 'zod';
import { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT } from '#lib/password.ts';

export const resetPassword = z
  .object({
    confirm_password: z.string().min(1, 'Please confirm your password'),
    new_password: z.string().min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT),
    token: z.string().min(1, 'Token is required')
  })
  .superRefine(({ new_password, confirm_password }, ctx) => {
    if (new_password !== confirm_password) {
      ctx.addIssue({
        code: 'custom',
        message: 'Passwords do not match',
        path: ['confirm_password']
      });
    }
  });
