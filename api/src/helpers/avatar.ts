import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {BadRequestError} from '../lib/appError.ts';

export const avatarKey = (userId: string) => {
	const hash = createHash('sha256').update(userId).digest('hex');
	return `avatars/${hash}.webp`;
};

export const resizeAvatar = async (image: string) => {
	const input = Buffer.from(image, 'base64');
	const invalid = new BadRequestError(
		'Choose a JPEG, PNG or WebP image up to 2 MB.',
	);

	if (input.length > 2 * 1024 * 1024) {
		throw invalid;
	}

	try {
		const photo = sharp(input, {limitInputPixels: 16000000});
		const {format, pages} = await photo.metadata();
		if (!['jpeg', 'png', 'webp'].includes(format) || (pages && pages > 1)) {
			throw invalid;
		}

		return await photo.rotate().resize(256, 256).webp().toBuffer();
	} catch {
		throw invalid;
	}
};
