import { useState } from 'react';
import { AlertTriangle, Bell, ChevronRight, Globe2, Lock, Mail, Palette, Save, Shield, Wallet, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const settingRows = [
  { icon: Palette, title: 'Appearance', detail: 'Customize theme, colors, and display preferences.', control: 'Light Mode' },
  { icon: Bell, title: 'Notifications', detail: 'Manage your notification preferences.' },
  { icon: Globe2, title: 'Language', detail: 'Choose your preferred language.', control: 'English' },
  { icon: Wallet, title: 'Currency', detail: 'Select your default currency.', control: 'USD - US Dollar ($)' },
  { icon: Clock, title: 'Time Zone', detail: 'Select your current time zone.', control: '(GMT+3:00) Nairobi' },
  { icon: Lock, title: 'Privacy', detail: 'Manage your privacy and data settings.' },
  { icon: Shield, title: 'Security', detail: 'Manage password and security preferences.' },
  { icon: Mail, title: 'Email Preferences', detail: 'Manage your email communication settings.' },
];

export default function Settings() {
  const { changePassword } = useAuth();
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [toggles, setToggles] = useState({ tripReminders: true, bookingConfirmations: true, priceAlerts: true, marketingOffers: false });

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

  return (
    <section>
      <div className="screen-title">
        <div><h1>Settings</h1><p>Manage your preferences and customize your TripNest AI experience.</p></div>
      </div>

      <div className="settings-grid">
        <div className="settings-list">
          {settingRows.map(({ icon: Icon, title, detail, control }) => (
            <article className="settings-row" key={title}>
              <Icon size={24} />
              <div><h2>{title}</h2><p>{detail}</p></div>
              {control ? <select defaultValue={control}><option>{control}</option></select> : <ChevronRight size={22} />}
            </article>
          ))}
        </div>

        <aside className="settings-side">
          <form className="side-card" onSubmit={handlePasswordSubmit}>
            <h2><Lock size={20} /> Change Password</h2>
            <label>Current Password<input name="currentPassword" type="password" value={passwords.currentPassword} onChange={updatePassword} required /></label>
            <label>New Password<input name="newPassword" type="password" value={passwords.newPassword} onChange={updatePassword} required minLength="6" /></label>
            <label>Confirm New Password<input name="confirmPassword" type="password" value={passwords.confirmPassword} onChange={updatePassword} required /></label>
            <button className="primary-action" type="submit"><Save size={18} /> Update Password</button>
            {status && <p className="success-text">{status}</p>}
            {error && <p className="error-text">{error}</p>}
          </form>

          <article className="side-card">
            <h2><Bell size={20} /> Notification Preferences</h2>
            {Object.entries(toggles).map(([key, enabled]) => (
              <label className="toggle-row" key={key}>
                <span>{key.replace(/([A-Z])/g, ' $1')}</span>
                <input type="checkbox" checked={enabled} onChange={() => setToggles((current) => ({ ...current, [key]: !enabled }))} />
              </label>
            ))}
          </article>

          <article className="side-card danger-card">
            <h2><AlertTriangle size={20} /> Danger Zone</h2>
            <p>Permanently delete your account and all data.</p>
            <button type="button">Delete Account</button>
          </article>
        </aside>
      </div>
    </section>
  );
}
