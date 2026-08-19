import express, { Router } from 'express';
import { startOnboarding, createCheckout, handleStripeWebhook } from './payment.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

router.post('/onboarding', requireAuth, startOnboarding);
router.post('/checkout', createCheckout);
router.post('/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);

export const paymentRoutes = router;
