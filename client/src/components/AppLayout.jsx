import {
  Bell,
  Briefcase,
  CalendarPlus,
  ChevronDown,
  Crown,
  LayoutDashboard,
  MapPinned,
  Menu,
  Plane,
  PlusCircle,
  Search,
  Settings,
  LogOut,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import http from '../api/http.js';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'My Trips', path: '/trips', icon: Briefcase },
  { label: 'Create Trip', path: '/trips/new', icon: PlusCircle },
  { label: 'Trip Suggestions', path: '/suggestions', icon: MapPinned },
];

export default function AppLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [tripSearch, setTripSearch] = useState('');
  const profilePhoto = user?.profilePicture;
  const visibleNavItems = user?.role === 'admin' ? [...navItems, { label: 'Admin', path: '/admin', icon: Crown }] : navItems;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  function submitTripSearch(event) {
    event.preventDefault();
    navigate(`/trips${tripSearch.trim() ? `?search=${encodeURIComponent(tripSearch.trim())}` : ''}`);
  }

  async function loadNotifications() {
    try {
      const response = await http.get('/notifications');
      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (_error) { /* Notifications should not block the application shell. */ }
  }

  useEffect(() => {
    loadNotifications();
    const interval = window.setInterval(loadNotifications, 15000);
    return () => window.clearInterval(interval);
  }, []);

  async function markNotificationRead(id) {
    await http.patch(`/notifications/${id}/read`).catch(() => {});
    await loadNotifications();
  }

  async function markAllNotificationsRead() {
    await http.patch('/notifications/read-all').catch(() => {});
    await loadNotifications();
  }

  async function respondToSettlement(notification, action) {
    const tripId = notification.trip?._id || notification.trip;
    const settlementId = notification.metadata?.settlementId;
    if (!tripId || !settlementId) return;
    try {
      await http.patch(`/trips/${tripId}/settlements/${settlementId}/${action}`);
      await http.patch(`/notifications/${notification._id}/read`);
      await loadNotifications();
    } catch (_error) { /* The request may already have been handled in another session. */ }
  }

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="logo-mark"><Plane size={22} /></span>
          <span>TripNest <strong>AI</strong></span>
          <Menu size={18} className="sidebar-menu" />
        </div>

        <nav className="sidebar-nav">
          {visibleNavItems.map(({ label, path, icon: Icon }) => (
            <NavLink key={path} to={path} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-lower">
          <NavLink to="/profile" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}><User size={20} /><span>Profile</span></NavLink>
          <NavLink to="/settings" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}><Settings size={20} /><span>Settings</span></NavLink>
        </div>

        <div className="premium-card">
          <Crown size={22} />
          <h3>Go Premium</h3>
          <p>Unlock exclusive features and personalize your travel experience.</p>
          <button type="button">Upgrade Now</button>
        </div>
      </aside>

      <div className="workspace">
        <header className="workspace-topbar">
          <form className="search-box" onSubmit={submitTripSearch}>
            <Search size={19} />
            <input value={tripSearch} onChange={(event) => setTripSearch(event.target.value)} placeholder="Search destinations, trips..." aria-label="Search trips" />
            <button type="submit" aria-label="Search trips"><Search size={19} /></button>
          </form>
          <button className="icon-button notification-trigger" type="button" aria-label="Notifications" onClick={() => setNotificationsOpen((open) => !open)}>
            <Bell size={22} />
            {unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </button>
          {notificationsOpen && <div className="notification-panel">
            <div className="notification-panel-head"><strong>Notifications</strong><button type="button" onClick={markAllNotificationsRead} disabled={!unreadCount}>Mark all read</button></div>
            {notifications.length ? notifications.map((notification) => {
              const isSettlementRequest = notification.type === 'debt_settlement_requested' && notification.metadata?.settlementId;
              return <div className={`notification-item${notification.readAt ? '' : ' unread'}`} key={notification._id}><button className="notification-copy" type="button" onClick={() => markNotificationRead(notification._id)}><strong>{notification.title}</strong><span>{notification.message}</span><small>{new Date(notification.createdAt).toLocaleString()}</small></button>{isSettlementRequest && <div className="notification-actions"><button type="button" className="notification-decline" onClick={() => respondToSettlement(notification, 'decline')}>Decline</button><button type="button" className="notification-accept" onClick={() => respondToSettlement(notification, 'accept')}>Accept</button></div>}</div>;
            }) : <p className="status-text">No notifications yet.</p>}
          </div>}
          <div className="profile-menu">
            <button className="profile-chip" type="button" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}>
              {profilePhoto ? <img src={profilePhoto} alt="Profile" /> : <span className="profile-initials">{(user?.fullName || 'U').slice(0, 1).toUpperCase()}</span>}
              <span>{user?.fullName || 'John Doe'}</span>
              <ChevronDown size={17} />
            </button>
            {profileOpen && (
              <div className="profile-dropdown">
                <Link to="/profile" onClick={() => setProfileOpen(false)}><User size={17} /> Profile</Link>
                <Link to="/settings" onClick={() => setProfileOpen(false)}><Settings size={17} /> Settings</Link>
                <button type="button" onClick={handleLogout}><LogOut size={17} /> Logout</button>
              </div>
            )}
          </div>
        </header>

        <main className="workspace-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
