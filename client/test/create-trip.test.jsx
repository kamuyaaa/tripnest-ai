import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/context/AuthContext.jsx', () => ({ useAuth: vi.fn() }));
vi.mock('../src/api/http.js', () => ({ default: { get: vi.fn(), post: vi.fn() } }));

import { useAuth } from '../src/context/AuthContext.jsx';
import http from '../src/api/http.js';
import CreateTrip from '../src/pages/CreateTrip.jsx';

function renderCreateTrip() {
  return render(<MemoryRouter><CreateTrip /></MemoryRouter>);
}

describe('CreateTrip validation', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    useAuth.mockReturnValue({ user: { preferences: { currency: 'KES' } } });
  });

  it('rejects a start date in the past without sending a request', () => {
    renderCreateTrip();
    fireEvent.change(screen.getByLabelText('Start Date'), { target: { value: '2000-01-01' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Create Trip' }).closest('form'));
    expect(screen.getByText('Start date cannot be before today.')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();
  });

  it('rejects an end date earlier than the start date', () => {
    renderCreateTrip();
    fireEvent.change(screen.getByLabelText('Start Date'), { target: { value: '2099-06-10' } });
    fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2099-06-09' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Create Trip' }).closest('form'));
    expect(screen.getByText('End date must be on or after the start date.')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();
  });

  it('requires a country before a destination can be submitted', () => {
    renderCreateTrip();
    fireEvent.change(screen.getByLabelText('Start Date'), { target: { value: '2099-06-10' } });
    fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2099-06-12' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Create Trip' }).closest('form'));
    expect(screen.getByText('Choose a country before entering a destination.')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();
  });

  it('requires a destination selected from verified suggestions', () => {
    renderCreateTrip();
    fireEvent.change(screen.getByLabelText('Country'), { target: { value: 'Kenya' } });
    fireEvent.change(screen.getByLabelText('Destination city or town'), { target: { value: 'Nairobi' } });
    fireEvent.change(screen.getByLabelText('Start Date'), { target: { value: '2099-06-10' } });
    fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2099-06-12' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Create Trip' }).closest('form'));
    expect(screen.getByText('Choose a verified destination in Kenya from the suggestions.')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();
  });
});
