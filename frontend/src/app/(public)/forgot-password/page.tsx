'use client';

import Link from 'next/link';
import {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {forgotPassword} from '@/services/auth';
import {forgotPasswordSchema, type ForgotPasswordData} from '@/types/auth';
import type {ApiError} from '@/types/api';
import {Button} from '@/components/ui/button';
import {Label} from '@/components/ui/label';
import {Input} from '@/components/ui/input';
import {Alert, AlertDescription} from '@/components/ui/alert';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';

export default function ForgotPasswordPage() {
	const [done, setDone] = useState(false);
	const {
		register,
		handleSubmit,
		setError,
		formState: {errors, isSubmitting},
	} = useForm<ForgotPasswordData>({resolver: zodResolver(forgotPasswordSchema)});

	const onSubmit = async (data: ForgotPasswordData) => {
		try {
			await forgotPassword(data.email);
			setDone(true);
		} catch (error) {
			setError('root', {message: (error as ApiError).message});
		}
	};

	return (
		<Card className="w-full max-w-md">
			<CardHeader>
				<CardTitle>Forgot your password?</CardTitle>
				<CardDescription>
					Enter your account email to request a reset link.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{done ? (
					<Alert role="status">
						<AlertDescription>
							If your account is active, check your email for a link valid for 15 minutes.
						</AlertDescription>
					</Alert>
				) : (
					<form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
						<div className="space-y-2">
							<Label htmlFor="email">Email</Label>
							<Input
								id="email"
								type="email"
								autoComplete="email"
								{...register('email')}
							/>
							{errors.email && (
								<p role="alert" className="text-sm text-destructive">{errors.email.message}</p>
							)}
						</div>
						{errors.root && (
							<p role="alert" className="text-sm text-destructive">{errors.root.message}</p>
						)}
						<Button type="submit" className="w-full" disabled={isSubmitting}>
							{isSubmitting ? 'Please wait...' : 'Send reset link'}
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
