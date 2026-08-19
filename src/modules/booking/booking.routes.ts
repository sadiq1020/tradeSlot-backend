import { Router } from 'express';
import { getBookings } from './booking.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

router.get('/', requireAuth, getBookings);

export const bookingRoutes = router;
