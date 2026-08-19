export class AuthService {
  public static async login(email: string, _password: string) {
    return {
      accessToken: 'dummy_access_token',
      refreshToken: 'dummy_refresh_token',
      trader: {
        id: 'dummy_trader_id',
        email,
        name: 'Trader Name',
      },
    };
  }

  public static async refreshAccessToken(_refreshToken: string) {
    return {
      accessToken: 'new_dummy_access_token',
    };
  }
}
