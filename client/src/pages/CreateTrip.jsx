import { Briefcase, Calendar, Camera, Eye, Globe2, Lightbulb, MapPin, Star, Users, WalletCards } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageTitle from '../components/PageTitle.jsx';
import http from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';
import { currencies, formatCurrency } from '../utils/currency.js';

export default function CreateTrip() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    tripName: '', destination: '', country: '', startDate: '', endDate: '', budget: '', groupSize: '1', travelerType: 'Friends', travelStyle: '', interests: '', aiEnabled: true,
    imageUrl: '', latitude: '', longitude: '', currency: user?.preferences?.currency || 'KES',
  });
  const [error, setError] = useState('');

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
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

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
          travelStyle: formData.travelStyle,
          interests: formData.interests.split(',').map((item) => item.trim()).filter(Boolean),
        },
        location: {
          name: `${formData.destination}${formData.country ? `, ${formData.country}` : ''}`,
          latitude: formData.latitude ? Number(formData.latitude) : null,
          longitude: formData.longitude ? Number(formData.longitude) : null,
        },
        coverImage: {
          url: formData.imageUrl,
          alt: `${formData.destination} travel photo`,
          source: formData.imageUrl ? 'manual' : 'unsplash-source',
          sourceId: formData.destination,
          metadata: {},
        },
      });
      navigate('/trips');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create trip');
    }
  }

  async function suggestMedia() {
    if (!formData.destination) {
      setError('Add a destination before finding a photo.');
      return;
    }

    try {
      const response = await http.get('/trips/media/search', { params: { query: `${formData.destination} ${formData.country}`.trim() } });
      setFormData((current) => ({ ...current, imageUrl: response.data.image.url }));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not find a trip photo');
    }
  }

  return (
    <section>
      <PageTitle title="Create New Trip" subtitle="Let's start planning your next adventure." />
      <div className="create-trip-grid">
        <form className="builder-card" onSubmit={handleSubmit}>
          <FormSection number="1" title="Basic Information" />
          <label>Trip Title<input name="tripName" placeholder="e.g. Summer Vacation in Bali" value={formData.tripName} onChange={updateField} required /></label>
          <div className="form-row"><label>Destination<input name="destination" placeholder="Where are you going?" value={formData.destination} onChange={updateField} required /></label><label>Country<input name="country" placeholder="Select country" value={formData.country} onChange={updateField} /></label></div>
          <FormSection number="2" title="Travel Dates" />
          <div className="form-row"><label>Start Date<input name="startDate" type="date" value={formData.startDate} onChange={updateField} required /></label><label>End Date<input name="endDate" type="date" value={formData.endDate} onChange={updateField} required /></label></div>
          <FormSection number="3" title="Travelers" />
          <div className="form-row"><label>Number of Travelers<input name="groupSize" type="number" min="1" value={formData.groupSize} onChange={updateField} required /></label><label>Traveler Type<select name="travelerType" value={formData.travelerType} onChange={updateField}><option>Friends</option><option>Family</option><option>Solo</option><option>Couple</option></select></label></div>
          <FormSection number="4" title="Preferences" optional />
          <div className="form-row three"><label>Travel Style<select name="travelStyle" value={formData.travelStyle} onChange={updateField}><option value="">Select style</option><option>Leisure</option><option>Adventure</option><option>Culture</option></select></label><label>Budget Range<input name="budget" type="number" min="0" placeholder="Select budget" value={formData.budget} onChange={updateField} /></label><label>Trip Currency<select name="currency" value={formData.currency} onChange={updateField}>{currencies.map((currency) => <option value={currency.code} key={currency.code}>{currency.label}</option>)}</select></label></div>
          <label>Interests<input name="interests" placeholder="Select interests" value={formData.interests} onChange={updateField} /></label>
          <FormSection number="5" title="Photo & Location" optional />
          <div className="form-row"><label>Trip Photo URL<input name="imageUrl" placeholder="https://..." value={formData.imageUrl} onChange={updateField} /></label><label>Location API Result<button className="secondary-button" type="button" onClick={suggestMedia}>Find Photo Metadata</button></label></div>
          <div className="form-row"><label>Latitude<input name="latitude" type="number" step="any" value={formData.latitude} onChange={updateField} placeholder="-1.286389" /></label><label>Longitude<input name="longitude" type="number" step="any" value={formData.longitude} onChange={updateField} placeholder="36.817223" /></label></div>
          <label className="check-row"><input name="aiEnabled" type="checkbox" checked={formData.aiEnabled} onChange={updateField} /> I want AI recommendations for this trip</label>
          {error && <p className="error-text">{error}</p>}
          <div className="form-actions"><button className="secondary-button" type="button" onClick={() => navigate('/trips')}>Cancel</button><button type="submit">Create Trip</button></div>
        </form>

        <aside className="preview-card">
          <h2><Eye size={20} /> Trip Preview</h2>
          <div className="preview-image">{formData.imageUrl ? <img src={formData.imageUrl} alt="Trip preview" /> : <div className="image-fallback">Destination photo will appear here</div>}<button type="button" aria-label="Change image" onClick={suggestMedia}><Camera size={20} /></button></div>
          <h3>{formData.tripName || 'Your adventure awaits!'}</h3>
          <p>{formData.destination ? 'Review your trip summary before creating the plan.' : 'Fill in the details to see your trip summary here.'}</p>
          <SummaryRow icon={MapPin} label="Destination" value={formData.destination || '-'} />
          <SummaryRow icon={Calendar} label="Travel Dates" value={formData.startDate && formData.endDate ? `${formData.startDate} to ${formData.endDate}` : '-'} />
          <SummaryRow icon={Globe2} label="Duration" value={duration} />
          <SummaryRow icon={Users} label="Travelers" value={formData.groupSize ? `${formData.groupSize} People` : '-'} />
          <SummaryRow icon={WalletCards} label="Budget Range" value={formData.budget ? formatCurrency(formData.budget, formData.currency) : '-'} />
          <SummaryRow icon={Briefcase} label="Travel Style" value={formData.travelStyle || '-'} />
          <SummaryRow icon={Star} label="Interests" value={formData.interests || '-'} />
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
