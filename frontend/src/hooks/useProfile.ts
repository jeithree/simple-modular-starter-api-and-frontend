import useSWR from 'swr';
import {useSession} from '@/hooks/useSession';
import {getProfile} from '@/services/user';

export function useProfile() {
	const {session} = useSession();
	const userId = session?.user?.id;

	return useSWR(userId ? ['user-profile', userId] : null, getProfile);
}
