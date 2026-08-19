import type { Request, Response, NextFunction } from 'express';
import { CustomerService } from './customer.service.js';
import { sendResponse } from '../../utils/response.js';

export const getCustomers = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const customers = await CustomerService.listCustomers();
    sendResponse(res, {
      success: true,
      statusCode: 200,
      message: 'Customers fetched successfully',
      data: customers,
    });
  } catch (error) {
    next(error);
  }
};
