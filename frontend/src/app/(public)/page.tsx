'use client';

import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useSession} from '@/hooks/useSession';
import {site} from '@/lib/site';

export default function HomePage() {
	const {session, isLoading, isError, mutate} = useSession();
	const user = session?.isAuthenticated ? session.user : null;
	const guest = session?.isAuthenticated === false;

	return (
		<div className="max-w-2xl text-center">
			<h1 className="text-4xl font-semibold tracking-tight text-balance wrap-anywhere sm:text-5xl">
				{user ? `Welcome back, ${user.username}` : `Welcome to ${site.name}`}
			</h1>
			<p className="mx-auto mt-4 max-w-md text-base text-balance text-muted-foreground sm:text-lg">
				{site.description}
			</p>
			<div
				className="mt-8 flex min-h-10 flex-wrap items-center justify-center gap-3"
				aria-live="polite">
				{user ? (
					<Button asChild size="lg">
						<Link href="/dashboard">
							Go to dashboard
							<ArrowRight aria-hidden="true" />
						</Link>
					</Button>
				) : guest ? (
					<Button asChild size="lg">
						<Link href="/register">
							Create account
							<ArrowRight aria-hidden="true" />
						</Link>
					</Button>
				) : isError ? (
					<>
						<p className="text-sm text-muted-foreground">
							Could not check your session.
						</p>
						<Button
							variant="outline"
							onClick={() => {
								void mutate();
							}}>
							Retry
						</Button>
					</>
				) : isLoading ? (
					<p className="text-sm text-muted-foreground">Loading...</p>
				) : null}
			</div>
		</div>
	);
}
