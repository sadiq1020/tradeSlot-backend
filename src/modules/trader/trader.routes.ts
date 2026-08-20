import { Router } from 'express';
import { TraderControllers } from './trader.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

router.get('/profile', requireAuth, TraderControllers.getProfile);

export const TraderRoutes = router;
