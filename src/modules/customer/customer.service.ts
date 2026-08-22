import prisma from '../../lib/prisma.js';
import type { Channel } from '@prisma/client';
import { AppError } from '../../errors/AppError.js';

interface ICreateCustomerInput {
  name: string;
  phone?: string;
  email?: string;
}

interface IFindOrCreateCustomerParams {
  sender: string;
  channel: Channel;
  name?: string;
  email?: string;
}

const createCustomer = async (payload: ICreateCustomerInput) => {
  const normalizedPhone = payload.phone?.trim();
  const normalizedEmail = payload.email?.toLowerCase().trim();

  if (normalizedPhone) {
    const existingByPhone = await prisma.customer.findUnique({
      where: { phone: normalizedPhone },
    });
    if (existingByPhone) {
      throw new AppError('Customer with this phone number already exists', 409);
    }
  }

  return prisma.customer.create({
    data: {
      name: payload.name.trim(),
      phone: normalizedPhone || null,
      email: normalizedEmail || null,
    },
  });
};

const findOrCreateCustomer = async ({
  sender,
  channel,
  name,
  email,
}: IFindOrCreateCustomerParams) => {
  const normalizedSender = sender.trim();

  // If WhatsApp, sender is phone number
  if (channel === 'WHATSAPP') {
    const existingCustomer = await prisma.customer.findUnique({
      where: { phone: normalizedSender },
    });

    if (existingCustomer) {
      if ((!existingCustomer.name && name) || (!existingCustomer.email && email)) {
        return prisma.customer.update({
          where: { id: existingCustomer.id },
          data: {
            ...(name && !existingCustomer.name && { name }),
            ...(email && !existingCustomer.email && { email }),
          },
        });
      }
      return existingCustomer;
    }

    return prisma.customer.create({
      data: {
        phone: normalizedSender,
        name: name || 'WhatsApp User',
        email: email || null,
      },
    });
  }

  // If WEBCHAT
  if (email) {
    const existingByEmail = await prisma.customer.findFirst({
      where: { email: email.toLowerCase().trim() },
    });

    if (existingByEmail) {
      return existingByEmail;
    }
  }

  // Check if customer exists by phone (if sender is phone number)
  const isPhoneNumber = /^\+?[0-9]{7,15}$/.test(normalizedSender.replace(/\s+/g, ''));
  if (isPhoneNumber) {
    const existingByPhone = await prisma.customer.findUnique({
      where: { phone: normalizedSender },
    });

    if (existingByPhone) {
      return existingByPhone;
    }

    return prisma.customer.create({
      data: {
        phone: normalizedSender,
        name: name || 'Web User',
        email: email ? email.toLowerCase().trim() : null,
      },
    });
  }

  // Fallback for Webchat session
  return prisma.customer.create({
    data: {
      name: name || `Webchat User (${normalizedSender.slice(0, 8)})`,
      email: email ? email.toLowerCase().trim() : null,
      phone: null,
    },
  });
};

const getAllCustomers = async () => {
  return prisma.customer.findMany({
    include: {
      _count: {
        select: {
          bookings: true,
          incomingMessages: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

const getCustomerById = async (id: string) => {
  return prisma.customer.findUnique({
    where: { id },
    include: {
      bookings: true,
      incomingMessages: {
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
    },
  });
};

export const CustomerServices = {
  createCustomer,
  findOrCreateCustomer,
  getAllCustomers,
  getCustomerById,
};
