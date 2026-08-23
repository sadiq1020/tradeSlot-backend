import { Router } from 'express';
import { WhatsAppControllers } from './whatsapp.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

// Webhook verification handshake & inbound message receiver
router.get('/webhook', WhatsAppControllers.verifyWebhook);
router.post('/webhook', WhatsAppControllers.handleWebhook);

// Direct outbound WhatsApp message dispatch (Trader authenticated)
router.post('/send', requireAuth, WhatsAppControllers.sendMessage);

export const WhatsAppRoutes = router;
