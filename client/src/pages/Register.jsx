import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState('');

  function updateField(event) {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    try {
      await register(formData);
      navigate('/dashboard');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Registration failed');
    }
  }

  return (
    <section className="auth-panel">
      <h1>Create your account</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Full name
          <input name="fullName" value={formData.fullName} onChange={updateField} required />
        </label>
        <label>
          Email
          <input name="email" type="email" value={formData.email} onChange={updateField} required />
        </label>
        <label>
          Password
          <input name="password" type="password" value={formData.password} onChange={updateField} required />
        </label>
        {error && <p className="error-text">{error}</p>}
        <button type="submit">Register</button>
      </form>
      <p>Already have an account? <Link to="/login">Login</Link></p>
    </section>
  );
}
