import { Router } from 'express';
import { dashboardAnalytics } from '../controllers/analyticsController.js';
import requireAuth from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/dashboard', dashboardAnalytics);

export default router;
