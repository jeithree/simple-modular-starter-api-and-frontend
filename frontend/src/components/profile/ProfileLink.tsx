'use client';

import Link from 'next/link';
import {Avatar, AvatarFallback, AvatarImage} from '@/components/ui/avatar';
import {Button} from '@/components/ui/button';
import {useProfile} from '@/hooks/useProfile';

interface ProfileLinkProps {
	username: string;
	showLabel?: boolean;
}

export function ProfileLink({username, showLabel = false}: ProfileLinkProps) {
	const {data} = useProfile();

	return (
		<Button
			asChild
			variant="ghost"
			size={showLabel ? 'default' : 'icon'}
			className={showLabel ? 'gap-2 px-2' : 'rounded-full'}>
			<Link href="/dashboard/profile" aria-label={`View profile for ${username}`}>
				<Avatar key={username}>
					<AvatarImage src={data?.avatar || undefined} alt="" />
					<AvatarFallback>{username.slice(0, 2).toUpperCase()}</AvatarFallback>
				</Avatar>
				{showLabel && 'Profile'}
			</Link>
		</Button>
	);
}
