import { Router } from 'express';
import { changePassword, forgotPassword, login, me, register, updateProfile, verifyEmail } from '../controllers/authController.js';
import requireAuth from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/verify-email', verifyEmail);
router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, updateProfile);
router.patch('/password', requireAuth, changePassword);

export default router;
