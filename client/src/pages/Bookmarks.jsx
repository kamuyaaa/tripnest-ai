import { Bookmark, Heart } from 'lucide-react';
import PageTitle from '../components/PageTitle.jsx';
import { destinations } from '../data/travelCatalog.js';
import { Link } from 'react-router-dom';

export default function Bookmarks() {
  return (
    <section>
      <PageTitle icon={Bookmark} title="Bookmarks" subtitle="Saved destinations and ideas for future trips." />
      <div className="recommendation-grid">
        {destinations.slice(0, 3).map((destination) => (
          <article className="destination-card rich-card" key={destination.id}>
            <div className="card-image"><img src={destination.image} alt={destination.title} /><button className="heart-button saved"><Heart size={22} /></button></div>
            <div><h3>{destination.title}</h3><p>{destination.description}</p><Link to={`/destinations/${destination.id}`}>View Saved Place</Link></div>
          </article>
        ))}
      </div>
    </section>
  );
}
