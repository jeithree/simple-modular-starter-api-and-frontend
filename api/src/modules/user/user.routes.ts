import {Router} from 'express';
import {validateBody, validateParams} from '../../middlewares/validation.ts';
import {passwordLimiter, avatarLimiter, changeEmailLimiter} from '../../middlewares/rateLimit.ts';
import {isAuthenticated} from '../../middlewares/auth.ts';
import {
	updateProfileSchema, avatarSchema, changePasswordSchema, changeEmailSchema, sessionParamsSchema,
} from './user.types.ts';
import * as userController from './user.controller.ts';

const router = Router();

router.get('/me', isAuthenticated, userController.getMe);
router.patch(
	'/me',
	isAuthenticated,
	validateBody(updateProfileSchema),
	userController.updateMe,
);
router.patch(
	'/me/email',
	isAuthenticated,
	changeEmailLimiter,
	validateBody(changeEmailSchema),
	userController.changeEmail,
);
router.patch(
	'/me/password',
	isAuthenticated,
	passwordLimiter,
	validateBody(changePasswordSchema),
	userController.changePassword,
);
router.get('/me/avatar', isAuthenticated, userController.getAvatar);
router.put(
	'/me/avatar',
	isAuthenticated,
	avatarLimiter,
	validateBody(avatarSchema),
	userController.updateAvatar,
);
router.get('/me/sessions', isAuthenticated, userController.getSessions);
router.delete(
	'/me/sessions/:id',
	isAuthenticated,
	validateParams(sessionParamsSchema),
	userController.revokeSession,
);
router.delete('/me/sessions', isAuthenticated, userController.killAllSessions);

export default router;
