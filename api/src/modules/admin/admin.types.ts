import {z} from 'zod';
import {registerSchema} from '../auth/auth.types.ts';

export const updateUserSchema = z
	.object({
		name: z.string().max(100, 'Name must be at most 100 characters').optional(),
		email: z.email('Invalid email format').optional(),
		password: registerSchema.shape.password.optional(),
	})
	.refine(
		(data) => {
			return Object.values(data).some((v) => {
				return v !== undefined;
			});
		},
		{
			message: 'At least one field must be provided',
		},
	);
export type UpdateUserDto = z.infer<typeof updateUserSchema>;

export const listUsersSchema = z.object({
	q: z.string().trim().max(100).default(''),
	page: z.coerce.number().int().min(1).max(1000000).default(1),
	status: z.enum(['all', 'active', 'inactive']).default('all'),
	sort: z.enum(['newest', 'oldest', 'username']).default('newest'),
});

export const searchUsersSchema = listUsersSchema.pick({q: true});
export type SearchUsersDto = z.infer<typeof searchUsersSchema>;
export type ListUsersDto = z.infer<typeof listUsersSchema>;
