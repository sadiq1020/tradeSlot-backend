import type { Request, Response, NextFunction } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { PaymentServices } from './payment.service.js';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { AppError } from '../../errors/AppError.js';

const createConnectAccount = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  if (!traderId) {
    throw new AppError('Unauthorized: Please log in', 401);
  }

  const result = await PaymentServices.createConnectAccount(traderId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Stripe Connect onboarding link generated successfully',
    data: result,
  });
});

const getConnectStatus = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  if (!traderId) {
    throw new AppError('Unauthorized: Please log in', 401);
  }

  const result = await PaymentServices.getConnectStatus(traderId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Stripe Connect status retrieved successfully',
    data: result,
  });
});

const createCheckoutSession = catchAsync(async (req, res) => {
  const result = await PaymentServices.createCheckoutSession(req.body);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Stripe Checkout Session created successfully',
    data: result,
  });
});

const handleWebhook = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const signature = req.headers['stripe-signature'] as string;
    const result = await PaymentServices.handleWebhookEvent(req.body, signature);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const PaymentControllers = {
  createConnectAccount,
  getConnectStatus,
  createCheckoutSession,
  handleWebhook,
};
