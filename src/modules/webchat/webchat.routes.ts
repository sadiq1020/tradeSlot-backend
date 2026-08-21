import { Router } from 'express';
import { WebchatControllers } from './webchat.controller.js';

const router = Router();

router.post('/message', WebchatControllers.sendWebchatMessage);

export const WebchatRoutes = router;
export const webchatRoutes = router;
