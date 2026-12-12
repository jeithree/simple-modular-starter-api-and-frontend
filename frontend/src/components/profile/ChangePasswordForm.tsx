'use client';

import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {useUserSessions} from '@/hooks/useUserSessions';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Card, CardHeader, CardContent, CardTitle, CardDescription} from '@/components/ui/card';
import {PasswordField} from '@/components/PasswordField';
import {Label} from '@/components/ui/label';
import {changePassword} from '@/services/user';
import {changePasswordSchema, type ChangePasswordData} from '@/types/user';
import type {ApiError} from '@/types/api';

export function ChangePasswordForm() {
	const {mutate} = useUserSessions();
	const {
		register, handleSubmit, reset, setError,
		formState: {errors, isSubmitting, isDirty},
	} = useForm<ChangePasswordData>({resolver: zodResolver(changePasswordSchema)});

	const onSubmit = async (data: ChangePasswordData) => {
		try {
			await changePassword(data);
			reset();
			await mutate();
			toast.success('Password changed. Other devices have been signed out.');
		} catch (error) {
			const {code, message} = error as ApiError;
			setError(code === 'INVALID_PASSWORD' ? 'currentPassword' : 'root', {message});
		}
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle>Change password</CardTitle>
				<CardDescription>Changing your password signs you out on other devices.</CardDescription>
			</CardHeader>
			<CardContent>
				<form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
					<div className="space-y-2">
						<Label htmlFor="currentPassword">Current password</Label>
						<PasswordField id="currentPassword" autoComplete="current-password"
							{...register('currentPassword')} />
						{errors.currentPassword && (
							<p role="alert" className="text-sm text-destructive">{errors.currentPassword.message}</p>
						)}
					</div>
					<div className="space-y-2">
						<Label htmlFor="newPassword">New password</Label>
						<PasswordField id="newPassword" showRequirements autoComplete="new-password"
							{...register('newPassword')} />
						{errors.newPassword && (
							<p role="alert" className="text-sm text-destructive">{errors.newPassword.message}</p>
						)}
					</div>
					{errors.root && <p role="alert" className="text-sm text-destructive">{errors.root.message}</p>}
					<Button type="submit" className="w-full" disabled={!isDirty || isSubmitting}>
						{isSubmitting ? 'Changing...' : 'Change password'}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
