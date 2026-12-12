import {S3Client} from '@aws-sdk/client-s3';
import {AppError} from '../appError.ts';
import {getR2Config} from '../../configs/basics.ts';

const config = getR2Config();
let client: S3Client | undefined;

export const getR2Storage = () => {
	if (!config) {
		throw new AppError(503, 'R2_DISABLED', 'File storage is not configured.');
	}

	if (!client) {
		client = new S3Client({
			region: 'auto',
			endpoint: config.endpoint,
			forcePathStyle: true,
			credentials: config.credentials,
		});
	}

	return {client, bucket: config.bucket};
};
