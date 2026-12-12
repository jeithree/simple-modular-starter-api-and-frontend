import {beforeEach, describe, expect, it, vi} from 'vitest';
import {createInitialAdminUser, listUsers, updateUser} from './admin.service.ts';
import {listUsersSchema} from './admin.types.ts';
import {ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_USERNAME} from '../../configs/basics.ts';
import {comparePassword} from '../../helpers/password.ts';

const users = vi.hoisted(() => {
	return {
		findFirst: vi.fn(),
		findUnique: vi.fn(),
		create: vi.fn(),
		update: vi.fn(),
		count: vi.fn(),
		findMany: vi.fn(),
	};
});

vi.mock('../../redisClient.ts', () => {
	return {default: {}};
});

vi.mock('../../prisma.ts', () => {
	return {
		default: {
			user: users,
			$transaction: (run: (tx: {user: typeof users}) => unknown) => {
				return run({user: users});
			},
		},
	};
});

vi.mock('../../helpers/logger.ts', () => {
	return {logger: {error: vi.fn()}};
});

beforeEach(() => {
	vi.resetAllMocks();
});

describe('Initial admin account', () => {
	it('creates one admin with the configured identity and a usable password hash', async () => {
		users.findFirst.mockResolvedValue(null);
		await createInitialAdminUser();

		expect(users.create).toHaveBeenCalledOnce();
		const {data} = users.create.mock.calls[0][0];
		expect(data).toMatchObject({
			role: 'ADMIN',
			username: ADMIN_USERNAME.toLowerCase(),
			email: ADMIN_EMAIL.toLowerCase(),
		});
		expect(data.password).not.toBe(ADMIN_PASSWORD);
		expect(await comparePassword(ADMIN_PASSWORD, data.password)).toBe(true);
	});

	it('leaves an existing admin alone', async () => {
		users.findFirst.mockResolvedValue({id: '1', role: 'ADMIN'});
		await createInitialAdminUser();
		expect(users.create).not.toHaveBeenCalled();
	});

	it('reports a failure to provision the admin', async () => {
		users.findFirst.mockResolvedValue(null);
		users.create.mockRejectedValue(new Error('Database unavailable'));
		await expect(createInitialAdminUser()).rejects.toThrow('Database unavailable');
	});
});

describe('User updates', () => {
	it('allows a user to keep their email with different capitalization', async () => {
		const user = {id: '1', email: 'juan@example.org', name: 'Juan'};
		users.findUnique.mockResolvedValue(user);
		users.update.mockImplementation(({data}) => {
			return {...user, ...data};
		});

		const result = await updateUser(user.id, {
			name: 'Carlos',
			email: 'Juan@Example.org',
		});
		expect(result).toMatchObject({id: user.id, name: 'Carlos', email: user.email});
	});

	it('rejects a conflicting email without saving a partial update', async () => {
		users.findUnique.mockResolvedValueOnce({id: '1', email: 'a@example.org'})
			.mockResolvedValueOnce({id: '2', email: 'b@example.org'});

		await expect(updateUser('1', {email: 'b@example.org', name: 'New'}))
			.rejects.toMatchObject({statusCode: 409, errorCode: 'EMAIL_TAKEN'});
		expect(users.update).not.toHaveBeenCalled();
	});
});

describe('User pages', () => {
	it('returns the final page when the requested page no longer exists', async () => {
		users.count.mockResolvedValue(21);
		users.findMany.mockResolvedValue([{id: 'last'}]);

		const result = await listUsers(listUsersSchema.parse({page: '20'}));
		expect(result).toEqual({users: [{id: 'last'}], total: 21, pages: 2, page: 2});
	});

	it('returns an empty first page for no matches', async () => {
		users.count.mockResolvedValue(0);
		users.findMany.mockResolvedValue([]);
		const result = await listUsers(listUsersSchema.parse({q: 'unmatched'}));
		expect(result).toEqual({users: [], total: 0, pages: 1, page: 1});
	});

	it('rejects unsupported filters and invalid page numbers', () => {
		expect(listUsersSchema.safeParse({sort: 'role'}).success).toBe(false);
		expect(listUsersSchema.safeParse({page: '0'}).success).toBe(false);
	});
});
