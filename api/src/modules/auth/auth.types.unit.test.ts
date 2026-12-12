import {expect, it} from 'vitest';
import {registerSchema} from './auth.types.ts';
import {changePasswordSchema} from '../user/user.types.ts';
import {updateUserSchema} from '../admin/admin.types.ts';

it('enforces the bcrypt limit in UTF-8 bytes on every new password', () => {
	const password = 'Ab1!' + 'é'.repeat(34);
	expect(registerSchema.shape.password.safeParse(password).success).toBe(true);
	const tooLong = password + 'a';
	expect(registerSchema.shape.password.safeParse(tooLong).success).toBe(false);
	expect(updateUserSchema.safeParse({password: tooLong}).success).toBe(false);
	expect(changePasswordSchema.safeParse({
		currentPassword: 'current', newPassword: tooLong,
	}).success).toBe(false);
});
