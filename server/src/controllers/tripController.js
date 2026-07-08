import Trip from '../models/Trip.js';

export async function createTrip(req, res, next) {
  try {
    const { tripName, destination, country, startDate, endDate, budget, groupSize, location, coverImage } = req.body;

    if (!tripName || !destination || !startDate || !endDate || budget === undefined || !groupSize) {
      return res.status(400).json({ message: 'All trip fields are required' });
    }

    const trip = await Trip.create({
      tripName,
      destination,
      country,
      startDate,
      endDate,
      budget,
      groupSize,
      location: {
        name: location?.name || destination,
        placeId: location?.placeId || '',
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
      },
      coverImage: {
        url: coverImage?.url || '',
        alt: coverImage?.alt || `${destination} trip photo`,
        source: coverImage?.source || '',
        sourceId: coverImage?.sourceId || '',
        photographer: coverImage?.photographer || '',
        metadata: coverImage?.metadata || {},
      },
      creator: req.user._id,
    });

    res.status(201).json({ trip });
  } catch (error) {
    next(error);
  }
}

export async function searchTripMedia(req, res) {
  const query = String(req.query.query || '').trim();

  if (!query) {
    return res.status(400).json({ message: 'Search query is required' });
  }

  const encodedQuery = encodeURIComponent(query);

  res.json({
    location: {
      name: query,
      provider: 'manual',
    },
    image: {
      url: `https://source.unsplash.com/1200x800/?${encodedQuery},travel`,
      alt: `${query} travel photo`,
      source: 'unsplash-source',
      sourceId: encodedQuery,
      photographer: '',
      metadata: {
        width: 1200,
        height: 800,
        color: '',
      },
    },
  });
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
