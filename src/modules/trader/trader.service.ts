export class TraderService {
  public static async getProfile(traderId: string) {
    return {
      id: traderId,
      name: 'John Trader',
      email: 'trader@tradeslot.com',
      stripeAccountId: null,
      stripeOnboarded: false,
    };
  }
}
