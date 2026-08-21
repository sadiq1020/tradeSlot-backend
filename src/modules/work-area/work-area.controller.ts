import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { WorkAreaServices } from './work-area.service.js';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { AppError } from '../../errors/AppError.js';

const setWorkArea = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  if (!traderId) {
    throw new AppError('Unauthorized: Please log in', 401);
  }

  const result = await WorkAreaServices.setWorkArea(traderId, req.body);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Daily work area saved successfully',
    data: result,
  });
});

const getWorkArea = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  if (!traderId) {
    throw new AppError('Unauthorized: Please log in', 401);
  }

  const date = String(req.params.date);
  const result = await WorkAreaServices.getWorkArea(traderId, date);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: result
      ? 'Work area retrieved successfully'
      : 'No work area configured for this date',
    data: result,
  });
});

const getAllWorkAreas = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  if (!traderId) {
    throw new AppError('Unauthorized: Please log in', 401);
  }

  const result = await WorkAreaServices.getAllWorkAreas(traderId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'All scheduled work areas retrieved successfully',
    data: result,
  });
});

const deleteWorkArea = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  if (!traderId) {
    throw new AppError('Unauthorized: Please log in', 401);
  }

  const date = String(req.params.date);
  await WorkAreaServices.deleteWorkArea(traderId, date);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Work area deleted successfully for date: ' + date,
  });
});

export const WorkAreaControllers = {
  setWorkArea,
  getWorkArea,
  getAllWorkAreas,
  deleteWorkArea,
};
