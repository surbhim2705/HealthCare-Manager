import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Target,
  Activity,
  Droplets,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Minus,
  UtensilsCrossed,
  Calculator,
  CalendarClock,
  BarChart3,
  HeartPulse,
  RefreshCw,
  Clock,
  Check,
  SkipForward,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiRequest, getTodayISO } from '../api/client';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function DashboardPage() {
  const [date, setDate] = useState(getTodayISO());
  const [data, setData] = useState(null);
  const [nextSlot, setNextSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [waterBusy, setWaterBusy] = useState(false);
  const [slotBusy, setSlotBusy] = useState(false);
  const { showToast } = useToast();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, routineRes] = await Promise.all([
        apiRequest(`/dashboard?date=${date}`),
        apiRequest(`/routines?date=${date}`),
      ]);
      setData(dashRes);
      const upcoming = (routineRes.slots || []).find((s) => s.status === 'pending') || null;
      setNextSlot(upcoming);
    } catch (err) {
      setError(err.message || 'Could not load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function adjustWater(deltaMl) {
    setWaterBusy(true);
    try {
      const updated = await apiRequest('/water', {
        method: 'PUT',
        body: { date, deltaMl },
      });
      setData((prev) => (prev ? { ...prev, water: updated } : prev));
      showToast(deltaMl > 0 ? `Added ${deltaMl} ml water!` : 'Water intake updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update water intake.', 'error');
    } finally {
      setWaterBusy(false);
    }
  }

  async function handleNextSlotAction(status) {
    if (!nextSlot) return;
    setSlotBusy(true);
    try {
      const res = await apiRequest(`/routines/${nextSlot.id}`, {
        method: 'PUT',
        body: { status, logToMeals: status === 'completed' },
      });
      if (status === 'skipped' && res.skipAnalysis?.warningTriggered) {
        showToast(`Warning: ${res.skipAnalysis.maxStreak} consecutive meals skipped!`, 'warning', 4800);
      } else {
        showToast(`${nextSlot.slot_time} (${nextSlot.food_name}) marked ${status}!`, 'success');
      }
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Could not update meal slot.', 'error');
    } finally {
      setSlotBusy(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading your health dashboard..." />;

  if (error || !data) {
    return (
      <div className="card">
        <div className="alert alert-danger mb-4">
          <AlertTriangle size={18} />
          <span>{error || 'Unable to display dashboard data.'}</span>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={loadDashboard}>
          <RefreshCw size={15} /> Retry
        </button>
      </div>
    );
  }

  const firstName = (data.user.fullName || 'Friend').split(' ')[0];
  const remaining = data.calories.remaining;
  const calExceeded = remaining < 0;
  const ringPct = Math.min(100, Math.max(0, data.calories.percentage));
  const ringColor = calExceeded ? '#fb7185' : '#6ee7b7';

  // Estimated daily macro targets from user's calorie goal (25% P / 50% C / 25% F)
  const proteinTarget = Math.max(40, Math.round((data.calories.goal * 0.25) / 4));
  const carbsTarget = Math.max(100, Math.round((data.calories.goal * 0.5) / 4));
  const fatTarget = Math.max(30, Math.round((data.calories.goal * 0.25) / 9));

  return (
    <div className="flex flex-col gap-5">
      {/* Welcome Banner with Circular Calorie Ring */}
      <div className="hero-banner flex items-center justify-between wrap gap-5">
        <div style={{ position: 'relative', zIndex: 1, flex: 1, minWidth: 240 }}>
          <div style={{ fontSize: '0.8rem', opacity: 0.88, fontWeight: 600 }}>
            {new Date(`${data.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
          <h2 style={{ fontSize: 'clamp(1.45rem, 2.5vw, 1.95rem)', fontWeight: 800, marginTop: 4 }}>
            Good day, {firstName}!
          </h2>
          <p style={{ maxWidth: 590, marginTop: 6, opacity: 0.92, fontSize: '0.92rem' }}>
            {data.healthSummary}
          </p>
          <div className="flex items-center gap-2 wrap mt-4">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input"
              aria-label="Select dashboard date"
              style={{ width: 'auto', background: 'rgba(255,255,255,0.95)', border: 'none', padding: '8px 12px', fontSize: '0.86rem' }}
            />
            <Link to="/meal-planner" className="btn btn-sm" style={{ background: '#fff', color: 'var(--emerald-800)', padding: '9px 16px' }}>
              <Plus size={16} /> Log Meal
            </Link>
            <Link to="/routine" className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', border: '1px solid rgba(255,255,255,0.32)', padding: '9px 14px' }}>
              <CalendarClock size={15} /> Routine
            </Link>
          </div>
        </div>

        {/* Visual Calorie Ring */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '14px 18px',
            borderRadius: 20,
            background: 'rgba(255,255,255,0.12)',
            border: '1px solid rgba(255,255,255,0.2)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <div
            className="progress-ring"
            style={{
              background: `conic-gradient(${ringColor} ${ringPct * 3.6}deg, rgba(255,255,255,0.2) 0deg)`,
            }}
          >
            <div className="progress-ring-inner" style={{ background: '#065f46', boxShadow: 'none' }}>
              <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', lineHeight: 1 }}>
                {Math.min(999, data.calories.percentage)}%
              </span>
              <span style={{ fontSize: '0.62rem', color: '#d1fae5', fontWeight: 600, marginTop: 2 }}>
                of goal
              </span>
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700 }}>
              Daily Budget
            </div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, lineHeight: 1.2 }}>
              {Math.round(data.calories.consumed)} / {data.calories.goal}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#d1fae5' }}>
              {calExceeded ? `Over by ${Math.round(Math.abs(remaining))} kcal` : `${Math.round(remaining)} kcal left`}
            </div>
          </div>
        </div>
      </div>

      {/* Skipped-Meal Alert (Original C++ 3-Null Rule) */}
      {data.routine.skipAnalysis.warningTriggered && (
        <div className="alert alert-warning" role="alert">
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong>Skipped-Meal Alert ({data.routine.skipAnalysis.maxStreak} consecutive missed slots)</strong>
            <div className="mt-1">
              Try one of these foods soon:
            </div>
            <div className="flex wrap gap-2 mt-2">
              {data.routine.recoveryFoods.map((f) => (
                <span key={f.id} className="badge badge-amber">
                  {f.name} ({f.calories} cal)
                </span>
              ))}
            </div>
          </div>
          <Link to="/routine" className="btn btn-sm btn-outline">Open Routine</Link>
        </div>
      )}

      {/* Next Planned Meal Quick-Action Strip */}
      {nextSlot && (
        <div
          className="card flex items-center justify-between wrap gap-3"
          style={{
            padding: '15px 20px',
            background: 'linear-gradient(90deg, #ffffff 0%, #ecfdf5 100%)',
            borderColor: 'var(--emerald-200)',
          }}
        >
          <div className="flex items-center gap-3">
            <div className="stat-icon emerald">
              <Clock size={19} />
            </div>
            <div>
              <div className="text-xs font-bold text-emerald" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Next Scheduled Meal · {nextSlot.slot_time}
              </div>
              <div style={{ fontSize: '0.98rem', fontWeight: 700 }}>
                {nextSlot.food_name || 'Planned Meal'}{' '}
                <span className="text-muted font-semibold text-sm">
                  · {nextSlot.calories ?? 0} kcal · {nextSlot.meal_type}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={slotBusy}
              onClick={() => handleNextSlotAction('completed')}
            >
              <Check size={15} /> Mark Done
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={slotBusy}
              onClick={() => handleNextSlotAction('skipped')}
            >
              <SkipForward size={14} /> Skip
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-4">
        <StatCard
          label="Calories Consumed"
          value={`${Math.round(data.calories.consumed)} kcal`}
          icon={Flame}
          tone={calExceeded ? 'rose' : 'emerald'}
          progress={data.calories.percentage}
          footer={<span>Goal: <strong>{data.calories.goal} kcal</strong></span>}
        />
        <StatCard
          label={calExceeded ? 'Exceeded Limit By' : 'Remaining Target'}
          value={`${Math.round(Math.abs(remaining))} kcal`}
          icon={Target}
          tone={calExceeded ? 'rose' : 'amber'}
          footer={calExceeded ? <span className="text-rose font-semibold">Over daily calorie budget</span> : <span>Left for today&apos;s meals</span>}
        />
        <StatCard
          label="BMI Overview"
          value={data.user.bmi}
          icon={HeartPulse}
          tone={data.user.bmiCategory === 'Normal Weight' ? 'emerald' : 'amber'}
          footer={
            <>
              <span className={`badge ${data.user.bmiCategory === 'Normal Weight' ? 'badge-emerald' : 'badge-amber'}`}>
                {data.user.bmiCategory}
              </span>
              <span className="text-xs text-muted">BMR: {Math.round(data.user.bmr)}</span>
            </>
          }
        />
        <StatCard
          label="Daily Meal Progress"
          value={`${data.routine.completedSlots}/${data.routine.totalSlots}`}
          icon={CheckCircle2}
          tone="emerald"
          progress={data.routine.progressPct}
          footer={<span>{data.routine.progressPct}% done · {data.routine.skippedSlots} skipped</span>}
        />
      </div>

      {/* Main Analytics Row */}
      <div className="grid grid-dashboard-main">
        {/* 7-Day Calorie Trend */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">7-Day Calorie Trend</h3>
              <p className="card-subtitle">Daily intake compared with your target goal</p>
            </div>
            <Link to="/calorie-tracker" className="btn btn-secondary btn-sm">Full Tracker</Link>
          </div>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <AreaChart data={data.weeklyTrend} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3f3ea" />
                <XAxis dataKey="label" tick={{ fill: '#647e73', fontSize: 12 }} />
                <YAxis tick={{ fill: '#647e73', fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #d5ece0', boxShadow: '0 8px 20px rgba(6,78,59,0.08)' }} />
                <Area type="monotone" dataKey="goal" name="Goal (kcal)" stroke="#94a3b8" strokeDasharray="5 5" fill="none" strokeWidth={2} />
                <Area type="monotone" dataKey="consumed" name="Consumed (kcal)" stroke="#059669" fill="url(#emeraldGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Water Intake Tracker + Macro Bars */}
        <div className="flex flex-col gap-4">
          <div className="card">
            <div className="card-header" style={{ marginBottom: 10 }}>
              <div>
                <h3 className="card-title flex items-center gap-2">
                  <Droplets size={18} color="#0284c7" /> Water Intake Tracker
                </h3>
                <p className="card-subtitle">Tap to log hydration quickly</p>
              </div>
              <span className="badge badge-water">{data.water.percentage}%</span>
            </div>
            <div className="flex items-center justify-between mb-2">
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0369a1' }}>
                {data.water.amountMl} <span className="text-sm text-muted font-semibold">/ {data.water.goalMl} ml</span>
              </div>
              <div className="text-xs text-muted">{data.water.glassesCount} glasses</div>
            </div>
            <div className="progress-track mb-4" style={{ height: 11 }}>
              <div className="progress-fill water" style={{ width: `${data.water.percentage}%` }} />
            </div>
            <div className="flex gap-2 wrap">
              <button type="button" className="btn btn-sm btn-outline" disabled={waterBusy || data.water.amountMl <= 0} onClick={() => adjustWater(-250)}>
                <Minus size={14} /> 250 ml
              </button>
              <button type="button" className="btn btn-sm" style={{ background: '#0284c7', color: '#fff' }} disabled={waterBusy} onClick={() => adjustWater(250)}>
                <Plus size={14} /> 1 Glass
              </button>
              <button type="button" className="btn btn-sm btn-secondary" disabled={waterBusy} onClick={() => adjustWater(500)}>
                <Plus size={14} /> 500 ml
              </button>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="card-title flex items-center gap-2">
                <Activity size={18} color="#059669" /> Today&apos;s Macros
              </h3>
              <Link to="/calculator" className="text-xs text-emerald font-semibold">TDEE: {Math.round(data.user.tdee)}</Link>
            </div>
            <div className="flex flex-col gap-3">
              {[
                { label: 'Protein', val: Math.round(data.calories.macros.protein_g), target: proteinTarget, cls: '' },
                { label: 'Carbs', val: Math.round(data.calories.macros.carbs_g), target: carbsTarget, cls: 'water' },
                { label: 'Fat', val: Math.round(data.calories.macros.fat_g), target: fatTarget, cls: 'amber' },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-secondary">{m.label}</span>
                    <span className="text-muted"><strong>{m.val}g</strong> / {m.target}g</span>
                  </div>
                  <div className="progress-track" style={{ height: 7 }}>
                    <div className={`progress-fill ${m.cls}`} style={{ width: `${Math.min(100, (m.val / m.target) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Today&apos;s Meal Breakdown</h3>
              <p className="card-subtitle">Calories across Breakfast, Lunch, Snacks &amp; Dinner</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 225 }}>
            <ResponsiveContainer>
              <BarChart data={data.mealBreakdown} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3f3ea" />
                <XAxis dataKey="mealType" tick={{ fill: '#647e73', fontSize: 12 }} />
                <YAxis tick={{ fill: '#647e73', fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #d5ece0' }} />
                <Bar dataKey="calories" name="Calories" fill="#059669" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card flex flex-col gap-4">
          <div>
            <h3 className="card-title mb-3">Quick Actions</h3>
            <div className="grid grid-2" style={{ gap: 10 }}>
              <Link to="/meal-planner" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                <UtensilsCrossed size={16} /> Add Meal Entry
              </Link>
              <Link to="/calculator" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                <Calculator size={16} /> BMI / BMR Check
              </Link>
              <Link to="/routine" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                <CalendarClock size={16} /> Track Routine
              </Link>
              <Link to="/reports" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                <BarChart3 size={16} /> Download Report
              </Link>
            </div>
          </div>

          <div className="divider" style={{ margin: '2px 0' }} />

          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 style={{ fontSize: '0.92rem', fontWeight: 700 }}>Recent Meals ({data.date})</h4>
              <Link to="/meal-planner" className="text-xs text-emerald font-semibold">Manage →</Link>
            </div>
            {data.recentMeals.length === 0 ? (
              <div className="empty-state" style={{ padding: 18 }}>
                <span className="text-sm">No meals logged for this date yet.</span>
                <Link to="/meal-planner" className="btn btn-primary btn-sm">
                  <Plus size={14} /> Log Your First Meal
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {data.recentMeals.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between"
                    style={{ padding: '9px 12px', borderRadius: 11, background: 'var(--bg-page)', fontSize: '0.85rem' }}
                  >
                    <div>
                      <strong>{m.food_name_snapshot}</strong>{' '}
                      <span className="text-muted">× {Number(m.quantity)} · {m.meal_type}</span>
                    </div>
                    <span className="badge badge-emerald">{Math.round(m.total_calories)} cal</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
