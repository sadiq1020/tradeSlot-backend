import express, { Router } from 'express';
import { PaymentControllers } from './payment.controller.js';
import { requireAuth } from '../../middlewares/auth.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { PaymentValidation } from './payment.validation.js';

const router = Router();

// Stripe Connect Onboarding & Status (Trader authenticated)
router.post('/connect/onboard', requireAuth, PaymentControllers.createConnectAccount);
router.get('/connect/status', requireAuth, PaymentControllers.getConnectStatus);

// Customer Checkout Session creation
router.post(
  '/checkout',
  validateRequest(PaymentValidation.createCheckoutSchema),
  PaymentControllers.createCheckoutSession
);

// Stripe Webhook receiver (MUST use express.raw for HMAC signature validation)
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  PaymentControllers.handleWebhook
);

export const PaymentRoutes = router;
export const paymentRoutes = router;
