import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, Plane } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const navigate = useNavigate();
  const { login, loginWithGoogle } = useAuth();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  function updateField(event) {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    try {
      const signedInUser = await login(formData);
      navigate(signedInUser?.role === 'admin' ? '/admin' : '/dashboard');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Login failed');
    }
  }

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    function initializeGoogle() {
      window.google?.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          try {
            const signedInUser = await loginWithGoogle(credential);
            navigate(signedInUser?.role === 'admin' ? '/admin' : '/dashboard');
          } catch (requestError) {
            setError(requestError.response?.data?.message || 'Google sign in failed');
          }
        },
      });
    }

    if (window.google?.accounts?.id) {
      initializeGoogle();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initializeGoogle;
    document.body.appendChild(script);
  }, [loginWithGoogle, navigate]);

  function handleGoogleSignin() {
    setError('');
    if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
      setError('Google sign in needs VITE_GOOGLE_CLIENT_ID in the client environment.');
      return;
    }
    window.google?.accounts.id.prompt();
  }

  return (
    <section className="auth-split">
      <aside className="auth-visual signin">
        <div className="auth-brand"><span className="logo-mark"><Plane size={22} /></span><span>TripNest <strong>AI</strong></span></div>
        <div className="auth-copy">
          <h1>Welcome Back, Explorer</h1>
          <p>Sign in to continue planning trips, budgets, and AI-powered recommendations.</p>
        </div>
      </aside>
      <div className="auth-card-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Sign In</h2>
        <p>Access your TripNest AI workspace.</p>
        <label className="input-icon"><Mail size={20} /><input name="email" type="email" placeholder="Email Address" value={formData.email} onChange={updateField} required /></label>
        <label className="input-icon"><Lock size={20} /><input name="password" type="password" placeholder="Password" value={formData.password} onChange={updateField} required /></label>
        <Link className="auth-link" to="/forgot-password">Forgot password?</Link>
        {error && <p className="error-text">{error}</p>}
        <button type="submit">Sign In</button>
        <div className="auth-divider"><span>OR</span></div>
        <button className="google-button" type="button" onClick={handleGoogleSignin}>G Continue with Google</button>
        <p className="auth-switch">New to TripNest AI? <Link to="/register">Create an account</Link></p>
      </form>
      </div>
    </section>
  );
}
