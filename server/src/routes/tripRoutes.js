import { Router } from 'express';
import { createTrip, generateTripItinerary, getTrip, getTripShare, inviteToTrip, joinTrip, listTrips, searchTripMedia } from '../controllers/tripController.js';
import { addExpense, listExpenses, settleDebt } from '../controllers/expenseController.js';
import requireAuth from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/', createTrip);
router.get('/', listTrips);
router.get('/media/search', searchTripMedia);
router.post('/join/:inviteCode', joinTrip);
router.get('/:id/share', getTripShare);
router.post('/:id/invite', inviteToTrip);
router.post('/:id/itinerary', generateTripItinerary);
router.get('/:tripId/expenses', listExpenses);
router.post('/:tripId/expenses', addExpense);
router.patch('/:tripId/expenses/settle', settleDebt);
router.get('/:id', getTrip);

export default router;
