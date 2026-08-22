export interface ICreateCheckoutPayload {
  bookingId: string;
  successUrl?: string;
  cancelUrl?: string;
}

export interface IOnboardingLinkResponse {
  accountId: string;
  onboardingUrl: string;
  stripeOnboarded: boolean;
}

export interface IConnectStatusResponse {
  accountId: string | null;
  stripeOnboarded: boolean;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
}

export interface ICheckoutSessionResponse {
  sessionId: string;
  checkoutUrl: string | null;
  amount: number;
  applicationFeeAmount: number;
  currency: string;
  bookingId: string;
}
