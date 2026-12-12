import {registry} from '../../openapi/registry.ts';

export const registerHealthOpenApi = () => {
	for (const path of ['/api/v1/health', '/api/v1/health/live']) {
		registry.registerPath({
			method: 'get', path, tags: ['Health'],
			responses: {200: {description: 'API process is alive'}},
		});
	}
	registry.registerPath({
		method: 'get', path: '/api/v1/health/ready', tags: ['Health'],
		responses: {
			200: {description: 'MySQL and Redis are ready'},
			503: {description: 'Dependency unavailable or API shutting down'},
		},
	});
};
