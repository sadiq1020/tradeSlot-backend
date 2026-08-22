import 'dotenv/config';

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  databaseUrl: process.env.DATABASE_URL || '',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'default_access_secret',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '30m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'default_refresh_secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
    connectReturnUrl: process.env.STRIPE_CONNECT_RETURN_URL || 'http://localhost:3000/dashboard/settings?stripe=return',
    connectRefreshUrl: process.env.STRIPE_CONNECT_REFRESH_URL || 'http://localhost:3000/dashboard/settings?stripe=refresh',
    jobFlatFeeCents: parseInt(process.env.JOB_FLAT_FEE_CENTS || '5000', 10), // e.g. 5000 = $50.00
    platformFlatFeeCents: parseInt(process.env.PLATFORM_FLAT_FEE_CENTS || '1000', 10), // e.g. 1000 = $10.00 platform cut
    currency: process.env.STRIPE_CURRENCY || 'usd',
  },
  whatsapp: {
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || '',
  },
};
