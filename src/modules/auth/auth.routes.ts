import { Router } from 'express';
import { AuthControllers } from './auth.controller.js';
import { requireAuth } from '../../middlewares/auth.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { AuthValidation } from './auth.validation.js';

const router = Router();

router.post('/login', validateRequest(AuthValidation.loginSchema), AuthControllers.login);
router.post('/refresh', validateRequest(AuthValidation.refreshTokenSchema), AuthControllers.refresh);
router.post('/logout', AuthControllers.logout);
router.get('/me', requireAuth, AuthControllers.getMe);

export const AuthRoutes = router;
