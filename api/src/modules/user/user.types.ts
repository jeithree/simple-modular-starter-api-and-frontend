import {z} from 'zod';

import {registerSchema} from '../auth/auth.types.ts';

export const updateProfileSchema = z.strictObject({
	name: z.string().max(100).optional(),
	avatar: z.url().max(191).optional().or(z.literal('')),
});

export const changeEmailSchema = z.strictObject({
	currentPassword: z.string().min(1, 'Enter your current password'),
	newEmail: registerSchema.shape.email,
});

export type ChangeEmailDto = z.infer<typeof changeEmailSchema>;

export const sessionParamsSchema = z.object({
	id: z.string().regex(/^[a-f0-9]{64}$/, 'Invalid session'),
});

export const changePasswordSchema = z.strictObject({
	currentPassword: z.string().min(1, 'Enter your current password'),
	newPassword: registerSchema.shape.password,
}).refine((data) => {
	return data.currentPassword !== data.newPassword;
}, {path: ['newPassword'], message: 'Choose a different password'});

export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export const avatarSchema = z.object({
	image: z.base64().min(4).max(2796204),
});
