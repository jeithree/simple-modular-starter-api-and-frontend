'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {useUserSessions} from '@/hooks/useUserSessions';
import {useSession} from '@/hooks/useSession';
import {toast} from 'sonner';
import {MonitorSmartphone} from 'lucide-react';
import {
	AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
	AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
	AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {Badge} from '@/components/ui/badge';
import {Button} from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import {killAllSessions, revokeSession} from '@/services/user';
import type {ApiError} from '@/types/api';

export function UserSessionsCard() {
	const router = useRouter();
	const [isKilling, setIsKilling] = useState(false);

	const [revoking, setRevoking] = useState('');
	const {mutate: clearSession} = useSession();
	const {data, mutate, error, isLoading} = useUserSessions();

	const handleRevoke = async (id: string) => {
		setRevoking(id);
		try {
			await revokeSession(id);
			toast.success('Device signed out.');
		} catch (error) {
			toast.error((error as ApiError).message);
		} finally {
			await mutate();
			setRevoking('');
		}
	};

	const handleKillAll = async () => {
		setIsKilling(true);
		try {
			await killAllSessions();
			await mutate(undefined, false);
			await clearSession(undefined, false);
			toast.success('All sessions have been logged out');
			router.replace('/login');
		} catch (err) {
			toast.error((err as ApiError).message || 'Error logging out sessions');
			setIsKilling(false);
		}
	};

	return (
		<Card>
			<CardHeader>
				<div className="flex items-start justify-between gap-4">
					<div className="space-y-1">
						<CardTitle>Manage sessions</CardTitle>
						<CardDescription>
							Devices where your account has an active session.
						</CardDescription>
					</div>
					<div className="flex items-center gap-2 shrink-0">
						<MonitorSmartphone className="size-4 text-muted-foreground" />
						<span className="text-2xl font-bold">{data?.count ?? '—'}</span>
					</div>
				</div>
			</CardHeader>
			<CardContent className="space-y-4">
				{isLoading && <p role="status" className="text-sm">Loading sessions...</p>}
				{error && (
					<div role="alert" className="flex items-center justify-between text-sm">
						Couldn’t load sessions.
						<Button variant="outline" size="sm" onClick={() => {
							return mutate();
						}}>Retry</Button>
					</div>
				)}
				{data && (
					<ul className="divide-y">
						{data.sessions.map((device) => {
							const signedIn = new Date(device.createdAt).toLocaleString();
							return (
								<li key={device.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
									<div className="space-y-1">
										<p className="text-sm font-medium">{device.device}</p>
										<p className="text-xs text-muted-foreground">Signed in {signedIn}</p>
									</div>
									{device.current ? (
										<Badge variant="secondary">This device</Badge>
									) : (
										<Button variant="outline" size="sm"
											aria-label={`Sign out ${device.device}, signed in ${signedIn}`}
											disabled={isKilling || !!revoking}
											onClick={() => {
												return handleRevoke(device.id);
											}}>
											{revoking === device.id ? 'Signing out...' : 'Sign out'}
										</Button>
									)}
								</li>
							);
						})}
					</ul>
				)}
				<AlertDialog>
					<AlertDialogTrigger asChild>
						<Button variant="destructive" className="w-full"
							disabled={isKilling || !!revoking || !data?.count}>
							{isKilling ? 'Signing out...' : 'Sign out all devices'}
						</Button>
					</AlertDialogTrigger>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>Sign out on all devices?</AlertDialogTitle>
							<AlertDialogDescription>
								This includes the device you’re using now. You’ll need to sign in again.
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Cancel</AlertDialogCancel>
							<AlertDialogAction variant="destructive" onClick={handleKillAll}>
								Sign out everywhere
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</CardContent>
		</Card>
	);
}
