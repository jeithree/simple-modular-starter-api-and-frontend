import type {Request, Response, NextFunction} from 'express';
import rateLimit from 'express-rate-limit';
import createRateLimitStore from '../lib/rateLimitStore.ts';
import {RateLimitError} from '../lib/appError.ts';
import {IS_TEST_MODE} from '../configs/basics.ts';

export const registerLimiter = rateLimit({
	windowMs: 60 * 60 * 1000,
	max: 10,
    store: createRateLimitStore('rate-limit:register:'),
	handler: (req: Request, _res: Response, next: NextFunction) => {
		req.log.warn(
			{
				limiter: 'register',
				ip: req.ip,
				userAgent: req.headers['user-agent'],
				route: req.originalUrl,
				method: req.method,
			},
			'Rate limit exceeded',
		);
		next(
			new RateLimitError(
				'You have exceeded the maximum number of registration attempts. Please try again later.',
				'REGISTER_RATE_LIMIT_EXCEEDED',
			),
		);
	},
});

export const loginLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: IS_TEST_MODE ? 1000 : 10,
    store: createRateLimitStore('rate-limit:login:'),
	handler: (req: Request, _res: Response, next: NextFunction) => {
		req.log.warn(
			{
				limiter: 'login',
				ip: req.ip,
				userAgent: req.headers['user-agent'],
				route: req.originalUrl,
				method: req.method,
			},
			'Rate limit exceeded',
		);
		next(
			new RateLimitError(
				'You have exceeded the maximum number of login attempts. Please try again later.',
				'LOGIN_RATE_LIMIT_EXCEEDED',
			),
		);
	},
});

// this is a custom key generator that uses the user ID if available, otherwise falls back to the IP address. 
// This allows for more granular rate limiting based on authenticated users rather than just IP addresses.
// insert before the handler function in the rate limiters above if you want to use it.
// only for authenticated routes, as it relies on the presence of req.session.userId. 
// For unauthenticated routes, you should use the default key generator (which uses the IP address).
// keyGenerator: (req: Request) => {
//         if (req.session.userId) {
//             return `user:${req.session.userId}`;
//         }

//         return `ip:${req.ip}`;
//     },