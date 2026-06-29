import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadTrips() {
      try {
        const response = await http.get('/trips');
        setTrips(response.data.trips);
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Could not load trips');
      } finally {
        setLoading(false);
      }
    }

    loadTrips();
  }, []);

  return (
    <section className="page-panel">
      <div className="page-header">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1>Hello, {user.fullName}</h1>
        </div>
        <Link className="button-link" to="/trips/new">Create trip</Link>
      </div>

      {loading && <p className="status-text">Loading trips...</p>}
      {error && <p className="error-text">{error}</p>}

      {!loading && trips.length === 0 && (
        <div className="empty-state">
          <h2>No trips yet</h2>
          <p>Create your first trip to start planning with TripNest AI.</p>
        </div>
      )}

      <div className="trip-grid">
        {trips.map((trip) => (
          <article className="trip-card" key={trip._id}>
            <h2>{trip.tripName}</h2>
            <p>{trip.destination}</p>
            <dl>
              <div><dt>Budget</dt><dd>{trip.budget}</dd></div>
              <div><dt>Group size</dt><dd>{trip.groupSize}</dd></div>
              <div><dt>Invite code</dt><dd>{trip.inviteCode}</dd></div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
