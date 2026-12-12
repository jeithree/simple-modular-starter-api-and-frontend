import {Worker} from 'bullmq';
import {emailQueueName, queueConnection, queuePrefix, type EmailJob} from '../configs/queues.ts';
import {sendVerification} from '../modules/auth/verification.service.ts';
import {requestPasswordReset} from '../modules/auth/auth.service.ts';
import {reportError} from '../helpers/monitor.ts';
import {logger} from '../helpers/logger.ts';

export const createEmailWorker = () => {
	const worker = new Worker<EmailJob>(emailQueueName, async (job) => {
		if (Date.now() - job.timestamp >= 15 * 60 * 1000) {
			logger.warn({jobId: job.id}, 'Discarded stale email request');
			return;
		}
		try {
			if ('verificationId' in job.data) {
				await sendVerification(job.data, job.id!);
			} else {
				await requestPasswordReset(job.data, job.id!);
			}
		} catch (error) {
			// Avoid retaining SMTP responses or recipient addresses in Redis.
			const code = error instanceof Error && 'code' in error ? error.code : 'UNKNOWN';
			logger.warn({jobId: job.id, name: job.name, code}, 'Email attempt failed');
			throw new Error('Recovery attempt failed');
		}
	}, {
		prefix: queuePrefix,
		connection: {...queueConnection, maxRetriesPerRequest: null},
		concurrency: 5,
	});

	worker.on('failed', (job, error) => {
		if (!job || job.attemptsMade >= (job.opts.attempts ?? 1)) {
			reportError('Email delivery exhausted retries', error, job?.id);
		}
	});
	worker.on('error', (error) => {
		reportError('Email worker error', error);
	});
	return worker;
};
