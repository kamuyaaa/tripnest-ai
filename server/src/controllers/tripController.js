import Trip from '../models/Trip.js';

export async function createTrip(req, res, next) {
  try {
    const { tripName, destination, startDate, endDate, budget, groupSize } = req.body;

    if (!tripName || !destination || !startDate || !endDate || budget === undefined || !groupSize) {
      return res.status(400).json({ message: 'All trip fields are required' });
    }

    const trip = await Trip.create({
      tripName,
      destination,
      startDate,
      endDate,
      budget,
      groupSize,
      creator: req.user._id,
    });

    res.status(201).json({ trip });
  } catch (error) {
    next(error);
  }
}

export async function listTrips(req, res, next) {
  try {
    const trips = await Trip.find({ creator: req.user._id }).sort({ createdAt: -1 });
    res.json({ trips });
  } catch (error) {
    next(error);
  }
}

export async function getTrip(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, creator: req.user._id });

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    res.json({ trip });
  } catch (error) {
    next(error);
  }
}
