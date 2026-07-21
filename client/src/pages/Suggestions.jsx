import { Bookmark, Compass, MapPin, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import PageTitle from '../components/PageTitle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import http from '../api/http.js';

export default function Suggestions() {
  const { refreshUser } = useAuth();
  const [suggestions, setSuggestions] = useState([]);
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [status, setStatus] = useState('');
  const [busyKey, setBusyKey] = useState('');

  const placeKey = (place) => `${String(place.name || '').toLowerCase()}-${String(place.country || '').toLowerCase()}`;

  useEffect(() => {
    http.get('/trips/suggestions').then((response) => {
      setSuggestions(response.data.suggestions || []);
      setSavedPlaces(response.data.savedPlaces || []);
    }).catch(() => setStatus('Suggestions are unavailable right now. Please try again later.'));
  }, []);

  async function savePlace(place) {
    const key = placeKey(place);
    setBusyKey(key);
    try {
      const response = await http.post('/trips/suggestions/save', place);
      setSavedPlaces(response.data.savedPlaces || []);
      await refreshUser();
    } finally {
      setBusyKey('');
    }
  }

  async function removePlace(place) {
    const key = placeKey(place);
    setBusyKey(key);
    try {
      const response = await http.delete(`/trips/suggestions/saved/${encodeURIComponent(key)}`);
      setSavedPlaces(response.data.savedPlaces || []);
      await refreshUser();
    } finally {
      setBusyKey('');
    }
  }

  const savedKeys = new Set(savedPlaces.map(placeKey));
  return <section>
    <PageTitle title="Trip Suggestions" subtitle="Discover destinations picked from your interests and the TripNest community." />
    <div className="suggestions-hero"><div><span><Sparkles size={16} /> Personalised inspiration</span><h2>Where will you go next?</h2><p>Save a place now, then use it as inspiration when you create your next trip.</p></div><Compass size={52} /></div>
    {status && <p className="error-text">{status}</p>}
    <div className="section-heading"><h2>Recommended for you</h2><span>{suggestions.length} ideas</span></div>
    <div className="suggestions-grid">{suggestions.map((place) => {
      const key = placeKey(place);
      const isSaved = savedKeys.has(key);
      return <article className="suggestion-card" key={key}><img src={place.image} alt={`${place.name}, ${place.country}`} /><div className="suggestion-card-body"><span className="suggestion-type">{place.type}</span><h3>{place.name}</h3><p className="suggestion-country"><MapPin size={15} /> {place.country}</p><p>{place.reason}</p><button type="button" className={isSaved ? 'secondary-button' : 'primary-action'} disabled={busyKey === key} onClick={() => isSaved ? removePlace(place) : savePlace(place)}>{isSaved ? <><Trash2 size={16} /> Remove saved place</> : <><Bookmark size={16} /> Save place</>}</button></div></article>;
    })}</div>
    <div className="section-heading saved-places-heading"><h2>Saved places</h2><span>{savedPlaces.length} saved</span></div>
    {savedPlaces.length ? <div className="saved-places-list">{savedPlaces.map((place) => <article key={placeKey(place)}><div>{place.image ? <img src={place.image} alt="" /> : <MapPin size={20} />}<div><strong>{place.name}</strong><span>{place.country}</span></div></div><button type="button" className="ghost-icon" aria-label={`Remove ${place.name}`} onClick={() => removePlace(place)}><Trash2 size={17} /></button></article>)}</div> : <div className="empty-saved-places"><Bookmark size={25} /><p>Save suggestions you love and they will appear here and on your dashboard.</p></div>}
  </section>;
}
