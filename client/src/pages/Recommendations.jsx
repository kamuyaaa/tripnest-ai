import { Bookmark, CalendarDays, Filter, Heart, Search, Sparkles, Sun, WalletCards } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { destinations } from '../data/travelCatalog.js';
import { formatCurrency } from '../utils/currency.js';

export default function Recommendations() {
  const { user } = useAuth();
  const currency = user?.preferences?.currency || 'KES';

  return (
    <section>
      <div className="screen-title">
        <div className="screen-title-copy"><Sparkles size={30} /><div><h1>AI Destination Recommendations</h1><p>Personalized recommendations just for you, powered by AI.</p></div></div>
        <div className="screen-actions"><div className="mini-search"><Search size={18} /><input placeholder="Search destinations..." /></div><button className="secondary-button"><Filter size={17} /> Filters</button></div>
      </div>

      <div className="insight-strip">
        <Insight icon={Sparkles} title="AI Score" value="High Match" detail="Based on your preferences" />
        <Insight icon={WalletCards} title="Budget Range" value={`${formatCurrency(800, currency)} - ${formatCurrency(1500, currency)}`} detail="Per person (7 days)" />
        <Insight icon={CalendarDays} title="Best Time to Travel" value="Apr - Jun, Sep - Nov" detail="Ideal weather and fewer crowds" />
        <Insight icon={Heart} title="Your Interests" value="Adventure, Culture, Food" detail="Nature, History" />
      </div>

      <div className="recommendation-grid">
        {destinations.map((destination) => (
          <article className="destination-card rich-card" key={destination.id}>
            <div className="card-image">
              <img src={destination.image} alt={destination.title} />
              <span className="status-pill">{destination.match}% Match</span>
              <button className="heart-button" type="button" aria-label="Save destination"><Heart size={22} /></button>
            </div>
            <div>
              <h3>{destination.title}</h3>
              <p>{destination.description}</p>
              <div className="metrics-row">
                <span><Sun size={17} /> {destination.weather}</span>
                <span><WalletCards size={17} /> {formatCurrency(readBudget(destination.budget), currency)}</span>
                <span><CalendarDays size={17} /> {destination.stay}</span>
              </div>
              <div className="tag-row">{destination.tags.slice(0, 3).map((tag) => <em key={tag}>{tag}</em>)}</div>
              <Link to={`/destinations/${destination.id}`}>View Details</Link>
              <button className="save-link" type="button"><Bookmark size={17} /> Save Destination</button>
            </div>
          </article>
        ))}
      </div>

      <article className="why-card">
        <Sparkles size={36} />
        <div><h2>Why these destinations?</h2><p>TripNest AI analyzes your travel history, preferences, budget, and trend data to recommend destinations you’ll love.</p></div>
        <span>Personalized</span><span>Smart Analysis</span><span>Best Value</span><span>Real-time Data</span>
      </article>
    </section>
  );
}

function readBudget(value) {
  return Number(String(value).replace(/[^0-9.]/g, '')) || 0;
}

function Insight({ icon: Icon, title, value, detail }) {
  return <article><Icon size={28} /><div><span>{title}</span><strong>{value}</strong><small>{detail}</small></div></article>;
}
