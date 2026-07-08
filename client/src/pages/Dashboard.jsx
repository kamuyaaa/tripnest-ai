import { Bookmark, Briefcase, CalendarDays, Luggage, Plane, Plus, Sparkles, WalletCards } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';
import { destinationImages, sampleTrips } from '../data/sampleTrips.js';
import { normalizeTrip } from '../utils/tripView.js';

const stats = [
  { label: 'Upcoming Trips', value: '2', detail: 'Trips planned', icon: Luggage, tone: 'teal' },
  { label: 'Total Trips', value: '5', detail: 'Trips taken', icon: Plane, tone: 'blue' },
  { label: 'Saved Places', value: '18', detail: 'Places bookmarked', icon: Bookmark, tone: 'purple' },
  { label: 'Days Traveled', value: '32', detail: 'Total days', icon: CalendarDays, tone: 'orange' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [databaseTrips, setDatabaseTrips] = useState([]);

  useEffect(() => {
    async function loadTrips() {
      const response = await http.get('/trips');
      setDatabaseTrips(response.data.trips || []);
    }

    loadTrips().catch(() => setDatabaseTrips([]));
  }, []);

  const trips = useMemo(
    () => (databaseTrips.length ? databaseTrips.map(normalizeTrip) : sampleTrips),
    [databaseTrips]
  );
  const upcomingTrips = trips.filter((trip) => trip.status !== 'Completed' && trip.status !== 'Cancelled').slice(0, 2);
  const recentTrips = trips.slice(2, 5);
  const dashboardStats = [
    { ...stats[0], value: String(upcomingTrips.length) },
    { ...stats[1], value: String(trips.length) },
    stats[2],
    { ...stats[3], value: String(trips.reduce((total, trip) => total + (trip.days || 0), 0)) },
  ];

  return (
    <section>
      <div className="dashboard-welcome">
        <div>
          <h1>Welcome back, {user?.fullName?.split(' ')[0] || 'John'}!</h1>
          <p>Ready for your next adventure?</p>
        </div>
      </div>

      <div className="stats-grid">
        {dashboardStats.map(({ label, value, detail, icon: Icon, tone }) => (
          <article className={`stat-card ${tone}`} key={label}>
            <div><p>{label}</p><strong>{value}</strong><span>{detail}</span></div>
            <Icon size={34} />
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="main-column">
          <div className="section-heading"><h2>Upcoming Trips</h2><Link to="/trips">View all</Link></div>
          <div className="upcoming-grid">
            {upcomingTrips.map((trip) => (
              <article className="destination-card" key={trip.id}>
                <img src={trip.image} alt={trip.title} />
                <div>
                  <h3>{trip.title}</h3>
                  <p>{trip.dateRange}</p>
                  <span>{trip.days} Days - {trip.people} People</span>
                  <Link to={`/trips/${trip.id}`}>View Itinerary</Link>
                </div>
              </article>
            ))}
          </div>

          <div className="section-heading"><h2>Recent Trips</h2><Link to="/trips">View all</Link></div>
          <div className="recent-grid">
            {recentTrips.map((trip) => (
              <article className="mini-trip" key={trip.id}>
                <img src={trip.image} alt={trip.title} />
                <h3>{trip.title}</h3>
                <p>{trip.dateRange}</p>
              </article>
            ))}
          </div>
        </div>

        <aside className="right-column">
          <article className="recommendation-card">
            <h2><Sparkles size={20} /> AI Recommendation</h2>
            <div className="recommendation-image" style={{ backgroundImage: `url(${destinationImages.switzerland})` }}>
              <h3>Switzerland</h3>
              <p>Perfect for you based on your interests!</p>
              <button type="button">Explore Now</button>
            </div>
          </article>

          <article className="quick-actions-card">
            <h2>Quick Actions</h2>
            <Link to="/trips/new"><Plus size={24} /> Create New Trip</Link>
            <Link to="/recommendations"><Sparkles size={24} /> AI Recommendations</Link>
            <Link to="/destinations"><Plane size={24} /> Explore Destinations</Link>
            <Link to="/budget"><WalletCards size={24} /> Budget Calculator</Link>
          </article>
        </aside>
      </div>
    </section>
  );
}
