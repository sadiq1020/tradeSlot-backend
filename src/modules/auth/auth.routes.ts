import { Router } from 'express';
import { login, refresh, logout, getMe } from './auth.controller.js';
import { requireAuth } from '../../middlewares/auth.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { loginSchema, refreshTokenSchema } from './auth.validation.js';

const router = Router();

router.post('/login', validateRequest(loginSchema), login);
router.post('/refresh', validateRequest(refreshTokenSchema), refresh);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);

export const authRoutes = router;
