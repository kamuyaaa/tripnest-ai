import {
  Bell,
  BookOpen,
  Bookmark,
  Briefcase,
  CalendarPlus,
  ChevronDown,
  Crown,
  LayoutDashboard,
  MapPin,
  Menu,
  Plane,
  PlusCircle,
  Search,
  Settings,
  Sparkles,
  User,
  WalletCards,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'My Trips', path: '/trips', icon: Briefcase },
  { label: 'Create Trip', path: '/trips/new', icon: PlusCircle },
  { label: 'AI Recommendations', path: '/recommendations', icon: Sparkles },
  { label: 'Destinations', path: '/destinations', icon: MapPin },
  { label: 'Bookmarks', path: '/bookmarks', icon: Bookmark },
  { label: 'Travel Guide', path: '/guide', icon: BookOpen },
  { label: 'Budget Planner', path: '/budget', icon: WalletCards },
];

export default function AppLayout() {
  const { user } = useAuth();

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="logo-mark"><Plane size={22} /></span>
          <span>TripNest <strong>AI</strong></span>
          <Menu size={18} className="sidebar-menu" />
        </div>

        <nav className="sidebar-nav">
          {navItems.map(({ label, path, icon: Icon }) => (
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
          <div className="search-box">
            <Search size={19} />
            <input placeholder="Search destinations, trips..." />
            <Search size={19} />
          </div>
          <button className="icon-button" type="button" aria-label="Notifications">
            <Bell size={22} />
            <span className="notify-dot" />
          </button>
          <div className="profile-chip">
            <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80" alt="Profile" />
            <span>{user?.fullName || 'John Doe'}</span>
            <ChevronDown size={17} />
          </div>
        </header>

        <main className="workspace-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
