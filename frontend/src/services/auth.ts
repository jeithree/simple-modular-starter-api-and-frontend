import {apiFetch} from '@/lib/fetcher';
import type {LoginData, RegisterData} from '@/types/auth';
import type {UserResponse} from '@/types/user';
import type {SessionResponse} from '@/types/session';

export async function register(data: RegisterData) {
	return apiFetch<{user: UserResponse; resendRequired?: boolean}>('/api/v1/auth/register', {
		method: 'POST',
		body: JSON.stringify(data),
	});
}

export async function verifyEmail(token: string) {
	return apiFetch('/api/v1/auth/verify-email', {
		method: 'POST',
		body: JSON.stringify({token}),
	});
}

export async function resendVerification(email: string) {
	return apiFetch('/api/v1/auth/resend-verification', {
		method: 'POST',
		body: JSON.stringify({email}),
	});
}

export async function login(data: LoginData) {
	return apiFetch<UserResponse>('/api/v1/auth/login', {
		method: 'POST',
		body: JSON.stringify(data),
	});
}

export async function logout() {
	return apiFetch('/api/v1/auth/logout', {
		method: 'POST',
	});
}

export async function getSession() {
	return apiFetch<SessionResponse>('/api/v1/auth/session');
}

export async function forgotPassword(email: string) {
	return apiFetch('/api/v1/auth/forgot-password', {
		method: 'POST',
		body: JSON.stringify({email}),
	});
}

export async function resetPassword(token: string, password: string) {
	return apiFetch('/api/v1/auth/reset-password', {
		method: 'POST',
		body: JSON.stringify({token, password}),
	});
}
