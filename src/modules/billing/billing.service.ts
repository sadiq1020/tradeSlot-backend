import { config } from '../../config/index.js';
import prisma from '../../lib/prisma.js';
import { AppError } from '../../errors/AppError.js';
import type { IBillingConfig, IBookingFeeCalculation } from './billing.interface.js';

const formatCurrency = (cents: number, currency: string = 'usd'): string => {
  const symbol = currency.toLowerCase() === 'gbp' ? '£' : '$';
  return `${symbol}${(cents / 100).toFixed(2)}`;
};

const getBillingConfig = (): IBillingConfig => {
  const jobFlatFeeCents = config.stripe.jobFlatFeeCents;
  const platformFlatFeeCents = config.stripe.platformFlatFeeCents;
  const traderPayoutCents = Math.max(0, jobFlatFeeCents - platformFlatFeeCents);
  const currency = config.stripe.currency;

  return {
    jobFlatFeeCents,
    platformFlatFeeCents,
    traderPayoutCents,
    currency,
    formattedJobFee: formatCurrency(jobFlatFeeCents, currency),
    formattedPlatformFee: formatCurrency(platformFlatFeeCents, currency),
    formattedTraderPayout: formatCurrency(traderPayoutCents, currency),
  };
};

const calculateBookingFee = async (bookingId: string): Promise<IBookingFeeCalculation> => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      trader: {
        select: {
          id: true,
          name: true,
          email: true,
          stripeAccountId: true,
          stripeOnboarded: true,
        },
      },
      customer: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  const billingConfig = getBillingConfig();
  const totalAmount = billingConfig.jobFlatFeeCents;
  const applicationFeeAmount = billingConfig.platformFlatFeeCents;
  const traderAmount = billingConfig.traderPayoutCents;
  const currency = billingConfig.currency;

  const description = `TradeSlot Service Booking #${booking.id.slice(-6)} for ${
    booking.customer.name || 'Customer'
  }`;

  return {
    bookingId: booking.id,
    totalAmount,
    applicationFeeAmount,
    traderAmount,
    currency,
    traderId: booking.trader.id,
    traderName: booking.trader.name,
    traderStripeAccountId: booking.trader.stripeAccountId,
    description,
  };
};

const getPlatformFlatFee = (): number => {
  return config.stripe.platformFlatFeeCents;
};

export const BillingServices = {
  getBillingConfig,
  calculateBookingFee,
  getPlatformFlatFee,
};
