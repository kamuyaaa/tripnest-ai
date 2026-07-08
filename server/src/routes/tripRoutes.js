import { Router } from 'express';
import { createTrip, getTrip, listTrips, searchTripMedia } from '../controllers/tripController.js';
import requireAuth from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/', createTrip);
router.get('/', listTrips);
router.get('/media/search', searchTripMedia);
router.get('/:id', getTrip);

export default router;
