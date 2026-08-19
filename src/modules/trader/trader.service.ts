import prisma from '../../lib/prisma.js';
import { AppError } from '../../errors/AppError.js';

export class TraderService {
  public static async getProfile(traderId: string) {
    const trader = await prisma.trader.findUnique({
      where: { id: traderId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        stripeAccountId: true,
        stripeOnboarded: true,
        businessId: true,
        business: {
          select: {
            id: true,
            name: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!trader) {
      throw new AppError('Trader not found', 404);
    }

    return trader;
  }
}
