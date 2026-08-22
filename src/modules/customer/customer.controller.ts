import { catchAsync } from '../../utils/catchAsync.js';
import { sendResponse } from '../../utils/sendResponse.js';
import { CustomerServices } from './customer.service.js';
import { AppError } from '../../errors/AppError.js';

const createCustomer = catchAsync(async (req, res) => {
  const result = await CustomerServices.createCustomer(req.body);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'Customer created successfully',
    data: result,
  });
});

const getAllCustomers = catchAsync(async (_req, res) => {
  const result = await CustomerServices.getAllCustomers();

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Customers retrieved successfully',
    data: result,
  });
});

const getCustomerById = catchAsync(async (req, res) => {
  const id = String(req.params.id);
  const result = await CustomerServices.getCustomerById(id);

  if (!result) {
    throw new AppError('Customer not found', 404);
  }

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Customer details retrieved successfully',
    data: result,
  });
});

export const CustomerControllers = {
  createCustomer,
  getAllCustomers,
  getCustomerById,
};
