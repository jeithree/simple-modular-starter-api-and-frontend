import {z} from 'zod';

import {registerSchema} from './auth';

export const updateProfileSchema = z.strictObject({
	name: z.string().max(100).optional(),
});

export const changeEmailSchema = z.strictObject({
	currentPassword: z.string().min(1, 'Enter your current password'),
	newEmail: registerSchema.shape.email,
});

export type ChangeEmailData = z.infer<typeof changeEmailSchema>;

export type DeviceSession = {
	id: string;
	device: string;
	createdAt: string;
	current: boolean;
};

export const changePasswordSchema = z.strictObject({
	currentPassword: z.string().min(1, 'Enter your current password'),
	newPassword: registerSchema.shape.password,
}).refine((data) => {
	return data.currentPassword !== data.newPassword;
}, {path: ['newPassword'], message: 'Choose a different password'});

export type ChangePasswordData = z.infer<typeof changePasswordSchema>;

export type UpdateProfileData = z.infer<typeof updateProfileSchema>;
export type UserResponse = {
	id: string;
	username: string;
	email: string;
	name?: string;
	avatar?: string;
	role: 'USER' | 'ADMIN';
	createdAt: string;
};
