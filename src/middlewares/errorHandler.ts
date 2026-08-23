import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError.js';
import { config } from '../config/index.js';

interface IErrorSource {
  path: string | number;
  message: string;
}

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'Internal Server Error';
  let errorSources: IErrorSource[] = [
    {
      path: '',
      message: 'Something went wrong',
    },
  ];

  // 1. Zod Validation Errors
  if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation Error';
    errorSources = err.issues.map((issue) => ({
      path: issue.path.join('.').replace(/^(body|query|params|cookies)\./, ''),
      message: issue.message,
    }));
  }
  // 2. Custom AppError
  else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errorSources = [
      {
        path: '',
        message: err.message,
      },
    ];
  }
  // 3. Prisma Unique Constraint Violation (P2002)
  else if (err.code === 'P2002') {
    statusCode = 409;
    const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
    message = `Duplicate key error: A record with this ${target} already exists`;
    errorSources = [
      {
        path: target,
        message,
      },
    ];
  }
  // 4. Prisma Record Not Found (P2025)
  else if (err.code === 'P2025') {
    statusCode = 404;
    message = (err.meta?.cause as string) || 'Record not found in database';
    errorSources = [
      {
        path: '',
        message,
      },
    ];
  }
  // 5. JWT Errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
    errorSources = [
      {
        path: 'authorization',
        message: 'Invalid token provided',
      },
    ];
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired. Please log in again';
    errorSources = [
      {
        path: 'authorization',
        message: 'Token expired',
      },
    ];
  }
  // 6. Generic Native Errors
  else if (err instanceof Error) {
    message = err.message;
    errorSources = [
      {
        path: '',
        message: err.message,
      },
    ];
  }

  // Log 500 server errors
  if (statusCode >= 500) {
    console.error(`[Server Error] ${statusCode} - ${message}`);
    if (err.stack) console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errorSources,
    ...(config.env === 'development' && statusCode >= 500 && { stack: err.stack }),
  });
};
