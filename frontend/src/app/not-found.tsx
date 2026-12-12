import {PublicLayout} from '@/components/PublicLayout';
import Link from 'next/link';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';

export default function NotFound() {
	return (
		<PublicLayout>
			<Card className="w-full max-w-md">
				<CardHeader>
					<CardTitle>404 - Page not found</CardTitle>
					<CardDescription>Check the address or return to the home page.</CardDescription>
				</CardHeader>
				<CardContent className="flex gap-3">
					<Button asChild variant="outline">
						<Link href="/">Back home</Link>
					</Button>
				</CardContent>
			</Card>
		</PublicLayout>
	);
}
