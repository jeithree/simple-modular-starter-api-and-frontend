'use client';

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
	const {data: profileData, mutate} = useProfile();

	const {
		register,
		handleSubmit,
		reset,
		formState: {errors, isSubmitting},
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
			mutate();
			reset({name: data.name});
			toast.success('Profile updated successfully');
		} catch (err) {
			toast.error((err as ApiError).message || 'Failed to update profile');
		}
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle>Update Profile</CardTitle>
				<CardDescription>
					View and update your profile information.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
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
						<Label>Username</Label>
						<Input
							value={profileData?.username || ''}
							disabled
						/>
						<p className="text-xs text-muted-foreground">
							Username cannot be changed
						</p>
					</div>

					<div className="space-y-2">
						<Label>Email</Label>
						<Input
							value={profileData?.email || ''}
							disabled
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="name">Name</Label>
						<Input
							id="name"
							{...register('name')}
						/>
						{errors.name && (
							<p className="text-sm text-destructive">{errors.name.message}</p>
						)}
					</div>

					<Button
						type="submit"
						className="w-full"
						disabled={isSubmitting || uploading || !profileData}>
						{isSubmitting ? 'Updating...' : 'Update Profile'}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
