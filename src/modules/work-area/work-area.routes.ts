import { Router } from 'express';
import { WorkAreaControllers } from './work-area.controller.js';
import { requireAuth } from '../../middlewares/auth.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { WorkAreaValidation } from './work-area.validation.js';

const router = Router();

// Protect all work area endpoints for the authenticated trader
router.use(requireAuth);

// Set or update work area for a given day (Upsert)
router.put('/', validateRequest(WorkAreaValidation.setWorkAreaSchema), WorkAreaControllers.setWorkArea);
router.post('/', validateRequest(WorkAreaValidation.setWorkAreaSchema), WorkAreaControllers.setWorkArea);

// Get all scheduled work areas for the trader
router.get('/', WorkAreaControllers.getAllWorkAreas);

// Get work area by specific date
router.get(
  '/:date',
  validateRequest(WorkAreaValidation.getWorkAreaByDateSchema),
  WorkAreaControllers.getWorkArea
);

// Delete work area for a specific date
router.delete(
  '/:date',
  validateRequest(WorkAreaValidation.getWorkAreaByDateSchema),
  WorkAreaControllers.deleteWorkArea
);

export const WorkAreaRoutes = router;
