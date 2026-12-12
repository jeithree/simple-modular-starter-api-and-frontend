import {ALERT_WEBHOOK_URL} from '../configs/basics.ts';
import {logger} from './logger.ts';

let nextAlert = 0;

export const reportError = async (event: string, error?: unknown, jobId?: string) => {
	const code = error instanceof Error && 'code' in error ? String(error.code) : undefined;
	logger.error({code, jobId}, event);
	if (!ALERT_WEBHOOK_URL || Date.now() < nextAlert) {
		return;
	}

	nextAlert = Date.now() + 60000;
	try {
		const response = await fetch(ALERT_WEBHOOK_URL, {
			method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: JSON.stringify({event, code, jobId, time: new Date()}),
			signal: AbortSignal.timeout(3000),
			redirect: 'error',
		});
		if (!response.ok) {
			logger.warn({status: response.status}, 'Alert webhook failed');
		}
	} catch {
		logger.warn('Alert webhook unavailable');
	}
};
