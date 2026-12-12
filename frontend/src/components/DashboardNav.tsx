'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Layers} from 'lucide-react';
import {site} from '@/lib/site';
import {cn} from '@/lib/utils';
import {ProfileLink} from '@/components/profile/ProfileLink';
import {useSession} from '@/hooks/useSession';

export function DashboardNav() {
	const pathname = usePathname();
	const {session} = useSession();
	const links = [{title: 'Dashboard', href: '/dashboard'}];
	if (session?.user?.role === 'ADMIN') {
		links.push({title: 'Admin', href: '/dashboard/admin'});
	}

	return (
		<nav aria-label="Main" className="fixed inset-x-0 top-0 z-10 border-b bg-background">
			<div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-8 sm:px-6 lg:px-8">
				<Link href="/" aria-label={site.name} className="flex min-w-0 items-center gap-2 font-semibold">
					<Layers className="size-5 shrink-0" />
					<span className="hidden truncate sm:block">{site.name}</span>
				</Link>
				<div className="mr-auto flex gap-1">
					{links.map((item) => {
						const active = pathname === item.href;
						return (
							<Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}
								className={cn('rounded-md px-3 py-2 text-sm font-medium',
									active ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted')}>
								{item.title}
							</Link>
						);
					})}
				</div>
				<ProfileLink />
			</div>
		</nav>
	);
}
