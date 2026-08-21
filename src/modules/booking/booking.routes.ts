import { Router } from 'express';
import { BookingControllers } from './booking.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', BookingControllers.getBookings);

export const BookingRoutes = router;
export const bookingRoutes = router;
