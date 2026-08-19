import { Router } from 'express';
import { getCustomers } from './customer.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

router.get('/', requireAuth, getCustomers);

export const customerRoutes = router;
