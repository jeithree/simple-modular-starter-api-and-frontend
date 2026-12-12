import {USER_SESSION_SET_PREFIX} from '../configs/basics.ts';
import {SESSION_COOKIE} from '../configs/cookies.ts';
import redisClient from '../redisClient.ts';
import prisma from '../prisma.ts';
import type {Request, Response, NextFunction} from 'express';
import {UnauthorizedError} from '../lib/appError.ts';

export const refreshSession = async (req: Request, _res: Response, next: NextFunction) => {
	const {userId, sessionVersion, role} = req.session;
	if (!userId) {
		return next();
	}

	try {
		// Membership also prevents a concurrent session save from undoing a revocation.
		const key = USER_SESSION_SET_PREFIX + userId;
		const [user, tracked] = await Promise.all([
			prisma.user.findUnique({
				where: {id: userId},
				select: {isActive: true, sessionVersion: true, role: true, email: true},
			}),
			redisClient.sIsMember(key, req.sessionID),
		]);
		if (!tracked || !user?.isActive || sessionVersion !== user.sessionVersion || role !== user.role) {
			return req.session.regenerate(next);
		}
		await redisClient.expire(key, Math.ceil(SESSION_COOKIE.maxAge / 1000));
		req.session.email = user.email;
		return next();
	} catch (error) {
		return next(error);
	}
};

export const isAuthenticated = (req: Request, _res: Response, next: NextFunction) => {
	if (!req.session.userId) {
		return next(new UnauthorizedError('You must be logged in to access this resource'));
	}
	return next();
};

export const isNotAuthenticated = (req: Request, _res: Response, next: NextFunction) => {
	if (req.session.userId) {
		return next(new UnauthorizedError('You are already logged in'));
	}
	return next();
};

export const isAdmin = (req: Request, _res: Response, next: NextFunction) => {
	if (req.session.role !== 'ADMIN') {
		return next(new UnauthorizedError('You do not have admin privileges'));
	}
	return next();
};
