import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import http from '../api/http.js';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ identifier: '', password: '' });
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    try {
      const response = await http.post('/admin/login', formData);
      localStorage.setItem('tripnest_token', response.data.token);
      navigate(response.data.user.adminPasswordResetRequired ? '/admin' : '/admin', { replace: true });
      window.location.reload();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Admin login failed');
    }
  }

  return (
    <main className="auth-page admin-auth">
      <form className="auth-card" onSubmit={handleSubmit}>
        <span className="auth-icon"><ShieldCheck size={28} /></span>
        <h1>Admin Login</h1>
        <p>Secure access for TripNest AI operations.</p>
        <label>Username or Email<input value={formData.identifier} onChange={(event) => setFormData((current) => ({ ...current, identifier: event.target.value }))} /></label>
        <label>Password<input type="password" value={formData.password} onChange={(event) => setFormData((current) => ({ ...current, password: event.target.value }))} /></label>
        {error && <p className="error-text">{error}</p>}
        <button type="submit">Sign In</button>
        <p className="auth-switch"><Link to="/admin/create">Create an admin account</Link></p>
      </form>
    </main>
  );
}
