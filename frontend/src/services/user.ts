import {apiFetch} from '@/lib/fetcher';
import type {UserResponse, UpdateProfileData, ChangePasswordData, ChangeEmailData, DeviceSession} from '@/types/user';

export async function getProfile() {
	const res = await apiFetch<UserResponse>('/api/v1/users/me');
	return res.data!;
}

export async function updateProfile(data: UpdateProfileData) {
	return apiFetch<UserResponse>('/api/v1/users/me', {
		method: 'PATCH',
		body: JSON.stringify(data),
	});
}

export async function changePassword(data: ChangePasswordData) {
	return apiFetch('/api/v1/users/me/password', {
		method: 'PATCH',
		body: JSON.stringify(data),
	});
}

export async function changeEmail(data: ChangeEmailData) {
	return apiFetch('/api/v1/users/me/email', {
		method: 'PATCH',
		body: JSON.stringify(data),
	});
}

export async function revokeSession(id: string) {
	return apiFetch('/api/v1/users/me/sessions/' + id, {method: 'DELETE'});
}

export async function getSessions() {
	const res = await apiFetch<{count: number; sessions: DeviceSession[]}>('/api/v1/users/me/sessions');
	return res.data!;
}

export async function killAllSessions() {
	return apiFetch('/api/v1/users/me/sessions', {method: 'DELETE'});
}

export async function uploadAvatar(file: File) {
	if (file.size > 2 * 1024 * 1024) {
		throw new Error('Choose an image up to 2 MB.');
	}

	const image = await new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			return resolve(String(reader.result).split(',')[1]);
		};
		reader.onerror = () => {
			return reject(new Error('Unable to read this image.'));
		};
		reader.readAsDataURL(file);
	});

	return apiFetch<{avatar: string}>('/api/v1/users/me/avatar', {
		method: 'PUT',
		body: JSON.stringify({image}),
	});
}
