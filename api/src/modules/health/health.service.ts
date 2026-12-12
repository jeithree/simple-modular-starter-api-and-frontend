import prisma from '../../prisma.ts';
import redisClient from '../../redisClient.ts';

let draining = false;

export const startDraining = () => {
	draining = true;
};

export const isReady = async () => {
	if (draining || !redisClient.isReady) {
		return false;
	}
	let timer: NodeJS.Timeout | undefined;
	try {
		const timeout = new Promise<false>((resolve) => {
			timer = setTimeout(() => {
				resolve(false);
			}, 2000);
		});
		const checks = Promise.all([
			prisma.user.findFirst({select: {sessionVersion: true, verificationId: true, pendingEmail: true}}),
			redisClient.ping(),
		]);
		return Boolean(await Promise.race([checks, timeout])) && !draining;
	} catch {
		return false;
	} finally {
		clearTimeout(timer);
	}
};
