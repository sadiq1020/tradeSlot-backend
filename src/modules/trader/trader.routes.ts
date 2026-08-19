import { Router } from 'express';
import { getProfile } from './trader.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

router.get('/profile', requireAuth, getProfile);

export const traderRoutes = router;
