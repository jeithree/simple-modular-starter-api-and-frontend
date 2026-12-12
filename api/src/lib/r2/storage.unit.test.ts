import {describe, expect, it, vi} from 'vitest';
import {GetObjectCommand, NoSuchKey, PutObjectCommand} from '@aws-sdk/client-s3';
import {getBufferFromR2, uploadBufferToR2} from './storage.ts';
import {avatarKey} from '../../helpers/avatar.ts';

const send = vi.hoisted(() => {
	return vi.fn();
});

vi.mock('./client.ts', () => {
	return {
		getR2Storage: () => {
			return {client: {send}, bucket: 'photos'};
		},
	};
});

describe('R2 profile photos', () => {
	it('uploads and reads the same private object per user', async () => {
		const key = avatarKey('user-a');
		expect(key).toMatch(/^avatars\/[a-f0-9]{64}\.webp$/);
		expect(key).not.toEqual(avatarKey('user-b'));
		const photo = Buffer.from('photo');
		send.mockResolvedValueOnce({}).mockResolvedValueOnce({
			Body: {
				transformToByteArray: async () => {
					return new Uint8Array(photo);
				},
			},
		});

		await uploadBufferToR2(photo, key, 'image/webp');
		expect(await getBufferFromR2(avatarKey('user-a'))).toEqual(photo);

		const put = send.mock.calls[0][0];
		const get = send.mock.calls[1][0];
		expect(put).toBeInstanceOf(PutObjectCommand);
		expect(put.input).toEqual({
			Bucket: 'photos',
			Key: key,
			Body: photo,
			ContentType: 'image/webp',
		});
		expect(get).toBeInstanceOf(GetObjectCommand);
		expect(get.input).toEqual({Bucket: 'photos', Key: key});
	});

	it('distinguishes missing photos from storage failures', async () => {
		send.mockRejectedValueOnce(new NoSuchKey({message: 'Missing', $metadata: {}}));
		expect(await getBufferFromR2('missing')).toBeNull();
		send.mockRejectedValueOnce(new Error('Unavailable'));
		await expect(getBufferFromR2('missing')).rejects.toThrow('Unavailable');
	});
});
