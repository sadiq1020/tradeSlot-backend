import axios from 'axios';
import { BookingIntakeServices } from '../channel/booking-intake.service.js';
import type { INormalizedMessage } from '../channel/channel.interface.js';
import { config } from '../../config/index.js';

const normalizePayload = (body: Record<string, any>): INormalizedMessage => {
  // Support both direct test JSON payloads and nested Meta Cloud API webhook payloads
  const entry = body?.entry?.[0];
  const changes = entry?.changes?.[0];
  const value = changes?.value;
  const message = value?.messages?.[0];

  const sender =
    message?.from || (body?.from as string) || (body?.sender as string) || '+447123456789';
  const content =
    message?.text?.body ||
    (body?.text as string) ||
    (body?.content as string) ||
    'Hello from WhatsApp';

  return {
    sender,
    channel: 'WHATSAPP',
    content,
    timestamp: new Date(),
    rawPayload: body,
  };
};

const sendMessage = async (to: string, text: string) => {
  const { phoneNumberId, accessToken } = config.whatsapp;

  console.log(`[WhatsApp Outbound] 📤 Attempting to send message to ${to}...`);

  if (
    accessToken &&
    phoneNumberId &&
    accessToken !== 'placeholder_access_token' &&
    phoneNumberId !== 'placeholder_phone_id'
  ) {
    try {
      const response = await axios.post(
        `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'text',
          text: { body: text },
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
      console.log(`[WhatsApp Cloud API Success] ✅ Message dispatched to ${to} (ID: ${response.data?.messages?.[0]?.id})`);
      return { success: true, messageId: response.data?.messages?.[0]?.id };
    } catch (error: any) {
      console.error('[WhatsApp Cloud API Error]:', error?.response?.data || error.message);
      return { success: false, error: error?.response?.data || error.message };
    }
  }

  console.log(`[WhatsApp Mock Dispatch] To: ${to} | Message: "${text}"`);
  return { success: true, mode: 'mock' };
};

const handleIncomingMessage = async (payload: Record<string, any>) => {
  // If this is a delivery / read status update from Meta, ignore gracefully
  const isStatusUpdate = !!payload?.entry?.[0]?.changes?.[0]?.value?.statuses;
  if (isStatusUpdate) {
    return { status: 'status_update_acknowledged' };
  }

  const normalized = normalizePayload(payload);
  const result = await BookingIntakeServices.processIncomingMessage(normalized);

  // Automatically dispatch the bot's calculated reply to the customer's WhatsApp!
  if (result.reply && normalized.sender) {
    await sendMessage(normalized.sender, result.reply);
  }

  return result;
};

export const WhatsAppServices = {
  normalizePayload,
  handleIncomingMessage,
  sendMessage,
};
