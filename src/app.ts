import express, { type Application, type Request, type Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { apiRoutes } from './routes/index.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { notFound } from './middlewares/notFound.js';
import { config } from './config/index.js';

const app: Application = express();

// Exclude express.json() for Stripe webhook raw-body endpoint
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
    origin: config.clientUrl || 'http://localhost:3000',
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
    apiRoot: '/api/v1',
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

// Application API routes
app.use('/api/v1', apiRoutes);

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

export default app;
