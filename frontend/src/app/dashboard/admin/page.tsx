'use client';

import {useState} from 'react';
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
	const {session, isLoading: sessionLoading} = useSession();
	const isAdmin = session?.user?.role === 'ADMIN';

	const [filters, setFilters] = useState<UserFilters>({
		q: '',
		page: 1,
		status: 'all',
		sort: 'newest',
	});
	const [editUser, setEditUser] = useState<AdminUser | null>(null);
	const [editOpen, setEditOpen] = useState(false);
	const [actionUser, setActionUser] = useState<AdminUser | null>(null);
	const [actionType, setActionType] = useState<'deactivate' | 'reactivate'>(
		'deactivate',
	);
	const [actionOpen, setActionOpen] = useState(false);

	const {data, error, isLoading, mutate} = useSWR(
		isAdmin ? ['admin-users', session.user?.id, filters] : null,
		() => {
			return listUsers(filters);
		},
	);

	const changeFilters = (values: Partial<UserFilters>) => {
		setFilters((current) => {
			return {...current, page: 1, ...values};
		});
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
						<Link href="/dashboard">
							<Button variant="outline">Go back to dashboard</Button>
						</Link>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
			<div>
				<p className="text-sm text-muted-foreground">Admin Tools</p>
				<h1 className="text-2xl font-bold">Admin Panel</h1>
			</div>

			{/* Search users */}
			<div className="space-y-4 scroll-mt-32 md:scroll-mt-20" id="search-users">
				<h2 className="text-lg font-semibold">Users</h2>
				<div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
					<UserSearchBar
						onSearch={(q) => {
							return changeFilters({q});
						}}
						isLoading={isLoading}
					/>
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
							<SelectItem value="username">Username A-Z</SelectItem>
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
						<UsersTable
							users={data.users}
							onEdit={handleEdit}
							onDeactivate={handleDeactivate}
							onReactivate={handleReactivate}
						/>
						<Pagination aria-label="User pages">
							<PaginationContent className="flex-wrap justify-center gap-3">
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
									Page {data.page} of {data.pages} ({data.total} users)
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
