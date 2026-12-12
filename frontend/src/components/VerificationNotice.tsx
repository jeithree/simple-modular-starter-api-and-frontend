'use client';

import {useState} from 'react';
import Link from 'next/link';
import {resendVerification} from '@/services/auth';
import type {ApiError} from '@/types/api';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardHeader, CardTitle, CardDescription} from '@/components/ui/card';

type Props = {
	email: string;
	resendRequired?: boolean;
	onBack?: () => void;
};

export function VerificationNotice({email, resendRequired, onBack}: Props) {
	const [sending, setSending] = useState(false);
	const [sent, setSent] = useState(false);
	const [error, setError] = useState('');

	const resend = async () => {
		setSending(true);
		setError('');
		try {
			await resendVerification(email);
			setSent(true);
		} catch (error) {
			setError((error as ApiError).message);
		} finally {
			setSending(false);
		}
	};

	return (
		<Card className="w-full max-w-md">
			<CardHeader>
				<CardTitle>Verify your email</CardTitle>
				<CardDescription className="break-words">
					{resendRequired && !sent ? (
						<>Your account was created, but we couldn’t send the link to {email}. Try again below.</>
					) : (
						<>Check {email} for a verification link. It expires in 30 minutes.</>
					)}
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-3">
				{error && <p role="alert" className="text-sm text-destructive">{error}</p>}
				{sent && <p role="status" className="text-sm">A new link has been requested.</p>}
				<Button className="w-full" disabled={sending || sent} onClick={resend}>
					{sending ? 'Sending...' : 'Resend verification email'}
				</Button>
				{onBack ? (
					<Button variant="link" className="w-full" onClick={onBack}>Back to login</Button>
				) : (
					<Button asChild variant="link" className="w-full">
						<Link href="/login">Back to login</Link>
					</Button>
				)}
			</CardContent>
		</Card>
	);
}
