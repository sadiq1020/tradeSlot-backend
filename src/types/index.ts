export type ChannelType = 'WHATSAPP' | 'WEBCHAT';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface NormalizedMessage {
  sender: string;
  channel: ChannelType;
  content: string;
  timestamp: string | Date;
  rawPayload?: Record<string, unknown>;
  customerId?: string;
}

export interface IntakeResult {
  reply: string;
  bookingId?: string;
  slotOffered?: {
    date: string;
    slotStart: string;
    slotEnd: string;
    bufferMinutes: number;
  };
  checkoutUrl?: string;
}
