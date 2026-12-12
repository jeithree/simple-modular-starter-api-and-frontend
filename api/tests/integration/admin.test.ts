import {describe, it, expect, beforeEach, afterEach} from 'vitest';
import request from 'supertest';
import app from '../../src/app/app.ts';
import {
	clearRedisSessions,
	clearUserTable,
	createDBTestUser,
	getUserByEmail,
	loginWithAgent,
} from './testHelpers.ts';
import {comparePassword, hashPassword} from '../../src/helpers/password.ts';
import prisma from '../../src/prisma.ts';

describe('Admin Integrations Tests', () => {
	let agent: ReturnType<typeof request.agent>;

	beforeEach(async () => {
		agent = request.agent(app);
	});

	afterEach(async () => {
		await clearRedisSessions();
		await clearUserTable();
	});

	describe('GET /users', () => {
		it('should fail if admin is not authenticated', async () => {
			const res = await agent.get('/api/v1/admin/users?q=juan');
			expect(res.statusCode).toEqual(401);
			expect(res.body).toHaveProperty('success', false);
			expect(res.body.error).toStrictEqual({
				message: 'You must be logged in to access this resource',
				code: 'UNAUTHORIZED',
			});
		});

		it('should fail if authenticated user`s role is not admin', async () => {
			const user = await createDBTestUser();
			await loginWithAgent(agent, user.email, user.password);

			const res = await agent.get('/api/v1/admin/users?q=juan');

			expect(res.statusCode).toEqual(401);
			expect(res.body).toHaveProperty('success', false);
			expect(res.body.error).toStrictEqual({
				message: 'You do not have admin privileges',
				code: 'UNAUTHORIZED',
			});
		});

		it('should get users list when user is authenticated and has the role admin', async () => {
			const user1 = await createDBTestUser({username: 'juanOne'});
			const user2 = await createDBTestUser({username: 'juanTwo'});

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.get('/api/v1/admin/users?q=juan');

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('success', true);
			expect(res.body.data).toEqual(
				expect.arrayContaining([
					expect.objectContaining({
						id: expect.any(String),
						username: user1.username,
						email: user1.email,
						name: null,
						role: 'USER',
						isActive: user1.isActive,
						createdAt: expect.any(String),
						updatedAt: expect.any(String),
					}),
					expect.objectContaining({
						id: expect.any(String),
						username: user2.username,
						email: user2.email,
						name: null,
						role: 'USER',
						isActive: user2.isActive,
						createdAt: expect.any(String),
						updatedAt: expect.any(String),
					}),
				]),
			);
		});

		it('should get the right user by the query passed', async () => {
			const user1 = await createDBTestUser({username: 'juanOne'});
			await createDBTestUser({username: 'juanTwo'});

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.get('/api/v1/admin/users?q=juanOne');

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('success', true);
			expect(res.body.data).toEqual(
				expect.arrayContaining([
					expect.objectContaining({
						id: expect.any(String),
						username: user1.username,
						email: user1.email,
						name: null,
						role: 'USER',
						isActive: user1.isActive,
						createdAt: expect.any(String),
						updatedAt: expect.any(String),
					}),
				]),
			);
		});
	});

	describe('GET /users/list', () => {
		it('rejects malformed search and pagination queries before the service runs', async () => {
			const admin = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, admin.email, admin.password);
			await agent.get('/api/v1/admin/users?q=x&q=y').expect(400);
			await agent.get('/api/v1/admin/users/list?page=0').expect(400);
			await agent.get('/api/v1/admin/users/list?sort=role').expect(400);
		});

		it('rejects stale sessions even if Redis still holds them', async () => {
			const admin = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, admin.email, admin.password);
			await prisma.user.update({where: {id: admin.id}, data: {role: 'USER'}});
			await agent.get('/api/v1/admin/users/list').expect(401);
			await loginWithAgent(agent, admin.email, admin.password);
			await prisma.user.update({
				where: {id: admin.id}, data: {sessionVersion: {increment: 1}},
			});
			await agent.get('/api/v1/users/me').expect(401);
		});

		it('requires an admin session', async () => {
			await agent.get('/api/v1/admin/users/list').expect(401);
			const user = await createDBTestUser();
			await loginWithAgent(agent, user.email, user.password);
			await agent.get('/api/v1/admin/users/list').expect(401);
		});

		it('filters and sorts before pagination and excludes admin accounts', async () => {
			const admin = await createDBTestUser({role: 'ADMIN', username: 'matchadmin'});
			await loginWithAgent(agent, admin.email, admin.password);

			const password = await hashPassword('Password123!');
			const usernames = Array.from({length: 21}, (_, i) => {
				return 'match' + String(i).padStart(2, '0');
			});
			await prisma.user.createMany({
				data: [...usernames, 'other', 'matchinactive'].reverse().map((username) => {
					return {
						username,
						email: username + '@example.org',
						password,
						isActive: username !== 'matchinactive',
					};
				}),
			});

			const url = '/api/v1/admin/users/list?q=match&sort=username&status=active';
			const first = await agent.get(url).expect(200);
			const last = await agent.get(url + '&page=10').expect(200);

			expect(first.body.data).toMatchObject({total: 21, pages: 2, page: 1});
			expect(first.body.data.users).toHaveLength(20);
			expect(last.body.data).toMatchObject({total: 21, pages: 2, page: 2});
			const rows = [...first.body.data.users, ...last.body.data.users];
			expect(rows.map((row) => {
				return row.username;
			})).toEqual(usernames);
			for (const row of rows) {
				expect(row).not.toHaveProperty('password');
			}
		});
	});

	describe('PATCH /users/:id', () => {
		it('should fail if user doesnt exists', async () => {
			await createDBTestUser();
			const fakeId = 'user_1';

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.patch(`/api/v1/admin/users/${fakeId}`).send({
				name: 'juan',
			});

			expect(res.statusCode).toEqual(404);
			expect(res.body).toHaveProperty('success', false);
			expect(res.body.error).toStrictEqual({
				message: 'User not found',
				code: 'NOT_FOUND',
			});
		});

		it('should not update email if the new email is already in use', async () => {
			const user1 = await createDBTestUser();
			const user2 = await createDBTestUser();

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.patch(`/api/v1/admin/users/${user1.id}`).send({
				email: user2.email,
			});

			expect(res.statusCode).toEqual(409);
			expect(res.body).toHaveProperty('success', false);
			expect(res.body.error).toStrictEqual({
				message: 'Email is already in use',
				code: 'EMAIL_TAKEN',
			});
		});

		it('should update only email, not name', async () => {
			const user = await createDBTestUser();
			const newEmail = 'new@test.com';

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.patch(`/api/v1/admin/users/${user.id}`).send({
				name: undefined,
				email: newEmail.toUpperCase(),
			});

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('success', true);
			expect(res.body.data).toStrictEqual({
				id: expect.any(String),
				username: user.username,
				email: newEmail,
				name: null,
				role: 'USER',
				isActive: user.isActive,
				createdAt: expect.any(String),
				updatedAt: expect.any(String),
			});
		});

		it('should update only name, not email', async () => {
			const user = await createDBTestUser({name: 'juan'});

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.patch(`/api/v1/admin/users/${user.id}`).send({
				name: '',
				email: undefined,
			});

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('success', true);
			expect(res.body.data).toStrictEqual({
				id: expect.any(String),
				username: user.username,
				email: user.email,
				name: '',
				role: 'USER',
				isActive: user.isActive,
				createdAt: expect.any(String),
				updatedAt: expect.any(String),
			});
		});

		it('should update and hash password', async () => {
			const user = await createDBTestUser();
			const newPassword = 'NewPassword123!';

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.patch(`/api/v1/admin/users/${user.id}`).send({
				password: newPassword,
			});

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('success', true);
			expect(res.body.data).toStrictEqual({
				id: expect.any(String),
				username: user.username,
				email: user.email,
				name: null,
				role: 'USER',
				isActive: user.isActive,
				createdAt: expect.any(String),
				updatedAt: expect.any(String),
			});

			const dbUser = await getUserByEmail(user.email);
			expect(dbUser?.password).not.toBe(newPassword);

			const isValid = await comparePassword(newPassword, dbUser!.password);
			expect(isValid).toBe(true);
		});
	});

	describe('PATCH /users/:id/deactivate', () => {
		it('should fail if user doesnt exists', async () => {
			await createDBTestUser();
			const fakeId = 'user_1';

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.patch(`/api/v1/admin/users/${fakeId}/deactivate`);

			expect(res.statusCode).toEqual(404);
			expect(res.body).toHaveProperty('success', false);
			expect(res.body.error).toStrictEqual({
				message: 'User not found',
				code: 'NOT_FOUND',
			});
		});

		it('should deactivate user and invalidate his sessions', async () => {
			const user = await createDBTestUser();

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.patch(
				`/api/v1/admin/users/${user.id}/deactivate`,
			);

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('success', true);

			expect(res.body.data).toStrictEqual({
				id: expect.any(String),
				username: user.username,
				email: user.email,
				name: null,
				role: 'USER',
				isActive: !user.isActive,
				createdAt: expect.any(String),
				updatedAt: expect.any(String),
			});
		});
	});

	describe('PATCH /users/:id/reactivate', () => {
		it('should fail if user doesnt exists', async () => {
			await createDBTestUser();
			const fakeId = 'user_1';

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.patch(`/api/v1/admin/users/${fakeId}/reactivate`);

			expect(res.statusCode).toEqual(404);
			expect(res.body).toHaveProperty('success', false);
			expect(res.body.error).toStrictEqual({
				message: 'User not found',
				code: 'NOT_FOUND',
			});
		});

		it('should activate an user', async () => {
			const user = await createDBTestUser({isActive: false});

			const adminUser = await createDBTestUser({role: 'ADMIN'});
			await loginWithAgent(agent, adminUser.email, adminUser.password);

			const res = await agent.patch(
				`/api/v1/admin/users/${user.id}/reactivate`,
			);

			expect(res.statusCode).toEqual(200);
			expect(res.body).toHaveProperty('success', true);

			expect(res.body.data).toStrictEqual({
				id: expect.any(String),
				username: user.username,
				email: user.email,
				name: null,
				role: 'USER',
				isActive: !user.isActive,
				createdAt: expect.any(String),
				updatedAt: expect.any(String),
			});
		});
	});
});
