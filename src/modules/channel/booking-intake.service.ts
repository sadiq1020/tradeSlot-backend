import type { NormalizedMessage, IntakeResult } from '../../types/index.js';
import { BookingService } from '../booking/booking.service.js';

export class BookingIntakeService {
  /**
   * Unified entry point for all channels (WhatsApp, Webchat, etc.)
   * Takes a normalized message and forwards it to the core booking engine.
   */
  public static async processIncomingMessage(message: NormalizedMessage): Promise<IntakeResult> {
    console.log(`[BookingIntake] Processing incoming message from ${message.channel} (${message.sender})`);
    return BookingService.processBookingRequest(message);
  }
}
