import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, BarChart3, BriefcaseBusiness, CalendarDays, ReceiptText, Users, WalletCards } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import http from '../api/http.js';
import PageTitle from '../components/PageTitle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../utils/currency.js';

const palette = ['#0ea5a3', '#4f46e5', '#f97316', '#db2777', '#0891b2', '#65a30d'];

export default function TripReport() {
  const { user } = useAuth();
  const [report, setReport] = useState({ summary: {}, expensesByCategory: [], budgetVsActual: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    http.get('/reports/me').then((response) => setReport(response.data)).finally(() => setLoading(false));
  }, []);

  const currency = user?.preferences?.currency || 'KES';
  const categoryData = useMemo(() => report.expensesByCategory.map((item) => ({ ...item, name: item.category.replace(/^./, (letter) => letter.toUpperCase()) })), [report.expensesByCategory]);
  const metrics = [
    { label: 'Trips logged', value: report.summary.totalTrips || 0, icon: BriefcaseBusiness, color: 'teal' },
    { label: 'Days planned', value: report.summary.totalTripDays || 0, icon: CalendarDays, color: 'blue' },
    { label: 'Trip members', value: report.summary.travelers || 0, icon: Users, color: 'violet' },
    { label: 'Completed', value: report.summary.completedTrips || 0, icon: Activity, color: 'orange' },
  ];

  return <section className="trip-report-page">
    <PageTitle icon={BarChart3} title="Trip Report" subtitle="A clear view of your travel activity, budgets, and spending." />
    {loading ? <p className="status-text">Building your travel report...</p> : <>
      <div className="report-hero">
        <div><span>TRIPNEST INTELLIGENCE</span><h2>Your travel footprint</h2><p>Track how your plans, travel days, and expenses are evolving across every trip.</p></div>
        <div className="report-balance"><small>Budget remaining</small><strong>{formatCurrency(report.summary.budgetVariance || 0, currency)}</strong><span>from {formatCurrency(report.summary.totalBudget || 0, currency)} planned</span></div>
      </div>
      <div className="report-metrics">{metrics.map(({ label, value, icon: Icon, color }) => <article className={`report-metric ${color}`} key={label}><Icon size={22} /><span>{label}</span><strong>{value}</strong></article>)}</div>
      <div className="report-visual-grid">
        <article className="report-panel budget-panel"><div className="report-panel-heading"><div><span>SPENDING RADAR</span><h2>Budget vs actual</h2></div><WalletCards size={24} /></div>{report.budgetVsActual.length ? <ResponsiveContainer width="100%" height={300}><BarChart data={report.budgetVsActual} margin={{ top: 14, right: 4, left: -18, bottom: 8 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="trip" tick={{ fontSize: 11 }} interval={0} tickFormatter={(value) => String(value).slice(0, 13)} /><YAxis tick={{ fontSize: 11 }} /><Tooltip formatter={(value) => formatCurrency(value, currency)} /><Bar dataKey="budget" fill="#0ea5a3" radius={[6, 6, 0, 0]} name="Planned budget" /><Bar dataKey="actual" fill="#4f46e5" radius={[6, 6, 0, 0]} name="Actual expenses" /></BarChart></ResponsiveContainer> : <EmptyReport text="Create trips and add expenses to see your budget analysis." />}</article>
        <article className="report-panel category-panel"><div className="report-panel-heading"><div><span>EXPENSE SIGNAL</span><h2>Where your money goes</h2></div><ReceiptText size={24} /></div>{categoryData.length ? <><ResponsiveContainer width="100%" height={230}><PieChart><Pie data={categoryData} dataKey="amount" nameKey="name" innerRadius={62} outerRadius={90} paddingAngle={4}>{categoryData.map((item, index) => <Cell key={item.category} fill={palette[index % palette.length]} />)}</Pie><Tooltip formatter={(value) => formatCurrency(value, currency)} /></PieChart></ResponsiveContainer><div className="report-legend">{categoryData.map((item, index) => <span key={item.category}><i style={{ background: palette[index % palette.length] }} />{item.name}<b>{formatCurrency(item.amount, currency)}</b></span>)}</div></> : <EmptyReport text="Expense categories will appear after you record spending." />}</article>
      </div>
    </>}
  </section>;
}

function EmptyReport({ text }) { return <div className="report-empty"><BarChart3 size={32} /><p>{text}</p></div>; }
