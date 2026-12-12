import {createEmailWorker} from '../workers/email.worker.ts';
import {registerShutdown} from './shutdown.ts';
import {logger} from '../helpers/logger.ts';

const worker = createEmailWorker();
registerShutdown(async () => {
	await worker.close();
});

await worker.waitUntilReady();
logger.info('Email worker ready');
process.send?.('ready');
