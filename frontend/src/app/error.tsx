'use client';

import {PublicLayout} from '@/components/PublicLayout';
import Link from 'next/link';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';

export default function ErrorPage({reset}: {reset: () => void}) {
	return (
		<PublicLayout>
			<Card className="w-full max-w-md">
				<CardHeader>
					<CardTitle>Something went wrong</CardTitle>
					<CardDescription>This page could not be displayed. Please try again.</CardDescription>
				</CardHeader>
				<CardContent className="flex gap-3">
					<Button onClick={reset}>Try again</Button>
					<Button asChild variant="outline">
						<Link href="/">Back home</Link>
					</Button>
				</CardContent>
			</Card>
		</PublicLayout>
	);
}
