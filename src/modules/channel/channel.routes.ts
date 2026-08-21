import { Router } from 'express';
import { ChannelControllers } from './channel.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

// Protect audit logs for authenticated trader
router.use(requireAuth);

router.get('/messages', ChannelControllers.getIncomingMessages);

export const ChannelRoutes = router;
