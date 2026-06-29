import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import http from '../api/http.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const token = localStorage.getItem('tripnest_token');

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await http.get('/auth/me');
        setUser(response.data.user);
      } catch (_error) {
        localStorage.removeItem('tripnest_token');
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  async function register(formData) {
    const response = await http.post('/auth/register', formData);
    localStorage.setItem('tripnest_token', response.data.token);
    setUser(response.data.user);
  }

  async function login(formData) {
    const response = await http.post('/auth/login', formData);
    localStorage.setItem('tripnest_token', response.data.token);
    setUser(response.data.user);
  }

  function logout() {
    localStorage.removeItem('tripnest_token');
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, loading, register, login, logout }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}
