import { Router } from 'express';
import { BillingControllers } from './billing.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

// Public billing configuration overview
router.get('/config', BillingControllers.getBillingConfig);

// Calculate fee breakdown for a specific booking (authenticated trader)
router.get('/calculate/:bookingId', requireAuth, BillingControllers.calculateBookingFee);

export const BillingRoutes = router;
export const billingRoutes = router;
