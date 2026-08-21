import { BookingIntakeServices } from '../channel/booking-intake.service.js';
import type { INormalizedMessage } from '../channel/channel.interface.js';

const normalizePayload = (body: Record<string, unknown>): INormalizedMessage => {
  return {
    sender: (body?.from as string) || '+447123456789',
    channel: 'WHATSAPP',
    content: (body?.text as string) || 'Hello from WhatsApp',
    timestamp: new Date(),
    rawPayload: body,
  };
};

const handleIncomingMessage = async (payload: Record<string, unknown>) => {
  const normalized = normalizePayload(payload);
  return BookingIntakeServices.processIncomingMessage(normalized);
};

const sendMessage = async (to: string, text: string) => {
  console.log(`[WhatsAppService] Sending WhatsApp message to ${to}: ${text}`);
  return { success: true };
};

export const WhatsAppServices = {
  normalizePayload,
  handleIncomingMessage,
  sendMessage,
};
