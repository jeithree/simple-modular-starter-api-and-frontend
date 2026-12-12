'use client';

import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ChevronDown, LogOut, MonitorSmartphone, Shield, UserRound} from 'lucide-react';
import {toast} from 'sonner';
import {Avatar, AvatarFallback, AvatarImage} from '@/components/ui/avatar';
import {Button} from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {useProfile} from '@/hooks/useProfile';
import {useSession} from '@/hooks/useSession';
import {logout} from '@/services/auth';

export function ProfileLink() {
	const router = useRouter();
	const {data} = useProfile();
	const {session, mutate} = useSession();
	const [busy, setBusy] = useState(false);
	const user = session?.user;

	const handleLogout = async () => {
		setBusy(true);
		try {
			await logout();
			await mutate({isAuthenticated: false, user: null}, false);
			router.replace('/login');
		} catch {
			toast.error('Couldn’t log out. Please try again.');
			setBusy(false);
		}
	};

	if (!user) {
		return null;
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="ghost" disabled={busy} className="gap-1 rounded-full px-1"
					aria-label={`Account menu for ${user.username}`}>
					<Avatar>
						<AvatarImage src={data?.avatar || undefined} alt="" />
						<AvatarFallback>{user.username.slice(0, 2).toUpperCase()}</AvatarFallback>
					</Avatar>
					<ChevronDown className="text-muted-foreground" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" sideOffset={8} className="w-60">
				<DropdownMenuLabel>
					<p className="truncate">{data?.name || user.username}</p>
					<p className="mt-0.5 truncate text-xs font-normal text-muted-foreground">{user.email}</p>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuItem asChild>
					<Link href="/dashboard/profile"><UserRound />Profile</Link>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<Link href="/dashboard/profile?tab=security"><Shield />Security</Link>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<Link href="/dashboard/profile?tab=sessions"><MonitorSmartphone />Active sessions</Link>
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={handleLogout} variant="destructive">
					<LogOut />Log out
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
