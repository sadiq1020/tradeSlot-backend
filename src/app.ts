import express, { type Application, type Request, type Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

const app: Application = express();

// Stripe webhook requires raw body before express.json() is applied.
// We configure raw body capture on the webhook route in the payment module,
// and apply express.json() for all standard routes.
app.use((req, res, next) => {
  if (req.originalUrl === '/api/v1/payments/webhook') {
    next();
  } else {
    express.json()(req, res, next);
  }
});

app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  })
);

// Root welcome endpoint
app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    name: 'TradeSlot API',
    version: '1.0.0',
    description: 'Multi-channel booking platform for tradespeople',
    status: 'online',
    health: '/health',
  });
});

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'tradeSlot-backend',
  });
});

export default app;
