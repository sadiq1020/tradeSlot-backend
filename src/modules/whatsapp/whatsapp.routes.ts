import { Router } from 'express';
import { WhatsAppControllers } from './whatsapp.controller.js';

const router = Router();

router.get('/webhook', WhatsAppControllers.verifyWebhook);
router.post('/webhook', WhatsAppControllers.handleWebhook);

export const WhatsAppRoutes = router;
export const whatsappRoutes = router;
