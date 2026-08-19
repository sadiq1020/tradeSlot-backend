import type { Request, Response, NextFunction } from 'express';
import { WebchatService } from './webchat.service.js';
import { sendResponse } from '../../utils/response.js';

export const sendWebchatMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { senderId, message, customerId } = req.body;
    const result = await WebchatService.handleMessage({ senderId, message, customerId });

    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: 'Message processed',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
