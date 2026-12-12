import {createHmac} from 'node:crypto';
import type {Request} from 'express';
import rateLimit from 'express-rate-limit';
import createRateLimitStore from '../lib/rateLimitStore.ts';
import {RateLimitError} from '../lib/appError.ts';
import {IS_TEST_MODE, SESSION_SECRET} from '../configs/basics.ts';

const minute = 60000;

const limit = (
	name: string,
	max: number,
	windowMs: number,
	keyGenerator?: (req: Request) => string,
) => {
	return rateLimit({
		windowMs,
		max,
		store: createRateLimitStore('rate-limit:' + name + ':'),
		...(keyGenerator && {keyGenerator}),
		handler: (_req, _res, next) => {
			return next(new RateLimitError('Too many requests. Please try again later.'));
		},
	});
};

const emailKey = (req: Request) => {
	return createHmac('sha256', SESSION_SECRET).update(req.body.email.toLowerCase()).digest('hex');
};

const userKey = (req: Request) => {
	return req.session.userId!;
};

export const apiLimiter = limit('api', IS_TEST_MODE ? 10000 : 100, minute);
export const registerLimiter = limit('register', 10, 60 * minute);
export const loginLimiter = limit('login', IS_TEST_MODE ? 1000 : 10, 15 * minute);
export const accountLoginLimiter = limit('login-account', 10, 15 * minute, emailKey);
export const recoveryLimiter = limit('recovery', 10, 15 * minute);
export const accountRecoveryLimiter = limit('recovery-account', 3, 60 * minute, emailKey);
export const verificationLimiter = limit('verification', 20, 15 * minute);
export const resendLimiter = limit('resend', 3, 60 * minute, emailKey);
export const changeEmailLimiter = limit('change-email', 5, 60 * minute, userKey);
export const passwordLimiter = limit('password', 10, 15 * minute, userKey);
export const avatarLimiter = limit('avatar', 10, 60 * minute, userKey);
