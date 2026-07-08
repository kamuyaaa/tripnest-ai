import { MapPin, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageTitle from '../components/PageTitle.jsx';
import { destinations } from '../data/travelCatalog.js';

export default function Destinations() {
  return (
    <section>
      <PageTitle icon={MapPin} title="Destinations" subtitle="Explore popular places and open detailed travel guides." actions={<div className="mini-search"><Search size={18} /><input placeholder="Search destinations..." /></div>} />
      <div className="recommendation-grid">
        {destinations.map((destination) => (
          <article className="destination-card rich-card" key={destination.id}>
            <div className="card-image"><img src={destination.image} alt={destination.title} /><span className="status-pill">{destination.match}% Match</span></div>
            <div>
              <h3>{destination.title}</h3>
              <p>{destination.description}</p>
              <div className="tag-row">{destination.tags.map((tag) => <em key={tag}>{tag}</em>)}</div>
              <Link to={`/destinations/${destination.id}`}>Open Destination</Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
