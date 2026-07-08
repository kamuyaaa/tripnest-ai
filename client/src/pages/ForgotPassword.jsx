import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, Mail, Plane, Send, ShieldCheck } from 'lucide-react';
import http from '../api/http.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    try {
      const response = await http.post('/auth/forgot-password', { email });
      setMessage(response.data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not send reset link');
    }
  }

  return (
    <section className="auth-split">
      <aside className="auth-visual recovery">
        <div className="auth-brand"><span className="logo-mark"><Plane size={22} /></span><span>TripNest <strong>AI</strong></span></div>
        <div className="auth-copy">
          <h1>Forgot Your Password?</h1>
          <p>No worries. Enter your email address and we’ll send you a link to reset your password.</p>
        </div>
      </aside>
      <div className="auth-card-wrap">
        <form className="auth-card" onSubmit={handleSubmit}>
          <div className="auth-icon"><Mail size={42} /></div>
          <h2>Reset Your Password</h2>
          <p>Enter the email address associated with your account.</p>
          <label className="input-icon"><Mail size={20} /><input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="Enter your email address" required /></label>
          {error && <p className="error-text">{error}</p>}
          {message && <p className="success-text">{message}</p>}
          <button type="submit"><Send size={18} /> Send Reset Link</button>
          <div className="info-callout"><Info size={24} /><span><strong>What happens next?</strong> We’ll email a secure link if the account exists. Check your inbox and spam folder.</span></div>
          <p className="auth-switch"><Link to="/login">Back to Sign In</Link></p>
        </form>
      </div>
    </section>
  );
}
