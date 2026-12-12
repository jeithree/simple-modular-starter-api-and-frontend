import app from './app.ts';
import {logger} from '../helpers/logger.ts';
import {init} from './init.ts';
import {registerShutdown} from './shutdown.ts';
import {startDraining} from '../modules/health/health.service.ts';
import {emailQueue, monitorEmailQueue} from '../queues/email.queue.ts';

await init();
await emailQueue.waitUntilReady();
const monitor = monitorEmailQueue();
const port = app.get('port');

const server = app.listen(port, () => {
	logger.info({port}, 'Server started');
	process.send?.('ready');
});

registerShutdown(async () => {
	startDraining();
	clearInterval(monitor);
	await new Promise<void>((resolve, reject) => {
		server.close((error) => {
			if (error) {
				reject(error);
			} else {
				resolve();
			}
		});
	});
	await emailQueue.close();
});
