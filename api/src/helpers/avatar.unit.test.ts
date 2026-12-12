import {describe, expect, it} from 'vitest';
import sharp from 'sharp';
import {resizeAvatar} from './avatar.ts';

describe('Profile photos', () => {
	it('converts an image to a square WebP', async () => {
		const image = await sharp({
			create: {width: 120, height: 90, channels: 3, background: 'white'},
		}).png().toBuffer();
		const result = await resizeAvatar(image.toString('base64'));
		expect(await sharp(result).metadata()).toMatchObject({
			width: 256, height: 256, format: 'webp',
		});
	});

	it('rejects invalid and oversized content', async () => {
		await expect(resizeAvatar('YWJj')).rejects.toThrow('Choose');
		await expect(resizeAvatar(Buffer.alloc(2097153).toString('base64'))).rejects.toThrow('Choose');
	});
});
