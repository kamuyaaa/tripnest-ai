import { CalendarPlus, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageTitle from '../components/PageTitle.jsx';
import { itineraryDays } from '../data/sampleTrips.js';

export default function Planner() {
  return (
    <section>
      <PageTitle icon={Sparkles} title="AI Itinerary Planner" subtitle="Review and refine an AI-optimized trip plan." actions={<Link className="primary-action" to="/trips/new"><CalendarPlus size={18} /> Create Trip</Link>} />
      <div className="trip-detail-main">
        <div className="map-section">
          <h2>AI-Optimized Itinerary</h2>
          <p>Smartly planned route with the best places, times, and experiences.</p>
          <div className="timeline-list">
            {itineraryDays.map((day) => (
              <article key={day.day}>
                <span>Day {day.day}</span>
                <div><h3>{day.title}</h3><p>{day.location}</p></div>
                <img src={day.image} alt={day.title} />
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
