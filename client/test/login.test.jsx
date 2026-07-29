import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/context/AuthContext.jsx', () => ({ useAuth: vi.fn() }));

import { useAuth } from '../src/context/AuthContext.jsx';
import Login from '../src/pages/Login.jsx';

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<p>Dashboard home</p>} />
        <Route path="/forgot-password" element={<p>Password recovery</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Login form', () => {
  const login = vi.fn();
  const loginWithGoogle = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    useAuth.mockReturnValue({ login, loginWithGoogle });
  });

  it('submits the entered credentials and takes a successful user to the dashboard', async () => {
    login.mockResolvedValue(undefined);
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('Email Address'), { target: { value: 'traveller@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'SecurePass123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    await waitFor(() => expect(login).toHaveBeenCalledWith({ email: 'traveller@example.com', password: 'SecurePass123' }));
    expect(screen.getByText('Dashboard home')).toBeInTheDocument();
  });

  it('shows the API error when the credentials are rejected', async () => {
    login.mockRejectedValue({ response: { data: { message: 'Invalid email or password' } } });
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('Email Address'), { target: { value: 'traveller@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'wrong-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
  });

  it('shows a clear fallback message when the login request cannot reach the server', async () => {
    login.mockRejectedValue(new Error('Network unavailable'));
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('Email Address'), { target: { value: 'traveller@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'SecurePass123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(await screen.findByText('Login failed')).toBeInTheDocument();
  });

  it('provides a route to password recovery', () => {
    renderLogin();
    fireEvent.click(screen.getByText('Forgot password?'));
    expect(screen.getByText('Password recovery')).toBeInTheDocument();
  });
});
