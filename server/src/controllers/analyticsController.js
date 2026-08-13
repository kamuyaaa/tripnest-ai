import Activity from '../models/Activity.js';
import Expense from '../models/Expense.js';
import Trip from '../models/Trip.js';

function startOfDay(date) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

export async function dashboardAnalytics(req, res, next) {
  try {
    const requestedDays = Number.parseInt(req.query.days, 10);
    const days = [30, 60, 90].includes(requestedDays) ? requestedDays : 60;
    const since = startOfDay(new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000));
    const tripFilter = { $or: [{ creator: req.user._id }, { 'members.user': req.user._id }] };

    const [tripsCreated, expensesAdded, activeTrips, recentActivity] = await Promise.all([
      Trip.aggregate([
        { $match: { ...tripFilter, createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d' } }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $lookup: { from: 'trips', localField: 'trip', foreignField: '_id', as: 'tripDoc' } },
        { $unwind: '$tripDoc' },
        { $match: { $or: [{ 'tripDoc.creator': req.user._id }, { 'tripDoc.members.user': req.user._id }], createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d' } }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Trip.countDocuments({ ...tripFilter, status: { $in: ['planning', 'active'] } }),
      Activity.find({ $or: [{ actor: req.user._id }, { metadata: { userId: String(req.user._id) } }] }).sort({ createdAt: -1 }).limit(8),
    ]);

    const points = Array.from({ length: days }, (_, index) => {
      const date = startOfDay(new Date(since.getTime() + index * 24 * 60 * 60 * 1000));
      const key = date.toISOString().slice(0, 10);
      const tripPoint = tripsCreated.find((item) => item._id === key);
      const expensePoint = expensesAdded.find((item) => item._id === key);
      return {
        date: key,
        tripsCreated: tripPoint?.count || 0,
        expensesAdded: expensePoint?.count || 0,
        expensesTotal: expensePoint?.total || 0,
        activeTrips,
      };
    });

    res.json({ analytics: points, activeTrips, recentActivity, rangeDays: days });
  } catch (error) {
    next(error);
  }
}
