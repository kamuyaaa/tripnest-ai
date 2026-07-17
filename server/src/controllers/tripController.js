import Trip from '../models/Trip.js';
import QRCode from 'qrcode';
import { buildClientUrl, sendEmail } from '../services/emailService.js';
import { logActivity } from '../services/activityService.js';
import { convertMoneyFields } from '../services/currencyService.js';
import { getDestinationImage } from '../services/imageService.js';
import { normalizeCurrency } from '../utils/currencies.js';
import { generateItinerary } from '../services/aiService.js';

async function withDisplayBudget(trip, userCurrency) {
  const tripObject = trip.toObject ? trip.toObject() : trip;
  const tripCurrency = normalizeCurrency(tripObject.currency || 'KES');
  const displayCurrency = normalizeCurrency(userCurrency || tripCurrency);
  const displayBudget = await convertMoneyFields(tripObject.budget || 0, tripCurrency, displayCurrency);
  return {
    ...tripObject,
    currency: tripCurrency,
    displayBudget,
  };
}

export async function createTrip(req, res, next) {
  try {
    const { tripName, destination, country, startDate, endDate, budget, currency, groupSize, location, coverImage, aiEnabled, preferences } = req.body;

    if (!tripName || !destination || !startDate || !endDate || budget === undefined || !groupSize) {
      return res.status(400).json({ message: 'All trip fields are required' });
    }

    const destinationImage = await getDestinationImage(`${destination}${country ? ` ${country}` : ''}`);
    const trip = await Trip.create({
      tripName,
      destination,
      country,
      startDate,
      endDate,
      budget,
      currency: normalizeCurrency(currency || req.user.preferences?.currency || 'KES'),
      groupSize,
      aiEnabled: aiEnabled !== false,
      preferences: {
        travelerType: String(preferences?.travelerType || '').trim(),
        travelStyle: String(preferences?.travelStyle || '').trim(),
        interests: Array.isArray(preferences?.interests)
          ? preferences.interests.map((interest) => String(interest).trim()).filter(Boolean)
          : [],
      },
      location: {
        name: location?.name || destination,
        placeId: location?.placeId || '',
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
      },
      coverImage: {
        url: coverImage?.url || destinationImage?.url || '',
        alt: coverImage?.alt || destinationImage?.alt || `${destination} trip photo`,
        source: coverImage?.source || destinationImage?.source || '',
        sourceId: coverImage?.sourceId || destinationImage?.sourceId || '',
        photographer: coverImage?.photographer || destinationImage?.photographer || '',
        metadata: coverImage?.metadata || destinationImage?.metadata || {},
      },
      creator: req.user._id,
      members: [{ user: req.user._id, email: req.user.email, role: 'owner', status: 'joined', joinedAt: new Date() }],
    });

    await logActivity({ actor: req.user._id, trip: trip._id, type: 'trip_created', message: `Created trip: ${trip.tripName}` });

    res.status(201).json({ trip: await withDisplayBudget(trip, req.user.preferences?.currency) });
  } catch (error) {
    next(error);
  }
}

export async function searchTripMedia(req, res) {
  const query = String(req.query.query || '').trim();

  if (!query) {
    return res.status(400).json({ message: 'Search query is required' });
  }

  const image = await getDestinationImage(query);

  res.json({
    location: {
      name: query,
      provider: 'manual',
    },
    image,
  });
}

export async function listTrips(req, res, next) {
  try {
    const trips = await Trip.find({ $or: [{ creator: req.user._id }, { 'members.user': req.user._id }] }).sort({ createdAt: -1 });
    res.json({ trips: await Promise.all(trips.map((trip) => withDisplayBudget(trip, req.user.preferences?.currency))) });
  } catch (error) {
    next(error);
  }
}

export async function getTrip(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, $or: [{ creator: req.user._id }, { 'members.user': req.user._id }] }).populate('members.user', 'fullName email profilePicture');

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    res.json({ trip: await withDisplayBudget(trip, req.user.preferences?.currency) });
  } catch (error) {
    next(error);
  }
}

export async function generateTripItinerary(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, $or: [{ creator: req.user._id }, { 'members.user': req.user._id }] });

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    const image = await getDestinationImage(`${trip.destination}${trip.country ? ` ${trip.country}` : ''}`);
    if (image) {
      trip.coverImage = image;
      await trip.save();
    }

    const itinerary = await generateItinerary({
      destination: `${trip.destination}${trip.country ? `, ${trip.country}` : ''}`,
      startDate: trip.startDate.toISOString().slice(0, 10),
      endDate: trip.endDate.toISOString().slice(0, 10),
      budget: trip.budget,
      travelers: trip.groupSize,
      interests: [trip.preferences?.travelStyle, trip.preferences?.travelerType, ...(trip.preferences?.interests || [])].filter(Boolean),
    });

    trip.itinerary = itinerary;
    trip.itineraryGeneratedAt = new Date();
    await trip.save();
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'ai_itinerary_generated', message: `Generated itinerary for ${trip.destination}` });

    res.json({ itinerary, image: trip.coverImage, generatedAt: trip.itineraryGeneratedAt });
  } catch (error) {
    next(error);
  }
}

export async function getTripShare(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, $or: [{ creator: req.user._id }, { 'members.user': req.user._id }] });
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    const shareUrl = buildClientUrl(`/trips/join/${trip.inviteCode}`);
    const qrCode = await QRCode.toDataURL(shareUrl);
    res.json({ shareUrl, qrCode, inviteCode: trip.inviteCode });
  } catch (error) {
    next(error);
  }
}

export async function inviteToTrip(req, res, next) {
  try {
    const { email, role = 'viewer' } = req.body;
    const trip = await Trip.findOne({ _id: req.params.id, creator: req.user._id });

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    if (!email) {
      return res.status(400).json({ message: 'Invite email is required' });
    }

    const normalizedEmail = String(email).toLowerCase();
    const existing = trip.members.find((member) => member.email === normalizedEmail);
    if (!existing) {
      trip.members.push({ email: normalizedEmail, role, status: 'invited' });
      await trip.save();
    }

    const shareUrl = buildClientUrl(`/trips/join/${trip.inviteCode}`);
    const emailResult = await sendEmail({
      to: normalizedEmail,
      subject: `${req.user.fullName} invited you to ${trip.tripName}`,
      text: `Join this trip: ${shareUrl}`,
      html: `<p>${req.user.fullName} invited you to join <strong>${trip.tripName}</strong>.</p><p><a href="${shareUrl}">Join trip</a></p>`,
      actor: req.user._id,
      trip: trip._id,
    });

    res.json({ message: 'Invitation created', email: emailResult });
  } catch (error) {
    next(error);
  }
}

export async function joinTrip(req, res, next) {
  try {
    const trip = await Trip.findOne({ inviteCode: req.params.inviteCode });
    if (!trip) {
      return res.status(404).json({ message: 'Invite link is invalid or expired' });
    }

    const member = trip.members.find((item) => String(item.user || '') === String(req.user._id) || item.email === req.user.email);
    if (member) {
      member.user = req.user._id;
      member.email = req.user.email;
      member.status = 'joined';
      member.joinedAt = member.joinedAt || new Date();
    } else {
      trip.members.push({ user: req.user._id, email: req.user.email, role: 'viewer', status: 'joined', joinedAt: new Date() });
    }

    await trip.save();
    await logActivity({
      actor: req.user._id,
      trip: trip._id,
      type: 'trip_joined',
      message: `${req.user.fullName} joined ${trip.tripName}`,
      metadata: { userId: String(req.user._id) },
    });

    await sendEmail({
      to: trip.members.find((memberItem) => memberItem.role === 'owner')?.email || req.user.email,
      subject: `${req.user.fullName} joined ${trip.tripName}`,
      text: `${req.user.fullName} joined your trip.`,
      actor: req.user._id,
      trip: trip._id,
    });

    res.json({ trip });
  } catch (error) {
    next(error);
  }
}
