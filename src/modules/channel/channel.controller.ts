import type { Channel } from '@prisma/client';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { BookingIntakeServices } from './booking-intake.service.js';

const getIncomingMessages = catchAsync(async (req, res) => {
  const channel = req.query.channel as Channel | undefined;
  const result = await BookingIntakeServices.getIncomingMessages(channel);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Incoming messages retrieved successfully',
    data: result,
  });
});

export const ChannelControllers = {
  getIncomingMessages,
};
