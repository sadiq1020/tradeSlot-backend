import { BookingIntakeServices } from '../channel/booking-intake.service.js';
import type { INormalizedMessage } from '../channel/channel.interface.js';

interface IWebchatInput {
  senderId?: string;
  sender?: string;
  sessionId?: string;
  message?: string;
  content?: string;
  text?: string;
  name?: string;
  senderName?: string;
  email?: string;
  senderEmail?: string;
  [key: string]: unknown;
}

const normalizePayload = (body: IWebchatInput): INormalizedMessage => {
  const sender =
    body.senderId ||
    body.sender ||
    body.sessionId ||
    'anonymous_web_user';

  const content =
    body.message ||
    body.content ||
    body.text ||
    '';

  return {
    sender: String(sender),
    senderName: (body.name as string) || (body.senderName as string),
    senderEmail: (body.email as string) || (body.senderEmail as string),
    channel: 'WEBCHAT',
    content: String(content),
    timestamp: new Date(),
    rawPayload: body,
  };
};

const handleMessage = async (body: IWebchatInput) => {
  const normalized = normalizePayload(body);
  return BookingIntakeServices.processIncomingMessage(normalized);
};

export const WebchatServices = {
  normalizePayload,
  handleMessage,
};
