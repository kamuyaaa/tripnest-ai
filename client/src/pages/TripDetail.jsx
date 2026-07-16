import { BookOpen, Briefcase, Calendar, Car, Download, FileText, Map, MapPin, MessageSquare, Plane, Share2, Star, Users, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import http from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';
import { itineraryDays, sampleTrips } from '../data/sampleTrips.js';
import { currencies, formatCurrency } from '../utils/currency.js';
import { normalizeTrip } from '../utils/tripView.js';

const tabs = [
  { label: 'Itinerary', icon: Calendar },
  { label: 'Map View', icon: Map, active: true },
  { label: 'Bookings', icon: Briefcase },
  { label: 'Budget', icon: FileText },
  { label: 'Notes', icon: MessageSquare },
];

export default function TripDetail() {
  const { tripId } = useParams();
  const { user } = useAuth();
  const [trip, setTrip] = useState(sampleTrips.find((item) => item.id === tripId) || sampleTrips[0]);
  const [share, setShare] = useState(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [expenses, setExpenses] = useState({ expenses: [], debts: [], balances: [] });
  const [expenseForm, setExpenseForm] = useState({ description: '', amount: '', currency: user?.preferences?.currency || 'KES', splitType: 'equal' });

  useEffect(() => {
    async function loadTrip() {
      if (!tripId || !/^[a-f\d]{24}$/i.test(tripId)) return;
      const response = await http.get(`/trips/${tripId}`);
      const normalized = normalizeTrip(response.data.trip);
      normalized.members = response.data.trip.members || [];
      setTrip(normalized);
    }

    loadTrip().catch(() => {});
  }, [tripId]);

  useEffect(() => {
    if (!tripId || !/^[a-f\d]{24}$/i.test(tripId)) return;
    loadExpenses();
  }, [tripId]);

  async function loadShare() {
    const response = await http.get(`/trips/${tripId}/share`);
    setShare(response.data);
  }

  async function sendInvite(event) {
    event.preventDefault();
    if (!inviteEmail) return;
    await http.post(`/trips/${tripId}/invite`, { email: inviteEmail, role: 'viewer' });
    setInviteEmail('');
    await loadShare();
  }

  async function loadExpenses() {
    const response = await http.get(`/trips/${tripId}/expenses`);
    setExpenses(response.data);
  }

  async function addExpense(event) {
    event.preventDefault();
    const participantIds = (trip.members || []).map((member) => member.user?._id || member.user).filter(Boolean);
    await http.post(`/trips/${tripId}/expenses`, {
      ...expenseForm,
      amount: Number(expenseForm.amount),
      currency: expenseForm.currency,
      participantIds,
    });
    setExpenseForm({ description: '', amount: '', currency: user?.preferences?.currency || 'KES', splitType: 'equal' });
    await loadExpenses();
  }

  return (
    <section>
      <div className="trip-detail-header">
        <div>
          <h1>{trip.title}</h1>
          <p>{trip.dateRange} - {trip.days} Days - {trip.people} People</p>
        </div>
        <div className="detail-actions">
          <button className="secondary-button" type="button" onClick={loadShare}><Share2 size={17} /> Share</button>
          <button className="secondary-button" type="button"><Download size={17} /> Export PDF</button>
          <Link className="primary-action" to="/trips/new">Edit Trip</Link>
        </div>
      </div>

      {share && (
        <article className="builder-card share-card">
          <div>
            <h2>Share Trip</h2>
            <p>{share.shareUrl}</p>
            <form className="inline-form" onSubmit={sendInvite}>
              <input value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="Invite by email" />
              <button type="submit">Send Invite</button>
            </form>
          </div>
          <img src={share.qrCode} alt="Trip invite QR code" />
        </article>
      )}

      <div className="trip-detail-grid">
        <div className="trip-detail-main">
          <div className="detail-tabs">
            {tabs.map(({ label, icon: Icon, active }) => <button className={active ? 'detail-tab active' : 'detail-tab'} type="button" key={label}><Icon size={18} /> {label}</button>)}
          </div>

          <div className="map-section">
            <h2>Trip Map</h2>
            <p>Explore your journey route and daily locations.</p>
            <div className="map-card">
              <div className="fake-map">
                <span className="map-control plus">+</span>
                <span className="map-control minus">-</span>
                <span className="pin pin-one">1</span>
                <span className="pin pin-two">2</span>
                <span className="pin pin-three">3</span>
                <span className="pin pin-four">4</span>
                <span className="pin pin-plane"><Plane size={20} /></span>
                <span className="route-line route-a" />
                <span className="route-line route-b" />
                <span className="route-line route-c" />
              </div>
              <div className="day-route-list">
                {itineraryDays.slice(0, 4).map((day) => (
                  <article key={day.day}>
                    <span>{day.day}</span>
                    <div><strong>Day {day.day}</strong><p>{day.title}</p><small>{day.location}</small></div>
                  </article>
                ))}
                <button className="route-button" type="button">View Full Itinerary</button>
              </div>
            </div>
          </div>

          <div className="daily-overview">
            <h2>Daily Itinerary Overview</h2>
            <p>Click on any day to see full details.</p>
            <div className="day-cards">
              {itineraryDays.map((day) => (
                <article className={day.day === 1 ? 'day-card active' : 'day-card'} key={day.day}>
                  <img src={day.image} alt={day.title} />
                  <h3>Day {day.day}</h3>
                  <p>May {19 + day.day}</p>
                  <span>{day.title}</span>
                </article>
              ))}
            </div>
          </div>

          {tripId && /^[a-f\d]{24}$/i.test(tripId) && (
            <div className="builder-card expense-panel">
              <h2>Expense Splitting</h2>
              <form className="inline-form" onSubmit={addExpense}>
                <input value={expenseForm.description} onChange={(event) => setExpenseForm((current) => ({ ...current, description: event.target.value }))} placeholder="Expense name" />
                <input type="number" min="0" step="0.01" value={expenseForm.amount} onChange={(event) => setExpenseForm((current) => ({ ...current, amount: event.target.value }))} placeholder={`Amount (${expenseForm.currency})`} />
                <select value={expenseForm.currency} onChange={(event) => setExpenseForm((current) => ({ ...current, currency: event.target.value }))}>{currencies.map((currency) => <option value={currency.code} key={currency.code}>{currency.code}</option>)}</select>
                <select value={expenseForm.splitType} onChange={(event) => setExpenseForm((current) => ({ ...current, splitType: event.target.value }))}><option value="equal">Split equally</option><option value="percentage">By percentage via API</option><option value="custom">Custom via API</option></select>
                <button type="submit">Add</button>
              </form>
              <div className="expense-grid">
                <div>{expenses.expenses?.map((expense) => <p key={expense._id}><strong>{expense.description}</strong> {formatCurrency(expense.displayAmount ?? expense.amount, expense.displayCurrency || expense.currency)}</p>)}</div>
                <div>{expenses.debts?.map((debt) => <p key={`${debt.from}-${debt.to}`}>{debt.from} owes {debt.to}: {formatCurrency(debt.displayAmount ?? debt.amount, debt.displayCurrency || expenses.displayCurrency)}</p>)}</div>
              </div>
              {expenses.exchangeRate && expenses.displayCurrency !== expenses.tripCurrency && <p className="status-text">Converted from trip currency {expenses.tripCurrency} to your preference {expenses.displayCurrency}.</p>}
            </div>
          )}
        </div>

        <aside className="trip-detail-side">
          <article className="side-card">
            <h2>Trip Summary</h2>
            <Summary icon={MapPin} label="Destination" value={`${trip.destination || trip.title}${trip.country ? `, ${trip.country}` : ''}`} />
            <Summary icon={Calendar} label="Travel Dates" value={trip.dateRange} />
            <Summary icon={BookOpen} label="Duration" value={`${trip.days} Days`} />
            <Summary icon={Users} label="Travelers" value={`${trip.people} People`} />
            <Summary icon={WalletCards} label="Budget" value={trip.displayBudget ? formatCurrency(trip.displayBudget.value, trip.displayBudget.currency) : formatCurrency(trip.budget, trip.currency)} />
            <Summary icon={Star} label="Trip Style" value="Leisure, Culture, Nature" />
            <Link to="/trips">View Details</Link>
          </article>

          <article className="side-card">
            <h2>Route Overview</h2>
            {['Arrival in Bali (Airport)', 'Ubud', 'Ubud', 'Seminyak', 'Nusa Penida', 'Uluwatu', 'Sanur', 'Departure'].map((item, index) => (
              <div className="route-row" key={item}><span>Day {index + 1}</span><strong>{item}</strong>{index === 0 || index === 7 ? <Plane size={16} /> : <Car size={16} />}</div>
            ))}
            <Link to="/trips">View Full Route</Link>
          </article>

          <div className="tip-box"><MapPin size={22} /> Tip: You can drag and drop days to rearrange your itinerary order later.</div>
        </aside>
      </div>
    </section>
  );
}

function Summary({ icon: Icon, label, value }) {
  return <div className="summary-row"><Icon size={18} /><span>{label}</span><strong>{value}</strong></div>;
}
