import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { WebchatServices } from './webchat.service.js';

const sendWebchatMessage = catchAsync(async (req, res) => {
  const { senderId, message, name, email } = req.body;
  const result = await WebchatServices.handleMessage({ senderId, message, name, email });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Webchat message processed successfully',
    data: result,
  });
});

export const WebchatControllers = {
  sendWebchatMessage,
};
