import Stripe from 'stripe';
import { config } from '../config/index.js';

export const stripe: Stripe = new Stripe(config.stripe.secretKey || 'sk_test_placeholder', {
  typescript: true,
});

export default stripe;
