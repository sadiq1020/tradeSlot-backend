import prisma from '../../lib/prisma.js';
import type { INormalizedMessage } from '../channel/channel.interface.js';

interface IBookingProcessInput extends INormalizedMessage {
  customerId: string;
}

const processBookingRequest = async (data: IBookingProcessInput) => {
  return {
    reply: `Thank you! We received your message: "${data.content}". Our booking engine has registered your request.`,
    customerId: data.customerId,
    channel: data.channel,
  };
};

const listBookings = async (traderId?: string) => {
  return prisma.booking.findMany({
    where: traderId ? { traderId } : undefined,
    include: {
      customer: true,
      payment: true,
    },
    orderBy: { requestedTime: 'desc' },
  });
};

export const BookingServices = {
  processBookingRequest,
  listBookings,
};
