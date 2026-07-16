import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, UserPlus } from 'lucide-react';
import http from '../api/http.js';

export default function AdminCreate() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    seedEmail: '',
    seedPassword: '',
    fullName: '',
    username: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');

  function updateField(event) {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    try {
      const response = await http.post('/admin/register', formData);
      localStorage.setItem('tripnest_token', response.data.token);
      navigate('/admin', { replace: true });
      window.location.reload();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create admin account');
    }
  }

  return (
    <main className="auth-page admin-auth">
      <form className="auth-card admin-create-card" onSubmit={handleSubmit}>
        <span className="auth-icon"><UserPlus size={28} /></span>
        <h1>Create Admin</h1>
        <p>Verify the seeded admin credential, then create a personal administrator account.</p>

        <h2><ShieldCheck size={18} /> Seed Authorization</h2>
        <label>Seed Email<input name="seedEmail" type="email" value={formData.seedEmail} onChange={updateField} required /></label>
        <label>Seed Password<input name="seedPassword" type="password" value={formData.seedPassword} onChange={updateField} required /></label>

        <h2>New Administrator</h2>
        <label>Full Name<input name="fullName" value={formData.fullName} onChange={updateField} required /></label>
        <label>Username<input name="username" value={formData.username} onChange={updateField} required /></label>
        <label>Email<input name="email" type="email" value={formData.email} onChange={updateField} required /></label>
        <label>Password<input name="password" type="password" minLength="8" value={formData.password} onChange={updateField} required /></label>

        {error && <p className="error-text">{error}</p>}
        <button type="submit">Create Administrator</button>
        <p className="auth-switch"><Link to="/admin/login">Back to Admin Login</Link></p>
      </form>
    </main>
  );
}
