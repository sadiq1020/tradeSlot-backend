import bcrypt from 'bcrypt';
import prisma from '../../lib/prisma.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../lib/jwt.js';
import { AppError } from '../../errors/AppError.js';
import type {
  ILoginPayload,
  ILoginResponse,
  IRefreshTokenResponse,
  IAuthTraderResponse,
} from './auth.interface.js';

const login = async (payload: ILoginPayload): Promise<ILoginResponse> => {
  const normalizedEmail = payload.email.toLowerCase().trim();

  const trader = await prisma.trader.findUnique({
    where: { email: normalizedEmail },
  });

  if (!trader) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(payload.password, trader.passwordHash);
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

  const safeTrader: IAuthTraderResponse = {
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
};

const refreshAccessToken = async (refreshToken?: string): Promise<IRefreshTokenResponse> => {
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
};

const getMe = async (traderId: string): Promise<IAuthTraderResponse> => {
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
};

export const AuthServices = {
  login,
  refreshAccessToken,
  getMe,
};
