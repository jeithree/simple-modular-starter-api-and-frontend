import {z} from 'zod';

const required = z.string().trim().min(1);
const port = z.string().regex(/^\d+$/).pipe(z.coerce.number<string>().int().min(1).max(65535));
const host = required.pipe(z.union([z.hostname(), z.ipv4(), z.ipv6()]));
const origin = z.url({protocol: /^https?$/}).refine((value) => {
	return value === URL.parse(value)?.origin;
});

const schema = z.object({
	NODE_ENV: z.enum(['development', 'test', 'production']),
	PORT: port,
	SITE_URL: origin,
	TIME_ZONE: required.refine((zone) => {
		try {
			new Intl.DateTimeFormat('en', {timeZone: zone});
			return true;
		} catch {
			return false;
		}
	}),
	ADMIN_USERNAME: required,
	ADMIN_EMAIL: z.email(),
	ADMIN_PASSWORD: z.string().min(8).refine((value) => {
		return Buffer.byteLength(value) <= 72;
	}),
	SESSION_SECRET: required,
	SESSION_KEY_PREFIX: required,
	USER_SESSION_SET_PREFIX: required,
	DATABASE_URL: z.url({protocol: /^mysql$/}),
	REDIS_HOST: host,
	REDIS_PORT: port,
	REDIS_DB: z.string().regex(/^\d+$/).default('0').transform(Number),
	REDIS_PASSWORD: z.string().optional(),
	SMTP_HOST: host,
	SMTP_PORT: port,
	SMTP_USER: required,
	SMTP_PASS: z.string().regex(/\S/),
	MAIL_FROM: z.email(),
	TRUST_PROXY_HOPS: z.string().regex(/^\d+$/).default('1').transform(Number),
	ALERT_WEBHOOK_URL: z.url({protocol: /^https$/}).optional(),
}).superRefine((env, ctx) => {
	if (env.NODE_ENV !== 'production') {
		return;
	}
	const checks = {
		SITE_URL: env.SITE_URL.startsWith('https://'),
		SESSION_SECRET: env.SESSION_SECRET.length >= 32,
		REDIS_PASSWORD: Boolean(env.REDIS_PASSWORD?.trim()),
		SMTP_HOST: env.SMTP_HOST.toLowerCase() !== 'smtp.ethereal.email',
	};
	for (const [key, ok] of Object.entries(checks)) {
		if (!ok) {
			ctx.addIssue({code: 'custom', path: [key], message: 'Invalid production setting'});
		}
	}
});

const result = schema.safeParse(process.env);
if (!result.success) {
	const fields = result.error.issues.map((issue) => {
		return issue.path[0];
	});
	throw new Error(`Missing or invalid environment variables: ${fields.join(', ')}`);
}

const env = result.data;
export const {
	PORT, SITE_URL, TIME_ZONE, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD,
	SESSION_SECRET, SESSION_KEY_PREFIX, USER_SESSION_SET_PREFIX, DATABASE_URL,
	REDIS_HOST, REDIS_PORT, REDIS_DB, MAIL_FROM, TRUST_PROXY_HOPS, ALERT_WEBHOOK_URL,
} = env;

export const IS_DEV_MODE = env.NODE_ENV === 'development';
export const IS_TEST_MODE = env.NODE_ENV === 'test';
export const REDIS_PASSWORD = env.NODE_ENV === 'production' ? env.REDIS_PASSWORD : undefined;
export const REDIS_URL = `redis://${REDIS_HOST.includes(':') ? '[' + REDIS_HOST + ']' : REDIS_HOST}:${REDIS_PORT}/${REDIS_DB}`;

export const SMTP_CONFIG = {
	host: env.SMTP_HOST,
	port: env.SMTP_PORT,
	secure: env.SMTP_PORT === 465,
	user: env.SMTP_USER,
	pass: env.SMTP_PASS,
};

const r2 = z.object({
	R2_ENDPOINT: z.url({protocol: /^https$/}),
	R2_BUCKET_NAME: required,
	R2_ACCESS_KEY_ID: required,
	R2_SECRET_ACCESS_KEY: required,
}).safeParse(process.env);

if (!r2.success && Object.keys(process.env).some((key) => {
	return key.startsWith('R2_') && Boolean(process.env[key]);
})) {
	throw new Error('Invalid or incomplete R2 configuration');
}

export const getR2Config = () => {
	if (!r2.success) {
		return null;
	}
	return {
		endpoint: r2.data.R2_ENDPOINT,
		bucket: r2.data.R2_BUCKET_NAME,
		credentials: {
			accessKeyId: r2.data.R2_ACCESS_KEY_ID,
			secretAccessKey: r2.data.R2_SECRET_ACCESS_KEY,
		},
	};
};
