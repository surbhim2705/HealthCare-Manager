import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { HeartPulse, Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import ThemeToggle from '../components/ThemeToggle';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      showToast('Welcome back!', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <Link to="/" className="flex items-center gap-3">
          <div className="brand-mark" style={{ background: 'rgba(255,255,255,0.2)', boxShadow: 'none' }}>
            <HeartPulse size={22} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#fff' }}>VitalRoute</div>
            <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.85)' }}>Daily Food Routine &amp; Healthcare Manager</div>
          </div>
        </Link>

        <div style={{ maxWidth: 440 }}>
          <h1 style={{ fontSize: '2.15rem', fontWeight: 800, lineHeight: 1.18, marginBottom: 14 }}>
            Stay on top of your daily wellness.
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.88)', lineHeight: 1.6 }}>
            Log meals, track calories, and follow your daily routine effortlessly.
          </p>
        </div>

        <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)' }}>
          Daily Food Routine &amp; Healthcare Manager
        </div>
      </div>

      <div className="auth-form-pane" style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', top: 20, right: 20 }}>
          <ThemeToggle />
        </div>
        <div className="auth-card fade-up">
          <div className="mb-4">
            <h2 style={{ fontSize: '1.55rem', fontWeight: 800 }}>Welcome back</h2>
            <p className="text-secondary text-sm mt-1">Sign in to continue.</p>
          </div>

          {error && (
            <div className="alert alert-danger mb-4" role="alert">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email Address</label>
              <div className="input-with-icon">
                <Mail size={16} className="input-icon" />
                <input
                  id="login-email"
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <div className="input-with-icon input-with-action">
                <Lock size={16} className="input-icon" />
                <input
                  id="login-password"
                  type={showPwd ? 'text' : 'password'}
                  className="input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-full mt-1" disabled={submitting}>
              {submitting ? <LoadingSpinner inline /> : <>Sign In <ArrowRight size={16} /></>}
            </button>
          </form>

          <p className="text-sm text-secondary mt-5" style={{ textAlign: 'center' }}>
            New to VitalRoute?{' '}
            <Link to="/register" className="text-emerald font-semibold">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
