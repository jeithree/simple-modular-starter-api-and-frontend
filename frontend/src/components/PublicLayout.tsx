'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Layers} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {ProfileLink} from '@/components/profile/ProfileLink';
import {useSession} from '@/hooks/useSession';
import {site} from '@/lib/site';

export function PublicLayout({children}: {children: React.ReactNode}) {
	const pathname = usePathname();
	const {session} = useSession({revalidateOnFocus: true});
	const user = session?.isAuthenticated ? session.user : null;
	const isLogin = pathname === '/login';

	return (
		<div className="flex min-h-dvh flex-col">
			<header className="border-b">
				<nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
					<Link
						href="/"
						className="flex min-w-0 items-center gap-2 font-semibold tracking-tight">
						<Layers className="size-5 shrink-0" aria-hidden="true" />
						<span className="truncate">{site.name}</span>
					</Link>
					{user && <ProfileLink username={user.username} showLabel />}
					{session?.isAuthenticated === false && (
						<Button asChild variant="outline" size="sm">
							<Link href={isLogin ? '/register' : '/login'}>
								{isLogin ? 'Create account' : 'Log in'}
							</Link>
						</Button>
					)}
				</nav>
			</header>

			<main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
				{children}
			</main>

			<footer className="border-t">
				<p className="mx-auto max-w-7xl px-4 py-5 text-sm text-muted-foreground sm:px-6 lg:px-8">
					&copy; {new Date().getFullYear()} {site.name}
				</p>
			</footer>
		</div>
	);
}
