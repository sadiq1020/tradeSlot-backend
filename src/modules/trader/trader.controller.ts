import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { TraderServices } from './trader.service.js';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { AppError } from '../../errors/AppError.js';

const getProfile = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  if (!traderId) {
    throw new AppError('Unauthorized', 401);
  }

  const profile = await TraderServices.getProfile(traderId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Trader profile retrieved successfully',
    data: profile,
  });
});

export const TraderControllers = {
  getProfile,
};
