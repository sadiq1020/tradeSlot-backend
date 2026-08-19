import bcrypt from 'bcrypt';
import prisma from '../../lib/prisma.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../lib/jwt.js';
import { AppError } from '../../errors/AppError.js';

export interface AuthTraderResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  stripeAccountId: string | null;
  stripeOnboarded: boolean;
  businessId: string | null;
}

export class AuthService {
  public static async login(email: string, password: string) {
    const normalizedEmail = email.toLowerCase().trim();

    const trader = await prisma.trader.findUnique({
      where: { email: normalizedEmail },
    });

    if (!trader) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, trader.passwordHash);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    const tokenPayload = {
      userId: trader.id,
      email: trader.email,
      role: 'TRADER',
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    const safeTrader: AuthTraderResponse = {
      id: trader.id,
      name: trader.name,
      email: trader.email,
      phone: trader.phone,
      stripeAccountId: trader.stripeAccountId,
      stripeOnboarded: trader.stripeOnboarded,
      businessId: trader.businessId,
    };

    return {
      accessToken,
      refreshToken,
      trader: safeTrader,
    };
  }

  public static async refreshAccessToken(refreshToken?: string) {
    if (!refreshToken) {
      throw new AppError('Refresh token is required', 401);
    }

    try {
      const decoded = verifyRefreshToken(refreshToken);

      const trader = await prisma.trader.findUnique({
        where: { id: decoded.userId },
      });

      if (!trader) {
        throw new AppError('Trader not found or access revoked', 401);
      }

      const tokenPayload = {
        userId: trader.id,
        email: trader.email,
        role: 'TRADER',
      };

      const newAccessToken = generateAccessToken(tokenPayload);

      return {
        accessToken: newAccessToken,
      };
    } catch {
      throw new AppError('Invalid or expired refresh token', 401);
    }
  }

  public static async getMe(traderId: string): Promise<AuthTraderResponse> {
    const trader = await prisma.trader.findUnique({
      where: { id: traderId },
    });

    if (!trader) {
      throw new AppError('Trader not found', 404);
    }

    return {
      id: trader.id,
      name: trader.name,
      email: trader.email,
      phone: trader.phone,
      stripeAccountId: trader.stripeAccountId,
      stripeOnboarded: trader.stripeOnboarded,
      businessId: trader.businessId,
    };
  }
}
