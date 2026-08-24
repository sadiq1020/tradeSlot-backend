import type { Channel, Prisma } from '@prisma/client';
import prisma from '../../lib/prisma.js';
import { CustomerServices } from '../customer/customer.service.js';
import { BookingServices } from '../booking/booking.service.js';
import type { INormalizedMessage, IIntakeResult } from './channel.interface.js';

const processIncomingMessage = async (message: INormalizedMessage): Promise<IIntakeResult> => {
  console.log(`[BookingIntake] 📥 Inbound from ${message.channel} (${message.sender}): "${message.content}"`);

  // 1. Find or create customer record
  const customer = await CustomerServices.findOrCreateCustomer({
    sender: message.sender,
    channel: message.channel,
    name: message.senderName,
    email: message.senderEmail,
  });

  // 2. Persist raw and normalized incoming message for complete audit log
  const rawPayload = (message.rawPayload as Prisma.InputJsonValue) ?? {
    content: message.content,
    sender: message.sender,
    channel: message.channel,
    timestamp: message.timestamp || new Date().toISOString(),
  };

  const incomingMessage = await prisma.incomingMessage.create({
    data: {
      channel: message.channel,
      externalSenderId: message.sender,
      rawPayload,
      normalizedContent: message.content.trim(),
      customerId: customer.id,
    },
  });

  // 3. Forward normalized context to the shared booking engine
  const bookingResult = await BookingServices.processBookingRequest({
    ...message,
    customerId: customer.id,
  });

  return {
    incomingMessageId: incomingMessage.id,
    customerId: customer.id,
    channel: message.channel,
    sender: message.sender,
    reply: bookingResult.reply,
    booking: (bookingResult as any).booking || bookingResult,
    bookingId: (bookingResult as any).bookingId,
  };
};

const getIncomingMessages = async (channel?: Channel) => {
  return prisma.incomingMessage.findMany({
    where: channel ? { channel } : undefined,
    include: {
      customer: true,
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const BookingIntakeServices = {
  processIncomingMessage,
  getIncomingMessages,
};
