import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, Printer, Save } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { apiRequest, downloadFile, getTodayISO } from '../api/client';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ReportsPage() {
  const [period, setPeriod] = useState('weekly');
  const [date, setDate] = useState(getTodayISO());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const { showToast } = useToast();

  const loadReport = useCallback(async (saveSnapshot = false) => {
    setLoading(true);
    try {
      const qs = `period=${period}&date=${date}${saveSnapshot ? '&save=true' : ''}`;
      const res = await apiRequest(`/reports/summary?${qs}`);
      setReport(res);
      if (saveSnapshot) showToast('Report snapshot saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not load health report.', 'error');
    } finally {
      setLoading(false);
    }
  }, [period, date, showToast]);

  useEffect(() => {
    loadReport(false);
  }, [loadReport]);

  async function handleExport(format) {
    setExporting(true);
    try {
      await downloadFile(
        `/reports/export?period=${period}&format=${format}&date=${date}`,
        `healthcare-report-${period}.${format}`
      );
      showToast(`Downloaded ${format.toUpperCase()} report.`, 'success');
    } catch (err) {
      showToast(err.message || 'Export failed.', 'error');
    } finally {
      setExporting(false);
    }
  }

  if (loading || !report) return <LoadingSpinner label="Generating analytics report..." />;

  const bmiChartData = report.bmiHistory.map((b) => ({
    date: new Date(b.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    bmi: Number(b.bmi),
    weight: Number(b.weight_kg),
  }));

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="card no-print">
        <div className="flex items-center justify-between wrap gap-3">
          <div>
            <h2 className="card-title flex items-center gap-2">
              <BarChart3 size={19} color="#059669" /> Health Reports &amp; Analytics
            </h2>
            <p className="card-subtitle">
              Period: <strong>{report.startDate}</strong> to <strong>{report.endDate}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2 wrap">
            <div className="flex gap-1" style={{ background: 'var(--bg-page)', padding: 4, borderRadius: 12, border: '1px solid var(--border)' }}>
              {['daily', 'weekly', 'monthly'].map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setPeriod(p)}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>
            <input type="date" className="input" style={{ width: 'auto' }} value={date} onChange={(e) => setDate(e.target.value)} />
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadReport(true)}>
              <Save size={14} /> Save Snapshot
            </button>
            <button type="button" className="btn btn-outline btn-sm" disabled={exporting} onClick={() => handleExport('csv')}>
              <Download size={14} /> CSV
            </button>
            <button type="button" className="btn btn-outline btn-sm" disabled={exporting} onClick={() => handleExport('json')}>
              <Download size={14} /> JSON
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print
            </button>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-4">
        <div className="card">
          <div className="text-xs text-muted font-semibold">Total Calories</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 4 }}>{Math.round(report.stats.totalCalories)} kcal</div>
          <div className="text-xs text-muted mt-1">{report.stats.activeDays} active / {report.stats.totalDays} days</div>
        </div>
        <div className="card">
          <div className="text-xs text-muted font-semibold">Avg Daily Intake</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 4, color: 'var(--emerald-700)' }}>{Math.round(report.stats.avgCalories)} kcal</div>
          <div className="text-xs text-muted mt-1">Across active days</div>
        </div>
        <div className="card">
          <div className="text-xs text-muted font-semibold">Average BMI</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 4 }}>{report.stats.avgBmi ?? '—'}</div>
          <div className="text-xs text-muted mt-1">{bmiChartData.length} history logs</div>
        </div>
        <div className="card">
          <div className="text-xs text-muted font-semibold">Meals Completed / Skipped</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 4 }}>
            <span className="text-emerald">{report.stats.totalMealsCompleted}</span>
            <span className="text-muted"> / </span>
            <span className="text-rose">{report.stats.totalMealsSkipped}</span>
          </div>
          <div className="text-xs text-muted mt-1">During selected period</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-2">
        <div className="card">
          <h3 className="card-title mb-1">Calorie Intake Trend ({period})</h3>
          <p className="card-subtitle mb-3">Consumed calories vs daily target</p>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={report.dailySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3f3ea" />
                <XAxis dataKey="label" tick={{ fill: '#6b857a', fontSize: 11 }} />
                <YAxis tick={{ fill: '#6b857a', fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="caloriesConsumed" name="Consumed" fill="#059669" radius={[6, 6, 0, 0]} />
                <Bar dataKey="calorieGoal" name="Goal" fill="#a7f3d0" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title mb-1">BMI &amp; Weight History</h3>
          <p className="card-subtitle mb-3">Progress across saved calculator entries</p>
          {bmiChartData.length === 0 ? (
            <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="text-muted text-sm">
              Use the BMI &amp; BMR Calculator to populate trend history.
            </div>
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <LineChart data={bmiChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e3f3ea" />
                  <XAxis dataKey="date" tick={{ fill: '#6b857a', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#6b857a', fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="bmi" name="BMI" stroke="#059669" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="weight" name="Weight (kg)" stroke="#0ea5e9" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Meal Consumption History */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Meal Consumption History</h3>
            <p className="card-subtitle">Up to 100 latest entries inside {report.startDate} – {report.endDate}</p>
          </div>
          <span className="badge badge-neutral">{report.mealHistory.length} entries</span>
        </div>
        {report.mealHistory.length === 0 ? (
          <p className="text-sm text-muted">No meal records found for this period.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Meal</th>
                  <th>Food Item</th>
                  <th>Qty</th>
                  <th>Calories</th>
                  <th>Macros (P/C/F)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {report.mealHistory.map((m) => (
                  <tr key={m.id}>
                    <td>{String(m.meal_date).slice(0, 10)}</td>
                    <td>{m.meal_type}</td>
                    <td><strong>{m.food_name_snapshot}</strong></td>
                    <td>{Number(m.quantity)}</td>
                    <td className="font-semibold text-emerald">{Math.round(m.total_calories)} cal</td>
                    <td className="text-xs text-muted">{Math.round(m.protein_g)}g / {Math.round(m.carbs_g)}g / {Math.round(m.fat_g)}g</td>
                    <td>
                      <span className={`badge ${m.status === 'completed' ? 'badge-emerald' : m.status === 'skipped' ? 'badge-rose' : 'badge-amber'}`}>
                        {m.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
