import { destinationImages } from '../data/sampleTrips.js';

const fallbackImages = Object.values(destinationImages);

export function daysBetween(startDate, endDate) {
  if (!startDate || !endDate) return 1;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  return Math.max(1, Math.round((end - start) / 86400000) + 1);
}

export function formatTripDateRange(startDate, endDate) {
  if (!startDate || !endDate) return 'Dates not set';
  const formatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return `${formatter.format(new Date(startDate))} - ${formatter.format(new Date(endDate))}`;
}

export function normalizeTrip(trip, index = 0) {
  const days = daysBetween(trip.startDate, trip.endDate);
  const image = trip.coverImage?.url || fallbackImages[index % fallbackImages.length];
  const status = trip.status === 'planning' ? 'Upcoming' : trip.status?.[0]?.toUpperCase() + trip.status?.slice(1);

  return {
    id: trip._id || trip.id,
    title: trip.tripName || trip.title,
    destination: trip.destination || '',
    country: trip.country || '',
    flag: trip.country?.slice(0, 2).toUpperCase() || trip.flag || '',
    status: status || 'Upcoming',
    description: trip.destination ? `Trip to ${trip.destination}${trip.country ? `, ${trip.country}` : ''}.` : trip.description,
    dateRange: formatTripDateRange(trip.startDate, trip.endDate),
    people: trip.groupSize || trip.people || 1,
    days,
    image,
    coverImage: trip.coverImage,
    location: trip.location,
    budget: trip.budget || 0,
    currency: trip.currency || 'KES',
    displayBudget: trip.displayBudget,
    action: 'View Itinerary',
    raw: trip,
  };
}
