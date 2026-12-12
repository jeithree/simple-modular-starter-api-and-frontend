import type {Request, Response, NextFunction} from 'express';
import type {UpdateProfileDto} from './user.types.ts';
import * as userService from './user.service.ts';
import {enqueueVerification} from '../../queues/email.queue.ts';
import {successResponse} from '../../lib/apiResponse.ts';
import {NotFoundError} from '../../lib/appError.ts';
import {SESSION_COOKIE} from '../../configs/cookies.ts';
import {logger} from '../../helpers/logger.ts';

export const getMe = async (
	req: Request,
	res: Response,
	next: NextFunction,
) => {
	try {
		const userId = req.session.userId as string;
		const user = await userService.getUserById(userId);

		if (!user) {
			throw new NotFoundError('User not found');
		}

		return res.status(200).json(successResponse('User retrieved', user));
	} catch (error) {
		return next(error);
	}
};

export const updateMe = async (
	req: Request,
	res: Response,
	next: NextFunction,
) => {
	try {
		const userId = req.session.userId as string;
		const data = req.body as UpdateProfileDto;

		const user = await userService.updateUser(userId, data);
		return res
			.status(200)
			.json(successResponse('Profile updated successfully', user));
	} catch (error) {
		return next(error);
	}
};

export const changeEmail = async (req: Request, res: Response, next: NextFunction) => {
	try {
		const target = await userService.requestEmailChange(req.session.userId!, req.body);
		await enqueueVerification(target);
		return res.status(202).json(successResponse('Check your new email to confirm the change.'));
	} catch (error) {
		return next(error);
	}
};

export const changePassword = async (req: Request, res: Response, next: NextFunction) => {
	try {
		req.session.sessionVersion = await userService.changePassword(
			req.session.userId!, req.body, req.sessionID,
		);
		return res.json(successResponse('Password changed successfully'));
	} catch (error) {
		return next(error);
	}
};

export const getSessions = async (
	req: Request,
	res: Response,
	next: NextFunction,
) => {
	try {
		const userId = req.session.userId as string;
		const sessions = await userService.getUserSessions(
			userId, req.sessionID, req.session.sessionVersion!,
		);
		res.set('Cache-Control', 'private, no-store');
		return res.json(successResponse('Sessions retrieved', {count: sessions.length, sessions}));
	} catch (error) {
		return next(error);
	}
};

export const revokeSession = async (req: Request, res: Response, next: NextFunction) => {
	try {
		await userService.revokeSession(req.session.userId!, req.sessionID, res.locals.params.id);
		return res.json(successResponse('Device signed out.'));
	} catch (error) {
		return next(error);
	}
};

export const killAllSessions = async (
	req: Request,
	res: Response,
	next: NextFunction,
) => {
	try {
		const userId = req.session.userId as string;
		await userService.revokeAllSessions(userId);

		req.session.destroy((err) => {
			if (err) {
				logger.error(
					{err, method: 'killAllSessions'},
					'Error destroying session',
				);
			}
		});

		res.clearCookie(SESSION_COOKIE.name, SESSION_COOKIE.options);
		return res
			.status(200)
			.json(successResponse('All sessions killed successfully', null));
	} catch (error) {
		return next(error);
	}
};

export const updateAvatar = async (req: Request, res: Response, next: NextFunction) => {
	try {
		const user = await userService.updateAvatar(req.session.userId!, req.body.image);
		return res.json(successResponse('Profile photo updated', {avatar: user.avatar}));
	} catch (error) {
		return next(error);
	}
};

export const getAvatar = async (req: Request, res: Response, next: NextFunction) => {
	try {
		const photo = await userService.getAvatar(req.session.userId!);
		res.set('Cache-Control', 'private, no-store');
		return res.type('image/webp').send(photo);
	} catch (error) {
		return next(error);
	}
};
