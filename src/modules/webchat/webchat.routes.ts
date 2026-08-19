import { Router } from 'express';
import { sendWebchatMessage } from './webchat.controller.js';

const router = Router();

router.post('/message', sendWebchatMessage);

export const webchatRoutes = router;
