import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const styles = ['Adventure', 'Relaxation', 'Cultural', 'Luxury', 'Budget', 'Solo Travel'];
const interests = ['Food', 'Nature', 'Museums', 'Nightlife', 'Shopping', 'Wellness'];
const airlines = ['Kenya Airways', 'South African Airways', 'Emirates', 'Qatar Airways', 'Ethiopian Airlines', 'AirAsia'];
const hotels = ['Marriott', 'Hilton', 'Hyatt', 'Radisson', 'Accor', 'Serena Hotels'];

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const photoInputRef = useRef(null);
  const [data, setData] = useState({ phoneNumber: user?.phoneNumber || '', dateOfBirth: user?.dateOfBirth || '', nationality: user?.nationality || '', gender: user?.gender || '', profilePicture: user?.profilePicture || '', travelPreferences: { styles: user?.travelPreferences?.styles || [], interests: user?.travelPreferences?.interests || [], preferredAirlines: user?.travelPreferences?.preferredAirlines || [], preferredHotels: user?.travelPreferences?.preferredHotels || [] }, passport: user?.passport || { number: '', issueDate: '', expiryDate: '' }, documents: user?.documents || [] });

  function update(field, value) { setData((current) => ({ ...current, [field]: value })); }
  function handlePhotoUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) { setError('Choose a JPG, PNG, or WEBP photo smaller than 2MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { update('profilePicture', String(reader.result)); setError(''); };
    reader.readAsDataURL(file);
  }
  function toggle(field, value) { setData((current) => ({ ...current, travelPreferences: { ...current.travelPreferences, [field]: current.travelPreferences[field].includes(value) ? current.travelPreferences[field].filter((item) => item !== value) : [...current.travelPreferences[field], value] } })); }
  async function finish(skip = false) { setError(''); try { await updateProfile(skip ? { onboardingCompleted: true } : { ...data, onboardingCompleted: true }); navigate('/dashboard', { replace: true }); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not save your setup.'); } }

  return <section className="onboarding-page"><div className="onboarding-card"><div className="onboarding-progress"><span>Step {step} of 4</span><div><i style={{ width: `${step * 25}%` }} /></div></div><h1>Set up your travel profile</h1><p>Personalize TripNest now, or finish it later in Settings.</p>
    {step === 1 && <div className="onboarding-fields"><label>Phone number<input value={data.phoneNumber} onChange={(event) => update('phoneNumber', event.target.value)} /></label><label>Date of birth<input type="date" value={data.dateOfBirth} onChange={(event) => update('dateOfBirth', event.target.value)} /></label><label>Nationality<input value={data.nationality} onChange={(event) => update('nationality', event.target.value)} /></label><label>Gender<select value={data.gender} onChange={(event) => update('gender', event.target.value)}><option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Non-binary</option></select></label></div>}
    {step === 2 && <div className="onboarding-fields"><h2>Travel preferences</h2><p>Choose any that fit you.</p><h3>Travel styles</h3><div className="choice-chips">{styles.map((item) => <button type="button" className={data.travelPreferences.styles.includes(item) ? 'selected' : ''} key={item} onClick={() => toggle('styles', item)}>{item}</button>)}</div><h3>Interests</h3><div className="choice-chips">{interests.map((item) => <button type="button" className={data.travelPreferences.interests.includes(item) ? 'selected' : ''} key={item} onClick={() => toggle('interests', item)}>{item}</button>)}</div><h3>Preferred airlines</h3><div className="choice-chips">{airlines.map((item) => <button type="button" className={data.travelPreferences.preferredAirlines.includes(item) ? 'selected' : ''} key={item} onClick={() => toggle('preferredAirlines', item)}>{item}</button>)}</div><h3>Preferred hotels</h3><div className="choice-chips">{hotels.map((item) => <button type="button" className={data.travelPreferences.preferredHotels.includes(item) ? 'selected' : ''} key={item} onClick={() => toggle('preferredHotels', item)}>{item}</button>)}</div></div>}
    {step === 3 && <div className="onboarding-fields"><h2>Passport information <em>(optional)</em></h2><label>Passport number<input value={data.passport.number} onChange={(event) => update('passport', { ...data.passport, number: event.target.value })} /></label><label>Issue date<input type="date" value={data.passport.issueDate} onChange={(event) => update('passport', { ...data.passport, issueDate: event.target.value })} /></label><label>Expiry date<input type="date" value={data.passport.expiryDate} onChange={(event) => update('passport', { ...data.passport, expiryDate: event.target.value })} /></label></div>}
    {step === 4 && <div className="onboarding-fields"><h2>Profile photo & documents <em>(optional)</em></h2><div className="onboarding-photo">{data.profilePicture ? <img src={data.profilePicture} alt="Selected profile" /> : <span>{(user?.fullName || 'U').slice(0, 1).toUpperCase()}</span>}<input ref={photoInputRef} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} /><button type="button" className="secondary-button" onClick={() => photoInputRef.current?.click()}>Upload photo</button><small>JPG, PNG or WEBP · max 2MB</small></div><label>Document name<input value={data.documents[0]?.name || ''} onChange={(event) => update('documents', event.target.value ? [{ name: event.target.value, url: data.documents[0]?.url || '' }] : [])} placeholder="e.g. Travel insurance" /></label><label>Document link<input type="url" value={data.documents[0]?.url || ''} onChange={(event) => update('documents', data.documents.length ? [{ ...data.documents[0], url: event.target.value }] : [{ name: 'Document', url: event.target.value }])} placeholder="https://..." /></label></div>}
    {error && <p className="error-text">{error}</p>}<div className="onboarding-actions"><button type="button" className="secondary-button" onClick={() => step === 1 ? finish(true) : setStep((value) => value - 1)}>{step === 1 ? 'Set up later' : 'Back'}</button><button type="button" className="primary-action" onClick={() => step === 4 ? finish() : setStep((value) => value + 1)}>{step === 4 ? 'Finish setup' : 'Next'}</button></div>
  </div></section>;
}
