import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileWarning,
  LayoutDashboard,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
  UserCog,
  UsersRound,
} from 'lucide-react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import http from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';

const sections = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: UsersRound },
  { id: 'reports', label: 'Reports', icon: FileWarning },
  { id: 'system', label: 'System report', icon: BarChart3 },
  { id: 'activity', label: 'Activity log', icon: Activity },
  { id: 'settings', label: 'Admin settings', icon: Settings2 },
];

export default function AdminDashboard() {
  const { user, updateProfile } = useAuth();
  const [activeSection, setActiveSection] = useState('overview');
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [activity, setActivity] = useState([]);
  const [activityPagination, setActivityPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [adminReport, setAdminReport] = useState({ summary: {}, popularDestinations: [], userActivity: [] });
  const [search, setSearch] = useState('');
  const [credentials, setCredentials] = useState({ fullName: user?.fullName || '', username: user?.username || '', email: user?.email || '', password: '' });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const mustUpdateCredentials = user?.adminPasswordResetRequired;

  useEffect(() => { loadAdminData(); loadActivity(1); }, []);

  async function loadAdminData(query = '') {
    try {
      setError('');
      const [statsResponse, usersResponse, reportsResponse, adminReportResponse] = await Promise.all([
        http.get('/admin/stats'), http.get('/admin/users', { params: { search: query } }), http.get('/admin/reports'), http.get('/reports/admin'),
      ]);
      setStats(statsResponse.data.stats || {});
      setUsers(usersResponse.data.users || []);
      setReports(reportsResponse.data.reports || []);
      setAdminReport(adminReportResponse.data || { summary: {}, popularDestinations: [], userActivity: [] });
    } catch (_error) { setError('We could not load the latest administration data. Refresh and try again.'); }
  }

  async function loadActivity(page) {
    try {
      const response = await http.get('/admin/activity', { params: { page, limit: 10 } });
      setActivity(response.data.activity || []);
      setActivityPagination(response.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (_error) { setError('We could not load the activity log.'); }
  }

  async function handleCredentialSubmit(event) {
    event.preventDefault();
    try {
      const response = await http.patch('/admin/credentials', credentials);
      await updateProfile({ fullName: response.data.user.fullName });
      setStatus('Admin credentials updated successfully.');
      setCredentials((current) => ({ ...current, password: '' }));
    } catch (requestError) { setError(requestError.response?.data?.message || 'Could not update your credentials.'); }
  }

  async function updateUserAccount(id, updates) {
    try { await http.patch(`/admin/users/${id}`, updates); await loadAdminData(search); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Could not update this account.'); }
  }

  async function deleteUser(id) {
    if (!window.confirm('Remove this account permanently? This cannot be undone.')) return;
    try { await http.delete(`/admin/users/${id}`); await loadAdminData(search); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Could not delete this account.'); }
  }

  const statCards = useMemo(() => [
    ['Users', stats.users || 0, 'Registered accounts'], ['Trips', stats.trips || 0, 'Trips created'], ['Active trips', stats.activeTrips || 0, 'Currently in progress'], ['Expenses', Math.round(stats.totalExpenses || 0), 'Recorded amount'], ['Reports', stats.reports || 0, 'Submitted reports'],
  ], [stats]);
  const accountStatusData = useMemo(() => [
    { name: 'Active', value: users.filter((account) => account.accountStatus !== 'disabled').length, color: '#0ea5a3' },
    { name: 'Disabled', value: users.filter((account) => account.accountStatus === 'disabled').length, color: '#f59e0b' },
  ], [users]);
  const activityData = useMemo(() => (adminReport.userActivity || []).slice(0, 5).map((item) => ({ name: String(item.type || 'activity').replaceAll('_', ' '), total: item.count })), [adminReport.userActivity]);
  const openReports = reports.filter((report) => (report.payload?.status || 'open') !== 'closed').length;

  function renderOverview() {
    return <>
      <section className="admin-command-center" aria-labelledby="admin-insights-title">
        <div className="section-heading"><div><h2 id="admin-insights-title">Platform overview</h2><span>Live metrics for the TripNest AI workspace</span></div><button className="outline-button" type="button" onClick={() => loadAdminData(search)}>Refresh data</button></div>
        <div className="admin-chart-grid">
          <article className="admin-chart-card"><h4>Account status</h4><ResponsiveContainer width="100%" height={190}><PieChart><Pie data={accountStatusData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={74} paddingAngle={3}>{accountStatusData.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><div className="admin-chart-legend">{accountStatusData.map((item) => <span key={item.name}><i style={{ background: item.color }} />{item.name}: <strong>{item.value}</strong></span>)}</div></article>
          <article className="admin-chart-card"><h4>Activity by type</h4><ResponsiveContainer width="100%" height={190}><BarChart data={activityData} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}><XAxis dataKey="name" tick={{ fontSize: 11 }} tickFormatter={(value) => value.length > 11 ? `${value.slice(0, 11)}…` : value} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="total" name="Activities" fill="#5b35e5" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer>{!activityData.length && <p className="status-text">Activity will appear as people use the platform.</p>}</article>
          <article className="admin-chart-card admin-metric-card"><h4>Quick actions</h4><div className="admin-quick-actions"><button type="button" onClick={() => setActiveSection('users')}><UsersRound size={18} /> Manage users</button><button type="button" onClick={() => setActiveSection('reports')}><FileWarning size={18} /> Review reports <b>{openReports}</b></button><button type="button" onClick={() => setActiveSection('system')}><BarChart3 size={18} /> View system report</button></div></article>
          <article className="admin-chart-card"><h4>Most planned destinations</h4><div className="destination-bars">{adminReport.popularDestinations?.length ? adminReport.popularDestinations.slice(0, 4).map((item) => <div key={item.destination}><span>{item.destination || 'Unspecified'}</span><strong>{item.trips}</strong><i style={{ width: `${Math.max(12, (item.trips / adminReport.popularDestinations[0].trips) * 100)}%` }} /></div>) : <p className="status-text">Destination trends will appear after trips are created.</p>}</div></article>
        </div>
      </section>
      <div className="stats-grid compact-stats">{statCards.map(([label, value, helper]) => <article className="stat-card teal" key={label}><div><p>{label}</p><strong>{value}</strong><span>{helper}</span></div><Activity size={28} /></article>)}</div>
    </>;
  }

  function renderUsers() {
    return <section className="builder-card admin-full-panel"><div className="section-heading"><div><h2><UserCog size={20} /> User accounts</h2><span>Search, monitor, enable, or disable registered accounts.</span></div><span className="admin-count">{users.length} shown</span></div><div className="admin-search"><Search size={18} /><input value={search} placeholder="Search name, username, or email" onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') loadAdminData(search); }} /><button type="button" onClick={() => loadAdminData(search)}>Search</button></div><div className="admin-table admin-user-table"><div className="admin-row admin-table-head"><span>User</span><span>Role</span><span>Joined</span><span>Status</span><span>Actions</span></div>{users.length ? users.map((account) => <div className="admin-row" key={account.id}><div><strong>{account.fullName}</strong><span>{account.email}</span>{account.emailVerified && <small><CheckCircle2 size={13} /> Verified email</small>}</div><span className="role-pill">{account.role}</span><span>{account.createdAt ? new Date(account.createdAt).toLocaleDateString() : '—'}</span><select value={account.accountStatus} onChange={(event) => updateUserAccount(account.id, { accountStatus: event.target.value })}><option value="active">Active</option><option value="disabled">Disabled</option></select><button className="icon-button danger" type="button" aria-label={`Delete ${account.fullName}`} onClick={() => deleteUser(account.id)}><Trash2 size={17} /></button></div>) : <p className="status-text">No accounts match your search.</p>}</div></section>;
  }

  function renderReports() {
    return <section className="builder-card admin-full-panel"><div className="section-heading"><div><h2><FileWarning size={20} /> System reports</h2><span>Reports submitted by users for account, trip, or platform issues.</span></div><span className="admin-count">{openReports} open</span></div><div className="admin-report-list">{reports.length ? reports.map((report) => <article className="admin-report-item" key={report._id}><div><span className="report-type">{report.type || 'general'}</span><strong>{report.title}</strong><span>From {report.generatedBy?.fullName || 'Unknown user'} · {report.generatedBy?.email || 'No email'}</span></div><p>{report.payload?.message || 'No message provided.'}</p><small>Submitted {report.createdAt ? new Date(report.createdAt).toLocaleString() : 'recently'} · Status: {report.payload?.status || 'open'}</small></article>) : <p className="status-text">No user reports have been submitted.</p>}</div></section>;
  }

  function renderSystemReport() {
    return <section className="admin-system-report"><div className="section-heading"><div><h2><BarChart3 size={21} /> System health report</h2><span>A structured snapshot of platform usage and operational workload.</span></div><button className="outline-button" type="button" onClick={() => loadAdminData(search)}>Refresh report</button></div><div className="admin-health-grid"><article><span>Account health</span><strong>{accountStatusData[0].value} active of {stats.users || 0}</strong><p>{accountStatusData[1].value} account(s) are disabled.</p></article><article><span>Trip health</span><strong>{stats.activeTrips || 0} active trips</strong><p>{adminReport.summary.completedTrips || 0} completed trips are retained in the system.</p></article><article><span>Planning output</span><strong>{adminReport.summary.itinerariesGenerated || 0} itineraries</strong><p>AI-assisted plans generated across all trips.</p></article><article><span>Support workload</span><strong>{openReports} open reports</strong><p>{activityPagination.total} auditable system events recorded.</p></article></div><div className="admin-report-split"><article className="admin-chart-card"><h4>Usage activity</h4><ResponsiveContainer width="100%" height={230}><BarChart data={activityData}><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="total" fill="#0ea5a3" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></article><article className="admin-chart-card"><h4>Destination demand</h4><div className="destination-bars large">{adminReport.popularDestinations?.length ? adminReport.popularDestinations.map((item) => <div key={item.destination}><span>{item.destination || 'Unspecified'}</span><strong>{item.trips} trip{item.trips === 1 ? '' : 's'}</strong><i style={{ width: `${Math.max(12, (item.trips / adminReport.popularDestinations[0].trips) * 100)}%` }} /></div>) : <p className="status-text">No destination data is available yet.</p>}</div></article></div></section>;
  }

  function renderActivity() {
    return <section className="builder-card admin-full-panel"><div className="section-heading"><div><h2><Activity size={20} /> Activity log</h2><span>Recent administrative and user events across the system.</span></div><span className="admin-count">{activityPagination.total} total events</span></div><div className="activity-timeline">{activity.length ? activity.map((item) => <article className="activity-log-item" key={item._id}><i /><div><strong>{item.message}</strong><span>{item.actor?.fullName || 'System'} · {item.trip?.tripName || 'Platform'} · {new Date(item.createdAt).toLocaleString()}</span></div></article>) : <p className="status-text">No recorded activity yet.</p>}</div><div className="activity-pagination"><button type="button" disabled={activityPagination.page <= 1} onClick={() => loadActivity(activityPagination.page - 1)}><ChevronLeft size={16} /> Previous</button><span>Page {activityPagination.page} of {activityPagination.pages}</span><button type="button" disabled={activityPagination.page >= activityPagination.pages} onClick={() => loadActivity(activityPagination.page + 1)}>Next <ChevronRight size={16} /></button></div></section>;
  }

  function renderSettings() {
    return <form className="builder-card admin-full-panel admin-credentials" onSubmit={handleCredentialSubmit}><div className="section-heading"><div><h2><ShieldCheck size={20} /> Admin settings</h2><span>Update the account used to administer TripNest AI.</span></div></div>{mustUpdateCredentials && <p className="admin-alert">Set your own credentials before continuing with administration.</p>}<div className="form-row"><label>Name<input value={credentials.fullName} onChange={(event) => setCredentials((current) => ({ ...current, fullName: event.target.value }))} /></label><label>Username<input value={credentials.username} onChange={(event) => setCredentials((current) => ({ ...current, username: event.target.value }))} /></label><label>Email<input type="email" value={credentials.email} onChange={(event) => setCredentials((current) => ({ ...current, email: event.target.value }))} /></label><label>New password <small>(leave blank to keep current)</small><input type="password" value={credentials.password} onChange={(event) => setCredentials((current) => ({ ...current, password: event.target.value }))} /></label></div><button type="submit">Save admin settings</button>{status && <p className="success-text">{status}</p>}</form>;
  }

  const content = { overview: renderOverview, users: renderUsers, reports: renderReports, system: renderSystemReport, activity: renderActivity, settings: renderSettings }[activeSection];

  return <section className="admin-workspace">
    <div className="screen-title"><div><p className="eyebrow">Administration</p><h1>TripNest control centre</h1><span>Manage the platform without searching through one long dashboard.</span></div></div>
    {error && <div className="admin-alert error">{error}</div>}
    <div className="admin-console-layout">
      <nav className="admin-section-menu" aria-label="Admin sections">{sections.map(({ id, label, icon: Icon }) => <button key={id} className={activeSection === id ? 'active' : ''} type="button" onClick={() => setActiveSection(id)}><Icon size={18} /><span>{label}</span>{id === 'reports' && openReports > 0 && <b>{openReports}</b>}</button>)}</nav>
      <div className="admin-section-content">{content()}</div>
    </div>
  </section>;
}
