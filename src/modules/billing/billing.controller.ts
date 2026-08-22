import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { BillingServices } from './billing.service.js';

const getBillingConfig = catchAsync(async (_req, res) => {
  const result = BillingServices.getBillingConfig();

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Billing fee configuration retrieved successfully',
    data: result,
  });
});

const calculateBookingFee = catchAsync(async (req, res) => {
  const bookingId = String(req.params.bookingId);
  const result = await BillingServices.calculateBookingFee(bookingId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Booking fee breakdown calculated successfully',
    data: result,
  });
});

export const BillingControllers = {
  getBillingConfig,
  calculateBookingFee,
};
