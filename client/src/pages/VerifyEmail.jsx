import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, MailCheck, Plane, ShieldCheck } from 'lucide-react';
import http from '../api/http.js';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const token = params.get('token');
  const [status, setStatus] = useState(token ? 'Verifying your email...' : 'Open the verification link from your email to continue.');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;

    async function verifyToken() {
      try {
        await http.post('/auth/verify-email', { token });
        setStatus('Email verified successfully.');
        window.setTimeout(() => navigate('/dashboard'), 900);
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Verification failed');
      }
    }

    verifyToken();
  }, [navigate, token]);

  return (
    <section className="auth-split">
      <aside className="auth-visual verify">
        <div className="auth-brand"><span className="logo-mark"><Plane size={22} /></span><span>TripNest <strong>AI</strong></span></div>
        <div className="auth-copy">
          <h1>One Step Closer to Your Next Adventure!</h1>
          <p>We sent a secure verification link to your email address.</p>
        </div>
        <div className="auth-security"><ShieldCheck size={28} /><span>Your security is our priority</span></div>
      </aside>
      <div className="auth-card-wrap">
        <article className="auth-card verify-card">
          <div className="auth-icon"><MailCheck size={44} /></div>
          <h2>Verify Your Email</h2>
          <p>{status}</p>
          {error && <p className="error-text">{error}</p>}
          <Link className="primary-action" to="/dashboard">Continue <ArrowRight size={20} /></Link>
          <p className="auth-switch"><Link to="/register">Back to Sign Up</Link></p>
        </article>
      </div>
    </section>
  );
}
