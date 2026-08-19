import type { Request, Response, NextFunction } from 'express';
import { WhatsAppService } from './whatsapp.service.js';
import { config } from '../../config/index.js';
import { sendResponse } from '../../utils/response.js';

export const verifyWebhook = (req: Request, res: Response): void => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === config.whatsapp.verifyToken) {
    res.status(200).send(challenge);
  } else {
    res.status(403).json({ error: 'Webhook verification failed' });
  }
};

export const handleWebhook = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await WhatsAppService.handleIncomingMessage(req.body);
    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: 'WhatsApp webhook processed',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
