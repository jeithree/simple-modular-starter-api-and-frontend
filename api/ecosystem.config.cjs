const options = {
	node_args: '--env-file=.env',
	wait_ready: true,
	listen_timeout: 20000,
	kill_timeout: 35000,
	env: {NODE_ENV: 'production'},
};

module.exports = {
	apps: [
		{...options, name: 'api', script: 'src/app/server.ts'},
		{...options, name: 'email-worker', script: 'src/app/worker.ts'},
	],
};
