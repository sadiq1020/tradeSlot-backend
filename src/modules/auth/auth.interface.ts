export interface ILoginPayload {
  email: string;
  password: string;
}

export interface IAuthTraderResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  stripeAccountId: string | null;
  stripeOnboarded: boolean;
  businessId: string | null;
}

export interface ILoginResponse {
  accessToken: string;
  refreshToken: string;
  trader: IAuthTraderResponse;
}

export interface IRefreshTokenResponse {
  accessToken: string;
}
