import { Router } from 'express';
import { CustomerControllers } from './customer.controller.js';
import { requireAuth } from '../../middlewares/auth.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { CustomerValidation } from './customer.validation.js';

const router = Router();

// Protect customer management routes
router.use(requireAuth);

router.post(
  '/',
  validateRequest(CustomerValidation.createCustomerSchema),
  CustomerControllers.createCustomer
);
router.get('/', CustomerControllers.getAllCustomers);
router.get('/:id', CustomerControllers.getCustomerById);

export const CustomerRoutes = router;
