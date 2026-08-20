import { Router } from 'express';
import { AuthRoutes } from '../modules/auth/auth.routes.js';
import { TraderRoutes } from '../modules/trader/trader.routes.js';
import { workAreaRoutes } from '../modules/work-area/work-area.routes.js';
import { bookingRoutes } from '../modules/booking/booking.routes.js';
import { whatsappRoutes } from '../modules/whatsapp/whatsapp.routes.js';
import { webchatRoutes } from '../modules/webchat/webchat.routes.js';
import { paymentRoutes } from '../modules/payment/payment.routes.js';
import { customerRoutes } from '../modules/customer/customer.routes.js';

const router = Router();

const moduleRoutes = [
  { path: '/auth', route: AuthRoutes },
  { path: '/traders', route: TraderRoutes },
  { path: '/work-areas', route: workAreaRoutes },
  { path: '/bookings', route: bookingRoutes },
  { path: '/whatsapp', route: whatsappRoutes },
  { path: '/webchat', route: webchatRoutes },
  { path: '/payments', route: paymentRoutes },
  { path: '/customers', route: customerRoutes },
];

moduleRoutes.forEach((item) => {
  router.use(item.path, item.route);
});

export const apiRoutes = router;
