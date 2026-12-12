import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

describe('SMTP configuration', () => {
	beforeEach(() => {
		vi.resetModules();
		vi.stubEnv('SMTP_HOST', 'smtp.example.test');
		vi.stubEnv('SMTP_PORT', '587');
		vi.stubEnv('SMTP_USER', 'user@example.test');
		vi.stubEnv('SMTP_PASS', 'test@password#%');
		vi.stubEnv('MAIL_FROM', 'sender@example.test');
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it.each([
		['SMTP_HOST', undefined],
		['SMTP_HOST', '   '],
		['SMTP_HOST', 'smtp://example.test'],
		['SMTP_PORT', undefined],
		['SMTP_PORT', '587abc'],
		['SMTP_PORT', '0'],
		['SMTP_PORT', '65536'],
		['SMTP_USER', undefined],
		['SMTP_USER', '   '],
		['SMTP_PASS', undefined],
		['SMTP_PASS', '   '],
		['MAIL_FROM', undefined],
		['MAIL_FROM', '   '],
		['MAIL_FROM', 'invalid'],
	])('rejects invalid %s at startup (case %#)', async (key, value) => {
		vi.stubEnv(key, value);
		await expect(import('./basics.ts')).rejects.toThrow(key);
	});

	it.each([
		{port: 587, secure: false},
		{port: 465, secure: true},
		{port: 2525, secure: false},
	])('configures transport for port $port', async ({port, secure}) => {
		vi.stubEnv('SMTP_PORT', String(port));
		const {SMTP_CONFIG, MAIL_FROM} = await import('./basics.ts');
		expect(SMTP_CONFIG).toEqual({
			host: 'smtp.example.test',
			port,
			secure,
			user: 'user@example.test',
			pass: 'test@password#%',
		});
		expect(MAIL_FROM).toBe('sender@example.test');
	});
});
