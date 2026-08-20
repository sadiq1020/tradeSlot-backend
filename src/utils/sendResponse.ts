import type { Response } from 'express';

export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode?: number;
  message?: string;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPage?: number;
  };
}

export const sendResponse = <T>(res: Response, responseData: ApiResponse<T>): void => {
  const statusCode = responseData.statusCode || 200;
  res.status(statusCode).json({
    success: responseData.success ?? true,
    statusCode,
    message: responseData.message,
    data: responseData.data,
    ...(responseData.meta && { meta: responseData.meta }),
  });
};

export default sendResponse;
