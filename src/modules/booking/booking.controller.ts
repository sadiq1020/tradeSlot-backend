import type { Request, Response, NextFunction } from 'express';
import { BookingService } from './booking.service.js';
import { sendResponse } from '../../utils/response.js';

export const getBookings = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const bookings = await BookingService.listBookings();
    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: 'Bookings fetched successfully',
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};
