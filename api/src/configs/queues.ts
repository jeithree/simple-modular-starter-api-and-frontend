import {REDIS_HOST, REDIS_PORT, REDIS_DB, REDIS_PASSWORD, SESSION_KEY_PREFIX} from './basics.ts';

export const emailQueueName = 'recovery-email';
export const queuePrefix = 'jobs:' + SESSION_KEY_PREFIX;
export const queueConnection = {
	host: REDIS_HOST,
	port: REDIS_PORT,
	db: REDIS_DB,
	password: REDIS_PASSWORD,
};

export type RecoveryJob = {
	userId: string | null;
	updatedAt: number;
};

export type VerificationJob = {
	verificationId: string | null;
	sessionVersion: number;
};

export type EmailJob = RecoveryJob | VerificationJob;
