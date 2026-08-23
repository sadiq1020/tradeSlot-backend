import type { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { WhatsAppServices } from './whatsapp.service.js';
import { config } from '../../config/index.js';

const verifyWebhook = (req: Request, res: Response): void => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === config.whatsapp.verifyToken) {
    res.status(200).send(challenge);
  } else {
    res.status(403).json({ error: 'Webhook verification failed' });
  }
};

const handleWebhook = catchAsync(async (req, res) => {
  const result = await WhatsAppServices.handleIncomingMessage(req.body);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'WhatsApp webhook processed successfully',
    data: result,
  });
});

const sendMessage = catchAsync(async (req, res) => {
  const { to, text } = req.body;
  const result = await WhatsAppServices.sendMessage(to, text);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'WhatsApp message dispatched successfully',
    data: result,
  });
});

export const WhatsAppControllers = {
  verifyWebhook,
  handleWebhook,
  sendMessage,
};
