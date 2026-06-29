import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import http from '../api/http.js';

export default function CreateTrip() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    tripName: '',
    destination: '',
    startDate: '',
    endDate: '',
    budget: '',
    groupSize: '',
  });
  const [error, setError] = useState('');

  function updateField(event) {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    try {
      await http.post('/trips', {
        ...formData,
        budget: Number(formData.budget),
        groupSize: Number(formData.groupSize),
      });
      navigate('/dashboard');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create trip');
    }
  }

  return (
    <section className="page-panel narrow-panel">
      <p className="eyebrow">New trip</p>
      <h1>Create a trip</h1>
      <form className="stacked-form" onSubmit={handleSubmit}>
        <label>
          Trip name
          <input name="tripName" value={formData.tripName} onChange={updateField} required />
        </label>
        <label>
          Destination
          <input name="destination" value={formData.destination} onChange={updateField} required />
        </label>
        <div className="form-row">
          <label>
            Start date
            <input name="startDate" type="date" value={formData.startDate} onChange={updateField} required />
          </label>
          <label>
            End date
            <input name="endDate" type="date" value={formData.endDate} onChange={updateField} required />
          </label>
        </div>
        <div className="form-row">
          <label>
            Budget
            <input name="budget" type="number" min="0" value={formData.budget} onChange={updateField} required />
          </label>
          <label>
            Group size
            <input name="groupSize" type="number" min="1" value={formData.groupSize} onChange={updateField} required />
          </label>
        </div>
        {error && <p className="error-text">{error}</p>}
        <button type="submit">Save trip</button>
      </form>
    </section>
  );
}
