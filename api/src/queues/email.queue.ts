import {randomUUID} from 'node:crypto';
import {Queue} from 'bullmq';
import {queueConnection, queuePrefix, emailQueueName, type EmailJob, type RecoveryJob, type VerificationJob} from '../configs/queues.ts';
import {reportError} from '../helpers/monitor.ts';
import {AppError} from '../lib/appError.ts';

export const emailQueue = new Queue<EmailJob>(emailQueueName, {
	prefix: queuePrefix,
	connection: {...queueConnection, maxRetriesPerRequest: 1, enableOfflineQueue: false},
	defaultJobOptions: {
		attempts: 3,
		backoff: {type: 'exponential', delay: 5000},
		removeOnComplete: {age: 86400, count: 10000},
		removeOnFail: {age: 604800, count: 5000},
	},
});

emailQueue.on('error', (error) => {
	reportError('Email queue connection failed', error);
});

const enqueue = async (name: string, data: EmailJob) => {
	try {
		await emailQueue.add(name, data, {jobId: randomUUID()});
	} catch (error) {
		reportError('Unable to enqueue email', error);
		throw new AppError(503, 'QUEUE_UNAVAILABLE', 'Please try again later.');
	}
};

export const enqueueRecovery = (data: RecoveryJob) => {
	return enqueue('password-reset', data);
};

export const enqueueVerification = (data: VerificationJob) => {
	return enqueue('verify-email', data);
};

export const monitorEmailQueue = () => {
	const timer = setInterval(async () => {
		try {
			const [oldest] = await emailQueue.getWaiting(0, 0);
			if (oldest && Date.now() - oldest.timestamp > 60000) {
				await reportError('Email waiting over a minute', undefined, oldest.id);
			}
		} catch (error) {
			await reportError('Email queue check failed', error);
		}
	}, 60000);
	return timer.unref();
};
