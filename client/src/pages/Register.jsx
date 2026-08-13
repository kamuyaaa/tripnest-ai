import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Globe2, Lock, Mail, Plane, ShieldCheck, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const registrationCountries = (() => {
  if (typeof Intl.DisplayNames !== 'function') return ['Kenya', 'Malaysia', 'United States', 'United Kingdom', 'Canada'];
  const names = new Intl.DisplayNames(['en'], { type: 'region' });
  const countries = [];
  for (let first = 65; first <= 90; first += 1) {
    for (let second = 65; second <= 90; second += 1) {
      const code = String.fromCharCode(first, second);
      const name = names.of(code);
      if (name && name !== code && !/unknown region/i.test(name)) countries.push(name);
    }
  }
  return [...new Set(countries)].sort((left, right) => left.localeCompare(right));
})();

export default function Register() {
  const navigate = useNavigate();
  const { register, loginWithGoogle } = useAuth();
  const [formData, setFormData] = useState({ fullName: '', email: '', password: '', confirmPassword: '', country: '', theme: 'light' });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  function updateField(event) {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      await register({
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password,
        country: formData.country,
        theme: formData.theme,
      });
      navigate('/verify-email', { state: { email: formData.email } });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Registration failed');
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
            await loginWithGoogle(credential);
            navigate('/dashboard');
          } catch (requestError) {
            setError(requestError.response?.data?.message || 'Google sign up failed');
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

  function handleGoogleSignup() {
    setError('');
    if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
      setError('Google sign up needs VITE_GOOGLE_CLIENT_ID in the client environment.');
      return;
    }
    window.google?.accounts.id.prompt();
  }

  return (
    <section className="auth-split">
      <aside className="auth-visual">
        <div className="auth-brand"><span className="logo-mark"><Plane size={22} /></span><span>TripNest <strong>AI</strong></span></div>
        <div className="auth-copy">
          <h1>Travel Smarter, Explore Better</h1>
          <p>Create your account and let TripNest AI plan your perfect journey.</p>
        </div>
        <div className="auth-feature-strip">
          <span><Sparkles size={20} /> AI-Powered Itineraries</span>
          <span><ShieldCheck size={20} /> Smart Budget Planning</span>
          <span><Globe2 size={20} /> Explore Worldwide</span>
        </div>
      </aside>

      <div className="auth-card-wrap">
        <form className="auth-card" onSubmit={handleSubmit}>
          <h2>Create Your Account</h2>
          <p>Join TripNest AI and start your journey today.</p>
          <label className="input-icon"><User size={20} /><input name="fullName" placeholder="Full Name" value={formData.fullName} onChange={updateField} required /></label>
          <label className="input-icon"><Mail size={20} /><input name="email" type="email" placeholder="Email Address" value={formData.email} onChange={updateField} required /></label>
          <label className="input-icon">
            <Lock size={20} />
            <input name="password" type={showPassword ? 'text' : 'password'} placeholder="Password" value={formData.password} onChange={updateField} required minLength="6" />
            <button type="button" aria-label="Toggle password visibility" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </label>
          <label className="input-icon"><Lock size={20} /><input name="confirmPassword" type={showPassword ? 'text' : 'password'} placeholder="Confirm Password" value={formData.confirmPassword} onChange={updateField} required /></label>
          <label className="input-icon"><Globe2 size={20} /><select name="country" value={formData.country} onChange={updateField} required><option value="">Country</option>{registrationCountries.map((country) => <option key={country} value={country}>{country}</option>)}</select></label>
          <div className="theme-picker"><span>Choose your theme</span><div>{[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'ocean', label: 'Ocean' }, { value: 'sunset', label: 'Sunset' }, { value: 'safari', label: 'Safari' }, { value: 'alpine', label: 'Alpine' }, { value: 'lagoon', label: 'Lagoon' }, { value: 'jungle', label: 'Jungle' }].map((theme) => <button className={`theme-option ${theme.value}${formData.theme === theme.value ? ' selected' : ''}`} type="button" key={theme.value} onClick={() => setFormData((current) => ({ ...current, theme: theme.value }))}>{theme.label}</button>)}</div></div>
          <label className="check-row"><input type="checkbox" required /> I agree to the Terms & Conditions and Privacy Policy</label>
          {error && <p className="error-text">{error}</p>}
          <button type="submit">Create Account</button>
          <div className="auth-divider"><span>OR</span></div>
          <button className="google-button" type="button" onClick={handleGoogleSignup}>G Continue with Google</button>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign In</Link></p>
        </form>
      </div>
    </section>
  );
}
