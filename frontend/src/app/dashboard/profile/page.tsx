'use client';

import {Suspense, useEffect} from 'react';
import {useSearchParams} from 'next/navigation';
import {useSession} from '@/hooks/useSession';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {UpdateProfileForm} from '@/components/profile/UpdateProfileForm';
import {ChangeEmailForm} from '@/components/profile/ChangeEmailForm';
import {ChangePasswordForm} from '@/components/profile/ChangePasswordForm';
import {UserSessionsCard} from '@/components/profile/UserSessionsCard';

function ProfileTabs() {
	const {session} = useSession();
	const params = useSearchParams();
	const tab = params.get('tab');
	const active = tab === 'sessions' || tab === 'security' ? tab : 'general';

	useEffect(() => {
		if (!tab && window.location.hash === '#sessions') {
			window.history.replaceState(null, '', '?tab=sessions');
		}
	}, [tab]);

	const changeTab = (value: string) => {
		const url = new URL(window.location.href);
		url.hash = '';
		if (value === 'general') {
			url.searchParams.delete('tab');
		} else {
			url.searchParams.set('tab', value);
		}
		window.history.pushState(null, '', url);
	};

	return (
		<Tabs value={active} onValueChange={changeTab} className="gap-6" activationMode="manual">
			<TabsList className="w-full">
				<TabsTrigger value="general">General</TabsTrigger>
				<TabsTrigger value="security">Security</TabsTrigger>
				<TabsTrigger value="sessions">Sessions</TabsTrigger>
			</TabsList>
			<TabsContent value="general">
				<UpdateProfileForm />
			</TabsContent>
			<TabsContent value="security" className="space-y-6">
				{session?.user?.role === 'USER' && <ChangeEmailForm />}
				<ChangePasswordForm />
			</TabsContent>
			<TabsContent value="sessions">
				<UserSessionsCard />
			</TabsContent>
		</Tabs>
	);
}

export default function ProfilePage() {
	return (
		<div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
			<h1 className="text-2xl font-semibold tracking-tight">Profile settings</h1>
			<Suspense fallback={<p role="status">Loading settings...</p>}>
				<ProfileTabs />
			</Suspense>
		</div>
	);
}
