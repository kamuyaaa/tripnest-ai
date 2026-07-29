import { Router } from 'express';
import {
  adminLogin,
  adminStats,
  createAdmin,
  deleteUser,
  listActivity,
  listReports,
  listUsers,
  updateAdminCredentials,
  updateUser,
} from '../controllers/adminController.js';
import requireAdmin from '../middleware/admin.js';
import requireAuth from '../middleware/auth.js';

const router = Router();

router.post('/login', adminLogin);
router.post('/register', createAdmin);
router.use(requireAuth, requireAdmin);
router.get('/stats', adminStats);
router.get('/users', listUsers);
router.patch('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.get('/reports', listReports);
router.get('/activity', listActivity);
router.patch('/credentials', updateAdminCredentials);

export default router;
