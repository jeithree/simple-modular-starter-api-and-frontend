import {createHash, createHmac, randomUUID} from 'node:crypto';
import {SITE_URL, SESSION_SECRET, SESSION_KEY_PREFIX} from '../../configs/basics.ts';
import type {RecoveryJob} from '../../configs/queues.ts';
import {sendMail} from '../../helpers/mail.ts';
import redisClient from '../../redisClient.ts';
import {killAllUserSessions} from '../user/user.service.ts';
import type {RegisterDto, LoginDto, ResetPasswordDto} from './auth.types.ts';
import prisma from '../../prisma.ts';
import {hashPassword, comparePassword} from '../../helpers/password.ts';
import {ConflictError, BadRequestError, ForbiddenError} from '../../lib/appError.ts';
import {NOT_ALLOWED_USERNAMES} from '../../constants/usernames.ts';

export const register = async (data: RegisterDto) => {
	// Check for not allowed usernames
	if (NOT_ALLOWED_USERNAMES.includes(data.username.toLowerCase())) {
		throw new ConflictError(
			`The chosen username "${data.username}" is not allowed`,
			'USERNAME_NOT_ALLOWED',
		);
	}

	// Check if username exists
	const existingUsername = await prisma.user.findUnique({
		where: {username: data.username.toLowerCase()},
	});

	if (existingUsername) {
		throw new ConflictError('Username already taken', 'USERNAME_TAKEN');
	}

	// Check if email exists
	const existingEmail = await prisma.user.findUnique({
		where: {email: data.email.toLowerCase()},
	});

	if (existingEmail) {
		throw new ConflictError('Email already registered', 'EMAIL_TAKEN');
	}

	// Hash password
	const hashedPassword = await hashPassword(data.password);

	const verificationId = randomUUID();
	const user = await prisma.user.create({
		data: {
			username: data.username.toLowerCase(),
			email: data.email.toLowerCase(),
			password: hashedPassword,
			pendingEmail: data.email.toLowerCase(),
			verificationId,
			name: data.name,
		},
		select: {
			id: true,
			username: true,
			email: true,
			name: true,
			role: true,
			createdAt: true,
		},
	});

	return {user, verificationId};
};

export const login = async (data: LoginDto) => {
	// Find user by email
	const user = await prisma.user.findUnique({
		where: {email: data.email.toLowerCase()},
	});

	if (!user) {
		throw new BadRequestError('Invalid email or password');
	}

	// Compare password
	const isPasswordValid = await comparePassword(data.password, user.password);

	if (!isPasswordValid) {
		throw new BadRequestError('Invalid email or password');
	}

	if (!user.isActive) {
		throw new BadRequestError(
			'Your account has been deactivated. Contact an administrator.',
			'ACCOUNT_DISABLED',
		);
	}

	if (user.pendingEmail === user.email) {
		throw new ForbiddenError('Verify your email before signing in.', 'EMAIL_UNVERIFIED');
	}

	return {
		id: user.id,
		username: user.username,
		email: user.email,
		name: user.name,
		role: user.role,
		sessionVersion: user.sessionVersion,
	};
};

const resetKey = (token: string) => {
	return `${SESSION_KEY_PREFIX}reset:${createHash('sha256').update(token).digest('hex')}`;
};

export const recoveryTarget = async (email: string): Promise<RecoveryJob> => {
	const user = await prisma.user.findUnique({
		where: {email: email.toLowerCase()},
		select: {id: true, isActive: true, updatedAt: true},
	});
	// Enqueue the same kind of job even when the address is unknown.
	return {
		userId: user?.isActive ? user.id : null,
		updatedAt: user?.updatedAt.getTime() ?? 0,
	};
};

export const requestPasswordReset = async (
	target: RecoveryJob,
	jobId: string,
) => {
	if (!target.userId) {
		return;
	}
	const user = await prisma.user.findUnique({
		where: {id: target.userId},
		select: {id: true, isActive: true, updatedAt: true, email: true},
	});
	if (!user?.isActive || user.updatedAt.getTime() !== target.updatedAt) {
		return;
	}

	// Reuse the same link on retry without retaining its secret in BullMQ.
	const token = createHmac('sha256', SESSION_SECRET)
		.update(`reset:${jobId}:${user.id}:${target.updatedAt}`)
		.digest('hex');
	const key = resetKey(token);
	const url = new URL('/reset-password', SITE_URL);
	url.hash = token;

	await redisClient.set(
		key,
		JSON.stringify({
			id: user.id,
			updatedAt: user.updatedAt,
		}),
		{EX: 900},
	);

	try {
		await sendMail(
			user.email,
			'Reset your password',
			`Open this link within 15 minutes to choose a new password:\n\n${url}\n\nIf you did not request a reset, ignore this email.`,
		);
	} catch (error) {
		await redisClient.del(key);
		throw error;
	}
};

export const resetPassword = async ({token, password}: ResetPasswordDto) => {
	const invalid = new BadRequestError('This link is invalid or has expired.');
	const record = await redisClient.getDel(resetKey(token));
	if (!record) {
		throw invalid;
	}

	const {id, updatedAt} = JSON.parse(record);
	const result = await prisma.user.updateMany({
		where: {id, updatedAt: new Date(updatedAt), isActive: true},
		data: {password: await hashPassword(password), sessionVersion: {increment: 1}},
	});

	if (!result.count) {
		throw invalid;
	}
	await killAllUserSessions(id);
};
