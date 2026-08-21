import { Router } from 'express';
import { CustomerControllers } from './customer.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

// Protect customer management routes
router.use(requireAuth);

router.get('/', CustomerControllers.getAllCustomers);
router.get('/:id', CustomerControllers.getCustomerById);

export const CustomerRoutes = router;
