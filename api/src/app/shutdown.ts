import {logger} from '../helpers/logger.ts';
import {reportError} from '../helpers/monitor.ts';
import prisma from '../prisma.ts';
import redisClient from '../redisClient.ts';

export const registerShutdown = (drain: () => Promise<void>) => {
	let stopping = false;

	const shutdown = async () => {
		if (stopping) {
			return;
		}
		stopping = true;
		logger.info('Draining pending work');
		const deadline = setTimeout(() => {
			logger.error('Shutdown timed out');
			process.exit(1);
		}, 30000);
		deadline.unref();

		try {
			await drain();
			await prisma.$disconnect();
			if (redisClient.isOpen) {
				await redisClient.close();
			}
			logger.info('Shutdown complete');
		} catch (error) {
			await reportError('Shutdown failed', error);
			process.exitCode = 1;
		}
	};

	process.on('SIGTERM', shutdown);
	process.on('SIGINT', shutdown);
};
