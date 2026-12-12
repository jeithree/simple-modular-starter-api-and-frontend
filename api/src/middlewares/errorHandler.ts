import type {Request, Response, NextFunction} from 'express';
import {AppError} from '../lib/appError.ts';
import {errorResponse} from '../lib/apiResponse.ts';
import {reportError} from '../helpers/monitor.ts';

export const errorHandler = async (
	err: Error | AppError,
	_req: Request,
	res: Response,
	_next: NextFunction,
) => {
	if (err instanceof AppError) {
		return res
			.status(err.statusCode)
			.json(errorResponse(err.errorCode, err.message));
	}

	if ('type' in err && err.type === 'entity.too.large') {
		return res.status(413).json(errorResponse('BODY_TOO_LARGE', 'Request too large'));
	}

	if ('type' in err && err.type === 'entity.parse.failed') {
		return res.status(400).json(errorResponse('INVALID_JSON', 'Invalid JSON'));
	}

	reportError('Unhandled API error', err);
	return res
		.status(500)
		.json(
			errorResponse('INTERNAL_SERVER_ERROR', 'An unexpected error occurred'),
		);
};
