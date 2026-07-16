import { Router } from 'express';
import { generateItinerary } from '../controllers/aiController.js';
import requireAuth from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/itinerary', generateItinerary);

export default router;
