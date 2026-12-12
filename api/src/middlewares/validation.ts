import type {RequestHandler} from 'express';
import type {z} from 'zod';
import {BadRequestError} from '../lib/appError.ts';

const validate = (source: 'body' | 'query' | 'params', schema: z.ZodType): RequestHandler => {
	return (req, res, next) => {
		const result = schema.safeParse(req[source]);
		if (!result.success) {
			return next(new BadRequestError(
				result.error.issues[0]?.message || 'Validation failed',
				'VALIDATION_ERROR',
			));
		}

		if (source === 'body') {
			req.body = result.data;
		} else {
			res.locals[source] = result.data;
		}
		return next();
	};
};

export const validateBody = (schema: z.ZodType) => {
	return validate('body', schema);
};

export const validateParams = (schema: z.ZodType) => {
	return validate('params', schema);
};

export const validateQuery = (schema: z.ZodType) => {
	return validate('query', schema);
};
