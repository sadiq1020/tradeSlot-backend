import { BookingIntakeService } from '../channel/booking-intake.service.js';
import type { NormalizedMessage } from '../../types/index.js';

export class WhatsAppService {
  /**
   * Normalize incoming WhatsApp webhook payload into standard message format
   */
  public static normalizePayload(body: Record<string, unknown>): NormalizedMessage {
    return {
      sender: (body?.from as string) || 'whatsapp_user',
      channel: 'WHATSAPP',
      content: (body?.text as string) || 'Hello from WhatsApp',
      timestamp: new Date(),
      rawPayload: body,
    };
  }

  public static async handleIncomingMessage(payload: Record<string, unknown>) {
    const normalized = this.normalizePayload(payload);
    return BookingIntakeService.processIncomingMessage(normalized);
  }

  public static async sendMessage(to: string, text: string) {
    console.log(`[WhatsAppService] Sending WhatsApp message to ${to}: ${text}`);
    return { success: true };
  }
}
