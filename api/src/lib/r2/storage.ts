import {
	PutObjectCommand,
	DeleteObjectCommand,
	GetObjectCommand,
	NoSuchKey,
} from '@aws-sdk/client-s3';
import {getR2Storage} from './client.ts';

export const uploadBufferToR2 = async (
	buffer: Buffer,
	key: string,
	contentType: string,
) => {
	const {client, bucket} = getR2Storage();
	await client.send(
		new PutObjectCommand({
			Bucket: bucket,
			Key: key,
			Body: buffer,
			ContentType: contentType,
		}),
	);

	return key;
};

export const deleteObjectFromR2 = async (key: string) => {
	const {client, bucket} = getR2Storage();
	await client.send(
		new DeleteObjectCommand({
			Bucket: bucket,
			Key: key,
		}),
	);
};

export const getBufferFromR2 = async (key: string) => {
	const {client, bucket} = getR2Storage();
	try {
		const {Body} = await client.send(
			new GetObjectCommand({Bucket: bucket, Key: key}),
		);
		if (!Body) {
			throw new Error('R2 returned an empty response');
		}
		return Buffer.from(await Body.transformToByteArray());
	} catch (error) {
		if (error instanceof NoSuchKey) {
			return null;
		}
		throw error;
	}
};
