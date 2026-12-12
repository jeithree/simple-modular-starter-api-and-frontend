import {SESSION_KEY_PREFIX} from '../configs/basics.ts';
import {RedisStore} from 'rate-limit-redis';
import redisClient from '../redisClient.ts';

export const createRateLimitStore = (prefix: string) => {
	return new RedisStore({
		prefix: prefix + SESSION_KEY_PREFIX,
		sendCommand: (...args: string[]) => {
			return redisClient.sendCommand(args);
		},
	});
};

export default createRateLimitStore;
