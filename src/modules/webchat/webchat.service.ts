import { BookingIntakeService } from '../channel/booking-intake.service.js';
import type { NormalizedMessage } from '../../types/index.js';

export class WebchatService {
  public static normalizePayload(body: { senderId: string; message: string; customerId?: string }): NormalizedMessage {
    return {
      sender: body.senderId || 'anonymous_web_user',
      channel: 'WEBCHAT',
      content: body.message,
      timestamp: new Date(),
      customerId: body.customerId,
      rawPayload: body,
    };
  }

  public static async handleMessage(body: { senderId: string; message: string; customerId?: string }) {
    const normalized = this.normalizePayload(body);
    return BookingIntakeService.processIncomingMessage(normalized);
  }
}
