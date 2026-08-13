import { Bookmark, Briefcase, CalendarDays, Luggage, Plane, Plus, Send } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import http from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';
import { normalizeTrip } from '../utils/tripView.js';

const stats = [
  { label: 'Upcoming Trips', detail: 'Trips planned', icon: Luggage, tone: 'teal' },
  { label: 'Total Trips', detail: 'Trips created', icon: Plane, tone: 'blue' },
  { label: 'Saved Places', detail: 'No saved places yet', icon: Bookmark, tone: 'purple' },
  { label: 'Days Traveled', detail: 'Across your trips', icon: CalendarDays, tone: 'orange' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [databaseTrips, setDatabaseTrips] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [analyticsDays, setAnalyticsDays] = useState(60);
  const [activity, setActivity] = useState([]);
  const [report, setReport] = useState({ summary: {}, expensesByCategory: [] });
  const [supportReport, setSupportReport] = useState({ title: '', type: 'general', message: '' });
  const [reportStatus, setReportStatus] = useState('');

  useEffect(() => {
    async function loadTrips() {
      const response = await http.get('/trips');
      setDatabaseTrips(response.data.trips || []);
    }

    loadTrips().catch(() => setDatabaseTrips([]));
  }, []);

  useEffect(() => { http.get('/reports/me').then((response) => setReport(response.data)).catch(() => {}); }, []);

  useEffect(() => {
    let active = true;

    async function loadAnalytics() {
      const response = await http.get(`/analytics/dashboard?days=${analyticsDays}`);
      if (!active) return;
      setAnalytics(response.data.analytics || []);
      setActivity(response.data.recentActivity || []);
    }

    loadAnalytics().catch(() => {});
    const interval = window.setInterval(() => loadAnalytics().catch(() => {}), 15000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [analyticsDays]);

  const trips = useMemo(
    () => databaseTrips.map(normalizeTrip),
    [databaseTrips]
  );
  const upcomingTrips = trips.filter((trip) => trip.status !== 'Completed' && trip.status !== 'Cancelled').slice(0, 2);
  const recentTrips = trips.slice(2, 5);
  const dashboardStats = [
    { ...stats[0], value: String(upcomingTrips.length) },
    { ...stats[1], value: String(trips.length) },
    { ...stats[2], value: String(user?.savedPlaces?.length || 0), detail: user?.savedPlaces?.length ? 'Destinations saved' : 'No saved places yet' },
    { ...stats[3], value: String(trips.reduce((total, trip) => total + (trip.days || 0), 0)) },
  ];

  async function submitSupportReport(event) {
    event.preventDefault();
    setReportStatus('');
    try {
      await http.post('/reports', supportReport);
      setSupportReport({ title: '', type: 'general', message: '' });
      setReportStatus('Your report has been sent to the TripNest administrators.');
    } catch (error) {
      setReportStatus(error.response?.data?.message || 'Could not send your report. Please try again.');
    }
  }

  return (
    <section>
      <div className="dashboard-welcome">
        <div>
          <h1>Welcome back, {user?.fullName?.split(' ')[0] || 'John'}!</h1>
          <p>Ready for your next adventure?</p>
        </div>
      </div>

      <div className="stats-grid">
        {dashboardStats.map(({ label, value, detail, icon: Icon, tone }) => (
          <article className={`stat-card ${tone}`} key={label}>
            <div><p>{label}</p><strong>{value}</strong><span>{detail}</span></div>
            <Icon size={34} />
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="main-column">
          <div className="section-heading"><h2>Live Trip Analytics</h2><span><select className="analytics-range" value={analyticsDays} onChange={(event) => setAnalyticsDays(Number(event.target.value))} aria-label="Analytics date range"><option value={30}>Last 30 days</option><option value={60}>Last 2 months</option><option value={90}>Last 3 months</option></select> Refreshes every 15 seconds</span></div>
          <div className="analytics-card">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={analytics}>
                <defs>
                  <linearGradient id="tripGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="5%" stopColor="#16a085" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#16a085" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" minTickGap={28} tickFormatter={(value) => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(`${value}T00:00:00`))} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="tripsCreated" name="Trips created" stroke="#16a085" fill="url(#tripGradient)" />
                <Area type="monotone" dataKey="expensesAdded" name="Expenses added" stroke="#4f46e5" fill="url(#expenseGradient)" />
              </AreaChart>
            </ResponsiveContainer>
            <div className="activity-strip">
              {activity.length ? activity.map((item) => <span key={item._id}>{item.message}</span>) : <span>No recent activity yet.</span>}
            </div>
          </div>

          <div className="section-heading"><h2>Recent Trips</h2><Link to="/trips">View all</Link></div>
          <div className="recent-grid">
            {recentTrips.map((trip) => (
              <article className="mini-trip" key={trip.id}>
                {trip.image ? <img src={trip.image} alt={trip.title} /> : <div className="image-fallback">No destination image</div>}
                <h3>{trip.title}</h3>
                <p>{trip.dateRange}</p>
              </article>
            ))}{!recentTrips.length && <p className="status-text">Your recent trips will appear here.</p>}
          </div>
        </div>

        <aside className="right-column">
          <article className="quick-actions-card">
            <h2>Quick Actions</h2>
            <Link to="/trips/new"><Plus size={24} /> Create New Trip</Link>
            <Link to="/planner"><Briefcase size={24} /> View AI Itineraries</Link>
            <Link to="/trips"><Plane size={24} /> View My Trips</Link>
            <Link to="/suggestions"><Bookmark size={24} /> Explore Suggestions</Link>
          </article>
          <form className="support-report-card" onSubmit={submitSupportReport}>
            <h2>Send a report</h2>
            <p>Report a problem, safety concern, or account issue directly to the administrators.</p>
            <input aria-label="Report title" placeholder="Brief subject" required value={supportReport.title} onChange={(event) => setSupportReport((current) => ({ ...current, title: event.target.value }))} />
            <select aria-label="Report type" value={supportReport.type} onChange={(event) => setSupportReport((current) => ({ ...current, type: event.target.value }))}><option value="general">General issue</option><option value="technical">Technical problem</option><option value="safety">Safety concern</option><option value="account">Account issue</option></select>
            <textarea aria-label="Report message" placeholder="Tell us what happened" required rows="4" value={supportReport.message} onChange={(event) => setSupportReport((current) => ({ ...current, message: event.target.value }))} />
            <button type="submit"><Send size={16} /> Send to admin</button>
            {reportStatus && <p className={reportStatus.startsWith('Your') ? 'success-text' : 'error-text'}>{reportStatus}</p>}
          </form>
        </aside>
      </div>
      <article className="builder-card report-card"><div className="section-heading"><h2>Trip report</h2><span>Your trips only</span></div><div className="stats-grid compact-stats"><div><strong>{report.summary.totalExpenses || 0}</strong><span>Total expenses</span></div><div><strong>{report.summary.totalBudget || 0}</strong><span>Total budget</span></div><div><strong>{report.summary.completedTrips || 0}</strong><span>Completed trips</span></div><div><strong>{report.summary.travelers || 0}</strong><span>Travelers</span></div></div><div className="compact-list">{report.expensesByCategory?.length ? report.expensesByCategory.map((item) => <span key={item.category}>{item.category}: {Math.round(item.amount)}</span>) : <span>No expense categories yet.</span>}</div></article>
    </section>
  );
}
