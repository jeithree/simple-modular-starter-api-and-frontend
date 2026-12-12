import {createClient} from 'redis';
import {REDIS_PASSWORD, REDIS_URL} from './configs/basics.ts';
import {logger} from './helpers/logger.ts';

const redisClient = createClient({
	url: REDIS_URL,
	password: REDIS_PASSWORD,
	disableOfflineQueue: true,
});

redisClient.on('error', (err) => {
	return logger.error({err}, 'Redis client error');
});
redisClient.on('connect', () => {
	return logger.info('Redis: connecting...');
});
redisClient.on('ready', () => {
	return logger.info('Redis: ready');
});

await redisClient.connect();
export default redisClient;
