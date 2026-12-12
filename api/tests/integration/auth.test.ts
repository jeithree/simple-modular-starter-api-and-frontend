import {createEmailWorker} from '../../src/workers/email.worker.ts';
import {emailQueue} from '../../src/queues/email.queue.ts';
import {afterAll, vi, describe, it, expect, beforeEach, afterEach} from 'vitest';
import request from 'supertest';
import app from '../../src/app/app.ts';
import {
	clearRedisSessions,
	clearUserTable,
	createDBTestUser,
	generateRandomTestUser,
	loginWithAgent,
	getUserByEmail,
} from './testHelpers.ts';
import {comparePassword} from '../../src/helpers/password.ts';

const sendMail = vi.hoisted(() => {
	return vi.fn();
});

vi.mock('../../src/helpers/mail.ts', () => {
	return {sendMail};
});

describe('Authentication Integration Tests', () => {
	let agent: ReturnType<typeof request.agent>;

	beforeEach(async () => {
		agent = request.agent(app);
	});

	afterEach(async () => {
		await clearRedisSessions();
		await clearUserTable();
	});

	const worker = createEmailWorker();

	afterAll(async () => {
		await worker.close();
		await emailQueue.close();
	});

	const verificationToken = async (email: string) => {
		const call = await vi.waitFor(() => {
			const mail = sendMail.mock.calls.find(([to]) => {
				return to === email;
			});
			expect(mail).toBeDefined();
			return mail!;
		}, {timeout: 4000});
		const link = new URL(call[2].match(/https?:\/\/\S+/)[0]);
		expect(link.pathname).toBe('/verify-email');
		return {token: link.hash.slice(1)};
	};

	describe('Password recovery', () => {

		it('uses a link once, changes the password and signs out existing sessions', async () => {
			const user = await createDBTestUser();
			await loginWithAgent(agent, user.email, user.password);
			const client = request(app);
			sendMail.mockRejectedValueOnce(new Error('Temporary SMTP failure'));
			await client.post('/api/v1/auth/forgot-password').send({email: user.email}).expect(202);
			await vi.waitFor(() => {
				expect(sendMail).toHaveBeenCalledTimes(2);
			}, {timeout: 12000});
			expect(sendMail.mock.calls[1][2]).toBe(sendMail.mock.calls[0][2]);

			const [recipient, , message] = sendMail.mock.calls[0];
			expect(recipient).toBe(user.email);
			const link = new URL(message.match(/https?:\/\/\S+/)[0]);
			expect(link.pathname).toBe('/reset-password');
			const payload = {token: link.hash.slice(1), password: 'Changed123!'};
			await client.post('/api/v1/auth/reset-password').send(payload).expect(200);
			await client.post('/api/v1/auth/reset-password').send(payload).expect(400);

			await agent.get('/api/v1/users/me').expect(401);
			await loginWithAgent(agent, user.email, payload.password);
		}, 18000);

		it('limits repeated recovery requests for one address', async () => {
			const endpoint = '/api/v1/auth/forgot-password';
			const {email} = generateRandomTestUser();
			for (let i = 0; i < 3; i++) {
				await agent.post(endpoint).send({email}).expect(202);
			}
			await agent.post(endpoint).send({email: email.toUpperCase()}).expect(429);
		});
	});

	describe('Email verification', () => {
		const verify = '/api/v1/auth/verify-email';
		const change = '/api/v1/users/me/email';

		it('requires verification, allows a resend and consumes links only once', async () => {
			const user = generateRandomTestUser();
			await agent.post('/api/v1/auth/register').send(user).expect(201);
			const first = await verificationToken(user.email);
			const blocked = await agent.post('/api/v1/auth/login').send(user).expect(403);
			expect(blocked.body.error.code).toBe('EMAIL_UNVERIFIED');
			await agent.get('/api/v1/users/me').expect(401);
			sendMail.mockClear();
			await agent.post('/api/v1/auth/resend-verification').send({email: user.email}).expect(202);
			const second = await verificationToken(user.email);
			await agent.post(verify).send({token: 'a'.repeat(64)}).expect(400);
			await agent.post(verify).send(second).expect(200);
			await agent.post(verify).send(first).expect(400);
			await agent.post(verify).send(second).expect(400);
			await loginWithAgent(agent, user.email, user.password);
		});

		it('keeps the old address until the latest change is confirmed and revokes all devices', async () => {
			const user = await createDBTestUser();
			const other = request.agent(app);
			await loginWithAgent(agent, user.email, user.password);
			await loginWithAgent(other, user.email, user.password);
			const newEmail = generateRandomTestUser().email;
			const payload = {newEmail, currentPassword: user.password};
			await agent.patch(change).send({...payload, currentPassword: 'wrong'}).expect(400);
			await agent.patch(change).send({...payload, newEmail: user.email}).expect(400);
			const taken = await createDBTestUser();
			await agent.patch(change).send({...payload, newEmail: taken.email}).expect(409);
			const earlier = generateRandomTestUser().email;
			await agent.patch(change).send({...payload, newEmail: earlier}).expect(202);
			const oldLink = await verificationToken(earlier);
			await agent.patch(change).send(payload).expect(202);
			const link = await verificationToken(newEmail);
			await agent.post(verify).send(oldLink).expect(400);
			expect((await agent.get('/api/v1/users/me')).body.data.email).toBe(user.email);
			await request(app).post(verify).send(link).expect(200);
			await agent.get('/api/v1/users/me').expect(401);
			await other.get('/api/v1/users/me').expect(401);
			expect(await getUserByEmail(user.email)).toBeNull();
			await loginWithAgent(agent, newEmail, user.password);
		}, 12000);

		it('invalidates pending changes after a password change or admin email edit', async () => {
			const user = await createDBTestUser();
			const admin = await createDBTestUser({role: 'ADMIN'});
			const manager = request.agent(app);
			await loginWithAgent(manager, admin.email, admin.password);
			await loginWithAgent(agent, user.email, user.password);
			const newEmail = generateRandomTestUser().email;
			await agent.patch(change).send({newEmail, currentPassword: user.password}).expect(202);
			const link = await verificationToken(newEmail);
			const newPassword = 'Different123!';
			await agent.patch('/api/v1/users/me/password').send({
				currentPassword: user.password, newPassword,
			}).expect(200);
			await agent.post(verify).send(link).expect(400);

			const nextEmail = generateRandomTestUser().email;
			await agent.patch(change).send({newEmail: nextEmail, currentPassword: newPassword}).expect(202);
			const nextLink = await verificationToken(nextEmail);
			const adminEmail = generateRandomTestUser().email;
			await manager.patch('/api/v1/admin/users/' + user.id).send({email: adminEmail}).expect(200);
			await agent.post(verify).send(nextLink).expect(400);
			await loginWithAgent(agent, adminEmail, newPassword);
		}, 12000);

		it('preserves both accounts if the requested address is taken before confirmation', async () => {
			const user = await createDBTestUser();
			await loginWithAgent(agent, user.email, user.password);
			const newEmail = generateRandomTestUser().email;
			await agent.patch(change).send({newEmail, currentPassword: user.password}).expect(202);
			const link = await verificationToken(newEmail);
			const other = await createDBTestUser({email: newEmail});
			await agent.post(verify).send(link).expect(409);
			expect((await getUserByEmail(newEmail))?.id).toBe(other.id);
			expect((await getUserByEmail(user.email))?.id).toBe(user.id);
		});

		it('disallows self-service changes by admins', async () => {
			const admin = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, admin.email, admin.password);
			await agent.patch(change).send({
				newEmail: generateRandomTestUser().email, currentPassword: admin.password,
			}).expect(403);
		});
	});

	describe('POST /register', () => {
		it('should fail if username is not allowed when registering', async () => {
			const user = generateRandomTestUser();

			const res = await agent.post('/api/v1/auth/register').send({
				username: 'administrator',
				email: user.email,
				password: user.password,
			});

			expect(res.statusCode).toEqual(409);
			expect(res.body).toStrictEqual({
				success: false,
				error: {
					message: 'The chosen username "administrator" is not allowed',
					code: 'USERNAME_NOT_ALLOWED',
				},
			});
		});

		it('should fail if a field is missing when registering', async () => {
			const user = generateRandomTestUser();

			const res = await agent.post('/api/v1/auth/register').send({
				username: user.username,
				password: user.password,
			});

			expect(res.statusCode).toEqual(400);
			expect(res.body).toHaveProperty('success', false);
			expect(res.body).toHaveProperty('error.code', 'VALIDATION_ERROR');
		});

		it('should register a new user', async () => {
			const user = generateRandomTestUser();
			const res = await agent.post('/api/v1/auth/register').send({
				...user,
				username: user.username.toUpperCase(),
				email: user.email.toUpperCase(),
			});

			expect(res.statusCode).toEqual(201);
			expect(res.body).toHaveProperty(
				'message',
				'User registered successfully',
			);
			expect(res.body.data.user).toStrictEqual({
				id: expect.any(String),
				username: user.username.toLowerCase(),
				email: user.email.toLowerCase(),
				name: null,
				role: 'USER',
				createdAt: expect.any(String),
			});

			const dbUser = await getUserByEmail(user.email);
			expect(dbUser?.password).not.toBe(user.password);

			const isValid = await comparePassword(user.password, dbUser!.password);
			expect(isValid).toBe(true);
		});

		it('should fail if username is already registered when registering', async () => {
			const user = await createDBTestUser();
			const newUser = generateRandomTestUser();

			const res = await agent
				.post('/api/v1/auth/register')
				.send({...newUser, username: user.username.toUpperCase()});

			expect(res.statusCode).toEqual(409);
			expect(res.body).toStrictEqual({
				success: false,
				error: {message: 'Username already taken', code: 'USERNAME_TAKEN'},
			});
		});

		it('should fail if email is already registered when registering', async () => {
			const user = await createDBTestUser();
			const newUser = generateRandomTestUser();

			const res = await agent
				.post('/api/v1/auth/register')
				.send({...newUser, email: user.email.toUpperCase()});

			expect(res.statusCode).toEqual(409);
			expect(res.body).toStrictEqual({
				success: false,
				error: {message: 'Email already registered', code: 'EMAIL_TAKEN'},
			});
		});

		it('should fail registering a new user when there is an active session', async () => {
			const user = await createDBTestUser();
			await loginWithAgent(agent, user.email, user.password);

			const newUser = generateRandomTestUser();
			const res = await agent.post('/api/v1/auth/register').send(newUser);

			expect(res.statusCode).toEqual(401);
			expect(res.body).toStrictEqual({
				success: false,
				error: {
					message: 'You are already logged in',
					code: 'UNAUTHORIZED',
				},
			});
		});
	});

	describe('POST /login', () => {
		it('should fail login when email does not exist', async () => {
			const res = await agent.post('/api/v1/auth/login').send({
				email: 'doesnotexist@test.com',
				password: 'Password123!',
			});

			expect(res.statusCode).toBe(400);
			expect(res.body).toStrictEqual({
				success: false,
				error: {
					message: 'Invalid email or password',
					code: 'BAD_REQUEST',
				},
			});
		});

		it('should fail login when incorrect password is passed', async () => {
			const user = await createDBTestUser();

			const res = await agent.post('/api/v1/auth/login').send({
				email: user.email,
				password: 'WrongPassword!',
			});

			expect(res.statusCode).toEqual(400);
			expect(res.body).toStrictEqual({
				success: false,
				error: {message: 'Invalid email or password', code: 'BAD_REQUEST'},
			});
		});

		it('should fail login when the user is deactivated', async () => {
			const user = await createDBTestUser({isActive: false});

			const res = await agent.post('/api/v1/auth/login').send({
				email: user.email,
				password: user.password,
			});

			expect(res.statusCode).toEqual(400);
			expect(res.body).toStrictEqual({
				success: false,
				error: {
					message: 'Your account has been deactivated. Contact an administrator.',
					code: 'ACCOUNT_DISABLED',
				},
			});
		});

		it('should login successfully with correct credentials', async () => {
			const user = await createDBTestUser();

			const res = await agent.post('/api/v1/auth/login').send({
				email: user.email.toUpperCase(),
				password: user.password,
			});

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('message', 'Login successful');
			expect(res.body.data).toStrictEqual({
				id: expect.any(String),
				username: user.username,
				email: user.email.toLowerCase(),
				name: null,
				role: 'USER',
			});
			expect(res.headers['set-cookie']).toBeDefined();
		});
	});

	describe('POST /logout', () => {
		it('should logout successfully if there is an active session', async () => {
			const user = await createDBTestUser();
			await loginWithAgent(agent, user.email, user.password);

			const res = await agent.post('/api/v1/auth/logout');

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('message', 'Logout successful');
			expect(res.headers['set-cookie']).toBeDefined();
		});
	});

	describe('GET /session', () => {
		it('should return isAuthenticated false after logout', async () => {
			const user = await createDBTestUser();
			await loginWithAgent(agent, user.email, user.password);

			const logoutRes = await agent.post('/api/v1/auth/logout');
			expect(logoutRes.headers['set-cookie']).toBeDefined();

			const res = await agent.get('/api/v1/auth/session');

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('message', 'Session retrieved');
			expect(res.body.data).toStrictEqual({
				isAuthenticated: false,
				user: null,
			});
		});

		it('should get session info successfully if there is an active session', async () => {
			const user = await createDBTestUser();
			await loginWithAgent(agent, user.email, user.password);

			const res = await agent.get('/api/v1/auth/session');

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('message', 'Session retrieved');
			expect(res.body.data).toStrictEqual({
				isAuthenticated: true,
				user: {
					id: expect.any(String),
					username: user.username,
					email: user.email,
					role: 'USER',
				},
			});
		});
	});
});
