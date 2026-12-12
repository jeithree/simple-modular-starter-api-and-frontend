import type {Request, Response} from 'express';
import {successResponse, errorResponse} from '../../lib/apiResponse.ts';
import {isReady} from './health.service.ts';

export const healthCheck = (_req: Request, res: Response) => {
	return res.json(successResponse('API is healthy'));
};

export const ready = async (_req: Request, res: Response) => {
	res.set('Cache-Control', 'no-store');
	if (!(await isReady())) {
		return res.status(503).json(errorResponse('NOT_READY', 'API is not ready'));
	}
	return res.json(successResponse('API is ready'));
};
