import { useEffect, useMemo, useState } from 'react';
import { Activity, Search, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import http from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminDashboard() {
  const { user, updateProfile } = useAuth();
  const [stats, setStats] = useState({});
  const [activity, setActivity] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [adminReport, setAdminReport] = useState({ summary: {}, popularDestinations: [], userActivity: [] });
  const [search, setSearch] = useState('');
  const [credentials, setCredentials] = useState({ fullName: user?.fullName || '', username: user?.username || '', email: user?.email || '', password: '' });
  const [status, setStatus] = useState('');

  const mustUpdateCredentials = user?.adminPasswordResetRequired;

  useEffect(() => {
    loadAdminData();
  }, []);

  async function loadAdminData(query = '') {
    const [statsResponse, usersResponse, reportsResponse, adminReportResponse] = await Promise.all([
      http.get('/admin/stats'),
      http.get('/admin/users', { params: { search: query } }),
      http.get('/admin/reports'),
      http.get('/reports/admin'),
    ]);
    setStats(statsResponse.data.stats || {});
    setActivity(statsResponse.data.activity || []);
    setUsers(usersResponse.data.users || []);
    setReports(reportsResponse.data.reports || []);
    setAdminReport(adminReportResponse.data || { summary: {}, popularDestinations: [], userActivity: [] });
  }

  async function handleCredentialSubmit(event) {
    event.preventDefault();
    const response = await http.patch('/admin/credentials', credentials);
    await updateProfile({ fullName: response.data.user.fullName });
    setStatus('Admin credentials updated');
    window.location.reload();
  }

  async function updateUserAccount(id, updates) {
    await http.patch(`/admin/users/${id}`, updates);
    await loadAdminData(search);
  }

  async function deleteUser(id) {
    await http.delete(`/admin/users/${id}`);
    await loadAdminData(search);
  }

  const statCards = useMemo(
    () => [
      ['Users', stats.users || 0],
      ['Trips', stats.trips || 0],
      ['Active Trips', stats.activeTrips || 0],
      ['Expenses', `${Math.round(stats.totalExpenses || 0)}`],
      ['Reports', stats.reports || 0],
    ],
    [stats]
  );

  return (
    <section>
      <div className="screen-title">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Manage accounts, reports, statistics, and system activity.</p>
        </div>
      </div>

      {mustUpdateCredentials && (
        <form className="builder-card admin-credentials" onSubmit={handleCredentialSubmit}>
          <h2><ShieldCheck size={20} /> Create your admin credentials</h2>
          <div className="form-row">
            <label>Name<input value={credentials.fullName} onChange={(event) => setCredentials((current) => ({ ...current, fullName: event.target.value }))} /></label>
            <label>Username<input value={credentials.username} onChange={(event) => setCredentials((current) => ({ ...current, username: event.target.value }))} /></label>
            <label>Email<input value={credentials.email} onChange={(event) => setCredentials((current) => ({ ...current, email: event.target.value }))} /></label>
            <label>New Password<input type="password" value={credentials.password} onChange={(event) => setCredentials((current) => ({ ...current, password: event.target.value }))} /></label>
          </div>
          <button type="submit">Confirm Credentials</button>
          {status && <p className="success-text">{status}</p>}
        </form>
      )}

      <div className="stats-grid compact-stats">
        {statCards.map(([label, value]) => <article className="stat-card teal" key={label}><div><p>{label}</p><strong>{value}</strong><span>Application statistic</span></div><Activity size={30} /></article>)}
      </div>
      <article className="builder-card report-card"><div className="section-heading"><h2>System report</h2><span>Administrator-only analytics</span></div><div className="compact-list"><span>Total users: {adminReport.summary.totalUsers || 0}</span><span>Total trips: {adminReport.summary.totalTrips || 0}</span><span>Active trips: {adminReport.summary.activeTrips || 0}</span><span>Completed trips: {adminReport.summary.completedTrips || 0}</span><span>Itineraries generated: {adminReport.summary.itinerariesGenerated || 0}</span></div><h3>Popular destinations</h3><div className="compact-list">{adminReport.popularDestinations?.length ? adminReport.popularDestinations.map((item) => <span key={item.destination}>{item.destination}: {item.trips}</span>) : <span>No destination data yet.</span>}</div></article>

      <div className="admin-grid">
        <article className="builder-card">
          <div className="section-heading"><h2><UserCog size={20} /> User Accounts</h2></div>
          <div className="admin-search"><Search size={18} /><input value={search} placeholder="Search users" onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') loadAdminData(search); }} /><button type="button" onClick={() => loadAdminData(search)}>Search</button></div>
          <div className="admin-table">
            {users.map((account) => (
              <div className="admin-row" key={account.id}>
                <div><strong>{account.fullName}</strong><span>{account.email}</span></div>
                <span className="role-pill">{account.role}</span>
                <select value={account.accountStatus} onChange={(event) => updateUserAccount(account.id, { accountStatus: event.target.value })}><option value="active">Active</option><option value="disabled">Disabled</option></select>
                <button className="icon-button danger" type="button" aria-label="Delete user" onClick={() => deleteUser(account.id)}><Trash2 size={17} /></button>
              </div>
            ))}
          </div>
        </article>

        <aside className="profile-side">
          <article className="side-card"><h2>Reports</h2><div className="compact-list">{reports.length ? reports.map((report) => <span key={report._id}>{report.title}</span>) : <span>No reports generated yet.</span>}</div></article>
          <article className="side-card"><h2>System Activity</h2><div className="compact-list">{activity.map((item) => <span key={item._id}>{item.message}</span>)}</div></article>
        </aside>
      </div>
    </section>
  );
}
