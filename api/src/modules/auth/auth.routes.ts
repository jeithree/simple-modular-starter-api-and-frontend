import {Router} from 'express';
import {validateBody} from '../../middlewares/validation.ts';
import {isAuthenticated, isNotAuthenticated} from '../../middlewares/auth.ts';
import {
	registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema,
	verifyEmailSchema, resendVerificationSchema,
} from './auth.types.ts';
import * as rateLimitMiddleware from '../../middlewares/rateLimit.ts';
import * as authController from './auth.controller.ts';

const router = Router();

router.post(
	'/register',
	rateLimitMiddleware.registerLimiter,
	isNotAuthenticated,
	validateBody(registerSchema),
	authController.register,
);
router.post(
	'/verify-email',
	rateLimitMiddleware.verificationLimiter,
	validateBody(verifyEmailSchema),
	authController.verifyEmail,
);
router.post(
	'/resend-verification',
	rateLimitMiddleware.verificationLimiter,
	validateBody(resendVerificationSchema),
	rateLimitMiddleware.resendLimiter,
	authController.resendVerification,
);
router.post(
	'/login',
	rateLimitMiddleware.loginLimiter,
	isNotAuthenticated,
	validateBody(loginSchema),
	rateLimitMiddleware.accountLoginLimiter,
	authController.login,
);
router.post(
	'/forgot-password',
	rateLimitMiddleware.recoveryLimiter,
	validateBody(forgotPasswordSchema),
	rateLimitMiddleware.accountRecoveryLimiter,
	authController.forgotPassword,
);
router.post(
	'/reset-password',
	rateLimitMiddleware.recoveryLimiter,
	validateBody(resetPasswordSchema),
	authController.resetPassword,
);
router.post('/logout', isAuthenticated, authController.logout);
router.get('/session', authController.getSession);

export default router;
