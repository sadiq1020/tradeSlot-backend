import { BookingIntakeServices } from '../channel/booking-intake.service.js';
import type { INormalizedMessage } from '../channel/channel.interface.js';

const normalizePayload = (body: {
  senderId: string;
  message: string;
  name?: string;
  email?: string;
}): INormalizedMessage => {
  return {
    sender: body.senderId || 'anonymous_web_user',
    senderName: body.name,
    senderEmail: body.email,
    channel: 'WEBCHAT',
    content: body.message,
    timestamp: new Date(),
    rawPayload: body,
  };
};

const handleMessage = async (body: {
  senderId: string;
  message: string;
  name?: string;
  email?: string;
}) => {
  const normalized = normalizePayload(body);
  return BookingIntakeServices.processIncomingMessage(normalized);
};

export const WebchatServices = {
  normalizePayload,
  handleMessage,
};
