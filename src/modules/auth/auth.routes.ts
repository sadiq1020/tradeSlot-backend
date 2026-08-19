import { Router } from 'express';
import { login, refresh, logout } from './auth.controller.js';

const router = Router();

router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);

export const authRoutes = router;
