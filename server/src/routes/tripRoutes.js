import { Router } from 'express';
import { approveTripItinerary, cancelTrip, completeTrip, createTrip, deleteTrip, generateTripItinerary, getTrip, getTripShare, inviteToTrip, joinTrip, leaveTrip, listTripSuggestions, listTrips, removeSavedSuggestion, saveTripSuggestion, searchTripLocations, searchTripMedia, startTrip, voteOnItinerary } from '../controllers/tripController.js';
import { acceptDebtSettlement, addExpense, declineDebtSettlement, deleteExpense, listExpenses, requestDebtSettlement, settleDebt, updateExpense } from '../controllers/expenseController.js';
import requireAuth from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/', createTrip);
router.get('/', listTrips);
router.get('/media/search', searchTripMedia);
router.get('/locations/search', searchTripLocations);
router.get('/suggestions', listTripSuggestions);
router.post('/suggestions/save', saveTripSuggestion);
router.delete('/suggestions/saved/:key', removeSavedSuggestion);
router.post('/join/:inviteCode', joinTrip);
router.get('/:id/share', getTripShare);
router.post('/:id/invite', inviteToTrip);
router.post('/:id/itinerary', generateTripItinerary);
router.post('/:id/itinerary/approve', approveTripItinerary);
router.post('/:id/start', startTrip);
router.post('/:id/complete', completeTrip);
router.post('/:id/cancel', cancelTrip);
router.post('/:id/itinerary/vote', voteOnItinerary);
router.post('/:id/leave', leaveTrip);
router.delete('/:id', deleteTrip);
router.get('/:tripId/expenses', listExpenses);
router.post('/:tripId/expenses', addExpense);
router.patch('/:tripId/expenses/:expenseId', updateExpense);
router.delete('/:tripId/expenses/:expenseId', deleteExpense);
router.patch('/:tripId/expenses/settle', settleDebt);
router.post('/:tripId/settlements', requestDebtSettlement);
router.patch('/:tripId/settlements/:settlementId/accept', acceptDebtSettlement);
router.patch('/:tripId/settlements/:settlementId/decline', declineDebtSettlement);
router.get('/:id', getTrip);

export default router;
