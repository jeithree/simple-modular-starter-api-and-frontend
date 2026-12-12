'use client';

import {Suspense, useState} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import useSWR from 'swr';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {useSession} from '@/hooks/useSession';
import {UserSearchBar} from '@/components/admin/UserSearchBar';
import {UsersTable} from '@/components/admin/UsersTable';
import {EditUserDialog} from '@/components/admin/EditUserDialog';
import {DeactivateUserDialog} from '@/components/admin/DeactivateUserDialog';
import {
	Pagination,
	PaginationContent,
	PaginationItem,
} from '@/components/ui/pagination';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import {Alert, AlertDescription} from '@/components/ui/alert';
import type {UserFilters} from '@/types/admin';
import {listUsers} from '@/services/admin';
import type {AdminUser} from '@/types/admin';

export default function AdminPage() {
	return (
		<Suspense fallback={<p role="status">Loading users...</p>}>
			<AdminUsers />
		</Suspense>
	);
}

function AdminUsers() {
	const {session, isLoading: sessionLoading} = useSession();
	const isAdmin = session?.user?.role === 'ADMIN';

	const params = useSearchParams();
	const status = params.get('status');
	const sort = params.get('sort');
	const page = Number(params.get('page'));
	const filters: UserFilters = {
		q: (params.get('q') || '').trim().slice(0, 100),
		status: status === 'active' || status === 'inactive' ? status : 'all',
		sort: sort === 'oldest' || sort === 'username' ? sort : 'newest',
		page: Number.isInteger(page) && page > 0 && page <= 1000000 ? page : 1,
	};
	const [editUser, setEditUser] = useState<AdminUser | null>(null);
	const [editOpen, setEditOpen] = useState(false);
	const [actionUser, setActionUser] = useState<AdminUser | null>(null);
	const [actionType, setActionType] = useState<'deactivate' | 'reactivate'>(
		'deactivate',
	);
	const [actionOpen, setActionOpen] = useState(false);

	const {data, error, mutate} = useSWR(
		isAdmin ? ['admin-users', session.user?.id, filters] : null,
		() => {
			return listUsers(filters);
		},
	);

	const changeFilters = (values: Partial<UserFilters>) => {
		const next = {...filters, page: 1, ...values};
		const url = new URL(window.location.href);
		url.search = '';
		if (next.q) {
			url.searchParams.set('q', next.q);
		}
		if (next.status !== 'all') {
			url.searchParams.set('status', next.status);
		}
		if (next.sort !== 'newest') {
			url.searchParams.set('sort', next.sort);
		}
		if (next.page > 1) {
			url.searchParams.set('page', String(next.page));
		}
		if (values.q !== undefined) {
			window.history.replaceState(null, '', url);
		} else {
			window.history.pushState(null, '', url);
		}
	};

	const handleEdit = (user: AdminUser) => {
		setEditUser(user);
		setEditOpen(true);
	};

	const handleDeactivate = (user: AdminUser) => {
		setActionUser(user);
		setActionType('deactivate');
		setActionOpen(true);
	};

	const handleReactivate = (user: AdminUser) => {
		setActionUser(user);
		setActionType('reactivate');
		setActionOpen(true);
	};

	if (sessionLoading) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<p>Loading...</p>
			</div>
		);
	}

	if (!isAdmin) {
		return (
			<div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
				<Card>
					<CardHeader>
						<CardTitle>Access Denied</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<p className="text-muted-foreground">
							You do not have permission to access this page.
						</p>
						<Button variant="outline" asChild>
							<Link href="/dashboard">Go back to dashboard</Link>
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
			<div>
				<h1 className="text-2xl font-semibold tracking-tight">Users</h1>
				<p className="mt-1 text-sm text-muted-foreground">Manage user details and account access.</p>
			</div>

			{/* Search users */}
			<div className="space-y-4 scroll-mt-32 md:scroll-mt-20" id="search-users">
				<div className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_auto_auto] md:gap-3">
					<div className="col-span-2 md:col-span-1">
						<UserSearchBar
							query={filters.q}
							onSearch={(q) => {
								return changeFilters({q});
							}}
						/>
					</div>
					<Select
						value={filters.status}
						onValueChange={(status: UserFilters['status']) => {
							return changeFilters({status});
						}}>
						<SelectTrigger aria-label="Account status" className="w-full md:w-40">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All statuses</SelectItem>
							<SelectItem value="active">Active</SelectItem>
							<SelectItem value="inactive">Inactive</SelectItem>
						</SelectContent>
					</Select>
					<Select
						value={filters.sort}
						onValueChange={(sort: UserFilters['sort']) => {
							return changeFilters({sort});
						}}>
						<SelectTrigger aria-label="Sort users" className="w-full md:w-40">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="newest">Newest first</SelectItem>
							<SelectItem value="oldest">Oldest first</SelectItem>
							<SelectItem value="username">Username A–Z</SelectItem>
						</SelectContent>
					</Select>
				</div>

				{error ? (
					<Alert variant="destructive">
						<AlertDescription>
							Could not load users.
							<Button
								variant="outline"
								onClick={() => {
									return mutate();
								}}>
								Retry
							</Button>
						</AlertDescription>
					</Alert>
				) : !data ? (
					<p
						role="status"
						className="py-4 text-center text-sm text-muted-foreground">
						Loading users...
					</p>
				) : (
					<>
						<p role="status" className="text-sm text-muted-foreground">
							{data.total} {data.total === 1 ? 'user' : 'users'}
						</p>
						<UsersTable
							users={data.users}
							onEdit={handleEdit}
							onDeactivate={handleDeactivate}
							onReactivate={handleReactivate}
						/>
						{data.pages > 1 && (
							<Pagination aria-label="User pages">
								<PaginationContent className="flex-wrap justify-center gap-2">
									<PaginationItem>
										<Button
											variant="outline"
											size="sm"
											disabled={data.page <= 1}
											onClick={() => {
												return changeFilters({page: data.page - 1});
											}}>
											Previous
										</Button>
									</PaginationItem>
									<PaginationItem
										className="text-sm text-muted-foreground"
										aria-live="polite">
										{data.page} / {data.pages}
									</PaginationItem>
									<PaginationItem>
										<Button
											variant="outline"
											size="sm"
											disabled={data.page >= data.pages}
											onClick={() => {
												return changeFilters({page: data.page + 1});
											}}>
											Next
										</Button>
									</PaginationItem>
								</PaginationContent>
							</Pagination>
						)}
					</>
				)}
			</div>

			<EditUserDialog
				user={editUser}
				open={editOpen}
				onOpenChange={setEditOpen}
				onSuccess={() => {
					return mutate();
				}}
			/>

			<DeactivateUserDialog
				user={actionUser}
				action={actionType}
				open={actionOpen}
				onOpenChange={setActionOpen}
				onSuccess={() => {
					return mutate();
				}}
			/>
		</div>
	);
}
