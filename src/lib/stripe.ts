import Stripe from 'stripe';
import { config } from '../config/index.js';

export const stripe: Stripe = new Stripe(config.stripe.secretKey || process.env.STRIPE_SECRET_KEY || '', {
  typescript: true,
});

export default stripe;
