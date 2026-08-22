export interface IBillingConfig {
  jobFlatFeeCents: number; // e.g. 5000 = $50.00
  platformFlatFeeCents: number; // e.g. 1000 = $10.00
  traderPayoutCents: number; // e.g. 4000 = $40.00
  currency: string;
  formattedJobFee: string;
  formattedPlatformFee: string;
  formattedTraderPayout: string;
}

export interface IBookingFeeCalculation {
  bookingId: string;
  totalAmount: number; // in cents
  applicationFeeAmount: number; // in cents (platform cut)
  traderAmount: number; // in cents (net trader payout)
  currency: string;
  traderId: string;
  traderName: string;
  traderStripeAccountId: string | null;
  description: string;
}
