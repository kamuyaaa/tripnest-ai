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

  useEffect(() => {
    const theme = user?.preferences?.theme || 'light';
    document.documentElement.dataset.theme = theme;
  }, [user?.preferences?.theme]);

  useEffect(() => {
    document.documentElement.dataset.timeZone = user?.preferences?.timeZone || 'Africa/Nairobi';
  }, [user?.preferences?.timeZone]);

  async function register(formData) {
    return http.post('/auth/register', formData);
  }

  async function verifyRegistration({ email, otp }) {
    const response = await http.post('/auth/verify-email', { email, otp });
    localStorage.setItem('tripnest_token', response.data.token);
    setUser(response.data.user);
    return response.data.user;
  }

  async function login(formData) {
    const response = await http.post('/auth/login', formData);
    localStorage.setItem('tripnest_token', response.data.token);
    setUser(response.data.user);
    return response.data.user;
  }

  async function loginWithGoogle(credential) {
    const response = await http.post('/auth/google', { credential });
    localStorage.setItem('tripnest_token', response.data.token);
    setUser(response.data.user);
    return response.data.user;
  }

  async function updateProfile(formData) {
    const response = await http.patch('/auth/me', formData);
    setUser(response.data.user);
    return response.data.user;
  }

  async function refreshUser() {
    const response = await http.get('/auth/me');
    setUser(response.data.user);
    return response.data.user;
  }

  async function changePassword(formData) {
    const response = await http.patch('/auth/password', formData);
    return response.data;
  }

  async function updatePreferences(preferences) {
    const response = await http.patch('/auth/me', { preferences });
    setUser(response.data.user);
    return response.data.user;
  }

  async function deleteAccount(password) {
    await http.delete('/auth/me', { data: { password } });
    localStorage.removeItem('tripnest_token');
    setUser(null);
  }

  function logout() {
    localStorage.removeItem('tripnest_token');
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, loading, register, verifyRegistration, login, loginWithGoogle, updateProfile, updatePreferences, refreshUser, changePassword, deleteAccount, logout }),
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
