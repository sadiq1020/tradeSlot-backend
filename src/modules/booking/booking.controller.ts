import type { BookingStatus } from '@prisma/client';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { BookingServices } from './booking.service.js';
import type { AuthenticatedRequest } from '../../middlewares/auth.js';
import { AppError } from '../../errors/AppError.js';

const createBooking = catchAsync(async (req, res) => {
  const result = await BookingServices.createBooking(req.body);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'Booking created successfully with travel-time buffer reserved',
    data: result,
  });
});

const getAvailability = catchAsync(async (req, res) => {
  const date = String(req.query.date);
  const durationMinutes = req.query.durationMinutes
    ? parseInt(String(req.query.durationMinutes), 10)
    : undefined;
  const bufferMinutes = req.query.bufferMinutes
    ? parseInt(String(req.query.bufferMinutes), 10)
    : undefined;
  const traderId = req.query.traderId ? String(req.query.traderId) : undefined;

  const result = await BookingServices.getAvailableSlots({
    date,
    durationMinutes,
    bufferMinutes,
    traderId,
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Available slots calculated successfully with travel buffer',
    data: result,
  });
});

const getBookings = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  const date = req.query.date ? String(req.query.date) : undefined;
  const status = req.query.status as BookingStatus | undefined;
  const customerId = req.query.customerId ? String(req.query.customerId) : undefined;

  const result = await BookingServices.listBookings({
    traderId,
    date,
    status,
    customerId,
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Bookings retrieved successfully',
    data: result,
  });
});

const getBookingById = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  const bookingId = String(req.params.id);

  const result = await BookingServices.getBookingById(bookingId, traderId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Booking details retrieved successfully',
    data: result,
  });
});

const updateBookingStatus = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  const bookingId = String(req.params.id);
  const status = req.body.status as BookingStatus;

  const result = await BookingServices.updateBookingStatus(bookingId, status, traderId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: `Booking status transitioned to ${status}`,
    data: result,
  });
});

const cancelBooking = catchAsync(async (req: AuthenticatedRequest, res) => {
  const traderId = req.user?.userId;
  const bookingId = String(req.params.id);

  const result = await BookingServices.updateBookingStatus(bookingId, 'CANCELLED', traderId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Booking cancelled successfully',
    data: result,
  });
});

export const BookingControllers = {
  createBooking,
  getAvailability,
  getBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
};
