import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeartPulse, ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import ThemeToggle from '../components/ThemeToggle';

const ACTIVITY_FACTOR = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    age: 22,
    gender: 'F',
    heightCm: 165,
    weightKg: 60,
    activityLevel: 'moderate',
    goalType: 'maintain',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  // Live instant preview matching backend Mifflin-St Jeor calculation
  const preview = useMemo(() => {
    const h = Number(form.heightCm) || 0;
    const w = Number(form.weightKg) || 0;
    const a = Number(form.age) || 0;
    if (h < 50 || w < 20 || a < 10) return null;
    const bmi = Math.round((w / ((h / 100) * (h / 100))) * 10) / 10;
    const category = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal Weight' : bmi < 30 ? 'Overweight' : 'Obese';
    const base = 10 * w + 6.25 * h - 5 * a;
    const bmr = Math.round(form.gender === 'M' ? base + 5 : base - 161);
    const tdee = Math.round(bmr * (ACTIVITY_FACTOR[form.activityLevel] || 1.55));
    const goal = form.goalType === 'lose' ? Math.max(1200, tdee - 400) : form.goalType === 'gain' ? tdee + 350 : tdee;
    return { bmi, category, bmr, goal };
  }, [form.age, form.gender, form.heightCm, form.weightKg, form.activityLevel, form.goalType]);

  // Password strength score
  const pwdStrength = useMemo(() => {
    const p = form.password;
    let score = 0;
    if (p.length >= 8) score += 1;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score += 1;
    if (/\d/.test(p)) score += 1;
    if (/[^A-Za-z0-9]/.test(p)) score += 1;
    const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['#e2e8f0', '#e11d48', '#d97706', '#0ea5e9', '#059669'];
    return { score, label: labels[score], color: colors[score] };
  }, [form.password]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        ...form,
        age: Number(form.age),
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
      });
      showToast('Account created! Your personalized dashboard is ready.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please review your details.');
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
            <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.85)' }}>Personalized Healthcare Onboarding</div>
          </div>
        </Link>

        <div style={{ maxWidth: 440 }}>
          <h1 style={{ fontSize: '2.05rem', fontWeight: 800, lineHeight: 1.18, marginBottom: 14 }}>
            Your personalized plan, ready in seconds.
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.88)', lineHeight: 1.6, marginBottom: 20 }}>
            Preview your BMI, BMR, and daily calorie goal as you type.
          </p>

          {preview && (
            <div
              style={{
                background: 'rgba(255,255,255,0.14)',
                border: '1px solid rgba(255,255,255,0.25)',
                borderRadius: 18,
                padding: 18,
                backdropFilter: 'blur(8px)',
              }}
            >
              <div className="flex items-center gap-2 mb-3" style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#d1fae5' }}>
                <Sparkles size={14} /> Live Personalized Preview
              </div>
              <div className="grid grid-3" style={{ gap: 10 }}>
                <div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>BMI</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{preview.bmi}</div>
                  <div style={{ fontSize: '0.7rem', color: '#d1fae5' }}>{preview.category}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>BMR</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{preview.bmr}</div>
                  <div style={{ fontSize: '0.7rem', color: '#d1fae5' }}>kcal/day</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>Daily Goal</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{preview.goal}</div>
                  <div style={{ fontSize: '0.7rem', color: '#d1fae5' }}>kcal target</div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)' }}>
          Daily Food Routine &amp; Healthcare Manager
        </div>
      </div>

      <div className="auth-form-pane" style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', top: 20, right: 20 }}>
          <ThemeToggle />
        </div>
        <div className="auth-card fade-up" style={{ maxWidth: 530 }}>
          <div className="mb-4">
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Create your account</h2>
            <p className="text-secondary text-sm mt-1">Enter your profile details to personalize your health dashboard.</p>
          </div>

          {error && (
            <div className="alert alert-danger mb-4" role="alert">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <input id="reg-name" className="input" placeholder="e.g. Surbhi Mane" value={form.fullName} onChange={(e) => update('fullName', e.target.value)} required />
            </div>

            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-email">Email</label>
                <input id="reg-email" type="email" className="input" placeholder="you@example.com" value={form.email} onChange={(e) => update('email', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">Password (8+ chars)</label>
                <div className="input-with-icon input-with-action">
                  <input
                    id="reg-password"
                    type={showPwd ? 'text' : 'password'}
                    className="input"
                    style={{ paddingLeft: 14 }}
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    required
                    minLength={8}
                  />
                  <button type="button" className="input-action-btn" onClick={() => setShowPwd((v) => !v)} aria-label={showPwd ? 'Hide password' : 'Show password'}>
                    {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {form.password.length > 0 && (
                  <div className="flex items-center gap-2 mt-1">
                    <div style={{ flex: 1, height: 5, borderRadius: 999, background: '#e8f2ec', overflow: 'hidden' }}>
                      <div style={{ width: `${(pwdStrength.score / 4) * 100}%`, height: '100%', background: pwdStrength.color, transition: 'all 200ms' }} />
                    </div>
                    <span className="text-xs font-semibold" style={{ color: pwdStrength.color }}>{pwdStrength.label}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="divider" style={{ margin: '6px 0' }} />

            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-age">Age (10–100)</label>
                <input id="reg-age" type="number" min={10} max={100} className="input" value={form.age} onChange={(e) => update('age', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-gender">Gender</label>
                <select id="reg-gender" className="select" value={form.gender} onChange={(e) => update('gender', e.target.value)}>
                  <option value="F">Female (F)</option>
                  <option value="M">Male (M)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-height">Height (cm)</label>
                <input id="reg-height" type="number" step="0.1" min={50} max={250} className="input" value={form.heightCm} onChange={(e) => update('heightCm', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-weight">Weight (kg)</label>
                <input id="reg-weight" type="number" step="0.1" min={20} max={250} className="input" value={form.weightKg} onChange={(e) => update('weightKg', e.target.value)} required />
              </div>
            </div>

            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-activity">Activity Level</label>
                <select id="reg-activity" className="select" value={form.activityLevel} onChange={(e) => update('activityLevel', e.target.value)}>
                  <option value="sedentary">Sedentary</option>
                  <option value="light">Lightly Active</option>
                  <option value="moderate">Moderately Active</option>
                  <option value="active">Very Active</option>
                  <option value="very_active">Extra Active</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-goal">Wellness Goal</label>
                <select id="reg-goal" className="select" value={form.goalType} onChange={(e) => update('goalType', e.target.value)}>
                  <option value="lose">Weight Loss</option>
                  <option value="maintain">Maintain Weight</option>
                  <option value="gain">Healthy Weight Gain</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-full mt-2" disabled={submitting}>
              {submitting ? <LoadingSpinner inline /> : <>Create Account &amp; Start <ArrowRight size={16} /></>}
            </button>
          </form>

          <p className="text-sm text-secondary mt-4" style={{ textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" className="text-emerald font-semibold">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
