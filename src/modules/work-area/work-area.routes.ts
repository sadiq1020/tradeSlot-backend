import { Router } from 'express';
import { setWorkArea, getWorkArea } from './work-area.controller.js';
import { requireAuth } from '../../middlewares/auth.js';

const router = Router();

router.post('/', requireAuth, setWorkArea);
router.get('/', requireAuth, getWorkArea);

export const workAreaRoutes = router;
