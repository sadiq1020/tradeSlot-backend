import type { NormalizedMessage, IntakeResult } from '../../types/index.js';

export class BookingService {
  /**
   * Process a booking request and calculate slot / buffer
   */
  public static async processBookingRequest(message: NormalizedMessage): Promise<IntakeResult> {
    return {
      reply: `Thanks for your message: "${message.content}". We received your booking request via ${message.channel}.`,
    };
  }

  public static async listBookings() {
    return [];
  }
}
