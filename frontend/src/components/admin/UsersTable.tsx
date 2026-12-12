'use client';

import {Copy, MoreHorizontal, Pencil, UserCheck, UserX} from 'lucide-react';
import {toast} from 'sonner';
import {Badge} from '@/components/ui/badge';
import {Button} from '@/components/ui/button';
import {Card, CardContent} from '@/components/ui/card';
import {
	DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
	Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import type {AdminUser} from '@/types/admin';

interface UsersTableProps {
	users: AdminUser[];
	onEdit: (user: AdminUser) => void;
	onDeactivate: (user: AdminUser) => void;
	onReactivate: (user: AdminUser) => void;
}

export function UsersTable({users, onEdit, onDeactivate, onReactivate}: UsersTableProps) {
	const copyId = async (id: string) => {
		try {
			await navigator.clipboard.writeText(id);
			toast.success('User ID copied.');
		} catch {
			toast.error('Couldn’t copy the user ID.');
		}
	};

	const actions = (user: AdminUser) => {
		return (
			<DropdownMenu modal={false}>
				<DropdownMenuTrigger asChild>
					<Button variant="ghost" size="icon" aria-label={`Actions for ${user.username}`}>
						<MoreHorizontal />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-44">
					<DropdownMenuItem onSelect={() => {
						onEdit(user);
					}}>
						<Pencil />Edit user
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => {
						return copyId(user.id);
					}}>
						<Copy />Copy user ID
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					{user.isActive ? (
						<DropdownMenuItem variant="destructive" onSelect={() => {
							onDeactivate(user);
						}}>
							<UserX />Deactivate
						</DropdownMenuItem>
					) : (
						<DropdownMenuItem onSelect={() => {
							onReactivate(user);
						}}>
							<UserCheck />Reactivate
						</DropdownMenuItem>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
		);
	};

	const status = (user: AdminUser) => {
		return (
			<Badge variant={user.isActive ? 'default' : 'secondary'}>
				{user.isActive ? 'Active' : 'Inactive'}
			</Badge>
		);
	};

	if (!users.length) {
		return (
			<p className="rounded-lg border py-10 text-center text-sm text-muted-foreground">
				No users found. Try a different search or status.
			</p>
		);
	}

	return (
		<>
			<div className="space-y-3 md:hidden">
				{users.map((user) => {
					return (
						<Card key={user.id} className="py-4">
							<CardContent className="flex items-start justify-between gap-2 px-4">
								<div className="min-w-0 space-y-1 text-sm wrap-anywhere">
									<p className="font-medium">{user.name || user.username}</p>
									{user.name && <p className="text-muted-foreground">@{user.username}</p>}
									<p className="text-muted-foreground">{user.email}</p>
									<div className="pt-2">{status(user)}</div>
								</div>
								{actions(user)}
							</CardContent>
						</Card>
					);
				})}
			</div>
			<div className="hidden overflow-hidden rounded-lg border md:block">
				<Table>
					<TableHeader className="bg-muted/50">
						<TableRow>
							<TableHead className="pl-4">User</TableHead>
							<TableHead>Username</TableHead>
							<TableHead>Status</TableHead>
							<TableHead className="pr-4 text-right">Actions</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{users.map((user) => {
							return (
								<TableRow key={user.id}>
									<TableCell className="max-w-xs py-3 pl-4 whitespace-normal wrap-anywhere">
										<p className="font-medium">{user.name || user.username}</p>
										<p className="text-muted-foreground">{user.email}</p>
									</TableCell>
									<TableCell>@{user.username}</TableCell>
									<TableCell>{status(user)}</TableCell>
									<TableCell className="pr-4 text-right">{actions(user)}</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			</div>
		</>
	);
}
