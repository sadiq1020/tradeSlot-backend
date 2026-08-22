import { Router } from 'express';
import { AuthRoutes } from '../modules/auth/auth.routes.js';
import { TraderRoutes } from '../modules/trader/trader.routes.js';
import { WorkAreaRoutes } from '../modules/work-area/work-area.routes.js';
import { ChannelRoutes } from '../modules/channel/channel.routes.js';
import { CustomerRoutes } from '../modules/customer/customer.routes.js';
import { BookingRoutes } from '../modules/booking/booking.routes.js';
import { BillingRoutes } from '../modules/billing/billing.routes.js';
import { WhatsAppRoutes } from '../modules/whatsapp/whatsapp.routes.js';
import { WebchatRoutes } from '../modules/webchat/webchat.routes.js';
import { PaymentRoutes } from '../modules/payment/payment.routes.js';

const router = Router();

const moduleRoutes = [
  { path: '/auth', route: AuthRoutes },
  { path: '/traders', route: TraderRoutes },
  { path: '/work-areas', route: WorkAreaRoutes },
  { path: '/channels', route: ChannelRoutes },
  { path: '/customers', route: CustomerRoutes },
  { path: '/bookings', route: BookingRoutes },
  { path: '/billing', route: BillingRoutes },
  { path: '/whatsapp', route: WhatsAppRoutes },
  { path: '/webchat', route: WebchatRoutes },
  { path: '/payments', route: PaymentRoutes },
];

moduleRoutes.forEach((item) => {
  router.use(item.path, item.route);
});

export const apiRoutes = router;
