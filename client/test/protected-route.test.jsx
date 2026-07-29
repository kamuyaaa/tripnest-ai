import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/context/AuthContext.jsx', () => ({ useAuth: vi.fn() }));

import { useAuth } from '../src/context/AuthContext.jsx';
import ProtectedRoute from '../src/components/ProtectedRoute.jsx';

function renderProtectedRoute() {
  return render(
    <MemoryRouter initialEntries={['/private']}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/private" element={<ProtectedRoute><p>Private dashboard</p></ProtectedRoute>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => vi.resetAllMocks());

  it('shows a loading message while the account is being restored', () => {
    useAuth.mockReturnValue({ user: null, loading: true });
    renderProtectedRoute();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('redirects an unauthenticated visitor to the login page', () => {
    useAuth.mockReturnValue({ user: null, loading: false });
    renderProtectedRoute();
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('renders the protected content for a signed-in user', () => {
    useAuth.mockReturnValue({ user: { name: 'Test user' }, loading: false });
    renderProtectedRoute();
    expect(screen.getByText('Private dashboard')).toBeInTheDocument();
  });
});
