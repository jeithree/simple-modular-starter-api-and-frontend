import {z} from 'zod';
import {registerSchema} from './auth';

export const updateUserSchema = z.object({
	name: z.string().max(100, 'Name must be at most 100 characters').optional(),
	email: z.email('Invalid email address').optional(),
	password: registerSchema.shape.password.or(z.literal('')).optional(),
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export type AdminUser = {
	id: string;
	username: string;
	email: string;
	name?: string | null;
	role: 'USER';
	isActive: boolean;
	createdAt: string;
	updatedAt: string;
};

export type UserFilters = {
	q: string;
	status: 'all' | 'active' | 'inactive';
	sort: 'newest' | 'oldest' | 'username';
	page: number;
};

export type UserPage = {
	users: AdminUser[];
	page: number;
	pages: number;
	total: number;
};
