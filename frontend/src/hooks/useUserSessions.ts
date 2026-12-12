import useSWR from 'swr';
import {getSessions} from '@/services/user';
import {useSession} from '@/hooks/useSession';

export function useUserSessions() {
	const {session} = useSession();
	const userId = session?.user?.id;

	return useSWR(userId ? ['user-sessions', userId] : null, getSessions);
}
