import { Briefcase, Calendar, MoreVertical, Plus, Users, WalletCards } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http.js';
import PageTitle from '../components/PageTitle.jsx';
import { formatCurrency } from '../utils/currency.js';
import { normalizeTrip } from '../utils/tripView.js';

const tabs = ['All Trips', 'Upcoming', 'Completed', 'Drafts', 'Cancelled'];

export default function MyTrips() {
  const [databaseTrips, setDatabaseTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTrips() {
      try {
        const response = await http.get('/trips');
        setDatabaseTrips(response.data.trips || []);
      } catch (_error) {
        setDatabaseTrips([]);
      } finally {
        setLoading(false);
      }
    }

    loadTrips();
  }, []);

  const trips = useMemo(() => databaseTrips.map(normalizeTrip), [databaseTrips]);

  return (
    <section>
      <PageTitle
        icon={Briefcase}
        title="My Trips"
        subtitle="Manage all your trips in one place."
        actions={<Link className="primary-action" to="/trips/new"><Plus size={18} /> Create New Trip</Link>}
      />

      <div className="trips-list-panel">
        <div className="tabs-row">
          {tabs.map((tab, index) => <button className={index === 0 ? 'tab active' : 'tab'} type="button" key={tab}>{tab}</button>)}
        </div>

        <div className="trip-list">
          {loading && <p className="status-text">Loading your trips...</p>}
          {!loading && trips.map((trip) => (
            <article className="trip-row" key={trip.id}>
              <div className="trip-image-wrap">
                {trip.image ? <img src={trip.image} alt={`${trip.title} destination`} /> : <div className="image-fallback">No destination image</div>}
                <span className={`status-pill ${trip.status.toLowerCase()}`}>{trip.status}</span>
              </div>
              <div className="trip-row-copy">
                <h2>{trip.title} <span>{trip.flag}</span></h2>
                <p>{trip.description}</p>
                <div className="avatar-stack"><span /> <span /> <em>+{Math.max(trip.people - 1, 1)}</em></div>
              </div>
              <div className="trip-row-meta">
                <span><Calendar size={18} /> {trip.dateRange}</span>
                <span><Users size={18} /> {trip.people} People</span>
                <span><Briefcase size={18} /> {trip.days} Days</span>
                <span><WalletCards size={18} /> {trip.displayBudget ? formatCurrency(trip.displayBudget.value, trip.displayBudget.currency) : formatCurrency(trip.budget, trip.currency)}</span>
              </div>
              <Link className="outline-action" to={`/trips/${trip.id}`}>{trip.action}</Link>
              <button className="ghost-icon" aria-label="More options" type="button"><MoreVertical size={22} /></button>
            </article>
          ))}
        </div>
        {!loading && !trips.length && <p className="status-text">No trips yet. Create your first trip to start planning.</p>}
        <div className="list-footer"><span>Showing {trips.length ? `1 to ${trips.length} of ${trips.length}` : '0'} trips</span><span className="pager">‹ <strong>1</strong> ›</span></div>
      </div>
    </section>
  );
}
