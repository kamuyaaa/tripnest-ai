import Expense from '../models/Expense.js';
import Activity from '../models/Activity.js';
import Report from '../models/Report.js';
import Trip from '../models/Trip.js';
import User from '../models/User.js';
import { logActivity } from '../services/activityService.js';

function userTripFilter(userId) {
  return { $or: [{ creator: userId }, { 'members.user': userId }] };
}

export async function userReport(req, res, next) {
  try {
    const trips = await Trip.find(userTripFilter(req.user._id)).select('_id tripName destination status budget currency groupSize startDate endDate');
    const tripIds = trips.map((trip) => trip._id);
    const expenses = await Expense.find({ trip: { $in: tripIds } }).select('trip amount category');
    const byCategory = expenses.reduce((result, expense) => {
      const category = expense.category || 'other';
      result[category] = (result[category] || 0) + expense.amount;
      return result;
    }, {});
    const totalBudget = trips.reduce((sum, trip) => sum + trip.budget, 0);
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const durations = trips.map((trip) => Math.max(1, Math.round((trip.endDate - trip.startDate) / 86400000) + 1));
    res.json({
      summary: {
        totalTrips: trips.length,
        completedTrips: trips.filter((trip) => trip.status === 'completed').length,
        totalExpenses,
        totalBudget,
        budgetVariance: totalBudget - totalExpenses,
        travelers: trips.reduce((sum, trip) => sum + trip.groupSize, 0),
        totalTripDays: durations.reduce((sum, days) => sum + days, 0),
      },
      expensesByCategory: Object.entries(byCategory).map(([category, amount]) => ({ category, amount })),
      budgetVsActual: trips.map((trip) => ({ trip: trip.tripName, destination: trip.destination, budget: trip.budget, actual: expenses.filter((expense) => String(expense.trip) === String(trip._id)).reduce((sum, expense) => sum + expense.amount, 0) })),
    });
  } catch (error) { next(error); }
}

export async function submitReport(req, res, next) {
  try {
    const { title, type = 'general', message } = req.body || {};
    if (!title || !message) return res.status(400).json({ message: 'Report title and message are required' });
    const report = await Report.create({ title: String(title).trim(), type: String(type).trim() || 'general', generatedBy: req.user._id, payload: { message: String(message).trim(), status: 'open' } });
    await logActivity({ actor: req.user._id, type: 'user_report_submitted', message: `Submitted report: ${report.title}`, metadata: { reportId: String(report._id) } });
    res.status(201).json({ report });
  } catch (error) { next(error); }
}

export async function adminReport(_req, res, next) {
  try {
    const [totalUsers, totalTrips, activeTrips, completedTrips, destinations, itinerariesGenerated, activity] = await Promise.all([
      User.countDocuments(),
      Trip.countDocuments(),
      Trip.countDocuments({ status: 'active' }),
      Trip.countDocuments({ status: 'completed' }),
      Trip.aggregate([{ $group: { _id: '$destination', trips: { $sum: 1 } } }, { $sort: { trips: -1 } }, { $limit: 10 }]),
      Trip.countDocuments({ itineraryGeneratedAt: { $ne: null } }),
      Activity.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    ]);
    res.json({ summary: { totalUsers, totalTrips, activeTrips, completedTrips, itinerariesGenerated }, popularDestinations: destinations.map((item) => ({ destination: item._id, trips: item.trips })), userActivity: activity.map((item) => ({ type: item._id, count: item.count })) });
  } catch (error) { next(error); }
}
