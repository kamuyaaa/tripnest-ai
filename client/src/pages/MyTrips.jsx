import { Briefcase, Calendar, MoreVertical, Plus, Users, WalletCards } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import http from '../api/http.js';
import PageTitle from '../components/PageTitle.jsx';
import { formatCurrency } from '../utils/currency.js';
import { normalizeTrip } from '../utils/tripView.js';

const tabs = ['All Trips', 'Upcoming', 'Completed', 'Drafts', 'Cancelled'];

export default function MyTrips() {
  const [searchParams] = useSearchParams();
  const [databaseTrips, setDatabaseTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openMenu, setOpenMenu] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState('All Trips');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadTrips() {
      try {
        const response = await http.get('/trips');
        if (active) setDatabaseTrips(response.data.trips || []);
      } catch (_error) {
        if (active) setDatabaseTrips([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTrips();
    const refreshId = window.setInterval(loadTrips, 15_000);
    return () => { active = false; window.clearInterval(refreshId); };
  }, []);

  const trips = useMemo(() => {
    const query = searchParams.get('search')?.trim().toLowerCase() || '';
    let normalized = databaseTrips.map(normalizeTrip);
    if (query) normalized = normalized.filter((trip) => [trip.title, trip.destination, trip.country, trip.description].some((value) => String(value || '').toLowerCase().includes(query)));

    const matchesTab = {
      'All Trips': () => true,
      Upcoming: (trip) => trip.raw.status === 'active' || (trip.raw.status === 'planning' && Boolean(trip.raw.itineraryGeneratedAt)),
      Completed: (trip) => trip.raw.status === 'completed',
      Drafts: (trip) => trip.raw.status === 'planning' && !trip.raw.itineraryGeneratedAt,
      Cancelled: (trip) => trip.raw.status === 'cancelled',
    };
    normalized = normalized.filter(matchesTab[activeTab]);
    return normalized.sort((left, right) => {
      if (activeTab === 'Upcoming') return new Date(left.raw.startDate) - new Date(right.raw.startDate);
      return new Date(right.raw.createdAt || right.raw.startDate) - new Date(left.raw.createdAt || left.raw.startDate);
    });
  }, [activeTab, databaseTrips, searchParams]);

  async function confirmDeleteTrip() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await http.delete(`/trips/${deleteTarget.id}`);
      setDatabaseTrips((current) => current.filter((trip) => String(trip._id) !== String(deleteTarget.id)));
      setDeleteTarget(null);
    } catch (requestError) {
      setDeleteError(requestError.response?.data?.message || 'Could not delete this trip.');
    } finally {
      setDeleting(false);
    }
  }

  async function confirmCancelTrip() {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError('');
    try {
      const response = await http.post(`/trips/${cancelTarget.id}/cancel`);
      setDatabaseTrips((current) => current.map((trip) => String(trip._id) === String(cancelTarget.id) ? response.data.trip : trip));
      setCancelTarget(null);
    } catch (requestError) {
      setCancelError(requestError.response?.data?.message || 'Could not cancel this trip.');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <section>
      <PageTitle
        icon={Briefcase}
        title="My Trips"
        subtitle="Manage all your trips in one place."
        actions={<Link className="primary-action" to="/trips/new"><Plus size={18} /> Create New Trip</Link>}
      />

      <div className="trips-list-panel">
        <div className="tabs-row">
          {tabs.map((tab) => <button className={activeTab === tab ? 'tab active' : 'tab'} type="button" onClick={() => setActiveTab(tab)} key={tab}>{tab}</button>)}
        </div>

        <div className="trip-list">
          {loading && <p className="status-text">Loading your trips...</p>}
          {!loading && trips.map((trip) => (
            <article className="trip-row" key={trip.id}>
              <div className="trip-image-wrap">
                {trip.image ? <img src={trip.image} alt={`${trip.title} destination`} /> : <div className="image-fallback">No destination image</div>}
                <span className={`status-pill ${trip.status.toLowerCase()}`}>{trip.status}</span>
              </div>
              <div className="trip-row-copy">
                <h2>{trip.title} <span>{trip.flag}</span></h2>
                <p>{trip.description}</p>
                <MemberAvatars members={trip.members} />
              </div>
              <div className="trip-row-meta">
                <span><Calendar size={18} /> {trip.dateRange}</span>
                <span><Users size={18} /> {trip.people} People</span>
                <span><Briefcase size={18} /> {trip.days} Days</span>
                <span><WalletCards size={18} /> {trip.displayBudget ? formatCurrency(trip.displayBudget.value, trip.displayBudget.currency) : formatCurrency(trip.budget, trip.currency)}</span>
              </div>
              <Link className="outline-action" to={`/trips/${trip.id}`}>{trip.action}</Link>
              <div className="trip-row-menu">
                <button className="ghost-icon" aria-label={`More options for ${trip.title}`} type="button" onClick={() => setOpenMenu((current) => current === trip.id ? null : trip.id)}><MoreVertical size={22} /></button>
                {openMenu === trip.id && <div className="trip-menu" role="menu">
                  {!['completed', 'cancelled'].includes(trip.raw.status) && <button type="button" onClick={() => { setCancelTarget(trip); setOpenMenu(null); setCancelError(''); }}>Cancel trip</button>}
                  <button type="button" onClick={() => { setDeleteTarget(trip); setOpenMenu(null); setDeleteError(''); }}>Delete trip</button>
                </div>}
              </div>
            </article>
          ))}
        </div>
        {!loading && !trips.length && <p className="status-text">No trips yet. Create your first trip to start planning.</p>}
        <div className="list-footer"><span>Showing {trips.length ? `1 to ${trips.length} of ${trips.length}` : '0'} trips</span><span className="pager">‹ <strong>1</strong> ›</span></div>
      </div>
      {deleteTarget && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null); }}>
        <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-trip-title">
          <h2 id="delete-trip-title">Delete {deleteTarget.title}?</h2>
          <p>This permanently removes the trip, itinerary, expenses, and invitations. This cannot be undone.</p>
          {deleteError && <p className="error-text">{deleteError}</p>}
          <div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button><button className="danger-button" type="button" onClick={confirmDeleteTrip} disabled={deleting}>{deleting ? 'Deleting…' : 'Delete trip'}</button></div>
        </div>
      </div>}
      {cancelTarget && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !cancelling) setCancelTarget(null); }}>
        <div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="cancel-trip-title">
          <h2 id="cancel-trip-title">Cancel {cancelTarget.title}?</h2>
          <p>This trip will move to Cancelled. Its itinerary, members, expenses, and history will be kept.</p>
          {cancelError && <p className="error-text">{cancelError}</p>}
          <div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setCancelTarget(null)} disabled={cancelling}>Keep trip</button><button className="danger-button" type="button" onClick={confirmCancelTrip} disabled={cancelling}>{cancelling ? 'Cancelling...' : 'Cancel trip'}</button></div>
        </div>
      </div>}
    </section>
  );
}

function MemberAvatars({ members }) {
  const joined = members.filter((member) => member.status === 'joined' && member.user);
  const visible = joined.slice(0, 2);
  const remaining = joined.length - visible.length;
  return <div className="avatar-stack" aria-label={`${joined.length} joined members`}>
    {visible.map((member) => {
      const person = member.user;
      const name = person.fullName || member.email || 'Trip member';
      return person.profilePicture
        ? <img key={person._id || member.email} src={person.profilePicture} alt={name} title={name} />
        : <span className="avatar-initials" key={person._id || member.email} title={name}>{name.slice(0, 1).toUpperCase()}</span>;
    })}
    {remaining > 0 && <em>+{remaining}</em>}
  </div>;
}
