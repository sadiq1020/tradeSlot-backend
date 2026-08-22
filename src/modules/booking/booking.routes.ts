import { Router } from 'express';
import { BookingControllers } from './booking.controller.js';
import { requireAuth } from '../../middlewares/auth.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { BookingValidation } from './booking.validation.js';

const router = Router();

// Public / Customer slot availability endpoint
router.get(
  '/availability',
  validateRequest(BookingValidation.getAvailabilitySchema),
  BookingControllers.getAvailability
);

// Create a new booking
router.post(
  '/',
  validateRequest(BookingValidation.createBookingSchema),
  BookingControllers.createBooking
);

// Authenticated trader booking management routes
router.get('/', requireAuth, BookingControllers.getBookings);
router.get('/:id', requireAuth, BookingControllers.getBookingById);
router.patch(
  '/:id/status',
  requireAuth,
  validateRequest(BookingValidation.updateStatusSchema),
  BookingControllers.updateBookingStatus
);
router.post('/:id/cancel', requireAuth, BookingControllers.cancelBooking);

export const BookingRoutes = router;
export const bookingRoutes = router;
