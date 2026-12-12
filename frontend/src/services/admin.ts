import {apiFetch} from '@/lib/fetcher';
import type {AdminUser, UpdateUserInput, UserFilters, UserPage} from '@/types/admin';

export async function listUsers({page, ...filters}: UserFilters) {
	const params = new URLSearchParams({...filters, page: String(page)});
	const res = await apiFetch<UserPage>(`/api/v1/admin/users/list?${params}`);
	return res.data!;
}

export async function updateUser(id: string, data: UpdateUserInput) {
	const res = await apiFetch<AdminUser>(`/api/v1/admin/users/${id}`, {
		method: 'PATCH',
		body: JSON.stringify(data),
	});
	return res.data;
}

export async function deactivateUser(id: string) {
	const res = await apiFetch<AdminUser>(
		`/api/v1/admin/users/${id}/deactivate`,
		{
			method: 'PATCH',
		},
	);
	return res.data;
}

export async function reactivateUser(id: string) {
	const res = await apiFetch<AdminUser>(
		`/api/v1/admin/users/${id}/reactivate`,
		{
			method: 'PATCH',
		},
	);
	return res.data;
}
