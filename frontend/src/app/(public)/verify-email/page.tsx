'use client';

import {useState} from 'react';
import Link from 'next/link';
import {verifyEmail} from '@/services/auth';
import {useSession} from '@/hooks/useSession';
import type {ApiError} from '@/types/api';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';

export default function VerifyEmailPage() {
	const {mutate} = useSession();
	const [busy, setBusy] = useState(false);
	const [done, setDone] = useState(false);
	const [error, setError] = useState('');

	const confirm = async () => {
		setBusy(true);
		setError('');
		try {
			const token = window.location.hash.slice(1);
			if (!/^[a-f0-9]{64}$/.test(token)) {
				setError('Open the link in your verification email.');
				return;
			}
			await verifyEmail(token);
			window.history.replaceState(null, '', '/verify-email');
			setDone(true);
			await mutate();
		} catch (error) {
			setError((error as ApiError).message);
		} finally {
			setBusy(false);
		}
	};

	return (
		<Card className="w-full max-w-md">
			<CardHeader>
				<CardTitle>{done ? 'Email verified' : 'Verify your email'}</CardTitle>
				<CardDescription>
					{done ? 'You can now sign in with your verified email.' :
						'Confirm only if you created an account or requested an email change. Changing your address signs you out on all devices.'}
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{error && (
					<div role="alert" className="space-y-2 text-sm">
						<p className="text-destructive">{error}</p>
						<p>Try signing in to resend a registration link. For an email change, submit the form in Profile again.</p>
					</div>
				)}
				{!done && (
					<Button className="w-full" onClick={confirm} disabled={busy}>
						{busy ? 'Verifying...' : 'Confirm email'}
					</Button>
				)}
				<Button asChild variant={done ? 'default' : 'link'} className="w-full">
					<Link href="/login">Go to login</Link>
				</Button>
			</CardContent>
		</Card>
	);
}
