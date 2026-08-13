import Trip from '../models/Trip.js';
import Expense from '../models/Expense.js';
import Activity from '../models/Activity.js';
import Invitation from '../models/Invitation.js';
import QRCode from 'qrcode';
import { buildClientUrl, sendEmail } from '../services/emailService.js';
import { logActivity } from '../services/activityService.js';
import { convertMoneyFields } from '../services/currencyService.js';
import { getDestinationImage } from '../services/imageService.js';
import { normalizeCurrency } from '../utils/currencies.js';
import { generateItinerary } from '../services/aiService.js';
import { joinedMemberIds, notifyUsers } from '../services/notificationService.js';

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

function parseDateOnly(value) {
  const date = String(value || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day ? parsed : null;
}

function utcToday() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function itineraryImageTheme(day) {
  const details = `${day?.title || ''} ${(day?.activities || []).join(' ')} ${(day?.places || []).join(' ')}`.toLowerCase();
  if (/beach|ocean|coast|island|div|shark|boat|water|harbor|lake|river/.test(details)) return 'coastline and water activities';
  if (/wine|food|restaurant|market|cook|dining|brunch|cafe/.test(details)) return 'local food and culture';
  if (/safari|wildlife|animal|reserve|national park|zoo/.test(details)) return 'wildlife and nature';
  if (/museum|city|urban|nightlife|architecture|culture|gallery|historic|temple|church|heritage/.test(details)) return 'cultural heritage and local landmarks';
  if (/hike|mountain|trail|cable car|adventure|park|walk|trek/.test(details)) return 'nature and outdoor adventure';
  return 'local travel experience';
}

async function addItineraryDayImages(itinerary, trip) {
  if (!Array.isArray(itinerary?.days)) return itinerary;

  const days = await Promise.all(itinerary.days.map(async (day) => {
    const namedPlace = (day.places || []).find((place) => !/airport|hotel|accommodation/i.test(place)) || trip.destination;
    const query = `${namedPlace}, ${trip.destination}, ${trip.country} ${itineraryImageTheme(day)}`;
    const image = await getDestinationImage(query);
    return { ...day, image };
  }));

  return { ...itinerary, days };
}

async function generateItineraryInBackground(tripId, actorId) {
  try {
    const trip = await Trip.findById(tripId);
    if (!trip) return;

    const image = await getDestinationImage(`${trip.destination}${trip.country ? ` ${trip.country}` : ''}`);
    if (image) trip.coverImage = image;

    const generatedItinerary = await generateItinerary({
      destination: `${trip.destination}${trip.country ? `, ${trip.country}` : ''}`,
      startDate: trip.startDate.toISOString().slice(0, 10),
      endDate: trip.endDate.toISOString().slice(0, 10),
      budget: trip.budget,
      currency: normalizeCurrency(trip.currency || 'KES'),
      travelers: trip.groupSize,
      interests: [trip.preferences?.travelStyle, trip.preferences?.travelerType, ...(trip.preferences?.interests || [])].filter(Boolean),
    });

    trip.itinerary = await addItineraryDayImages(generatedItinerary, trip);
    trip.itineraryGeneratedAt = new Date();
    trip.itineraryApprovedAt = null;
    trip.itineraryApprovedBy = null;
    trip.itineraryGenerationStatus = 'completed';
    trip.itineraryGenerationError = '';
    await trip.save();
    await logActivity({ actor: actorId, trip: trip._id, type: 'ai_itinerary_generated', message: `Generated itinerary for ${trip.destination}` });
    await notifyUsers({
      recipients: [...joinedMemberIds(trip), actorId],
      actor: actorId,
      trip: trip._id,
      type: 'itinerary_generated',
      title: 'Your itinerary is ready',
      message: `${trip.tripName} now has a day-by-day itinerary ready to review.`,
      metadata: { tripId: String(trip._id) },
    });
  } catch (error) {
    console.error(`Itinerary generation failed for ${tripId}: ${error.message}`);
    await Trip.findByIdAndUpdate(tripId, { itineraryGenerationStatus: 'failed', itineraryGenerationError: 'Itinerary generation could not be completed. Please try again.' }).catch(() => {});
    await notifyUsers({
      recipients: [actorId],
      actor: actorId,
      trip: tripId,
      type: 'itinerary_generation_failed',
      title: 'Itinerary generation needs another try',
      message: 'We could not complete your itinerary. Please open the trip and try again.',
      metadata: { tripId: String(tripId) },
    });
  }
}

export async function createTrip(req, res, next) {
  try {
    const { tripName, destination, country, startDate, endDate, budget, currency, groupSize, location, coverImage, aiEnabled, preferences } = req.body;

    if (!tripName || !destination || !country || !startDate || !endDate || budget === undefined || !groupSize) {
      return res.status(400).json({ message: 'All trip fields are required' });
    }
    if (!location?.placeId || String(location.country || '').toLowerCase() !== String(country).toLowerCase()) {
      return res.status(400).json({ message: 'Choose a verified destination from the selected country.' });
    }

    const parsedStartDate = parseDateOnly(startDate);
    const parsedEndDate = parseDateOnly(endDate);
    if (!parsedStartDate || !parsedEndDate) {
      return res.status(400).json({ message: 'Enter valid start and end dates.' });
    }
    if (parsedStartDate < utcToday()) {
      return res.status(400).json({ message: 'Start date cannot be before today.' });
    }
    if (parsedEndDate < parsedStartDate) {
      return res.status(400).json({ message: 'End date must be on or after the start date.' });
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
    const trips = await Trip.find({ $or: [{ creator: req.user._id }, { 'members.user': req.user._id }] })
      .sort({ startDate: 1, createdAt: -1 })
      .populate('members.user', 'fullName email profilePicture');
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

export async function searchTripLocations(req, res, next) {
  try {
    const query = String(req.query.query || '').trim();
    const country = String(req.query.country || '').trim();
    if (!query || !country) return res.status(400).json({ message: 'Destination and country are required.' });

    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=10&language=en&format=json`);
    if (!response.ok) throw new Error(`Location service responded with ${response.status}`);
    const data = await response.json();
    const locations = (data.results || []).filter((item) => String(item.country || '').toLowerCase() === country.toLowerCase()).map((item) => ({
      name: item.name,
      country: item.country,
      region: item.admin1 || '',
      latitude: item.latitude,
      longitude: item.longitude,
      placeId: `${item.id}`,
    }));
    res.json({ locations });
  } catch (error) { next(error); }
}

const interestIdeas = {
  art: { name: 'Florence', country: 'Italy', image: 'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&w=900&q=80' },
  food: { name: 'Cape Town', country: 'South Africa', image: 'https://images.unsplash.com/photo-1580060839134-75a5edca2e99?auto=format&fit=crop&w=900&q=80' },
  history: { name: 'Cairo', country: 'Egypt', image: 'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=900&q=80' },
  hiking: { name: 'Arusha', country: 'Tanzania', image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80' },
  markets: { name: 'Marrakesh', country: 'Morocco', image: 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=900&q=80' },
  museums: { name: 'Nairobi', country: 'Kenya', image: 'https://images.unsplash.com/photo-1611348524140-53c9a5a2f0d6?auto=format&fit=crop&w=900&q=80' },
  nightlife: { name: 'Lagos', country: 'Nigeria', image: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=900&q=80' },
  photography: { name: 'Zanzibar City', country: 'Tanzania', image: 'https://images.unsplash.com/photo-1606168082513-3c3cf3b8206a?auto=format&fit=crop&w=900&q=80' },
  safari: { name: 'Maasai Mara', country: 'Kenya', image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=80' },
  shopping: { name: 'Dubai', country: 'United Arab Emirates', image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80' },
  sports: { name: 'Cape Town', country: 'South Africa', image: 'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=900&q=80' },
  wildlife: { name: 'Amboseli', country: 'Kenya', image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=80' },
};

function suggestionKey(place) {
  return `${String(place.name || '').toLowerCase()}-${String(place.country || '').toLowerCase()}`;
}

export async function listTripSuggestions(req, res, next) {
  try {
    const interests = (req.user.travelPreferences?.interests || []).map((item) => String(item).toLowerCase());
    const personal = interests.filter((interest) => interestIdeas[interest]).map((interest) => ({
      ...interestIdeas[interest],
      type: 'For you',
      reason: `A great match for your interest in ${interest}.`,
    }));
    const community = await Trip.aggregate([
      { $match: { destination: { $type: 'string', $ne: '' } } },
      { $group: { _id: { name: '$destination', country: '$country' }, tripCount: { $sum: 1 }, image: { $first: '$coverImage.url' } } },
      { $sort: { tripCount: -1 } },
      { $limit: 12 },
    ]);
    const communitySuggestions = community.map((place) => ({
      name: place._id.name,
      country: place._id.country || 'Popular destination',
      image: place.image || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=900&q=80',
      type: 'TripNest community',
      reason: `${place.tripCount} ${place.tripCount === 1 ? 'trip has' : 'trips have'} featured this destination.`,
    }));
    const combined = [...personal, ...communitySuggestions];
    const seen = new Set();
    const suggestions = combined.filter((place) => {
      const key = suggestionKey(place);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 12);
    res.json({ suggestions, savedPlaces: req.user.savedPlaces || [] });
  } catch (error) {
    next(error);
  }
}

export async function saveTripSuggestion(req, res, next) {
  try {
    const { name, country, reason = '', image = '' } = req.body || {};
    if (!name || !country) return res.status(400).json({ message: 'A destination name and country are required.' });
    const alreadySaved = (req.user.savedPlaces || []).some((place) => suggestionKey(place) === suggestionKey({ name, country }));
    if (!alreadySaved) req.user.savedPlaces.push({ name: String(name).trim(), country: String(country).trim(), reason: String(reason).trim(), image: String(image).trim() });
    await req.user.save();
    res.status(201).json({ savedPlaces: req.user.savedPlaces });
  } catch (error) {
    next(error);
  }
}

export async function removeSavedSuggestion(req, res, next) {
  try {
    const key = String(req.params.key || '');
    req.user.savedPlaces = (req.user.savedPlaces || []).filter((place) => suggestionKey(place) !== key);
    await req.user.save();
    res.json({ savedPlaces: req.user.savedPlaces });
  } catch (error) {
    next(error);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, creator: req.user._id });
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found or you are not the owner' });
    }

    await Promise.all([
      Expense.deleteMany({ trip: trip._id }),
      Activity.deleteMany({ trip: trip._id }),
      Trip.deleteOne({ _id: trip._id }),
    ]);

    res.json({ message: 'Trip deleted successfully' });
  } catch (error) {
    next(error);
  }
}

export async function cancelTrip(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, creator: req.user._id });
    if (!trip) return res.status(404).json({ message: 'Trip not found or you are not the owner' });
    if (trip.status === 'completed') return res.status(400).json({ message: 'Completed trips cannot be cancelled.' });
    if (trip.status === 'cancelled') return res.status(400).json({ message: 'This trip is already cancelled.' });

    trip.status = 'cancelled';
    await trip.save();
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'trip_cancelled', message: `Cancelled trip ${trip.tripName}` });
    await notifyUsers({ recipients: joinedMemberIds(trip).filter((id) => String(id) !== String(req.user._id)), actor: req.user._id, trip: trip._id, type: 'trip_cancelled', title: 'Trip cancelled', message: `${trip.tripName} was cancelled by the trip owner.` });

    res.json({ message: 'Trip cancelled successfully', trip: await withDisplayBudget(trip, req.user.preferences?.currency) });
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

    if (trip.itineraryGenerationStatus === 'generating') {
      return res.status(202).json({ message: 'Itinerary generation is already in progress.', status: 'generating' });
    }

    trip.itineraryGenerationStatus = 'generating';
    trip.itineraryGenerationError = '';
    await trip.save();
    void generateItineraryInBackground(trip._id, req.user._id);

    res.status(202).json({ message: 'Itinerary generation has started and will continue if you leave this page.', status: 'generating' });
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

export async function approveTripItinerary(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, creator: req.user._id });
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (!trip.itinerary) return res.status(400).json({ message: 'Generate an itinerary before approving it' });
    trip.itineraryApprovedAt = new Date();
    trip.itineraryApprovedBy = req.user._id;
    await trip.save();
    await notifyUsers({ recipients: joinedMemberIds(trip), actor: req.user._id, trip: trip._id, type: 'itinerary_approved', title: 'Itinerary approved', message: `${trip.tripName} is ready for your trip.` });
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'itinerary_approved', message: `Approved itinerary for ${trip.tripName}` });
    res.json({ trip });
  } catch (error) { next(error); }
}

export async function startTrip(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, creator: req.user._id });
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (trip.status === 'cancelled') return res.status(400).json({ message: 'A cancelled trip cannot be started.' });
    if (!trip.itinerary || !trip.itineraryApprovedAt) return res.status(400).json({ message: 'Approve the itinerary before starting the trip' });
    if (trip.status === 'active') return res.status(400).json({ message: 'This trip is already active.' });

    const accessFilter = { $or: [{ creator: req.user._id }, { 'members.user': req.user._id }] };
    const activeTrip = await Trip.findOne({ ...accessFilter, _id: { $ne: trip._id }, status: 'active' }).select('tripName');
    if (activeTrip) {
      return res.status(400).json({ message: `Complete your active trip, ${activeTrip.tripName}, before starting another trip.` });
    }

    const now = new Date();
    const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const startOfTomorrow = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);
    const tripStartedToday = await Trip.findOne({ ...accessFilter, _id: { $ne: trip._id }, startedAt: { $gte: startOfToday, $lt: startOfTomorrow } }).select('tripName');
    if (tripStartedToday) {
      return res.status(400).json({ message: `You already started ${tripStartedToday.tripName} today. Start another trip on a different day.` });
    }

    trip.status = 'active';
    trip.startedAt = trip.startedAt || new Date();
    await trip.save();
    await notifyUsers({ recipients: joinedMemberIds(trip), actor: req.user._id, trip: trip._id, type: 'trip_started', title: 'Trip started', message: `${trip.tripName} is now active.` });
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'trip_started', message: `Started trip ${trip.tripName}` });
    res.json({ trip });
  } catch (error) { next(error); }
}

export async function completeTrip(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, creator: req.user._id });
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (trip.status !== 'active') return res.status(400).json({ message: 'Only an active trip can be marked complete.' });
    trip.status = 'completed';
    trip.completedAt = new Date();
    await trip.save();
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'trip_completed', message: `Completed trip ${trip.tripName}` });
    res.json({ trip });
  } catch (error) { next(error); }
}

export async function voteOnItinerary(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, members: { $elemMatch: { user: req.user._id, status: 'joined' } } });
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (!trip.itinerary) return res.status(400).json({ message: 'There is no itinerary to vote on' });
    const vote = req.body.vote;
    if (!['approve', 'request_changes'].includes(vote)) return res.status(400).json({ message: 'Vote must be approve or request_changes' });
    const existing = trip.itineraryVotes.find((item) => String(item.user) === String(req.user._id));
    if (existing) { existing.vote = vote; existing.createdAt = new Date(); } else trip.itineraryVotes.push({ user: req.user._id, vote });
    await trip.save();
    await notifyUsers({ recipients: [trip.creator], actor: req.user._id, trip: trip._id, type: 'itinerary_vote', title: 'Itinerary vote received', message: `${req.user.fullName} ${vote === 'approve' ? 'approved' : 'requested changes to'} the itinerary.` });
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'itinerary_vote', message: `${req.user.fullName} voted on the itinerary` });
    res.json({ votes: trip.itineraryVotes });
  } catch (error) { next(error); }
}

export async function leaveTrip(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, 'members.user': req.user._id });
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (String(trip.creator) === String(req.user._id)) return res.status(400).json({ message: 'The trip owner cannot leave their own trip' });
    trip.members = trip.members.filter((member) => String(member.user || '') !== String(req.user._id));
    await trip.save();
    await Invitation.updateMany({ trip: trip._id, invitee: req.user._id, status: 'accepted' }, { status: 'revoked' });
    await notifyUsers({ recipients: [trip.creator], actor: req.user._id, trip: trip._id, type: 'member_left', title: 'Member left the trip', message: `${req.user.fullName} left ${trip.tripName}.` });
    await logActivity({ actor: req.user._id, trip: trip._id, type: 'member_left', message: `${req.user.fullName} left ${trip.tripName}` });
    res.json({ message: 'You left the trip' });
  } catch (error) { next(error); }
}

export async function inviteToTrip(req, res, next) {
  try {
    const { email, role = 'viewer' } = req.body;
    const trip = await Trip.findOne({ _id: req.params.id, creator: req.user._id });

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }
    if (trip.status !== 'planning') {
      return res.status(400).json({ message: 'Members can only be added while a trip is still being planned.' });
    }

    if (!email) {
      return res.status(400).json({ message: 'Invite email is required' });
    }

    const normalizedEmail = String(email).toLowerCase();
    const existing = trip.members.find((member) => member.email === normalizedEmail);
    if (existing?.status === 'joined') {
      return res.status(409).json({ message: 'This person is already a member of the trip' });
    }
    if (!existing) {
      trip.members.push({ email: normalizedEmail, role, status: 'invited' });
      await trip.save();
    }

    await Invitation.findOneAndUpdate(
      { trip: trip._id, email: normalizedEmail },
      { trip: trip._id, inviter: req.user._id, email: normalizedEmail, role, status: 'invited', sentAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const shareUrl = buildClientUrl(`/trips/join/${trip.inviteCode}`);
    const emailResult = await sendEmail({
      to: normalizedEmail,
      subject: `${req.user.fullName} invited you to ${trip.tripName}`,
      text: `Join this trip: ${shareUrl}`,
      html: `<p>${req.user.fullName} invited you to join <strong>${trip.tripName}</strong>.</p><p><a href="${shareUrl}">Join trip</a></p>`,
      actor: req.user._id,
      trip: trip._id,
    });

    res.json({
      message: emailResult.sent ? 'Invitation sent by email' : 'Invitation was created, but the email could not be delivered. Share the invite link directly instead.',
      email: emailResult,
      shareUrl,
    });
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
    if (trip.status !== 'planning') {
      return res.status(400).json({ message: 'This trip is no longer accepting new members.' });
    }

    const member = trip.members.find((item) => String(item.user || '') === String(req.user._id) || item.email === req.user.email);
    if (member && member.status === 'joined' && String(member.user || '') === String(req.user._id)) {
      return res.json({ trip });
    }

    if (member) {
      member.user = req.user._id;
      member.email = req.user.email;
      member.status = 'joined';
      member.joinedAt = member.joinedAt || new Date();
    } else {
      trip.members.push({ user: req.user._id, email: req.user.email, role: 'viewer', status: 'joined', joinedAt: new Date() });
    }

    await trip.save();
    await Invitation.findOneAndUpdate(
      { trip: trip._id, email: req.user.email.toLowerCase() },
      { trip: trip._id, inviter: trip.creator, invitee: req.user._id, email: req.user.email.toLowerCase(), status: 'accepted', acceptedAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    await logActivity({
      actor: req.user._id,
      trip: trip._id,
      type: 'trip_joined',
      message: `${req.user.fullName} joined ${trip.tripName}`,
      metadata: { userId: String(req.user._id) },
    });
    await notifyUsers({ recipients: joinedMemberIds(trip).filter((id) => String(id) !== String(req.user._id) && String(id) !== String(trip.creator)), actor: req.user._id, trip: trip._id, type: 'member_joined', title: 'New trip member', message: `${req.user.fullName} joined ${trip.tripName}.` });
    await notifyUsers({ recipients: [trip.creator], actor: req.user._id, trip: trip._id, type: 'invitation_accepted', title: 'Invitation accepted', message: `${req.user.fullName} accepted the invitation to ${trip.tripName}.` });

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
