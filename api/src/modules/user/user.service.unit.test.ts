import {describe, it, vi, expect} from 'vitest';
import {getUserSessions} from './user.service.ts';
import redisClient from '../../redisClient.ts';

vi.mock('../../redisClient.ts', () => {
	return {default: {sMembers: vi.fn(), mGet: vi.fn(), sRem: vi.fn()}};
});

describe('User sessions', () => {
	it('shows only live sessions for the account and hides Redis identifiers', async () => {
		vi.mocked(redisClient.sMembers).mockResolvedValueOnce(['first', 'second', 'expired', 'foreign', 'stale']);
		const session = {userId: '1', sessionVersion: 2, createdAt: new Date().toISOString()};
		vi.mocked(redisClient.mGet).mockResolvedValueOnce([
			JSON.stringify(session),
			JSON.stringify({...session, device: 'Chrome on Windows'}),
			null,
			JSON.stringify({...session, userId: '2'}),
			JSON.stringify({...session, sessionVersion: 1}),
		]);
		const devices = await getUserSessions('1', 'second', 2);
		expect(devices).toHaveLength(2);
		expect(devices[0]).toMatchObject({current: true, device: 'Chrome on Windows'});
		expect(devices[1]).toMatchObject({current: false, device: 'Unknown device'});
		expect(devices[0].id).not.toBe('second');
		expect(devices[0].id).not.toBe(devices[1].id);
	});

	it('returns an empty list when no sessions exist', async () => {
		vi.mocked(redisClient.sMembers).mockResolvedValueOnce([]);
		expect(await getUserSessions('1', 'missing', 0)).toEqual([]);
	});

	it('does not misreport an unavailable store as zero active devices', async () => {
		vi.mocked(redisClient.sMembers).mockRejectedValueOnce(new Error('Redis unavailable'));
		await expect(getUserSessions('1', 'id', 0)).rejects.toThrow('Redis unavailable');
	});
});
