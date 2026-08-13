import { BookOpen, Calendar, MapPin, Share2, Sparkles, Trash2, Users, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import http from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../utils/currency.js';
import { normalizeTrip } from '../utils/tripView.js';

export default function TripDetail() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [share, setShare] = useState(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [expenses, setExpenses] = useState({ expenses: [], debts: [] });
  const [expenseForm, setExpenseForm] = useState({ description: '', amount: '', category: 'other', splitScope: 'all', participantIds: [] });
  const [confirmation, setConfirmation] = useState(null);
  const [settlementMethod, setSettlementMethod] = useState('mpesa');

  async function loadTrip() {
    const response = await http.get(`/trips/${tripId}`);
    setTrip(response.data.trip);
  }

  useEffect(() => {
    if (!/^[a-f\d]{24}$/i.test(tripId || '')) {
      setError('Trip not found.');
      setLoading(false);
      return;
    }
    loadTrip().catch((requestError) => setError(requestError.response?.data?.message || 'Could not load this trip.')).finally(() => setLoading(false));
  }, [tripId]);

  useEffect(() => {
    if (trip?.status !== 'active') return;
    http.get(`/trips/${tripId}/expenses`).then((response) => setExpenses(response.data)).catch(() => {});
  }, [trip?.status, tripId]);

  useEffect(() => {
    if (trip?.itineraryGenerationStatus !== 'generating') return undefined;
    const interval = window.setInterval(() => loadTrip().catch(() => {}), 4000);
    return () => window.clearInterval(interval);
  }, [trip?.itineraryGenerationStatus, tripId]);

  async function generateItinerary() {
    setGenerating(true);
    setError('');
    try {
      await http.post(`/trips/${tripId}/itinerary`, { force: true });
      await loadTrip();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not generate an itinerary. Please try again.');
      await loadTrip().catch(() => {});
    } finally {
      setGenerating(false);
    }
  }

  async function loadShare() {
    try {
      const response = await http.get(`/trips/${tripId}/share`);
      setShare(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create a share link.');
    }
  }

  const isOwner = trip && String(trip.creator?._id || trip.creator) === String(user?.id || user?._id);
  const itineraryIsGenerating = generating || trip?.itineraryGenerationStatus === 'generating';

  async function approveItinerary() {
    setActionBusy(true); setError('');
    try { await http.post(`/trips/${tripId}/itinerary/approve`); await loadTrip(); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not approve itinerary.'); } finally { setActionBusy(false); }
  }

  async function startTrip() {
    setActionBusy(true); setError('');
    try { await http.post(`/trips/${tripId}/start`); await loadTrip(); navigate(`/trips/${tripId}/active`, { replace: true }); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not start trip.'); } finally { setActionBusy(false); }
  }

  async function completeTrip() {
    setActionBusy(true); setError('');
    try { await http.post(`/trips/${tripId}/complete`); await loadTrip(); navigate('/trips', { replace: true }); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not mark this trip complete.'); } finally { setActionBusy(false); }
  }

  async function voteItinerary(vote) {
    setActionBusy(true); setError('');
    try { await http.post(`/trips/${tripId}/itinerary/vote`, { vote }); await loadTrip(); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not record your vote.'); } finally { setActionBusy(false); }
  }

  async function inviteMember(event) {
    event.preventDefault();
    if (!inviteEmail.trim()) return;
    setActionBusy(true); setError('');
    try { await http.post(`/trips/${tripId}/invite`, { email: inviteEmail.trim(), role: 'viewer' }); setInviteEmail(''); await loadShare(); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not send invitation.'); } finally { setActionBusy(false); }
  }

  async function leaveTrip() {
    setConfirmation({ type: 'leave' });
  }

  async function confirmLeaveTrip() {
    try { await http.post(`/trips/${tripId}/leave`); navigate('/trips', { replace: true }); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not leave trip.'); }
  }

  async function addExpense(event) {
    event.preventDefault();
    const participantIds = expenseForm.splitScope === 'all'
      ? joinedMembers.map((member) => member.user?._id || member.user)
      : expenseForm.participantIds;
    if (!participantIds.length) {
      setError('Choose at least one member to split this expense with.');
      return;
    }
    setActionBusy(true); setError('');
    try { await http.post(`/trips/${tripId}/expenses`, { description: expenseForm.description, amount: Number(expenseForm.amount), category: expenseForm.category, currency: trip.currency, splitType: 'equal', participantIds }); setExpenseForm({ description: '', amount: '', category: 'other', splitScope: 'all', participantIds: [] }); const response = await http.get(`/trips/${tripId}/expenses`); setExpenses(response.data); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not add expense.'); } finally { setActionBusy(false); }
  }

  async function removeExpense(expenseId) {
    setConfirmation({ type: 'deleteExpense', expenseId });
  }

  async function confirmDeleteExpense(expenseId) {
    try { await http.delete(`/trips/${tripId}/expenses/${expenseId}`); setExpenses((current) => ({ ...current, expenses: current.expenses.filter((expense) => expense._id !== expenseId) })); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not delete expense.'); }
  }

  async function requestSettlement(debt) {
    setActionBusy(true); setError('');
    try { await http.post(`/trips/${tripId}/settlements`, { toUser: debt.to, method: settlementMethod }); const response = await http.get(`/trips/${tripId}/expenses`); setExpenses(response.data); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not send settlement request.'); } finally { setActionBusy(false); }
  }

  async function acceptSettlement(settlementId) {
    setActionBusy(true); setError('');
    try { await http.patch(`/trips/${tripId}/settlements/${settlementId}/accept`); const response = await http.get(`/trips/${tripId}/expenses`); setExpenses(response.data); } catch (requestError) { setError(requestError.response?.data?.message || 'Could not accept settlement.'); } finally { setActionBusy(false); }
  }

  if (loading) return <p className="status-text">Loading trip…</p>;
  if (!trip) return <p className="error-text">{error || 'Trip not found.'}</p>;

  const view = normalizeTrip(trip);
  const itinerary = trip.itinerary;
  const image = trip.coverImage?.url;
  const joinedMembers = (trip.members || []).filter((member) => member.status === 'joined' && (member.user?._id || member.user));

  function toggleParticipant(id) {
    setExpenseForm((current) => ({
      ...current,
      participantIds: current.participantIds.includes(id) ? current.participantIds.filter((participantId) => participantId !== id) : [...current.participantIds, id],
    }));
  }

  return (
    <section>
      <div className="trip-detail-header">
        <div><h1>{view.title}</h1><p>{view.dateRange} · {view.days} days · {view.people} travelers</p></div>
        <div className="detail-actions">
          <button className="secondary-button" type="button" onClick={loadShare}><Share2 size={17} /> Share</button>
          {trip && !isOwner && <button className="secondary-button" type="button" onClick={leaveTrip}>Leave trip</button>}
          <Link className="primary-action" to="/trips/new">Create another trip</Link>
        </div>
      </div>

      {share && <article className="builder-card share-card"><div><h2>Share Trip</h2><p>{share.shareUrl}</p>{isOwner && trip.status !== 'active' && <form className="inline-form" onSubmit={inviteMember}><input type="email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="Invite by email" required /><button type="submit" disabled={actionBusy}>Invite</button></form>}{trip.status === 'active' && <p className="status-text">This trip has started, so new members cannot be added.</p>}<p className="status-text">Invite code: <strong>{share.inviteCode}</strong></p></div><img src={share.qrCode} alt="Trip invite QR code" /></article>}
      {error && <p className="error-text">{error}</p>}

      {confirmation && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmation(null); }}><div className="confirm-modal warning-modal" role="dialog" aria-modal="true" aria-labelledby="trip-warning-title"><h2 id="trip-warning-title">{confirmation.type === 'start' ? 'Start this trip?' : confirmation.type === 'complete' ? 'Mark trip complete?' : confirmation.type === 'leave' ? 'Leave this trip?' : confirmation.type === 'settle' ? 'Request settlement?' : 'Delete this expense?'}</h2><p>{confirmation.type === 'start' ? 'Once the trip starts, no new members can join. Expense sharing and debt balances will be calculated only among the current joined members.' : confirmation.type === 'complete' ? 'This closes the active trip and allows you to start a future trip. Make sure all expenses are recorded first.' : confirmation.type === 'leave' ? 'You will no longer see this trip’s shared expenses or itinerary.' : confirmation.type === 'settle' ? 'The member owed will be asked to confirm that they received the payment before this balance is cleared.' : 'This permanently removes the expense and recalculates the trip balances.'}</p>{confirmation.type === 'settle' && <label className="settlement-method">Payment method<select value={settlementMethod} onChange={(event) => setSettlementMethod(event.target.value)}><option value="mpesa">M-Pesa</option><option value="cash">Cash</option><option value="bank">Bank transfer</option><option value="other">Other</option></select></label>}<div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setConfirmation(null)} disabled={actionBusy}>Cancel</button><button className={confirmation.type === 'deleteExpense' ? 'danger-button' : 'primary-action'} type="button" disabled={actionBusy} onClick={async () => { const current = confirmation; setConfirmation(null); if (current.type === 'start') await startTrip(); if (current.type === 'complete') await completeTrip(); if (current.type === 'leave') await confirmLeaveTrip(); if (current.type === 'deleteExpense') await confirmDeleteExpense(current.expenseId); if (current.type === 'settle') await requestSettlement(current.debt); }}>{confirmation.type === 'start' ? 'Start trip' : confirmation.type === 'complete' ? 'Complete trip' : confirmation.type === 'leave' ? 'Leave trip' : confirmation.type === 'settle' ? 'Send request' : 'Delete expense'}</button></div></div></div>}

      <div className="trip-detail-grid">
        <main className={`trip-detail-main ${trip.status === 'active' ? 'active-trip-main' : ''}`}>
          <article className="builder-card">
            {image ? <img className="itinerary-hero-image" src={image} alt={trip.coverImage.alt || `${trip.destination} destination`} /> : <div className="image-fallback itinerary-hero-image">No destination image was available.</div>}
            <h2><Sparkles size={20} /> AI Itinerary</h2>
            <p>{itinerary?.summary || 'Generate a personalized day-by-day itinerary from your trip details.'}</p>
            <button type="button" className="primary-action" onClick={generateItinerary} disabled={itineraryIsGenerating}>{itineraryIsGenerating ? 'Generating in background…' : itinerary ? 'Regenerate Itinerary' : 'Generate Itinerary'}</button>
            {trip.itineraryGenerationStatus === 'generating' && <p className="status-text">Your itinerary is being generated. You can leave this page and return when it is ready.</p>}
            {trip.itineraryGenerationStatus === 'failed' && <p className="error-text">{trip.itineraryGenerationError || 'Itinerary generation failed. Please try again.'}</p>}
            {itinerary && <div className="itinerary-actions">
              {isOwner && !trip.itineraryApprovedAt && <button type="button" className="secondary-button" onClick={approveItinerary} disabled={actionBusy}>Approve itinerary</button>}
              {!isOwner && !trip.itineraryApprovedAt && <><button type="button" className="secondary-button" onClick={() => voteItinerary('approve')} disabled={actionBusy}>Approve</button><button type="button" className="secondary-button" onClick={() => voteItinerary('request_changes')} disabled={actionBusy}>Request changes</button></>}
              {isOwner && trip.itineraryApprovedAt && trip.status !== 'active' && <button type="button" className="primary-action" onClick={() => setConfirmation({ type: 'start' })} disabled={actionBusy}>Start Trip</button>}
              {trip.status === 'active' && <><span className="status-pill active">Active trip</span>{isOwner && <button type="button" className="secondary-button" onClick={() => setConfirmation({ type: 'complete' })} disabled={actionBusy}>Mark trip complete</button>}</>}
            </div>}
          </article>

          {itinerary?.days?.length > 0 && <div className="daily-overview"><div className="itinerary-section-head"><div><span>Your day-by-day plan</span><h2>Daily itinerary</h2></div><strong>{itinerary.days.length} days</strong></div><div className="timeline-list day-card-list">
            {itinerary.days.map((day) => <article key={day.day}><span>Day {day.day}</span><div><h3>{day.title}</h3><p>{day.activities?.join(' · ')}</p>{day.places?.length > 0 && <p><strong>Places:</strong> {day.places.join(', ')}</p>}{day.restaurants?.length > 0 && <p><strong>Food:</strong> {day.restaurants.join(', ')}</p>}{day.tips?.length > 0 && <p><strong>Tip:</strong> {day.tips.join(' ')}</p>}</div></article>)}
          </div><div className="day-card-gallery">{itinerary.days.map((day) => <DayItineraryCard key={`card-${day.day}`} day={day} destination={trip.destination} />)}</div></div>}
          {itinerary?.travelTips?.length > 0 && <article className="side-card"><h2>Travel tips</h2><ul>{itinerary.travelTips.map((tip) => <li key={tip}>{tip}</li>)}</ul></article>}
        </main>

        <aside className="trip-detail-side"><article className="side-card trip-summary-card"><h2>Trip Summary</h2>
          <Summary icon={MapPin} label="Destination" value={`${trip.destination}${trip.country ? `, ${trip.country}` : ''}`} />
          <Summary icon={Calendar} label="Travel dates" value={view.dateRange} />
          <Summary icon={BookOpen} label="Duration" value={`${view.days} days`} />
          <Summary icon={Users} label="Travelers" value={String(view.people)} />
          <Summary icon={WalletCards} label="Budget" value={formatCurrency(trip.displayBudget?.value ?? trip.budget, trip.displayBudget?.currency || trip.currency)} />
          {itinerary?.totalBudgetRecommendation && <Summary icon={WalletCards} label="AI budget" value={itinerary.totalBudgetRecommendation} />}
        </article>{trip.status === 'active' && <ExpensePanel expenses={expenses} form={expenseForm} setForm={setExpenseForm} joinedMembers={joinedMembers} toggleParticipant={toggleParticipant} onSubmit={addExpense} actionBusy={actionBusy} onDelete={removeExpense} currentUserId={user?.id || user?._id} onRequestSettlement={(debt) => setConfirmation({ type: 'settle', debt })} onAcceptSettlement={acceptSettlement} currency={trip.currency} />}</aside>
      </div>
    </section>
  );
}

function Summary({ icon: Icon, label, value }) {
  return <div className="summary-row"><Icon size={18} /><span>{label}</span><strong>{value}</strong></div>;
}

function memberName(userId, members) {
  const member = members.find((item) => String(item.user?._id || item.user) === String(userId));
  return member?.user?.fullName || member?.email || 'A trip member';
}

function DayItineraryCard({ day, destination }) {
  const imageUrl = day.image?.url || itineraryImageUrl(day, destination);
  return <article className="day-itinerary-card"><img src={imageUrl} alt={`${day.title || `Day ${day.day}`} activity`} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = itineraryImageUrl({}, destination); }} /><div className="day-number">Day {day.day}</div><div className="day-itinerary-content"><h3>{day.title || `Discover ${destination}`}</h3><p className="day-activities">{day.activities?.join(' · ')}</p><div className="day-details">{day.places?.length > 0 && <p><strong>Places</strong>{day.places.join(', ')}</p>}{day.restaurants?.length > 0 && <p><strong>Food</strong>{day.restaurants.join(', ')}</p>}{day.estimatedDailyBudget && <p><strong>Budget</strong>{day.estimatedDailyBudget}</p>}</div>{day.tips?.length > 0 && <p className="day-tip">{day.tips.join(' ')}</p>}</div></article>;
}

function itineraryImageUrl(day, destination) {
  const details = `${day.title || ''} ${(day.activities || []).join(' ')} ${(day.places || []).join(' ')} ${destination || ''}`.toLowerCase();
  const photoSets = {
    water: ['1507525428034-b723cf961d3e', '1473116763249-2faaef81ccda', '1502680390469-be75c86b636f', '1484291470158-b8f8d608850d', '1500375592092-40eb2168fd21'],
    food: ['1473973266408-ed4e27abdd47', '1515003197210-e0cd71810b5f', '1504674900247-0877df9cc836', '1513104890138-7c749659a591', '1504754524776-8f4f37790ca0'],
    wildlife: ['1535338454770-8be927b5a00b', '1516426122078-c23e76319801', '1549366021-9f761d450615', '1508672019048-805c876b67e2', '1523805009345-7448845a9e53'],
    culture: ['1444723121867-7a241cacace9', '1549144511-f099e773c147', '1529156069898-49953e39b3ac', '1513635269975-59663e0ac1ad', '1477959858617-67f85cf4f1df', '1519501025264-65ba15a82390'],
    outdoors: ['1464822759023-fed622ff2c3b', '1469474968028-56623f02e42e', '1500534623283-312aade485b7', '1454496522488-7a8e488e8606', '1501785888041-af3ef285b470'],
    default: ['1500534623283-312aade485b7', '1488646953014-85cb44e25828', '1501785888041-af3ef285b470', '1503220317375-aaad61436b1b', '1470770841072-f978cf4d019e'],
  };
  let set = photoSets.default;
  if (/beach|ocean|coast|island|div|shark|boat|water|harbor|lake|river/.test(details)) set = photoSets.water;
  else if (/wine|food|restaurant|market|cook|dining|brunch|cafe/.test(details)) set = photoSets.food;
  else if (/safari|wildlife|animal|reserve|national park|zoo/.test(details)) set = photoSets.wildlife;
  else if (/museum|city|urban|nightlife|architecture|culture|gallery|historic|temple|church/.test(details)) set = photoSets.culture;
  else if (/hike|mountain|trail|cable car|adventure|park|walk|trek/.test(details)) set = photoSets.outdoors;
  // Day position deliberately determines the image. This prevents consecutive days
  // with the same activity type (for example, two cultural days) from reusing a photo.
  const index = Math.max(0, Number(day.day || 1) - 1) % set.length;
  const photoId = set[index];
  return `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=900&q=80`;
}

function ExpensePanel({ expenses, form, setForm, joinedMembers, toggleParticipant, onSubmit, actionBusy, onDelete, currentUserId, onRequestSettlement, onAcceptSettlement, currency }) {
  return <article className="expense-panel side-card"><div className="expense-panel-head"><div><span>Trip finances</span><h2>Expenses & balances</h2></div><strong>{expenses.expenses?.length || 0} items</strong></div><form className="expense-form" onSubmit={onSubmit}>
    <input required value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="What did you pay for?" />
    <div className="expense-input-row"><input required min="0.01" step="0.01" type="number" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} placeholder="Amount" /><select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>{['other', 'transport', 'food', 'accommodation', 'activities'].map((category) => <option key={category} value={category}>{category}</option>)}</select></div>
    <fieldset className="split-selector"><legend>Share with</legend><label className={form.splitScope === 'all' ? 'selected' : ''}><input type="radio" name="splitScope" checked={form.splitScope === 'all'} onChange={() => setForm((current) => ({ ...current, splitScope: 'all' }))} /> Everyone ({joinedMembers.length})</label><label className={form.splitScope === 'selected' ? 'selected' : ''}><input type="radio" name="splitScope" checked={form.splitScope === 'selected'} onChange={() => setForm((current) => ({ ...current, splitScope: 'selected' }))} /> Choose people</label>{form.splitScope === 'selected' && <div className="member-checkboxes">{joinedMembers.map((member) => { const id = member.user?._id || member.user; const name = member.user?.fullName || member.email; return <label key={id}><input type="checkbox" checked={form.participantIds.includes(id)} onChange={() => toggleParticipant(id)} /> {name}</label>; })}</div>}</fieldset>
    <button type="submit" className="primary-action expense-submit" disabled={actionBusy}>Add expense</button>
  </form><div className="expense-history">{expenses.expenses?.length ? expenses.expenses.map((expense) => <div className="expense-item" key={expense._id}><div><strong>{expense.description}</strong><span>{expense.category}</span></div><div><b>{formatCurrency(expense.displayAmount ?? expense.amount, expense.displayCurrency || expense.currency)}</b><button className="ghost-icon" type="button" aria-label="Delete expense" onClick={() => onDelete(expense._id)}><Trash2 size={15} /></button></div></div>) : <p className="status-text">No expenses recorded yet.</p>}</div>
  <div className="expense-debts"><h3>Simplified balances</h3>{expenses.debts?.length ? expenses.debts.map((debt) => { const isDebtor = String(debt.from) === String(currentUserId); return <div className="debt-item" key={`${debt.from}-${debt.to}`}><p><strong>{isDebtor ? 'You' : memberName(debt.from, joinedMembers)}</strong> owes {isDebtor ? memberName(debt.to, joinedMembers) : 'you'} <b>{formatCurrency(debt.displayAmount ?? debt.amount, debt.displayCurrency || currency)}</b></p>{isDebtor && <button type="button" onClick={() => onRequestSettlement(debt)}>Settle debt</button>}</div>; }) : <p className="status-text">All balances are settled.</p>}</div>
  {expenses.settlements?.filter((settlement) => settlement.status === 'pending').length > 0 && <div className="pending-settlements"><h3>Awaiting confirmation</h3>{expenses.settlements.filter((settlement) => settlement.status === 'pending').map((settlement) => <div key={settlement._id}><span>{settlement.fromUser?.fullName || 'Member'} sent a {settlement.method} payment of {formatCurrency(settlement.amount, currency)}</span>{String(settlement.toUser?._id) === String(currentUserId) && <button type="button" onClick={() => onAcceptSettlement(settlement._id)} disabled={actionBusy}>Accept payment</button>}</div>)}</div>}
  </article>;
}
