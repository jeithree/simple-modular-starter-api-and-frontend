import {createHmac, randomUUID} from 'node:crypto';
import {avatarKey, resizeAvatar} from '../../helpers/avatar.ts';
import {uploadBufferToR2, getBufferFromR2} from '../../lib/r2/storage.ts';
import {BadRequestError, ConflictError, ForbiddenError, NotFoundError} from '../../lib/appError.ts';
import prisma from '../../prisma.ts';
import {comparePassword, hashPassword} from '../../helpers/password.ts';
import redisClient from '../../redisClient.ts';
import {
	SITE_URL,
	SESSION_SECRET,
	SESSION_KEY_PREFIX,
	USER_SESSION_SET_PREFIX,
} from '../../configs/basics.ts';
import {type UpdateProfileDto, type ChangePasswordDto, type ChangeEmailDto} from './user.types.ts';
import {logger} from '../../helpers/logger.ts';

export const getUserById = async (userId: string) => {
	const user = await prisma.user.findUnique({
		where: {id: userId},
		select: {
			id: true,
			username: true,
			email: true,
			name: true,
			avatar: true,
			role: true,
			createdAt: true,
			updatedAt: true,
		},
	});

	return user;
};

export const updateUser = async (userId: string, data: UpdateProfileDto) => {
	const updateData: Record<string, unknown> = {};
	if (data.name !== undefined) {
		updateData.name = data.name;
	}
	if (data.avatar !== undefined) {
		updateData.avatar = data.avatar;
	}


	const user = await prisma.user.update({
		where: {id: userId},
		data: updateData,
		select: {
			id: true,
			username: true,
			email: true,
			name: true,
			avatar: true,
			role: true,
			updatedAt: true,
		},
	});

	return user;
};

export const requestEmailChange = async (userId: string, data: ChangeEmailDto) => {
	const user = await prisma.user.findUnique({
		where: {id: userId},
		select: {email: true, role: true, password: true, sessionVersion: true},
	});
	if (user?.role !== 'USER') {
		throw new ForbiddenError('Only regular users can change their email here.');
	}
	if (!(await comparePassword(data.currentPassword, user.password))) {
		throw new BadRequestError('Current password is incorrect', 'INVALID_PASSWORD');
	}

	const email = data.newEmail.toLowerCase();
	if (email === user.email) {
		throw new BadRequestError('Choose a different email address.', 'EMAIL_UNCHANGED');
	}
	if (await prisma.user.findUnique({where: {email}, select: {id: true}})) {
		throw new ConflictError('Email is already in use', 'EMAIL_TAKEN');
	}

	const verificationId = randomUUID();
	const result = await prisma.user.updateMany({
		where: {id: userId, isActive: true, role: 'USER', sessionVersion: user.sessionVersion},
		data: {pendingEmail: email, verificationId},
	});
	if (!result.count) {
		throw new ConflictError('Account changed. Please sign in again.');
	}
	return {verificationId, sessionVersion: user.sessionVersion};
};

export const changePassword = async (
	userId: string,
	data: ChangePasswordDto,
	currentSessionId: string,
) => {
	const user = await prisma.user.findUnique({
		where: {id: userId},
		select: {password: true, sessionVersion: true},
	});
	if (!user || !(await comparePassword(data.currentPassword, user.password))) {
		throw new BadRequestError('Current password is incorrect', 'INVALID_PASSWORD');
	}

	const result = await prisma.user.updateMany({
		where: {id: userId, isActive: true, sessionVersion: user.sessionVersion},
		data: {password: await hashPassword(data.newPassword), sessionVersion: {increment: 1}},
	});
	if (!result.count) {
		throw new ConflictError('Account changed. Please sign in again.');
	}
	await killAllUserSessions(userId, currentSessionId);
	return user.sessionVersion + 1;
};

export const revokeAllSessions = async (userId: string) => {
	await prisma.user.update({
		where: {id: userId},
		data: {sessionVersion: {increment: 1}},
	});
	await killAllUserSessions(userId);
};

const publicSessionId = (sessionId: string) => {
	return createHmac('sha256', SESSION_SECRET).update('device:' + sessionId).digest('hex');
};

export const getUserSessions = async (userId: string, currentId: string, version: number) => {
	const key = USER_SESSION_SET_PREFIX + userId;
	const ids = await redisClient.sMembers(key);
	if (!ids.length) {
		return [];
	}

	const records = await redisClient.mGet(ids.map((id) => {
		return SESSION_KEY_PREFIX + id;
	}));
	const expired: string[] = [];
	const sessions = [];
	for (const [index, id] of ids.entries()) {
		const record = records[index];
		if (!record) {
			expired.push(id);
			continue;
		}

		const session = JSON.parse(record);
		if (session.userId !== userId || session.sessionVersion !== version) {
			continue;
		}
		sessions.push({
			id: publicSessionId(id),
			device: session.device || 'Unknown device',
			createdAt: session.createdAt,
			current: currentId === id,
		});
	}

	if (expired.length) {
		await redisClient.sRem(key, expired);
	}
	return sessions.sort((a, b) => {
		return Number(b.current) - Number(a.current) || b.createdAt.localeCompare(a.createdAt);
	});
};

export const revokeSession = async (userId: string, currentId: string, publicId: string) => {
	const key = USER_SESSION_SET_PREFIX + userId;
	const ids = await redisClient.sMembers(key);
	const id = ids.find((value) => {
		return publicSessionId(value) === publicId;
	});
	if (!id) {
		throw new NotFoundError('Session not found');
	}
	if (id === currentId) {
		throw new BadRequestError('Use logout to end your current session.');
	}

	await redisClient.multi().sRem(key, id).del(SESSION_KEY_PREFIX + id).exec();
};

export const killAllUserSessions = async (userId: string, keepSessionId?: string) => {
	try {
		const setKey = `${USER_SESSION_SET_PREFIX}${userId}`;
		const sessionIds = (await redisClient.sMembers(setKey)).filter((id) => {
			return id !== keepSessionId;
		});

		if (sessionIds.length === 0) {
			return;
		}

		const sessionKeys = sessionIds.map((sessionId) => {
			return `${SESSION_KEY_PREFIX}${sessionId}`;
		});

		await redisClient.del(sessionKeys);
		await redisClient.sRem(setKey, sessionIds);

		logger.info(
			{
				userId,
				sessionsDeleted: sessionIds.length,
			},
			'All user sessions killed',
		);
	} catch (error) {
		logger.error(
			{
				error,
				userId,
			},
			'Error killing user sessions',
		);

	}
};

export const updateAvatar = async (userId: string, image: string) => {
	const photo = await resizeAvatar(image);
	await uploadBufferToR2(photo, avatarKey(userId), 'image/webp');
	const avatar = new URL('/api/v1/users/me/avatar', SITE_URL);
	avatar.searchParams.set('v', String(Date.now()));
	return updateUser(userId, {avatar: avatar.href});
};

export const getAvatar = async (userId: string) => {
	const photo = await getBufferFromR2(avatarKey(userId));
	if (!photo) {
		throw new NotFoundError('Profile photo not found');
	}
	return photo;
};
