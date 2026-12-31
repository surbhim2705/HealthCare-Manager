import React from 'react';
import { Link } from 'react-router-dom';
import {
  HeartPulse,
  Calculator,
  UtensilsCrossed,
  Flame,
  CalendarClock,
  BarChart3,
  ArrowRight,
  Database,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

const FEATURES = [
  { icon: Calculator, title: 'BMI & BMR Calculator', desc: 'Instant health metrics and saved history.' },
  { icon: Database, title: 'Food Database', desc: 'Browse, search, and manage nutrition data.' },
  { icon: UtensilsCrossed, title: 'Meal Planner', desc: 'Plan Breakfast, Lunch, Snacks, and Dinner.' },
  { icon: CalendarClock, title: 'Daily Routine', desc: 'Track meals with smart skipped-meal alerts.' },
  { icon: Flame, title: 'Calorie Tracker', desc: 'Monitor goals, macros, and trends.' },
  { icon: BarChart3, title: 'Health Reports', desc: 'View progress charts and export summaries.' },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-surface)' }}>
      <header className="landing-nav">
        <div className="landing-container flex items-center justify-between" style={{ height: 74 }}>
          <Link to="/" className="flex items-center gap-3">
            <div className="brand-mark">
              <HeartPulse size={22} />
            </div>
            <div>
              <div className="brand-title">VitalRoute</div>
              <div className="brand-subtitle">Healthcare Manager</div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                Dashboard <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Sign In</Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get Started <ArrowRight size={15} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-container" style={{ textAlign: 'center', maxWidth: 760 }}>
          <div className="fade-up">
            <span className="badge badge-emerald mb-4">
              <Sparkles size={14} /> Nutrition &amp; Wellness
            </span>
            <h1 style={{ fontSize: 'clamp(2.2rem, 4.5vw, 3.4rem)', fontWeight: 800, lineHeight: 1.12, marginBottom: 16 }}>
              Track Your Daily Nutrition,{' '}
              <span style={{ color: 'var(--emerald-600)' }}>Simply</span>
            </h1>
            <p className="text-secondary" style={{ fontSize: '1.06rem', lineHeight: 1.6, maxWidth: 540, margin: '0 auto 28px' }}>
              Plan meals, track calories, manage routines, and monitor your health goals in one clean workspace.
            </p>
            <div className="flex items-center gap-3 wrap" style={{ justifyContent: 'center' }}>
              <Link to={user ? '/dashboard' : '/register'} className="btn btn-primary">
                {user ? 'Go to Dashboard' : 'Get Started'} <ArrowRight size={17} />
              </Link>
              {!user && (
                <Link to="/login" className="btn btn-outline">
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '56px 0', background: 'var(--bg-surface)' }}>
        <div className="landing-container">
          <div className="grid grid-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card card-hover" style={{ padding: 20 }}>
                  <div className="stat-icon emerald mb-3">
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '1.02rem', marginBottom: 4 }}>{f.title}</h3>
                  <p className="text-sm text-secondary">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer style={{ borderTop: '1px solid var(--border)', background: 'var(--bg-page)', padding: '24px 0' }}>
        <div className="landing-container flex items-center justify-between wrap gap-3 text-sm text-secondary">
          <div className="flex items-center gap-2">
            <HeartPulse size={17} color="#059669" />
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>VitalRoute</span>
          </div>
          <div>Daily Food Routine &amp; Healthcare Manager</div>
        </div>
      </footer>
    </div>
  );
}
