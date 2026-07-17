import { CalendarPlus, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http.js';
import PageTitle from '../components/PageTitle.jsx';

export default function Planner() {
  const [trips, setTrips] = useState([]);
  useEffect(() => { http.get('/trips').then((response) => setTrips((response.data.trips || []).filter((trip) => trip.itinerary))).catch(() => setTrips([])); }, []);
  return <section><PageTitle icon={Sparkles} title="AI Itinerary Planner" subtitle="Your generated itineraries appear here." actions={<Link className="primary-action" to="/trips/new"><CalendarPlus size={18} /> Create Trip</Link>} />
    {trips.length ? <div className="trip-list">{trips.map((trip) => <article className="trip-row" key={trip._id}><div className="trip-row-copy"><h2>{trip.tripName}</h2><p>{trip.itinerary.summary}</p></div><Link className="outline-action" to={`/trips/${trip._id}`}>View Itinerary</Link></article>)}</div> : <p className="status-text">No generated itineraries yet. Create a trip and generate one when you are ready.</p>}
  </section>;
}
