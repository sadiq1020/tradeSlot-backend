import { config } from '../../config/index.js';

export class BillingService {
  /**
   * Get the standard flat booking fee in cents.
   */
  public static getFlatBookingFee(): number {
    return config.stripe.platformFlatFeeCents;
  }
}
