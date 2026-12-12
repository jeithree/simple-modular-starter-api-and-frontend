'use client';

import {useState, useEffect} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {loginSchema, type LoginData} from '@/types/auth';
import {login} from '@/services/auth';
import {VerificationNotice} from '@/components/VerificationNotice';
import {useSession} from '@/hooks/useSession';
import {Button} from '@/components/ui/button';
import {PasswordField} from '@/components/PasswordField';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Card, CardHeader, CardTitle, CardContent} from '@/components/ui/card';
import {ApiError} from '@/types/api';

export default function LoginPage() {
	const router = useRouter();
	const {session, isLoading: sessionLoading, mutate} = useSession();
	const [verification, setVerification] = useState<{email: string; resendRequired?: boolean}>();
	const [error, setError] = useState('');
	const [isLoading, setIsLoading] = useState(false);

	const {
		register,
		handleSubmit,
		formState: {errors},
	} = useForm<LoginData>({
		resolver: zodResolver(loginSchema),
	});

	useEffect(() => {
		if (!sessionLoading && session?.isAuthenticated) {
			router.push('/dashboard');
		}
	}, [sessionLoading, session, router]);

	const onSubmit = async (data: LoginData) => {
		setError('');
		setIsLoading(true);

		try {
			await login(data);
			await mutate();
			router.push('/dashboard');
		} catch (err) {
			if ((err as ApiError).code === 'EMAIL_UNVERIFIED') {
				setVerification({email: data.email});
				return;
			}
			setError((err as ApiError).message || 'Login failed');
		} finally {
			setIsLoading(false);
		}
	};

	if (sessionLoading || session?.isAuthenticated) {
		return <p role="status" className="text-sm text-muted-foreground">Loading...</p>;
	}

	if (verification) {
		return (
			<VerificationNotice {...verification} onBack={() => {
				setVerification(undefined);
			}} />
		);
	}

	return (
		<Card className="w-full max-w-md">
			<CardHeader>
				<CardTitle className="text-2xl text-center">Login</CardTitle>
			</CardHeader>
			<CardContent>
				<form
					onSubmit={handleSubmit(onSubmit)}
					className="space-y-4">
					{error && (
						<div role="alert" className="bg-destructive/10 text-destructive text-sm p-3 rounded-md">
							{error}
						</div>
					)}

					<div className="space-y-2">
						<Label htmlFor="email">Email</Label>
						<Input
							id="email"
							type="email"
							autoComplete="username"
							{...register('email')}
						/>
						{errors.email && (
							<p role="alert" className="text-sm text-destructive">{errors.email.message}</p>
						)}
					</div>

					<div className="space-y-2">
						<div className="flex items-center justify-between">
							<Label htmlFor="password">Password</Label>
							<Link href="/forgot-password" className="text-sm underline-offset-4 hover:underline">
								Forgot password?
							</Link>
						</div>
						<PasswordField
							id="password"
							autoComplete="current-password"
							{...register('password')}
						/>
						{errors.password && (
							<p role="alert" className="text-sm text-destructive">{errors.password.message}</p>
						)}
					</div>

					<Button
						type="submit"
						className="w-full"
						disabled={isLoading}>
						{isLoading ? 'Logging in...' : 'Login'}
					</Button>

					<p className="text-center text-sm text-muted-foreground">
						Don&apos;t have an account?{' '}
						<Link
							href="/register"
							className="text-primary hover:underline">
							Register here
						</Link>
					</p>
				</form>
			</CardContent>
		</Card>
	);
}
