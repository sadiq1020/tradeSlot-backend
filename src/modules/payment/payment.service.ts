import Stripe from 'stripe';
import { stripe } from '../../lib/stripe.js';
import { config } from '../../config/index.js';
import prisma from '../../lib/prisma.js';
import { AppError } from '../../errors/AppError.js';
import type {
  ICreateCheckoutPayload,
  IOnboardingLinkResponse,
  IConnectStatusResponse,
  ICheckoutSessionResponse,
} from './payment.interface.js';

const createConnectAccount = async (traderId: string): Promise<IOnboardingLinkResponse> => {
  const trader = await prisma.trader.findUnique({
    where: { id: traderId },
  });

  if (!trader) {
    throw new AppError('Trader not found', 404);
  }

  let stripeAccountId = trader.stripeAccountId;

  // 1. If trader has no connected Stripe account yet, create one
  if (!stripeAccountId) {
    try {
      const account = await stripe.accounts.create({
        type: 'express',
        email: trader.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        business_type: 'individual',
        metadata: {
          traderId: trader.id,
        },
      });

      stripeAccountId = account.id;

      await prisma.trader.update({
        where: { id: trader.id },
        data: { stripeAccountId },
      });
    } catch (error: any) {
      throw new AppError(`Stripe Connect account creation failed: ${error.message}`, 500);
    }
  }

  // 2. Generate Account Link for Express Onboarding
  try {
    const accountLink = await stripe.accountLinks.create({
      account: stripeAccountId,
      refresh_url: config.stripe.connectRefreshUrl,
      return_url: config.stripe.connectReturnUrl,
      type: 'account_onboarding',
    });

    return {
      accountId: stripeAccountId,
      onboardingUrl: accountLink.url,
      stripeOnboarded: trader.stripeOnboarded,
    };
  } catch (error: any) {
    throw new AppError(`Stripe onboarding link generation failed: ${error.message}`, 500);
  }
};

const getConnectStatus = async (traderId: string): Promise<IConnectStatusResponse> => {
  const trader = await prisma.trader.findUnique({
    where: { id: traderId },
  });

  if (!trader || !trader.stripeAccountId) {
    return {
      accountId: null,
      stripeOnboarded: false,
      chargesEnabled: false,
      payoutsEnabled: false,
      detailsSubmitted: false,
    };
  }

  try {
    const account = await stripe.accounts.retrieve(trader.stripeAccountId);
    const chargesEnabled = account.charges_enabled;
    const payoutsEnabled = account.payouts_enabled;
    const detailsSubmitted = account.details_submitted;
    const isFullyOnboarded = chargesEnabled && detailsSubmitted;

    // Update database status if changed
    if (trader.stripeOnboarded !== isFullyOnboarded) {
      await prisma.trader.update({
        where: { id: trader.id },
        data: { stripeOnboarded: isFullyOnboarded },
      });
    }

    return {
      accountId: trader.stripeAccountId,
      stripeOnboarded: isFullyOnboarded,
      chargesEnabled,
      payoutsEnabled,
      detailsSubmitted,
    };
  } catch (error: any) {
    throw new AppError(`Failed to fetch Stripe Connect status: ${error.message}`, 500);
  }
};

const createCheckoutSession = async (
  payload: ICreateCheckoutPayload
): Promise<ICheckoutSessionResponse> => {
  const booking = await prisma.booking.findUnique({
    where: { id: payload.bookingId },
    include: {
      trader: true,
      customer: true,
    },
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') {
    throw new AppError('This booking is already confirmed and paid', 400);
  }

  if (!booking.trader.stripeAccountId) {
    throw new AppError(
      'Trader has not connected their Stripe account yet. Payouts cannot be routed.',
      400
    );
  }

  const totalAmount = config.stripe.jobFlatFeeCents;
  const applicationFeeAmount = config.stripe.platformFlatFeeCents;
  const currency = config.stripe.currency;

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer_email: booking.customer.email || undefined,
      line_items: [
        {
          price_data: {
            currency,
            unit_amount: totalAmount,
            product_data: {
              name: `TradeSlot Service Booking #${booking.id.slice(-6)}`,
              description: `Confirmed trade appointment for ${booking.customer.name || 'Customer'}`,
            },
          },
          quantity: 1,
        },
      ],
      payment_intent_data: {
        application_fee_amount: applicationFeeAmount,
        transfer_data: {
          destination: booking.trader.stripeAccountId,
        },
        metadata: {
          bookingId: booking.id,
          traderId: booking.trader.id,
          customerId: booking.customerId,
        },
      },
      metadata: {
        bookingId: booking.id,
        traderId: booking.trader.id,
        customerId: booking.customerId,
      },
      success_url:
        payload.successUrl ||
        `${config.clientUrl}/booking/success?session_id={CHECKOUT_SESSION_ID}&booking_id=${booking.id}`,
      cancel_url:
        payload.cancelUrl ||
        `${config.clientUrl}/booking/cancelled?booking_id=${booking.id}`,
    });

    return {
      sessionId: session.id,
      checkoutUrl: session.url,
      amount: totalAmount,
      applicationFeeAmount,
      currency,
      bookingId: booking.id,
    };
  } catch (error: any) {
    throw new AppError(`Stripe Checkout Session creation failed: ${error.message}`, 500);
  }
};

const handleWebhookEvent = async (rawBody: Buffer | string, signature?: string) => {
  if (!signature) {
    throw new AppError('Stripe webhook signature missing', 400);
  }

  if (!config.stripe.webhookSecret) {
    throw new AppError('Stripe webhook secret is not configured in .env', 500);
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, config.stripe.webhookSecret);
  } catch (error: any) {
    console.error(`[Stripe Webhook] Signature verification failed: ${error.message}`);
    throw new AppError(`Webhook signature verification failed: ${error.message}`, 400);
  }

  console.log(`[Stripe Webhook] Received event: ${event.type} (${event.id})`);

  // Idempotency check: check if this Stripe event ID has already been processed
  const existingPayment = await prisma.payment.findUnique({
    where: { stripeEventId: event.id },
  });

  if (existingPayment) {
    console.log(`[Stripe Webhook] Event ${event.id} already processed. Skipping.`);
    return { received: true, message: 'Event already processed' };
  }

  // Handle Checkout Completion
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const bookingId = session.metadata?.bookingId;

    if (bookingId) {
      const paymentIntentId =
        typeof session.payment_intent === 'string' ? session.payment_intent : null;

      // 1. Transition booking to CONFIRMED
      const booking = await prisma.booking.update({
        where: { id: bookingId },
        data: { status: 'CONFIRMED' },
        include: { trader: true },
      });

      // 2. Persist payment record with idempotency key
      await prisma.payment.upsert({
        where: { bookingId },
        update: {
          stripePaymentIntentId: paymentIntentId,
          status: 'SUCCEEDED',
          stripeEventId: event.id,
          amount: config.stripe.jobFlatFeeCents,
          applicationFeeAmount: config.stripe.platformFlatFeeCents,
        },
        create: {
          bookingId,
          stripePaymentIntentId: paymentIntentId,
          stripeAccountId: booking.trader?.stripeAccountId || 'unconnected',
          amount: config.stripe.jobFlatFeeCents,
          applicationFeeAmount: config.stripe.platformFlatFeeCents,
          status: 'SUCCEEDED',
          stripeEventId: event.id,
        },
      });

      console.log(`[Stripe Webhook] ✅ Booking #${bookingId} confirmed & payment recorded.`);
    }
  }

  // Handle Payment Intent Succeeded
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const bookingId = paymentIntent.metadata?.bookingId;

    if (bookingId) {
      const booking = await prisma.booking.update({
        where: { id: bookingId },
        data: { status: 'CONFIRMED' },
        include: { trader: true },
      });

      await prisma.payment.upsert({
        where: { bookingId },
        update: {
          stripePaymentIntentId: paymentIntent.id,
          status: 'SUCCEEDED',
          stripeEventId: event.id,
          amount: paymentIntent.amount || config.stripe.jobFlatFeeCents,
          applicationFeeAmount:
            paymentIntent.application_fee_amount || config.stripe.platformFlatFeeCents,
        },
        create: {
          bookingId,
          stripePaymentIntentId: paymentIntent.id,
          stripeAccountId:
            (paymentIntent.transfer_data?.destination as string) ||
            booking.trader?.stripeAccountId ||
            'unconnected',
          amount: paymentIntent.amount || config.stripe.jobFlatFeeCents,
          applicationFeeAmount:
            paymentIntent.application_fee_amount || config.stripe.platformFlatFeeCents,
          status: 'SUCCEEDED',
          stripeEventId: event.id,
        },
      });

      console.log(`[Stripe Webhook] ✅ Booking #${bookingId} payment succeeded via PaymentIntent.`);
    }
  }

  // Handle Connected Account Updates
  if (event.type === 'account.updated') {
    const account = event.data.object as Stripe.Account;
    const trader = await prisma.trader.findFirst({
      where: { stripeAccountId: account.id },
    });

    if (trader) {
      const isFullyOnboarded = account.charges_enabled && account.details_submitted;
      await prisma.trader.update({
        where: { id: trader.id },
        data: { stripeOnboarded: isFullyOnboarded },
      });
      console.log(
        `[Stripe Webhook] Updated onboarding status for Trader ${trader.email}: ${isFullyOnboarded}`
      );
    }
  }

  return { received: true, eventType: event.type };
};

export const PaymentServices = {
  createConnectAccount,
  getConnectStatus,
  createCheckoutSession,
  handleWebhookEvent,
};
