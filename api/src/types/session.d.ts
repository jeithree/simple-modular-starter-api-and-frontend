import 'express-session';

declare module 'express-session' {
	interface SessionData {
		userId?: string;
		sessionVersion?: number;
		username?: string;
		email?: string;
		role?: string;
		createdAt?: string;
		device?: string;
	}
}
