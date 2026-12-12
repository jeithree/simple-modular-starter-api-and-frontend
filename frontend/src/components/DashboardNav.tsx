'use client';

import {useState} from 'react';
import Link from 'next/link';
import {usePathname, useRouter} from 'next/navigation';
import {cn} from '@/lib/utils';
import {ProfileLink} from '@/components/profile/ProfileLink';
import {Button} from '@/components/ui/button';
import {logout} from '@/services/auth';
import {useSession} from '@/hooks/useSession';

interface NavItem {
	title: string;
	href: string;
}

const baseNavItems: NavItem[] = [
	{title: 'Home', href: '/dashboard'},
	{title: 'Profile', href: '/dashboard/profile'},
];

export function DashboardNav() {
	const pathname = usePathname();
	const router = useRouter();
	const {session, mutate} = useSession();

	const isAdmin = session?.user?.role === 'ADMIN';
	const navItems = isAdmin
		? [...baseNavItems, {title: 'Admin', href: '/dashboard/admin'}]
		: [...baseNavItems];
	const [isLoggingOut, setIsLoggingOut] = useState(false);

	const handleLogout = async () => {
		try {
			setIsLoggingOut(true);
			await logout();
			await mutate(undefined, false);
			router.push('/login');
		} catch (error) {
			console.error('Logout failed:', error);
			setIsLoggingOut(false);
		}
	};

	return (
		<nav className="border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/70 shadow-sm fixed w-full z-10">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex h-16 items-center justify-between">
					<div className="flex items-center gap-8">
						<Link
							href="/dashboard"
							className="text-xl font-bold tracking-tight">
							Dashboard
						</Link>

						<div className="hidden md:flex gap-1">
							{navItems.map((item) => {
								const isActive = pathname === item.href;
								return (
									<Link
										key={item.href}
										href={item.href}
										className={cn(
											'px-3 py-2 text-sm font-medium rounded-md transition-colors',
											isActive
												? 'bg-primary text-primary-foreground shadow-sm'
												: 'text-muted-foreground hover:bg-muted hover:text-foreground',
										)}>
										{item.title}
									</Link>
								);
							})}
						</div>
					</div>

					<div className="flex items-center gap-3">
						{session?.user && <ProfileLink username={session.user.username} />}
						<Button
							variant="outline"
							size="sm"
							onClick={handleLogout}
							disabled={isLoggingOut}>
							{isLoggingOut ? 'Logging out...' : 'Logout'}
						</Button>
					</div>
				</div>

				{/* Mobile navigation */}
				<div className="flex md:hidden pb-3 gap-1 overflow-x-auto">
					{navItems.map((item) => {
						const isActive = pathname === item.href;
						return (
							<Link
								key={item.href}
								href={item.href}
								className={cn(
									'px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap',
									isActive
										? 'bg-primary text-primary-foreground shadow-sm'
										: 'text-muted-foreground hover:bg-muted hover:text-foreground',
								)}>
								{item.title}
							</Link>
						);
					})}
				</div>
			</div>
		</nav>
	);
}
