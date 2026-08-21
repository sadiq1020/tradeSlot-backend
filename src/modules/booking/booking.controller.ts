import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { BookingServices } from './booking.service.js';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';

const getBookings = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  const bookings = await BookingServices.listBookings(traderId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Bookings fetched successfully',
    data: bookings,
  });
});

export const BookingControllers = {
  getBookings,
};
