import type { Channel } from '@prisma/client';

export interface INormalizedMessage {
  sender: string; // phone number (e.g. "+447123456789") or webchat sender/session ID
  senderName?: string;
  senderEmail?: string;
  channel: Channel; // 'WHATSAPP' | 'WEBCHAT'
  content: string; // raw or cleaned text message
  timestamp?: string | Date;
  rawPayload?: Record<string, unknown> | unknown;
}

export interface IIntakeResult {
  incomingMessageId: string;
  customerId: string;
  channel: Channel;
  sender: string;
  reply: string;
  booking?: unknown;
  bookingId?: string;
  checkoutUrl?: string;
}
