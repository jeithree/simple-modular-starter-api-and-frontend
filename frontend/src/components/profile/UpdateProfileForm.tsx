'use client';

import Link from 'next/link';
import {useState} from 'react';
import {Avatar, AvatarFallback, AvatarImage} from '@/components/ui/avatar';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {useProfile} from '@/hooks/useProfile';
import {toast} from 'sonner';
import {updateProfileSchema, type UpdateProfileData} from '@/types/user';
import {updateProfile, uploadAvatar} from '@/services/user';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import type {ApiError} from '@/types/api';

export function UpdateProfileForm() {
	const [uploading, setUploading] = useState(false);
	const {data: profileData, mutate, error} = useProfile();

	const {
		register,
		handleSubmit,
		reset,
		formState: {errors, isSubmitting, isDirty},
	} = useForm<UpdateProfileData>({
		resolver: zodResolver(updateProfileSchema),
		values: {
			name: profileData?.name || '',
		},
	});

	const handlePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (!file) {
			return;
		}
		event.target.value = '';
		setUploading(true);
		try {
			await uploadAvatar(file);
			await mutate();
			toast.success('Profile photo updated');
		} catch (error) {
			toast.error((error as ApiError).message);
		} finally {
			setUploading(false);
		}
	};

	const onSubmit = async (data: UpdateProfileData) => {
		try {
			await updateProfile(data);
			await mutate();
			reset({name: data.name});
			toast.success('Profile updated successfully');
		} catch (err) {
			toast.error((err as ApiError).message || 'Failed to update profile');
		}
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle>Personal information</CardTitle>
				<CardDescription>
					View and update your profile information.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{error && (
					<div role="alert" className="flex items-center justify-between text-sm">
						Couldn’t load your profile.
						<Button variant="outline" size="sm" onClick={() => {
							return mutate();
						}}>Retry</Button>
					</div>
				)}
				<div className="flex items-center gap-4">
					<Avatar className="size-16">
						<AvatarImage src={profileData?.avatar || undefined} alt="Profile photo" />
						<AvatarFallback>{profileData?.username?.slice(0, 2).toUpperCase()}</AvatarFallback>
					</Avatar>
					<div className="min-w-0 flex-1 space-y-2">
						<Label htmlFor="photo">Profile photo</Label>
						<Input id="photo" type="file" accept="image/jpeg,image/png,image/webp"
							disabled={!profileData || uploading || isSubmitting} onChange={handlePhoto} />
						<p className="text-xs text-muted-foreground" role="status">
							{uploading ? 'Uploading...' : 'JPEG, PNG or WebP up to 2 MB. Uploads immediately.'}
						</p>
					</div>
				</div>
				<form
					onSubmit={handleSubmit(onSubmit)}
					className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="username">Username</Label>
						<Input
							id="username" autoComplete="username"
							value={profileData?.username || ''}
							disabled
						/>
						<p className="text-xs text-muted-foreground">
							Username cannot be changed
						</p>
					</div>

					<div className="space-y-2">
						<div className="flex items-center justify-between">
							<Label htmlFor="email">Email</Label>
							{profileData?.role === 'USER' && (
								<Link className="text-sm underline underline-offset-4" href="/dashboard/profile?tab=security">
									Change email
								</Link>
							)}
						</div>
						<Input
							id="email" autoComplete="email"
							value={profileData?.email || ''}
							disabled
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="name">Name</Label>
						<Input
							id="name" autoComplete="name" disabled={!profileData || isSubmitting}
							{...register('name')}
						/>
						{errors.name && (
							<p className="text-sm text-destructive">{errors.name.message}</p>
						)}
					</div>

					<Button
						type="submit"
						className="w-full"
						disabled={!isDirty || isSubmitting || uploading || !profileData}>
						{isSubmitting ? 'Saving...' : 'Save changes'}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
