import {afterEach, expect, it, vi} from 'vitest';
import request from 'supertest';
import sharp from 'sharp';
import app from '../../src/app/app.ts';
import {
	clearRedisSessions,
	clearUserTable,
	createDBTestUser,
	loginWithAgent,
} from './testHelpers.ts';

const objects = vi.hoisted(() => {
	return new Map<string, Buffer>();
});

vi.mock('../../src/lib/r2/storage.ts', () => {
	return {
		uploadBufferToR2: async (photo: Buffer, key: string) => {
			objects.set(key, photo);
			return key;
		},
		getBufferFromR2: async (key: string) => {
			return objects.get(key) ?? null;
		},
	};
});

afterEach(async () => {
	objects.clear();
	await clearRedisSessions();
	await clearUserTable();
});

it('keeps profile photos private and replaces the previous image', async () => {
	const path = '/api/v1/users/me/avatar';
	const owner = request.agent(app);
	const other = request.agent(app);
	const user = await createDBTestUser();
	const second = await createDBTestUser();
	await owner.get(path).expect(401);
	await owner.put(path).send({image: 'YWJj'}).expect(401);
	await loginWithAgent(owner, user.email, user.password);
	await loginWithAgent(other, second.email, second.password);

	await owner.put(path).send({image: 'YWJj'}).expect(400);
	expect(objects.size).toBe(0);
	for (const color of ['white', 'black']) {
		const input = await sharp({
			create: {width: 32, height: 32, channels: 3, background: color},
		})
			.png()
			.toBuffer();
		const upload = await owner
			.put(path)
			.send({image: input.toString('base64')})
			.expect(200);
		const profile = await owner.get('/api/v1/users/me').expect(200);
		expect(profile.body.data.avatar).toBe(upload.body.data.avatar);
		const url = new URL(profile.body.data.avatar);
		expect(url.pathname).toBe(path);
		const response = await owner.get(url.pathname + url.search).expect(200);
		expect(response.type).toBe('image/webp');
		expect(response.headers['cache-control']).toContain('private');
		const pixel = await sharp(response.body).resize(1, 1).raw().toBuffer();
		expect(pixel[0]).toBeCloseTo(color === 'white' ? 255 : 0, -1);
		await other.get(path).expect(404);
	}
	expect(objects.size).toBe(1);
});
