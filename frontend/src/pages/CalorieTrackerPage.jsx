import React, { useCallback, useEffect, useState } from 'react';
import { Flame, Target, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { apiRequest, getTodayISO } from '../api/client';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';

const PIE_COLORS = ['#059669', '#10b981', '#f59e0b', '#0d9488'];

export default function CalorieTrackerPage() {
  const [date, setDate] = useState(getTodayISO());
  const [range, setRange] = useState('weekly');
  const [dashboard, setDashboard] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, repRes] = await Promise.all([
        apiRequest(`/dashboard?date=${date}`),
        apiRequest(`/reports/summary?period=${range}&date=${date}`),
      ]);
      setDashboard(dashRes);
      setReport(repRes);
    } catch (err) {
      showToast(err.message || 'Could not load calorie tracker.', 'error');
    } finally {
      setLoading(false);
    }
  }, [date, range, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading || !dashboard || !report) {
    return <LoadingSpinner label="Loading calorie analytics..." />;
  }

  const cal = dashboard.calories;
  const exceeded = cal.remaining < 0;
  const pieData = dashboard.mealBreakdown.filter((m) => m.calories > 0);

  return (
    <div className="flex flex-col gap-5">
      {/* Controls */}
      <div className="card flex items-center justify-between wrap gap-3">
        <div>
          <h2 className="card-title flex items-center gap-2">
            <Flame size={19} color="#059669" /> Calorie Tracker
          </h2>
          <p className="card-subtitle">Daily totals and trends</p>
        </div>
        <div className="flex items-center gap-2 wrap">
          <div className="flex gap-1" style={{ background: 'var(--bg-page)', padding: 4, borderRadius: 12, border: '1px solid var(--border)' }}>
            {['weekly', 'monthly'].map((r) => (
              <button
                key={r}
                type="button"
                className={`btn btn-sm ${range === r ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setRange(r)}
              >
                {r === 'weekly' ? 'Weekly' : 'Monthly'}
              </button>
            ))}
          </div>
          <input type="date" className="input" style={{ width: 'auto' }} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-3">
        <StatCard label="Daily Calorie Goal" value={`${cal.goal} kcal`} icon={Target} tone="emerald" footer="Personalized target from profile" />
        <StatCard
          label="Calories Consumed"
          value={`${Math.round(cal.consumed)} kcal`}
          icon={Flame}
          tone={exceeded ? 'rose' : 'emerald'}
          progress={cal.percentage}
          footer={`${cal.percentage}% of daily goal`}
        />
        <StatCard
          label={exceeded ? 'Exceeded Limit By' : 'Remaining Calories'}
          value={`${Math.round(Math.abs(cal.remaining))} kcal`}
          icon={TrendingUp}
          tone={exceeded ? 'rose' : 'amber'}
          footer={exceeded ? 'Consider lighter choices for the rest of the day' : 'Available within today’s target'}
        />
      </div>

      {/* Meal-wise Breakdown */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Meal-Wise Calorie Distribution</h3>
              <p className="card-subtitle">Share of today&apos;s calories by meal</p>
            </div>
          </div>
          {pieData.length === 0 ? (
            <div style={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="text-muted text-sm">
              Log meals for {date} to view your meal distribution chart.
            </div>
          ) : (
            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pieData} dataKey="calories" nameKey="mealType" innerRadius={58} outerRadius={92} paddingAngle={4}>
                    {pieData.map((entry, idx) => (
                      <Cell key={entry.mealType} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${Math.round(v)} kcal`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Meal-Wise Calories ({date})</h3>
              <p className="card-subtitle">Side-by-side breakdown</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={dashboard.mealBreakdown} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3f3ea" />
                <XAxis dataKey="mealType" tick={{ fill: '#6b857a', fontSize: 12 }} />
                <YAxis tick={{ fill: '#6b857a', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="calories" name="Calories (kcal)" fill="#10b981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Weekly / Monthly Chart */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">{range === 'weekly' ? '7-Day' : '30-Day'} Calorie Intake vs Goal</h3>
            <p className="card-subtitle">
              Average across active days: <strong>{Math.round(report.stats.avgCalories)} kcal</strong> · Total: <strong>{Math.round(report.stats.totalCalories)} kcal</strong>
            </p>
          </div>
        </div>
        <div style={{ width: '100%', height: 290 }}>
          <ResponsiveContainer>
            <LineChart data={report.dailySeries} margin={{ top: 10, right: 16, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e3f3ea" />
              <XAxis dataKey="label" tick={{ fill: '#6b857a', fontSize: 11 }} />
              <YAxis tick={{ fill: '#6b857a', fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="caloriesConsumed" name="Consumed (kcal)" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="calorieGoal" name="Target Goal (kcal)" stroke="#94a3b8" strokeDasharray="5 5" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
