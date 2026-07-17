import { BookOpen, Calendar, Download, MapPin, Share2, Sparkles, Users, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import http from '../api/http.js';
import { formatCurrency } from '../utils/currency.js';
import { normalizeTrip } from '../utils/tripView.js';

export default function TripDetail() {
  const { tripId } = useParams();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [share, setShare] = useState(null);

  async function loadTrip() {
    const response = await http.get(`/trips/${tripId}`);
    setTrip(response.data.trip);
  }

  useEffect(() => {
    if (!/^[a-f\d]{24}$/i.test(tripId || '')) {
      setError('Trip not found.');
      setLoading(false);
      return;
    }
    loadTrip().catch((requestError) => setError(requestError.response?.data?.message || 'Could not load this trip.')).finally(() => setLoading(false));
  }, [tripId]);

  async function generateItinerary() {
    setGenerating(true);
    setError('');
    try {
      await http.post(`/trips/${tripId}/itinerary`, { force: true });
      await loadTrip();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not generate an itinerary. Please try again.');
      await loadTrip().catch(() => {});
    } finally {
      setGenerating(false);
    }
  }

  async function loadShare() {
    try {
      const response = await http.get(`/trips/${tripId}/share`);
      setShare(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create a share link.');
    }
  }

  if (loading) return <p className="status-text">Loading trip…</p>;
  if (!trip) return <p className="error-text">{error || 'Trip not found.'}</p>;

  const view = normalizeTrip(trip);
  const itinerary = trip.itinerary;
  const image = trip.coverImage?.url;

  return (
    <section>
      <div className="trip-detail-header">
        <div><h1>{view.title}</h1><p>{view.dateRange} · {view.days} days · {view.people} travelers</p></div>
        <div className="detail-actions">
          <button className="secondary-button" type="button" onClick={loadShare}><Share2 size={17} /> Share</button>
          <Link className="primary-action" to="/trips/new">Create another trip</Link>
        </div>
      </div>

      {share && <article className="builder-card share-card"><div><h2>Share Trip</h2><p>{share.shareUrl}</p></div><img src={share.qrCode} alt="Trip invite QR code" /></article>}
      {error && <p className="error-text">{error}</p>}

      <div className="trip-detail-grid">
        <main className="trip-detail-main">
          <article className="builder-card">
            {image ? <img className="itinerary-hero-image" src={image} alt={trip.coverImage.alt || `${trip.destination} destination`} /> : <div className="image-fallback itinerary-hero-image">No destination image was available.</div>}
            <h2><Sparkles size={20} /> AI Itinerary</h2>
            <p>{itinerary?.summary || 'Generate a personalized day-by-day itinerary from your trip details.'}</p>
            <button type="button" className="primary-action" onClick={generateItinerary} disabled={generating}>{generating ? 'Generating with Gemini…' : itinerary ? 'Regenerate Itinerary' : 'Generate Itinerary'}</button>
          </article>

          {itinerary?.days?.length > 0 && <div className="daily-overview"><h2>Daily itinerary</h2><div className="timeline-list">
            {itinerary.days.map((day) => <article key={day.day}><span>Day {day.day}</span><div><h3>{day.title}</h3><p>{day.activities?.join(' · ')}</p>{day.places?.length > 0 && <p><strong>Places:</strong> {day.places.join(', ')}</p>}{day.restaurants?.length > 0 && <p><strong>Food:</strong> {day.restaurants.join(', ')}</p>}{day.tips?.length > 0 && <p><strong>Tip:</strong> {day.tips.join(' ')}</p>}</div></article>)}
          </div></div>}
          {itinerary?.travelTips?.length > 0 && <article className="side-card"><h2>Travel tips</h2><ul>{itinerary.travelTips.map((tip) => <li key={tip}>{tip}</li>)}</ul></article>}
        </main>

        <aside className="trip-detail-side"><article className="side-card"><h2>Trip Summary</h2>
          <Summary icon={MapPin} label="Destination" value={`${trip.destination}${trip.country ? `, ${trip.country}` : ''}`} />
          <Summary icon={Calendar} label="Travel dates" value={view.dateRange} />
          <Summary icon={BookOpen} label="Duration" value={`${view.days} days`} />
          <Summary icon={Users} label="Travelers" value={String(view.people)} />
          <Summary icon={WalletCards} label="Budget" value={formatCurrency(trip.displayBudget?.value ?? trip.budget, trip.displayBudget?.currency || trip.currency)} />
          {itinerary?.totalBudgetRecommendation && <Summary icon={WalletCards} label="AI budget" value={itinerary.totalBudgetRecommendation} />}
        </article></aside>
      </div>
    </section>
  );
}

function Summary({ icon: Icon, label, value }) {
  return <div className="summary-row"><Icon size={18} /><span>{label}</span><strong>{value}</strong></div>;
}
