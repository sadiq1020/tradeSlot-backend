export class PaymentService {
  public static async createConnectAccount(_traderId: string) {
    return {
      accountId: 'acct_dummy_connect_123',
      onboardingUrl: 'https://connect.stripe.com/setup/s/dummy_url',
    };
  }

  public static async createCheckoutSession(_bookingId: string, _traderAccountId: string) {
    return {
      sessionId: 'cs_test_dummy_session_123',
      url: 'https://checkout.stripe.com/pay/cs_test_dummy',
    };
  }

  public static async handleWebhookEvent(_rawBody: Buffer | string, _sig: string) {
    return { received: true };
  }
}
