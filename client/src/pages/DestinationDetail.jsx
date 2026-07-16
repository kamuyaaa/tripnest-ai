import { CalendarDays, CheckCircle2, Globe2, Heart, Languages, MapPin, Plus, Star, WalletCards } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { attractions, budgetItems, destinations } from '../data/travelCatalog.js';
import { formatCurrency } from '../utils/currency.js';

export default function DestinationDetail() {
  const { destinationId } = useParams();
  const { user } = useAuth();
  const currency = user?.preferences?.currency || 'KES';
  const destination = destinations.find((item) => item.id === destinationId) || destinations[0];

  return (
    <section>
      <div className="destination-detail-head">
        <div>
          <p className="breadcrumbs">Destinations / Asia / {destination.country} / {destination.name}</p>
          <h1>{destination.title}</h1>
          <p>{destination.description}</p>
          <div className="tag-row">{destination.tags.map((tag) => <em key={tag}>{tag}</em>)}</div>
        </div>
        <div className="detail-actions"><button className="secondary-button"><Heart size={18} /> Saved</button><Link className="primary-action" to="/trips/new"><Plus size={18} /> Add to Trip</Link></div>
      </div>

      <div className="destination-detail-grid">
        <main>
          <div className="destination-gallery">
            <img className="gallery-main" src={destination.image} alt={destination.title} />
            {destination.gallery.map((image) => <img key={image} src={image} alt={`${destination.title} view`} />)}
          </div>
          <div className="detail-tabs inline-tabs">
            {['Overview', 'Top Attractions', 'Popular Restaurants', 'Hotels', 'Things to Do', 'Travel Tips'].map((tab, index) => <button className={index === 0 ? 'detail-tab active' : 'detail-tab'} type="button" key={tab}>{tab}</button>)}
          </div>
          <article className="builder-card">
            <h2>About {destination.name}</h2>
            <p>{destination.longDescription}</p>
            <div className="stats-grid compact-stats">
              <div><strong>Population</strong><span>4.3 Million</span></div>
              <div><strong>Area</strong><span>5,780 km²</span></div>
              <div><strong>Capital</strong><span>Denpasar</span></div>
            </div>
            <h2>Why Visit {destination.name}?</h2>
            <div className="two-column-list">
              {['Breathtaking beaches and scenery', 'Adventure activities and water sports', 'Unique culture and traditional temples', 'Wellness, spa, and yoga retreats', 'Delicious local cuisine and cafes', 'Friendly locals and vibrant nightlife'].map((reason) => (
                <span key={reason}><CheckCircle2 size={17} /> {reason}</span>
              ))}
            </div>
          </article>
        </main>

        <aside className="trip-detail-side">
          <article className="side-card rating-card"><Star size={28} /><strong>{destination.rating}/5</strong><span>({destination.reviews} reviews)</span></article>
          <InfoCard destination={destination} />
          <article className="side-card">
            <h2>Top Attractions</h2>
            <div className="compact-list">{attractions.map((item) => <span key={item}>{item}</span>)}</div>
            <Link to="/guide">Explore all attractions</Link>
          </article>
          <article className="side-card">
            <h2>Estimated Budget</h2>
            {budgetItems.map((item) => <div className="summary-row" key={item.label}><WalletCards size={17} /><span>{item.label}</span><strong>{formatCurrency(item.amount, currency)}</strong></div>)}
            <Link to="/budget">View budget planner</Link>
          </article>
        </aside>
      </div>
    </section>
  );
}

function InfoCard({ destination }) {
  const rows = [
    { icon: Globe2, label: 'Country', value: destination.country },
    { icon: CalendarDays, label: 'Best Time to Visit', value: destination.bestTime },
    { icon: Languages, label: 'Language', value: destination.language },
    { icon: WalletCards, label: 'Currency', value: destination.currency },
    { icon: MapPin, label: 'Time Zone', value: destination.timeZone },
  ];

  return <article className="side-card"><h2>At a Glance</h2>{rows.map(({ icon: Icon, label, value }) => <div className="summary-row" key={label}><Icon size={17} /><span>{label}</span><strong>{value}</strong></div>)}</article>;
}
