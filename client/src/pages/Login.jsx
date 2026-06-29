import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  function updateField(event) {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    try {
      await login(formData);
      navigate('/dashboard');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Login failed');
    }
  }

  return (
    <section className="auth-panel">
      <h1>Welcome back</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input name="email" type="email" value={formData.email} onChange={updateField} required />
        </label>
        <label>
          Password
          <input name="password" type="password" value={formData.password} onChange={updateField} required />
        </label>
        {error && <p className="error-text">{error}</p>}
        <button type="submit">Login</button>
      </form>
      <p>New to TripNest AI? <Link to="/register">Create an account</Link></p>
    </section>
  );
}
