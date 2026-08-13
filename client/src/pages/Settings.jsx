import { useEffect, useState } from 'react';
import { AlertTriangle, Bell, ChevronRight, Globe2, Lock, LogOut, Mail, Palette, Save, Shield, Wallet, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLocale } from '../context/LocaleContext.jsx';
import { currencies } from '../utils/currency.js';

export default function Settings() {
  const navigate = useNavigate();
  const { user, changePassword, updatePreferences, deleteAccount, logout } = useAuth();
  const { t } = useLocale();
  const [deleting, setDeleting] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [toggles, setToggles] = useState({ tripReminders: true, bookingConfirmations: true, priceAlerts: true, marketingOffers: false, emailUpdates: true });
  const [privacy, setPrivacy] = useState({ profileVisibility: 'trip_members', shareTripActivity: true });
  const [preferences, setPreferences] = useState({ theme: 'light', language: 'English', currency: 'KES', timeZone: 'Africa/Nairobi' });

  useEffect(() => {
    setPreferences({
      theme: user?.preferences?.theme || 'light',
      language: user?.preferences?.language || user?.language || 'English',
      currency: user?.preferences?.currency || 'KES',
      timeZone: user?.preferences?.timeZone || 'Africa/Nairobi',
    });
    setToggles({
      tripReminders: user?.preferences?.notifications?.tripReminders ?? true,
      bookingConfirmations: user?.preferences?.notifications?.bookingConfirmations ?? true,
      priceAlerts: user?.preferences?.notifications?.priceAlerts ?? true,
      marketingOffers: user?.preferences?.notifications?.marketingOffers ?? false,
      emailUpdates: user?.preferences?.notifications?.emailUpdates ?? true,
    });
    setPrivacy({
      profileVisibility: user?.preferences?.privacy?.profileVisibility || 'trip_members',
      shareTripActivity: user?.preferences?.privacy?.shareTripActivity ?? true,
    });
  }, [user]);

  function updatePassword(event) {
    setPasswords((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setStatus('');
    setError('');

    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    try {
      await changePassword({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword });
      setStatus('Password updated successfully');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update password');
    }
  }

  async function savePreference(nextPreferences) {
    setPreferences((current) => ({ ...current, ...nextPreferences }));
    setStatus('');
    setError('');
    try {
      await updatePreferences(nextPreferences);
      setStatus('Settings updated successfully');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save settings');
    }
  }

  function updatePreference(event) {
    const nextPreferences = { ...preferences, [event.target.name]: event.target.value };
    savePreference(nextPreferences);
  }

  function updateNotification(key) {
    const nextToggles = { ...toggles, [key]: !toggles[key] };
    setToggles(nextToggles);
    savePreference({ ...preferences, notifications: nextToggles });
  }

  function updatePrivacy(key, value) {
    const nextPrivacy = { ...privacy, [key]: value };
    setPrivacy(nextPrivacy);
    savePreference({ ...preferences, privacy: nextPrivacy });
  }

  function scrollToSetting(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  async function handleDeleteAccount() {
    if (!deletePassword) {
      setDeleteError('Enter your password to confirm account deletion.');
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteAccount(deletePassword);
      navigate('/register', { replace: true });
    } catch (requestError) {
      setDeleteError(requestError.response?.data?.message || 'Could not delete your account. Please try again.');
      setDeleting(false);
    }
  }

  return (
    <section className="settings-page futuristic-page">
      <div className="screen-title futuristic-heading">
        <div><h1>{t('settingsTitle', 'Settings')}</h1><p>{t('settingsSubtitle', 'Manage your preferences and customize your TripNest AI experience.')}</p></div>
      </div>

      <div className="settings-grid">
        <div className="settings-list settings-surface">
          <article className="settings-row">
            <Palette size={24} />
            <div><h2>{t('appearance', 'Appearance')}</h2><p>Customize theme, colors, and display preferences.</p></div>
            <select name="theme" value={preferences.theme} onChange={updatePreference}><option value="light">Light Mode</option><option value="dark">Dark Mode</option><option value="ocean">Ocean</option><option value="sunset">Sunset</option><option value="safari">Safari</option><option value="alpine">Alpine</option><option value="lagoon">Lagoon</option></select>
          </article>
          <article className="settings-row">
            <Globe2 size={24} />
            <div><h2>{t('language', 'Language')}</h2><p>Choose your preferred language. Navigation and settings update across the app.</p></div>
            <select name="language" value={preferences.language} onChange={updatePreference}><option>English</option><option>Swahili</option><option>French</option><option>Spanish</option><option>German</option><option>Arabic</option></select>
          </article>
          <article className="settings-row">
            <Wallet size={24} />
            <div><h2>{t('currency', 'Currency')}</h2><p>Select your default currency.</p></div>
            <select name="currency" value={preferences.currency} onChange={updatePreference}>{currencies.map((currency) => <option value={currency.code} key={currency.code}>{currency.label}</option>)}</select>
          </article>
          <article className="settings-row">
            <Clock size={24} />
            <div><h2>{t('timeZone', 'Time Zone')}</h2><p>Select your current time zone.</p></div>
            <select name="timeZone" value={preferences.timeZone} onChange={updatePreference}><option value="Africa/Nairobi">(GMT+3:00) Nairobi</option><option value="UTC">UTC</option><option value="America/New_York">New York</option><option value="Europe/London">London</option></select>
          </article>
          {[
            { id: 'notification-settings', icon: Bell, title: t('notificationsSettings', 'Notifications'), detail: 'Manage your notification preferences.' },
            { id: 'privacy-settings', icon: Lock, title: t('privacy', 'Privacy'), detail: 'Control who can see your profile and activity.' },
            { id: 'security-settings', icon: Shield, title: t('security', 'Security'), detail: 'Manage password and security preferences.' },
            { id: 'notification-settings', icon: Mail, title: t('emailPreferences', 'Email Preferences'), detail: 'Choose the email updates you receive.' },
          ].map(({ id, icon: Icon, title, detail }) => (
            <button className="settings-row settings-row-button" type="button" key={title} onClick={() => scrollToSetting(id)}>
              <Icon size={24} />
              <div><h2>{title}</h2><p>{detail}</p></div>
              <ChevronRight size={22} />
            </button>
          ))}
        </div>

        <aside className="settings-side">
          <article className="side-card settings-hero-card">
            <h2>{t('profileTravelSetup', 'Profile & travel setup')}</h2>
            <p>{t('profileTravelCopy', 'Edit your personal details, travel preferences, passport information, documents, and profile photo.')}</p>
            <button className="primary-action" type="button" onClick={() => navigate('/onboarding')}>{t('editProfileSetup', 'Edit profile setup')}</button>
          </article>
          <form className="side-card settings-surface" id="security-settings" onSubmit={handlePasswordSubmit}>
            <h2><Lock size={20} /> {t('changePassword', 'Change Password')}</h2>
            <label>{t('currentPassword', 'Current Password')}<input name="currentPassword" type="password" value={passwords.currentPassword} onChange={updatePassword} required /></label>
            <label>{t('newPassword', 'New Password')}<input name="newPassword" type="password" value={passwords.newPassword} onChange={updatePassword} required minLength="6" /></label>
            <label>{t('confirmNewPassword', 'Confirm New Password')}<input name="confirmPassword" type="password" value={passwords.confirmPassword} onChange={updatePassword} required /></label>
            <button className="primary-action" type="submit"><Save size={18} /> {t('updatePassword', 'Update Password')}</button>
            {status && <p className="success-text">{status}</p>}
            {error && <p className="error-text">{error}</p>}
          </form>

          <article className="side-card settings-surface" id="notification-settings">
            <h2><Bell size={20} /> {t('notificationsSettings', 'Notification Preferences')}</h2>
            {Object.entries(toggles).map(([key, enabled]) => (
              <label className="toggle-row" key={key}>
                <span>{key === 'emailUpdates' ? t('emailPreferences', 'Email updates') : key.replace(/([A-Z])/g, ' $1')}</span>
                <input type="checkbox" checked={enabled} onChange={() => updateNotification(key)} />
              </label>
            ))}
          </article>

          <article className="side-card settings-surface" id="privacy-settings">
            <h2><Lock size={20} /> {t('privacy', 'Privacy')}</h2>
            <label>{t('profileVisibility', 'Profile visibility')}<select value={privacy.profileVisibility} onChange={(event) => updatePrivacy('profileVisibility', event.target.value)}><option value="trip_members">{t('tripMembers', 'Trip members')}</option><option value="private">{t('onlyMe', 'Only me')}</option></select></label>
            <label className="toggle-row"><span>{t('shareTripActivity', 'Share trip activity with trip members')}</span><input type="checkbox" checked={privacy.shareTripActivity} onChange={() => updatePrivacy('shareTripActivity', !privacy.shareTripActivity)} /></label>
          </article>

          <article className="side-card danger-card">
            <h2><AlertTriangle size={20} /> {t('account', 'Account')}</h2>
            <p>{t('accountCopy', 'Sign out of this device or permanently delete your account and all data.')}</p>
            <button className="logout-danger" type="button" onClick={handleLogout}><LogOut size={17} /> Logout</button>
            <button type="button" onClick={() => { setDeleteModalOpen(true); setDeletePassword(''); setDeleteError(''); }} disabled={deleting}>Delete Account</button>
            {error && <p className="error-text">{error}</p>}
          </article>
        </aside>
      </div>
      {deleteModalOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setDeleteModalOpen(false); }}>
        <form className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-account-title" onSubmit={(event) => { event.preventDefault(); handleDeleteAccount(); }}>
          <h2 id="delete-account-title">Delete your account?</h2>
          <p>This permanently deletes your account, trips you own, expenses, and activity. Enter your password to continue.</p>
          <label>Password<input autoFocus type="password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} autoComplete="current-password" /></label>
          {deleteError && <p className="error-text">{deleteError}</p>}
          <div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setDeleteModalOpen(false)} disabled={deleting}>Cancel</button><button className="danger-button" type="submit" disabled={deleting}>{deleting ? 'Deleting…' : 'Delete account'}</button></div>
        </form>
      </div>}
    </section>
  );
}
