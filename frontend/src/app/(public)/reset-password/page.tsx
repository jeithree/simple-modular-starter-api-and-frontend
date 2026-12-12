'use client';

import Link from 'next/link';
import {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {resetPassword} from '@/services/auth';
import {resetPasswordSchema, type ResetPasswordData} from '@/types/auth';
import type {ApiError} from '@/types/api';
import {Button} from '@/components/ui/button';
import {Label} from '@/components/ui/label';
import {Input} from '@/components/ui/input';
import {Alert, AlertDescription} from '@/components/ui/alert';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';

export default function ResetPasswordPage() {
	const [done, setDone] = useState(false);
	const {
		register,
		handleSubmit,
		setError,
		formState: {errors, isSubmitting},
	} = useForm<ResetPasswordData>({resolver: zodResolver(resetPasswordSchema)});

	const onSubmit = async (data: ResetPasswordData) => {
		try {
			const token = window.location.hash.slice(1);
			if (!/^[a-f0-9]{64}$/.test(token)) {
				setError('root', {message: 'Open the link in your reset email.'});
				return;
			}
			await resetPassword(token, data.password);
			window.history.replaceState(null, '', '/reset-password');
			setDone(true);
		} catch (error) {
			setError('root', {message: (error as ApiError).message});
		}
	};

	return (
		<Card className="w-full max-w-md">
			<CardHeader>
				<CardTitle>Choose a new password</CardTitle>
				<CardDescription>
					Use at least 8 characters with uppercase, lowercase, a number and a symbol.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{done ? (
					<Alert role="status">
						<AlertDescription>
							Password updated. Log in with your new password.
						</AlertDescription>
					</Alert>
				) : (
					<form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
						<div className="space-y-2">
							<Label htmlFor="password">New password</Label>
							<Input
								id="password"
								type="password"
								autoComplete="new-password"
								{...register('password')}
							/>
							{errors.password && (
								<p role="alert" className="text-sm text-destructive">{errors.password.message}</p>
							)}
						</div>
						<div className="space-y-2">
							<Label htmlFor="confirmPassword">Confirm password</Label>
							<Input
								id="confirmPassword"
								type="password"
								autoComplete="new-password"
								{...register('confirmPassword')}
							/>
							{errors.confirmPassword && (
								<p role="alert" className="text-sm text-destructive">{errors.confirmPassword.message}</p>
							)}
						</div>
						{errors.root && (
							<p role="alert" className="text-sm text-destructive">{errors.root.message}</p>
						)}
						<Button type="submit" className="w-full" disabled={isSubmitting}>
							{isSubmitting ? 'Please wait...' : 'Reset password'}
						</Button>
						<Button asChild variant="outline" className="w-full">
							<Link href="/forgot-password">Request a new link</Link>
						</Button>
					</form>
				)}
				<Button asChild variant="link" className="w-full">
					<Link href="/login">Back to login</Link>
				</Button>
			</CardContent>
		</Card>
	);
}
