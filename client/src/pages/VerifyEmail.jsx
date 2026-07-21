import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, MailCheck, Plane, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyRegistration } = useAuth();
  const [otp, setOtp] = useState('');
  const [status, setStatus] = useState('Enter the 6-digit code sent to your email.');
  const [error, setError] = useState('');
  const email = location.state?.email || '';

  async function handleSubmit(event) {
    event.preventDefault(); setError('');
    try { await verifyRegistration({ email, otp }); setStatus('Email verified. Let’s set up your account.'); navigate('/onboarding'); } catch (requestError) { setError(requestError.response?.data?.message || 'Verification failed'); }
  }

  return (
    <section className="auth-split">
      <aside className="auth-visual verify">
        <div className="auth-brand"><span className="logo-mark"><Plane size={22} /></span><span>TripNest <strong>AI</strong></span></div>
        <div className="auth-copy">
          <h1>One Step Closer to Your Next Adventure!</h1>
          <p>We sent a six-digit verification code to your email address.</p>
        </div>
        <div className="auth-security"><ShieldCheck size={28} /><span>Your security is our priority</span></div>
      </aside>
      <div className="auth-card-wrap">
        <form className="auth-card verify-card" onSubmit={handleSubmit}>
          <div className="auth-icon"><MailCheck size={44} /></div>
          <h2>Verify Your Email</h2>
          <p>{status}</p>
          <label>Verification code<input value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="123456" required /></label>
          {error && <p className="error-text">{error}</p>}
          <button className="primary-action" type="submit" disabled={!email || otp.length !== 6}>Confirm code <ArrowRight size={20} /></button>
          {!email && <p className="error-text">Start from the sign-up page so we know which email to verify.</p>}
          <p className="auth-switch"><Link to="/register">Back to Sign Up</Link></p>
        </form>
      </div>
    </section>
  );
}
