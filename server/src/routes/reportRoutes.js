import { Router } from 'express';
import requireAuth from '../middleware/auth.js';
import requireAdmin from '../middleware/admin.js';
import { adminReport, submitReport, userReport } from '../controllers/reportController.js';

const router = Router();
router.get('/me', requireAuth, userReport);
router.post('/', requireAuth, submitReport);
router.get('/admin', requireAuth, requireAdmin, adminReport);
export default router;
