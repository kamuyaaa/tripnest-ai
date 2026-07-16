import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import http from '../api/http.js';

export default function JoinTrip() {
  const { inviteCode } = useParams();
  const [state, setState] = useState({ loading: true, trip: null, error: '' });

  useEffect(() => {
    async function joinTrip() {
      try {
        const response = await http.post(`/trips/join/${inviteCode}`);
        setState({ loading: false, trip: response.data.trip, error: '' });
      } catch (error) {
        setState({ loading: false, trip: null, error: error.response?.data?.message || 'Could not join this trip' });
      }
    }

    joinTrip();
  }, [inviteCode]);

  return (
    <section className="join-trip-page">
      <article className="builder-card join-card">
        {state.loading && <><Loader2 className="spin-icon" size={36} /><h1>Joining trip...</h1></>}
        {state.error && <><h1>Invite unavailable</h1><p className="error-text">{state.error}</p><Link className="primary-action" to="/trips">Back to Trips</Link></>}
        {state.trip && <><CheckCircle2 size={42} /><h1>You joined {state.trip.tripName}</h1><p>You can now view details and collaborate based on your permissions.</p><Link className="primary-action" to={`/trips/${state.trip._id}`}>Open Trip</Link></>}
      </article>
    </section>
  );
}
