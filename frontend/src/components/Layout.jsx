import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calculator,
  Database,
  UtensilsCrossed,
  Flame,
  Sparkles,
  CalendarClock,
  BarChart3,
  UserCircle,
  LogOut,
  Menu,
  X,
  HeartPulse,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ThemeToggle from './ThemeToggle';

const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/calculator', label: 'BMI & BMR Calc', icon: Calculator },
    ],
  },
  {
    label: 'Nutrition & Meals',
    items: [
      { to: '/meal-planner', label: 'Daily Meal Planner', icon: UtensilsCrossed },
      { to: '/calorie-tracker', label: 'Calorie Tracker', icon: Flame },
      { to: '/foods', label: 'Food Database', icon: Database },
      { to: '/routine', label: 'Routine Manager', icon: CalendarClock },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/recommendations', label: 'Diet Guidance', icon: Sparkles },
      { to: '/reports', label: 'Health Reports', icon: BarChart3 },
      { to: '/profile', label: 'Profile & Settings', icon: UserCircle },
    ],
  },
];

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/meal-planner', label: 'Meals', icon: UtensilsCrossed },
  { to: '/routine', label: 'Routine', icon: CalendarClock },
  { to: '/calorie-tracker', label: 'Calories', icon: Flame },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];

const ROUTE_TITLES = {
  '/dashboard': 'Health Dashboard',
  '/calculator': 'BMI & BMR Calculator',
  '/foods': 'Food Database',
  '/meal-planner': 'Daily Meal Planner',
  '/calorie-tracker': 'Calorie Tracker',
  '/recommendations': 'Diet Recommendations',
  '/routine': 'Daily Routine Manager',
  '/reports': 'Health Reports & Analytics',
  '/profile': 'Profile & Settings',
};

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const pageTitle = ROUTE_TITLES[location.pathname] || 'VitalRoute';
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  async function handleLogout() {
    await logout();
    showToast('Signed out safely.', 'success');
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/dashboard" className="flex items-center gap-3" style={{ minWidth: 0 }} onClick={() => setSidebarOpen(false)}>
            <div className="brand-mark">
              <HeartPulse size={22} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="brand-title">VitalRoute</div>
              <div className="brand-subtitle">Healthcare Manager</div>
            </div>
          </Link>
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ marginLeft: 'auto' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <div className="nav-section-label">{section.label}</div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <Link to="/profile" className="sidebar-user" onClick={() => setSidebarOpen(false)}>
            <div className="avatar-sm">
              {user?.profile?.photoUrl ? (
                <img src={user.profile.photoUrl} alt={user.fullName} />
              ) : (
                initials
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.fullName || 'User'}
              </div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Goal: {user?.profile?.dailyCalorieGoal || 2000} kcal/day
              </div>
            </div>
          </Link>
          <div className="flex items-center justify-between mb-2" style={{ padding: '4px 6px' }}>
            <span className="text-xs font-semibold text-muted">Dark Mode</span>
            <ThemeToggle />
          </div>
          <button type="button" className="btn btn-outline btn-sm w-full" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="topbar-title">{pageTitle}</h1>
              <div className="topbar-date">{todayLabel}</div>
            </div>
          </div>
          <div className="topbar-right">
            <ThemeToggle />
            <Link to="/calculator" className="badge badge-emerald hide-mobile" title="View BMI & BMR Calculator">
              BMI: {user?.profile?.bmi ?? '—'} · {user?.profile?.bmiCategory || 'Profile'}
            </Link>
            {location.pathname !== '/meal-planner' && (
              <Link to="/meal-planner" className="btn btn-primary btn-sm">
                <Plus size={15} /> <span className="hide-mobile">Quick Log</span>
              </Link>
            )}
          </div>
        </header>

        <main className="page-content fade-up">{children}</main>
      </div>

      {/* Thumb-friendly Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Quick mobile navigation">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `mobile-bottom-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
