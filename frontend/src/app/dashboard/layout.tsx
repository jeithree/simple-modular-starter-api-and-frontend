'use client';

import {useRouter} from 'next/navigation';
import {useEffect} from 'react';
import {useSession} from '@/hooks/useSession';
import {Alert, AlertDescription} from '@/components/ui/alert';
import {Button} from '@/components/ui/button';
import Loading from '@/app/loading';
import {DashboardNav} from '@/components/DashboardNav';

export default function DashboardLayout({children}: {children: React.ReactNode}) {
	const router = useRouter();
	const {session, isLoading, isError, mutate} = useSession({revalidateOnFocus: true});

	useEffect(() => {
		if (!isError && !isLoading && !session?.isAuthenticated) {
			router.push('/login');
		}
	}, [isError, isLoading, session, router]);

	if (isError) {
		return (
			<Alert variant="destructive" className="mx-auto mt-16 max-w-md">
				<AlertDescription>
					Unable to load your session.
					<Button
						variant="outline"
						onClick={() => {
							return mutate();
						}}>
						Retry
					</Button>
				</AlertDescription>
			</Alert>
		);
	}

	if (isLoading || !session?.isAuthenticated) {
		return <Loading />;
	}

	return (
		<div className="min-h-screen bg-linear-to-b from-background via-muted/30 to-background">
			<DashboardNav />
			<main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pt-35 md:pt-25">
				{children}
			</main>
		</div>
	);
}
