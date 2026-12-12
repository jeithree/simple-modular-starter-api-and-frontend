import {z} from 'zod';
import {registry} from '../../openapi/registry.ts';
import {UserSchema} from '../../openapi/schemas/user.ts';
import {
	ErrorResponseSchema,
	createSuccessResponseSchema,
} from '../../openapi/schemas/apiResponse.ts';
import {
	updateProfileSchema, avatarSchema, changePasswordSchema, changeEmailSchema, sessionParamsSchema,
} from './user.types.ts';

export const registerUserOpenApi = () => {
	registry.registerPath({
		method: 'put',
		path: '/api/v1/users/me/avatar',
		tags: ['User'],
		summary: 'Upload a base64 JPEG, PNG or WebP up to 2 MB and 16 megapixels',
		request: {body: {content: {'application/json': {schema: avatarSchema}}}},
		responses: {
			200: {description: 'Profile photo updated'},
			400: {description: 'Invalid image'},
			503: {description: 'R2 storage not configured'},
		},
	});

	registry.registerPath({
		method: 'get',
		path: '/api/v1/users/me/avatar',
		tags: ['User'],
		responses: {
			200: {
				description: 'Current profile photo',
				content: {'image/webp': {schema: {type: 'string', format: 'binary'}}},
			},
			404: {description: 'Missing photo'},
			503: {description: 'R2 storage not configured'},
		},
	});

	registry.registerPath({
		method: 'patch',
		path: '/api/v1/users/me/password',
		tags: ['Users'],
		summary: 'Verify the current password and sign out other sessions',
		request: {body: {content: {'application/json': {schema: changePasswordSchema}}}},
		responses: {
			200: {description: 'Password changed'},
			400: {description: 'Password invalid'},
			401: {description: 'Authentication required'},
			409: {description: 'Account changed during request'},
			429: {description: 'Too many attempts'},
		},
	});

	registry.registerPath({
		method: 'patch',
		path: '/api/v1/users/me/email',
		tags: ['Users'],
		summary: 'Request an email change for the current regular user',
		request: {body: {content: {'application/json': {schema: changeEmailSchema}}}},
		responses: {
			202: {description: 'Confirmation queued for the new address'},
			400: {description: 'Invalid password or address'},
			401: {description: 'Authentication required'},
			403: {description: 'Regular users only'},
			409: {description: 'Address unavailable or account changed'},
			429: {description: 'Too many requests'},
			503: {description: 'Queue unavailable'},
		},
	});

	registry.registerPath({
		method: 'delete',
		path: '/api/v1/users/me/sessions/{id}',
		tags: ['Users'],
		summary: 'Sign out another device belonging to this user',
		request: {params: sessionParamsSchema},
		responses: {
			200: {description: 'Device signed out'},
			400: {description: 'Invalid ID or current device'},
			401: {description: 'Authentication required'},
			404: {description: 'Session not found'},
		},
	});

	const MeResponseSchema = registry.register(
		'MeResponse',
		createSuccessResponseSchema(UserSchema),
	);

	const UpdateProfileResponseSchema = registry.register(
		'UpdateProfileResponse',
		createSuccessResponseSchema(UserSchema),
	);

	const SessionsResponseSchema = registry.register(
		'SessionsResponse',
		createSuccessResponseSchema(
			z.object({
				count: z.number().int().nonnegative(),
				sessions: z.array(z.object({
					id: sessionParamsSchema.shape.id,
					device: z.string(),
					createdAt: z.string(),
					current: z.boolean(),
				})),
			}),
		),
	);

	registry.registerPath({
		method: 'get',
		path: '/api/v1/users/me',
		summary: 'Get the current user',
		tags: ['Users'],
		responses: {
			200: {
				description: 'User retrieved',
				content: {'application/json': {schema: MeResponseSchema}},
			},
			401: {
				description: 'Authentication required',
				content: {'application/json': {schema: ErrorResponseSchema}},
			},
			404: {
				description: 'User not found',
				content: {'application/json': {schema: ErrorResponseSchema}},
			},
		},
	});

	registry.registerPath({
		method: 'patch',
		path: '/api/v1/users/me',
		summary: 'Update the current user profile',
		tags: ['Users'],
		request: {
			body: {
				content: {'application/json': {schema: updateProfileSchema}},
			},
		},
		responses: {
			200: {
				description: 'Profile updated',
				content: {'application/json': {schema: UpdateProfileResponseSchema}},
			},
			400: {
				description: 'Validation error',
				content: {'application/json': {schema: ErrorResponseSchema}},
			},
			401: {
				description: 'Authentication required',
				content: {'application/json': {schema: ErrorResponseSchema}},
			},
		},
	});

	registry.registerPath({
		method: 'get',
		path: '/api/v1/users/me/sessions',
		summary: 'List active sessions for the current user',
		tags: ['Users'],
		responses: {
			200: {
				description: 'Sessions retrieved',
				content: {'application/json': {schema: SessionsResponseSchema}},
			},
			401: {
				description: 'Authentication required',
				content: {'application/json': {schema: ErrorResponseSchema}},
			},
		},
	});

	registry.registerPath({
		method: 'delete',
		path: '/api/v1/users/me/sessions',
		summary: 'Kill all sessions for the current user',
		tags: ['Users'],
		responses: {
			200: {
				description: 'All sessions killed',
				content: {
					'application/json': {schema: createSuccessResponseSchema(z.null())},
				},
			},
			401: {
				description: 'Authentication required',
				content: {'application/json': {schema: ErrorResponseSchema}},
			},
		},
	});
};
