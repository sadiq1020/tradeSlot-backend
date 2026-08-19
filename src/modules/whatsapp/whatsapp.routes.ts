import { Router } from 'express';
import { verifyWebhook, handleWebhook } from './whatsapp.controller.js';

const router = Router();

router.get('/webhook', verifyWebhook);
router.post('/webhook', handleWebhook);

export const whatsappRoutes = router;
