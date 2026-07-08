import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, MailCheck, Plane, ShieldCheck } from 'lucide-react';
import http from '../api/http.js';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || 'your email address';
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const code = useMemo(() => digits.join(''), [digits]);

  function updateDigit(index, value) {
    const next = [...digits];
    next[index] = value.replace(/\D/g, '').slice(-1);
    setDigits(next);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (code.length !== 6) {
      setError('Enter the 6-digit verification code');
      return;
    }

    try {
      await http.post('/auth/verify-email', { email, code });
      navigate('/dashboard');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Verification failed');
    }
  }

  return (
    <section className="auth-split">
      <aside className="auth-visual verify">
        <div className="auth-brand"><span className="logo-mark"><Plane size={22} /></span><span>TripNest <strong>AI</strong></span></div>
        <div className="auth-copy">
          <h1>One Step Closer to Your Next Adventure!</h1>
          <p>We’ve sent a 6-digit verification code to <strong>{email}</strong>.</p>
        </div>
        <div className="auth-security"><ShieldCheck size={28} /><span>Your security is our priority</span></div>
      </aside>
      <div className="auth-card-wrap">
        <form className="auth-card verify-card" onSubmit={handleSubmit}>
          <div className="auth-icon"><MailCheck size={44} /></div>
          <h2>Verify Your Email</h2>
          <p>Enter the 6-digit code sent to your email address.</p>
          <div className="otp-row">
            {digits.map((digit, index) => (
              <input key={index} inputMode="numeric" value={digit} onChange={(event) => updateDigit(index, event.target.value)} />
            ))}
          </div>
          <p className="status-text">Code expires in <strong>04:52</strong></p>
          <button type="submit">Verify & Continue <ArrowRight size={20} /></button>
          {error && <p className="error-text">{error}</p>}
          <p className="auth-switch"><Link to="/register">Back to Sign Up</Link></p>
        </form>
      </div>
    </section>
  );
}
