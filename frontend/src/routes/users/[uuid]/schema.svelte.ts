import type { DetailUserInfo, UserEditReq } from '#lib/client/index.ts';
import type { FormValue } from '@profidev/pleiades/components/form/types';
import { z } from 'zod';
import { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT } from '#lib/password.ts';

export const userSettings = z.object({
  groups: z.array(z.string()),
  name: z.string().min(1, 'User name is required')
});

export const reformatData = (
  data: FormValue<typeof userSettings>,
  uuid: string
): UserEditReq => ({
  groups: data.groups || [],
  name: data.name,
  uuid
});

export const formatData = (
  user: DetailUserInfo
): FormValue<typeof userSettings> => ({
  groups: user.groups.map((group) => group.uuid),
  name: user.name
});

export const resetPassword = z.object({
  new_password: z.string().min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT)
});

export const convertUserSchema = z.object({
  new_password: z.string().min(MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT)
});

export const changeEmailSchema = z.object({
  new_email: z.string().email('Invalid email address')
});
