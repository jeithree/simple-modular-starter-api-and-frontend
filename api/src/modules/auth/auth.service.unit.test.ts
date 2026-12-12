import {beforeEach, describe, expect, it, vi} from 'vitest';
import {requestPasswordReset, resetPassword, recoveryTarget} from './auth.service.ts';

const mocks = vi.hoisted(() => {
	return {
		findUnique: vi.fn(),
		updateMany: vi.fn(),
		set: vi.fn(),
		getDel: vi.fn(),
		del: vi.fn(),
		sendMail: vi.fn(),
		killAllUserSessions: vi.fn(),
	};
});

vi.mock('../../prisma.ts', () => {
	return {default: {user: mocks}};
});
vi.mock('../../redisClient.ts', () => {
	return {default: mocks};
});
vi.mock('../../helpers/mail.ts', () => {
	return mocks;
});
vi.mock('../user/user.service.ts', () => {
	return mocks;
});

describe('Password recovery', () => {
	const user = {
		id: 'u1',
		email: 'user@example.org',
		isActive: true,
		updatedAt: new Date(),
	};
	const password = 'NewPassword1!';
	const target = {userId: user.id, updatedAt: user.updatedAt.getTime()};

	beforeEach(() => {
		vi.resetAllMocks();
		mocks.findUnique.mockResolvedValue(user);
	});

	it('limits link lifetime to 15 minutes and keeps the raw token out of Redis', async () => {
		await requestPasswordReset(target, 'job-id');
		const [key, record, options] = mocks.set.mock.calls[0];
		const [recipient, , message] = mocks.sendMail.mock.calls[0];
		const token = new URL(message.match(/https?:\/\/\S+/)[0]).hash.slice(1);

		expect(recipient).toBe(user.email);
		expect(token).toHaveLength(64);
		expect(key).not.toContain(token);
		expect(record).not.toContain(token);
		expect(options.EX).toBe(15 * 60);
	});

	it('leaves accounts and sessions untouched for expired or unknown links', async () => {
		mocks.getDel.mockResolvedValue(null);
		await expect(resetPassword({token: 'a'.repeat(64), password})).rejects.toMatchObject({
			statusCode: 400,
		});
		expect(mocks.updateMany).not.toHaveBeenCalled();
		expect(mocks.killAllUserSessions).not.toHaveBeenCalled();
	});

	it('rejects links after account changes', async () => {
		mocks.getDel.mockResolvedValue(JSON.stringify(user));
		mocks.updateMany.mockResolvedValue({count: 0});
		await expect(resetPassword({token: 'a'.repeat(64), password})).rejects.toThrow(
			'invalid',
		);
		expect(mocks.killAllUserSessions).not.toHaveBeenCalled();
	});

	it('skips unknown and inactive accounts', async () => {
		mocks.findUnique
			.mockResolvedValueOnce(null)
			.mockResolvedValueOnce({...user, isActive: false});
		await requestPasswordReset(await recoveryTarget(user.email), 'a');
		await requestPasswordReset(await recoveryTarget(user.email), 'b');
		expect(mocks.set).not.toHaveBeenCalled();
		expect(mocks.sendMail).not.toHaveBeenCalled();
	});

	it('skips queued jobs after the account changes', async () => {
		await requestPasswordReset({...target, updatedAt: 0}, 'old-job');
		expect(mocks.sendMail).not.toHaveBeenCalled();
	});

	it('invalidates the link if delivery fails', async () => {
		mocks.sendMail.mockRejectedValue(new Error('SMTP error'));
		await expect(requestPasswordReset(target, 'job-id')).rejects.toThrow('SMTP error');
		expect(mocks.del).toHaveBeenCalledWith(mocks.set.mock.calls[0][0]);
	});
});
