import { Briefcase, Calendar, Eye, Globe2, Lightbulb, MapPin, Star, Users, WalletCards } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageTitle from '../components/PageTitle.jsx';
import http from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';
import { currencies, formatCurrency } from '../utils/currency.js';

function todayDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

const travelStyles = ['Adventure', 'Beach', 'City break', 'Cultural', 'Family', 'Food & wine', 'Luxury', 'Nature', 'Road trip', 'Wellness'];
const interests = ['Art', 'Food', 'History', 'Hiking', 'Markets', 'Museums', 'Nightlife', 'Photography', 'Safari', 'Shopping', 'Sports', 'Wildlife'];
const countries = ['Afghanistan','Albania','Algeria','Andorra','Angola','Antigua and Barbuda','Argentina','Armenia','Australia','Austria','Azerbaijan','Bahamas','Bahrain','Bangladesh','Barbados','Belarus','Belgium','Belize','Benin','Bhutan','Bolivia','Bosnia and Herzegovina','Botswana','Brazil','Brunei','Bulgaria','Burkina Faso','Burundi','Cabo Verde','Cambodia','Cameroon','Canada','Central African Republic','Chad','Chile','China','Colombia','Comoros','Congo','Costa Rica','Côte d’Ivoire','Croatia','Cuba','Cyprus','Czechia','Democratic Republic of the Congo','Denmark','Djibouti','Dominica','Dominican Republic','Ecuador','Egypt','El Salvador','Equatorial Guinea','Eritrea','Estonia','Eswatini','Ethiopia','Fiji','Finland','France','Gabon','Gambia','Georgia','Germany','Ghana','Greece','Grenada','Guatemala','Guinea','Guinea-Bissau','Guyana','Haiti','Honduras','Hungary','Iceland','India','Indonesia','Iran','Iraq','Ireland','Israel','Italy','Jamaica','Japan','Jordan','Kazakhstan','Kenya','Kiribati','Kuwait','Kyrgyzstan','Laos','Latvia','Lebanon','Lesotho','Liberia','Libya','Liechtenstein','Lithuania','Luxembourg','Madagascar','Malawi','Malaysia','Maldives','Mali','Malta','Marshall Islands','Mauritania','Mauritius','Mexico','Micronesia','Moldova','Monaco','Mongolia','Montenegro','Morocco','Mozambique','Myanmar','Namibia','Nauru','Nepal','Netherlands','New Zealand','Nicaragua','Niger','Nigeria','North Korea','North Macedonia','Norway','Oman','Pakistan','Palau','Panama','Papua New Guinea','Paraguay','Peru','Philippines','Poland','Portugal','Qatar','Romania','Russia','Rwanda','Saint Kitts and Nevis','Saint Lucia','Saint Vincent and the Grenadines','Samoa','San Marino','São Tomé and Príncipe','Saudi Arabia','Senegal','Serbia','Seychelles','Sierra Leone','Singapore','Slovakia','Slovenia','Solomon Islands','Somalia','South Africa','South Korea','South Sudan','Spain','Sri Lanka','Sudan','Suriname','Sweden','Switzerland','Syria','Taiwan','Tajikistan','Tanzania','Thailand','Timor-Leste','Togo','Tonga','Trinidad and Tobago','Tunisia','Türkiye','Turkmenistan','Tuvalu','Uganda','Ukraine','United Arab Emirates','United Kingdom','United States','Uruguay','Uzbekistan','Vanuatu','Vatican City','Venezuela','Vietnam','Yemen','Zambia','Zimbabwe'].map((name) => ({ code: name, name }));

export default function CreateTrip() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    tripName: '', destination: '', country: '', startDate: '', endDate: '', budget: '', groupSize: '1', travelerType: 'Friends', travelStyle: [], interests: [], aiEnabled: true, currency: user?.preferences?.currency || 'KES',
  });
  const [error, setError] = useState('');
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isDestinationFocused, setIsDestinationFocused] = useState(false);
  const [isSearchingLocations, setIsSearchingLocations] = useState(false);
  const today = todayDate();

  const duration = useMemo(() => {
    if (!formData.startDate || !formData.endDate) return '-';
    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    const days = Math.max(1, Math.round((end - start) / 86400000) + 1);
    return `${days} Days`;
  }, [formData.startDate, formData.endDate]);

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setFormData((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    if (name === 'country') { setSelectedLocation(null); setLocationSuggestions([]); setFormData((current) => ({ ...current, destination: '', country: value })); }
    if (name === 'destination') setSelectedLocation(null);
  }
  function toggleChoice(field, value) { setFormData((current) => ({ ...current, [field]: current[field].includes(value) ? current[field].filter((item) => item !== value) : [...current[field], value] })); }
  function selectLocation(location) {
    setSelectedLocation(location);
    setFormData((current) => ({ ...current, destination: location.name }));
    setLocationSuggestions([]);
    setIsDestinationFocused(false);
  }

  useEffect(() => {
    if (!formData.country || formData.destination.trim().length < 2 || selectedLocation) { setLocationSuggestions([]); setIsSearchingLocations(false); return; }
    const timeout = window.setTimeout(async () => {
      setIsSearchingLocations(true);
      try { const response = await http.get('/trips/locations/search', { params: { query: formData.destination.trim(), country: formData.country } }); setLocationSuggestions(response.data.locations || []); } catch { setLocationSuggestions([]); } finally { setIsSearchingLocations(false); }
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [formData.country, formData.destination, selectedLocation]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (formData.startDate < today) {
      setError('Start date cannot be before today.');
      return;
    }
    if (formData.endDate < formData.startDate) {
      setError('End date must be on or after the start date.');
      return;
    }
    if (!formData.country) { setError('Choose a country before entering a destination.'); return; }
    if (!selectedLocation) { setError(`Choose a verified destination in ${formData.country} from the suggestions.`); return; }

    try {
      await http.post('/trips', {
        tripName: formData.tripName,
        destination: formData.destination,
        country: formData.country,
        startDate: formData.startDate,
        endDate: formData.endDate,
        budget: Number(formData.budget || 0),
        currency: formData.currency,
        groupSize: Number(formData.groupSize || 1),
        aiEnabled: formData.aiEnabled,
        preferences: {
          travelerType: formData.travelerType,
          travelStyle: formData.travelStyle.join(', '),
        interests: formData.interests,
      },
      location: selectedLocation,
      });
      navigate('/trips');
    } catch (requestError) {
      if (!requestError.response) {
        setError('Could not reach the TripNest server. Please try again shortly.');
        return;
      }
      setError(requestError.response.data?.message || 'Could not create trip. Please try again.');
    }
  }

  return (
    <section>
      <PageTitle title="Create New Trip" subtitle="Let's start planning your next adventure." />
      <div className="create-trip-grid">
        <form className="builder-card" onSubmit={handleSubmit}>
          <FormSection number="1" title="Basic Information" />
          <label>Trip Title<input name="tripName" placeholder="e.g. Summer Vacation in Bali" value={formData.tripName} onChange={updateField} required /></label>
          <div className="form-row"><label>Country<select name="country" value={formData.country} onChange={updateField} required><option value="">Select country</option>{countries.map((country) => <option key={country.code} value={country.name}>{country.name}</option>)}</select></label><label className="destination-field">Destination city or town<input name="destination" autoComplete="off" placeholder={formData.country ? `Start typing a city in ${formData.country}` : 'Choose a country first'} value={formData.destination} onChange={updateField} onFocus={() => setIsDestinationFocused(true)} onBlur={() => window.setTimeout(() => setIsDestinationFocused(false), 150)} disabled={!formData.country} required />{isDestinationFocused && formData.country && !selectedLocation && <div className="location-suggestions">{formData.destination.trim().length < 2 ? <p>Type at least 2 letters to see verified cities and towns in {formData.country}.</p> : isSearchingLocations ? <p>Searching {formData.country}...</p> : locationSuggestions.length > 0 ? locationSuggestions.map((location) => <button type="button" key={location.placeId} onMouseDown={(event) => { event.preventDefault(); selectLocation(location); }}>{location.name}{location.region ? `, ${location.region}` : ''}</button>) : <p>No matching city or town found in {formData.country}.</p>}</div>}{formData.destination && selectedLocation && <small className="location-confirmed">Verified in {selectedLocation.country}</small>}</label></div>
          <FormSection number="2" title="Travel Dates" />
          <div className="form-row"><label>Start Date<input name="startDate" type="date" min={today} value={formData.startDate} onChange={updateField} required /></label><label>End Date<input name="endDate" type="date" min={formData.startDate || today} value={formData.endDate} onChange={updateField} required /></label></div>
          <FormSection number="3" title="Travelers" />
          <div className="form-row"><label>Number of Travelers<input name="groupSize" type="number" min="1" value={formData.groupSize} onChange={updateField} required /></label><label>Traveler Type<select name="travelerType" value={formData.travelerType} onChange={updateField}><option>Friends</option><option>Family</option><option>Solo</option><option>Couple</option></select></label></div>
          <FormSection number="4" title="Preferences" optional />
          <div className="form-row"><label>Budget Range<input name="budget" type="number" min="0" placeholder="Select budget" value={formData.budget} onChange={updateField} /></label><label>Trip Currency<select name="currency" value={formData.currency} onChange={updateField}>{currencies.map((currency) => <option value={currency.code} key={currency.code}>{currency.label}</option>)}</select></label></div>
          <label>Travel styles <span className="choice-chips">{travelStyles.map((style) => <button type="button" className={formData.travelStyle.includes(style) ? 'selected' : ''} key={style} onClick={() => toggleChoice('travelStyle', style)}>{style}</button>)}</span></label>
          <label>Interests <span className="choice-chips">{interests.map((interest) => <button type="button" className={formData.interests.includes(interest) ? 'selected' : ''} key={interest} onClick={() => toggleChoice('interests', interest)}>{interest}</button>)}</span></label>
          <label className="check-row"><input name="aiEnabled" type="checkbox" checked={formData.aiEnabled} onChange={updateField} /> I want AI recommendations for this trip</label>
          {error && <p className="error-text">{error}</p>}
          <div className="form-actions"><button className="secondary-button" type="button" onClick={() => navigate('/trips')}>Cancel</button><button type="submit">Create Trip</button></div>
        </form>

        <aside className="preview-card">
          <h2><Eye size={20} /> Trip Preview</h2>
          <div className="preview-image"><div className="image-fallback">A destination photo will be added automatically.</div></div>
          <h3>{formData.tripName || 'Your adventure awaits!'}</h3>
          <p>{formData.destination ? 'Review your trip summary before creating the plan.' : 'Fill in the details to see your trip summary here.'}</p>
          <SummaryRow icon={MapPin} label="Destination" value={formData.destination || '-'} />
          <SummaryRow icon={Calendar} label="Travel Dates" value={formData.startDate && formData.endDate ? `${formData.startDate} to ${formData.endDate}` : '-'} />
          <SummaryRow icon={Globe2} label="Duration" value={duration} />
          <SummaryRow icon={Users} label="Travelers" value={formData.groupSize ? `${formData.groupSize} People` : '-'} />
          <SummaryRow icon={WalletCards} label="Budget Range" value={formData.budget ? formatCurrency(formData.budget, formData.currency) : '-'} />
          <SummaryRow icon={Briefcase} label="Travel Style" value={formData.travelStyle.join(', ') || '-'} />
          <SummaryRow icon={Star} label="Interests" value={formData.interests.join(', ') || '-'} />
          <div className="tip-box"><Lightbulb size={22} /> Tip: The more details you provide, the better your AI-powered itinerary will be!</div>
        </aside>
      </div>
    </section>
  );
}

function FormSection({ number, title, optional }) {
  return <div className="form-section-title"><span>{number}</span><h2>{title} {optional && <em>(Optional)</em>}</h2></div>;
}

function SummaryRow({ icon: Icon, label, value }) {
  return <div className="summary-row"><Icon size={18} /><span>{label}</span><strong>{value}</strong></div>;
}
