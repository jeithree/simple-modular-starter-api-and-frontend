import type {UpdateUserDto, ListUsersDto} from './admin.types.ts';
import prisma from '../../prisma.ts';
import {hashPassword} from '../../helpers/password.ts';
import {ConflictError, NotFoundError} from '../../lib/appError.ts';
import {
	ADMIN_USERNAME,
	ADMIN_EMAIL,
	ADMIN_PASSWORD,
} from '../../configs/basics.ts';
import {logger} from '../../helpers/logger.ts';
import {killAllUserSessions} from '../user/user.service.ts';

export const createInitialAdminUser = async () => {
	const existingAdmin = await prisma.user.findFirst({
		where: {role: 'ADMIN'},
	});
	if (existingAdmin) {
		return;
	}

	const hashedPassword = await hashPassword(ADMIN_PASSWORD);
	try {
		await prisma.user.create({
			data: {
				username: ADMIN_USERNAME.toLowerCase(),
				email: ADMIN_EMAIL.toLowerCase(),
				password: hashedPassword,
				role: 'ADMIN',
			},
		});
	} catch (error) {
		logger.error({err: error}, 'Failed to create initial admin user');
		throw error;
	}
};

const USER_SELECT = {
	id: true,
	username: true,
	email: true,
	name: true,
	role: true,
	isActive: true,
	createdAt: true,
	updatedAt: true,
} as const;

const userFilter = (query: string) => {
	return {
		role: 'USER' as const,
		...(query && {
			OR: [
				{id: {contains: query}},
				{email: {contains: query.toLowerCase()}},
				{username: {contains: query.toLowerCase()}},
				{name: {contains: query}},
			],
		}),
	};
};

export const searchUsers = async (query: string) => {
	return prisma.user.findMany({
		where: userFilter(query),
		select: USER_SELECT,
		orderBy: {createdAt: 'desc'},
		take: 50,
	});
};

export const listUsers = async ({q, page, status, sort}: ListUsersDto) => {
	const pageSize = 20;
	const where = {
		...userFilter(q),
		...(status !== 'all' && {isActive: status === 'active'}),
	};

	return prisma.$transaction(async (tx) => {
		const total = await tx.user.count({where});
		const pages = Math.max(1, Math.ceil(total / pageSize));
		const current = Math.min(page, pages);
		const users = await tx.user.findMany({
			where,
			select: USER_SELECT,
			orderBy:
				sort === 'username'
					? {username: 'asc'}
					: [{createdAt: sort === 'newest' ? 'desc' : 'asc'}, {id: 'asc'}],
			skip: (current - 1) * pageSize,
			take: pageSize,
		});

		return {users, total, page: current, pages};
	});
};

export const updateUser = async (userId: string, data: UpdateUserDto) => {
	const user = await prisma.user.findUnique({where: {id: userId}});
	if (!user) {
		throw new NotFoundError('User not found');
	}

	if (data.email && data.email.toLowerCase() !== user.email) {
		const existing = await prisma.user.findUnique({
			where: {email: data.email.toLowerCase()},
		});
		if (existing) {
			throw new ConflictError('Email is already in use', 'EMAIL_TAKEN');
		}
	}

	const updateData: Record<string, unknown> = {};
	if (data.name !== undefined) {
		updateData.name = data.name;
	}
	if (data.email) {
		updateData.email = data.email.toLowerCase();
		if (updateData.email !== user.email) {
			updateData.pendingEmail = null;
			updateData.verificationId = null;
		}
	}
	if (data.password) {
		updateData.password = await hashPassword(data.password);
	}

	const revoke = data.password || (data.email && data.email.toLowerCase() !== user.email);
	if (revoke) {
		updateData.sessionVersion = {increment: 1};
	}

	const updated = await prisma.user.update({
		where: {id: userId},
		data: updateData,
		select: USER_SELECT,
	});

	if (revoke) {
		await killAllUserSessions(userId);
	}
	return updated;
};

export const deactivateUser = async (userId: string) => {
	const user = await prisma.user.findUnique({where: {id: userId}});
	if (!user) {
		throw new NotFoundError('User not found');
	}

	const updated = await prisma.user.update({
		where: {id: userId},
		data: {isActive: false, sessionVersion: {increment: 1}},
		select: USER_SELECT,
	});

	await killAllUserSessions(userId);

	return updated;
};

export const reactivateUser = async (userId: string) => {
	const user = await prisma.user.findUnique({where: {id: userId}});
	if (!user) {
		throw new NotFoundError('User not found');
	}

	const updated = await prisma.user.update({
		where: {id: userId},
		data: {isActive: true},
		select: USER_SELECT,
	});

	return updated;
};
