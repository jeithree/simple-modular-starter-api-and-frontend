import {createHash, createHmac} from 'node:crypto';
import {Prisma} from '@prisma/client';
import {SESSION_KEY_PREFIX, SESSION_SECRET, SITE_URL} from '../../configs/basics.ts';
import type {VerificationJob} from '../../configs/queues.ts';
import {sendMail} from '../../helpers/mail.ts';
import {BadRequestError, ConflictError} from '../../lib/appError.ts';
import prisma from '../../prisma.ts';
import redisClient from '../../redisClient.ts';
import {killAllUserSessions} from '../user/user.service.ts';

const verificationKey = (token: string) => {
	return SESSION_KEY_PREFIX + 'verify:' + createHash('sha256').update(token).digest('hex');
};

export const verificationTarget = async (email: string): Promise<VerificationJob> => {
	const user = await prisma.user.findUnique({
		where: {email: email.toLowerCase()},
		select: {email: true, pendingEmail: true, verificationId: true, isActive: true, sessionVersion: true},
	});
	if (!user?.isActive || user.pendingEmail !== user.email) {
		return {verificationId: null, sessionVersion: 0};
	}
	return {verificationId: user.verificationId, sessionVersion: user.sessionVersion};
};

export const sendVerification = async (target: VerificationJob, jobId: string) => {
	const {verificationId, sessionVersion} = target;
	if (!verificationId) {
		return;
	}

	const user = await prisma.user.findUnique({
		where: {verificationId, sessionVersion, isActive: true},
		select: {email: true, pendingEmail: true, role: true},
	});
	if (!user?.pendingEmail || user.role !== 'USER') {
		return;
	}

	const changing = user.email !== user.pendingEmail;
	const token = createHmac('sha256', SESSION_SECRET)
		.update(`verify:${verificationId}:${jobId}:${sessionVersion}`)
		.digest('hex');
	const url = new URL('/verify-email', SITE_URL);
	url.hash = token;
	const subject = changing ? 'Confirm your new email address' : 'Verify your email address';
	await redisClient.set(verificationKey(token), JSON.stringify(target), {EX: 1800});
	await sendMail(
		user.pendingEmail,
		subject,
		`${subject} within 30 minutes:\n\n${url}\n\nIf you did not request this, ignore this email.`,
	);
};

export const verifyEmail = async (token: string) => {
	const invalid = new BadRequestError('This verification link is invalid or has expired.');
	const record = await redisClient.get(verificationKey(token));
	if (!record) {
		throw invalid;
	}

	const {verificationId, sessionVersion} = JSON.parse(record);
	const user = await prisma.user.findUnique({
		where: {verificationId, sessionVersion, isActive: true, role: 'USER'},
		select: {id: true, email: true, pendingEmail: true},
	});
	if (!user?.pendingEmail) {
		throw invalid;
	}

	const changing = user.pendingEmail !== user.email;
	try {
		// Clearing the challenge atomically invalidates every copy of this link.
		const result = await prisma.user.updateMany({
			where: {id: user.id, verificationId, sessionVersion, isActive: true, role: 'USER'},
			data: {
				email: user.pendingEmail,
				pendingEmail: null,
				verificationId: null,
				sessionVersion: {increment: 1},
			},
		});
		if (!result.count) {
			throw invalid;
		}
	} catch (error) {
		if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
			throw new ConflictError('Email is already in use', 'EMAIL_TAKEN');
		}
		throw error;
	}

	if (changing) {
		await killAllUserSessions(user.id);
	}
};
