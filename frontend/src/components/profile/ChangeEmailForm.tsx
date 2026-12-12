'use client';

import {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {Alert, AlertDescription} from '@/components/ui/alert';
import {Button} from '@/components/ui/button';
import {Card, CardHeader, CardContent, CardTitle, CardDescription} from '@/components/ui/card';
import {PasswordField} from '@/components/PasswordField';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {changeEmail} from '@/services/user';
import {changeEmailSchema, type ChangeEmailData} from '@/types/user';
import type {ApiError} from '@/types/api';

export function ChangeEmailForm() {
	const [sentTo, setSentTo] = useState('');
	const {
		register, handleSubmit, reset, setError,
		formState: {errors, isSubmitting, isDirty},
	} = useForm<ChangeEmailData>({resolver: zodResolver(changeEmailSchema)});

	const onSubmit = async (data: ChangeEmailData) => {
		setSentTo('');
		try {
			await changeEmail(data);
			setSentTo(data.newEmail);
			reset();
		} catch (error) {
			const {code, message} = error as ApiError;
			if (code === 'INVALID_PASSWORD') {
				setError('currentPassword', {message});
			} else if (code === 'EMAIL_TAKEN' || code === 'EMAIL_UNCHANGED') {
				setError('newEmail', {message});
			} else {
				setError('root', {message});
			}
		}
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle>Change email</CardTitle>
				<CardDescription>
					Your current email stays active until you confirm the new address.
					Confirmation signs you out on all devices.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
					<div className="space-y-2">
						<Label htmlFor="newEmail">New email</Label>
						<Input id="newEmail" type="email" autoComplete="email" {...register('newEmail')} />
						{errors.newEmail && (
							<p role="alert" className="text-sm text-destructive">{errors.newEmail.message}</p>
						)}
					</div>
					<div className="space-y-2">
						<Label htmlFor="emailPassword">Current password</Label>
						<PasswordField id="emailPassword" autoComplete="current-password"
							{...register('currentPassword')} />
						{errors.currentPassword && (
							<p role="alert" className="text-sm text-destructive">{errors.currentPassword.message}</p>
						)}
					</div>
					{errors.root && <p role="alert" className="text-sm text-destructive">{errors.root.message}</p>}
					{sentTo && (
						<Alert role="status">
							<AlertDescription className="break-words">
								Check {sentTo} for a confirmation link. It expires in 30 minutes.
								Submitting again replaces the previous link.
							</AlertDescription>
						</Alert>
					)}
					<Button type="submit" className="w-full" disabled={!isDirty || isSubmitting}>
						{isSubmitting ? 'Sending...' : 'Send confirmation link'}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
