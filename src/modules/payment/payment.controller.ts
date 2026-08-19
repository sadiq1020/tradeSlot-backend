import express, { type Request, type Response, type NextFunction } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { PaymentService } from './payment.service.js';
import { sendResponse } from '../../utils/response.js';

export const startOnboarding = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const traderId = req.user?.userId || 'dummy_id';
    const result = await PaymentService.createConnectAccount(traderId);

    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: 'Stripe onboarding link generated',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const createCheckout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { bookingId, traderAccountId } = req.body;
    const session = await PaymentService.createCheckoutSession(bookingId, traderAccountId);

    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: 'Checkout session created',
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

export const handleStripeWebhook = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const sig = req.headers['stripe-signature'] as string;
    const result = await PaymentService.handleWebhookEvent(req.body, sig);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
