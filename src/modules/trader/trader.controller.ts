import type { Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { TraderService } from './trader.service.js';
import { sendResponse } from '../../utils/response.js';

export const getProfile = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const traderId = req.user?.userId || 'dummy_id';
    const profile = await TraderService.getProfile(traderId);

    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: 'Trader profile retrieved',
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};
