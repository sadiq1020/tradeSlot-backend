import type { Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { WorkAreaService } from './work-area.service.js';
import { sendResponse } from '../../utils/response.js';

export const setWorkArea = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const traderId = req.user?.userId || 'dummy_id';
    const { date, areaLabel } = req.body;
    const result = await WorkAreaService.setWorkArea(traderId, date, areaLabel);

    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: 'Work area set successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getWorkArea = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const traderId = req.user?.userId || 'dummy_id';
    const date = req.query.date as string;
    const result = await WorkAreaService.getWorkArea(traderId, date);

    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: 'Work area retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
