import React, { useCallback, useEffect, useState } from 'react';
import { Calculator, Trash2, CheckCircle2, Activity, Droplets, Info } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';

const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'Sedentary (little or no exercise)' },
  { value: 'light', label: 'Lightly Active (1–3 days/week)' },
  { value: 'moderate', label: 'Moderately Active (3–5 days/week)' },
  { value: 'active', label: 'Very Active (6–7 days/week)' },
  { value: 'very_active', label: 'Extra Active (intense training)' },
];

export default function CalculatorPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    age: user?.profile?.age || 22,
    weightKg: user?.profile?.weightKg || 65,
    heightCm: user?.profile?.heightCm || 170,
    gender: user?.profile?.gender || 'F',
    activityLevel: user?.profile?.activityLevel || 'moderate',
    goalType: user?.profile?.goalType || 'maintain',
    saveToProfile: true,
  });

  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const data = await apiRequest('/calculator/history?limit=25');
      setHistory(data.history || []);
    } catch (err) {
      showToast(err.message || 'Could not load calculation history.', 'error');
    } finally {
      setLoadingHistory(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  async function handleCalculate(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiRequest('/calculator/calculate', {
        method: 'POST',
        body: {
          age: Number(form.age),
          weightKg: Number(form.weightKg),
          heightCm: Number(form.heightCm),
          gender: form.gender,
          activityLevel: form.activityLevel,
          goalType: form.goalType,
          saveToProfile: form.saveToProfile,
        },
      });
      setResult(data.result);
      showToast('BMI & BMR calculated and saved to history!', 'success');
      if (form.saveToProfile) {
        await refreshUser();
      }
      await loadHistory();
    } catch (err) {
      showToast(err.message || 'Calculation failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/calculator/history/${deleteTarget.id}`, { method: 'DELETE' });
      showToast('History record deleted.', 'success');
      setDeleteTarget(null);
      await loadHistory();
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    }
  }

  // Visual BMI gauge marker position (maps BMI 14–40 to 0%–100%)
  const bmiPos = result ? Math.min(100, Math.max(0, ((result.bmi - 14) / 26) * 100)) : 0;
  const previousEntry = history.length > 1 ? history[1] : null;
  const bmiDelta = result && previousEntry ? Math.round((result.bmi - Number(previousEntry.bmi)) * 100) / 100 : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        {/* Input Form */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title flex items-center gap-2">
                <Calculator size={19} color="#059669" /> BMI &amp; BMR Calculator
              </h2>
              <p className="card-subtitle">Enter your details to calculate</p>
            </div>
          </div>

          <form onSubmit={handleCalculate} className="flex flex-col gap-4">
            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="calc-age">Age (10–100 yrs)</label>
                <input
                  id="calc-age"
                  type="number"
                  min={10}
                  max={100}
                  className="input"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="calc-gender">Gender</label>
                <select
                  id="calc-gender"
                  className="select"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option value="M">Male (M)</option>
                  <option value="F">Female (F)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="calc-height">Height (cm)</label>
                <input
                  id="calc-height"
                  type="number"
                  step="0.1"
                  min={50}
                  max={250}
                  className="input"
                  value={form.heightCm}
                  onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="calc-weight">Weight (kg)</label>
                <input
                  id="calc-weight"
                  type="number"
                  step="0.1"
                  min={20}
                  max={250}
                  className="input"
                  value={form.weightKg}
                  onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="calc-activity">Activity Level</label>
                <select
                  id="calc-activity"
                  className="select"
                  value={form.activityLevel}
                  onChange={(e) => setForm({ ...form, activityLevel: e.target.value })}
                >
                  {ACTIVITY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="calc-goal">Target Goal</label>
                <select
                  id="calc-goal"
                  className="select"
                  value={form.goalType}
                  onChange={(e) => setForm({ ...form, goalType: e.target.value })}
                >
                  <option value="lose">Weight Loss (−400 kcal)</option>
                  <option value="maintain">Maintain Weight</option>
                  <option value="gain">Healthy Gain (+350 kcal)</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-secondary" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.saveToProfile}
                onChange={(e) => setForm({ ...form, saveToProfile: e.target.checked })}
                style={{ width: 16, height: 16, accentColor: '#059669' }}
              />
              Update my profile &amp; daily calorie/water targets with these results
            </label>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <LoadingSpinner inline /> : <><Calculator size={17} /> Calculate &amp; Save</>}
            </button>
          </form>
        </div>

        {/* Results Panel */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Personalized Results</h3>
              <p className="card-subtitle">Calculated metrics and wellness interpretation</p>
            </div>
          </div>

          {!result ? (
            <div className="alert alert-info">
              <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Enter your height, weight, age, and gender on the left and click <strong>Calculate &amp; Save</strong> to see your BMI category, BMR, TDEE, and daily calorie recommendation.
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-4 fade-up">
              <div className="grid grid-2">
                <div style={{ padding: 16, borderRadius: 16, background: 'var(--bg-mint-soft)', border: '1px solid var(--emerald-200)' }}>
                  <div className="text-xs font-semibold text-emerald">Body Mass Index (BMI)</div>
                  <div style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--emerald-900)', lineHeight: 1.15, marginTop: 4 }}>
                    {result.bmi}
                  </div>
                  <span className={`badge mt-2 ${result.bmiCategory === 'Normal Weight' ? 'badge-emerald' : 'badge-amber'}`}>
                    {result.bmiCategory}
                  </span>
                </div>
                <div style={{ padding: 16, borderRadius: 16, background: 'var(--bg-page)', border: '1px solid var(--border)' }}>
                  <div className="text-xs font-semibold text-muted">Basal Metabolic Rate (BMR)</div>
                  <div style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.15, marginTop: 4 }}>
                    {Math.round(result.bmr)}
                  </div>
                  <div className="text-xs text-muted mt-2">kcal/day at rest</div>
                </div>
              </div>

              {/* BMI Spectrum Bar */}
              <div>
                <div className="flex justify-between text-xs text-muted mb-1">
                  <span>Underweight (&lt;18.5)</span>
                  <span>Normal (18.5–24.9)</span>
                  <span>Overweight (25–29.9)</span>
                  <span>Obese (30+)</span>
                </div>
                <div style={{ position: 'relative', height: 12, borderRadius: 999, background: 'linear-gradient(90deg, #f59e0b 0%, #10b981 26%, #10b981 48%, #f97316 68%, #e11d48 100%)' }}>
                  <div
                    style={{
                      position: 'absolute',
                      top: -4,
                      left: `${bmiPos}%`,
                      transform: 'translateX(-50%)',
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: '#fff',
                      border: '3px solid #064e3b',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-3" style={{ gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg-page)', border: '1px solid var(--border)' }}>
                  <div className="text-xs text-muted flex items-center gap-1"><Activity size={13} /> TDEE</div>
                  <div className="font-bold mt-1">{result.tdee} kcal</div>
                </div>
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg-page)', border: '1px solid var(--border)' }}>
                  <div className="text-xs text-muted flex items-center gap-1"><CheckCircle2 size={13} /> Target</div>
                  <div className="font-bold mt-1 text-emerald">{result.recommendedCalories} kcal</div>
                </div>
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg-page)', border: '1px solid var(--border)' }}>
                  <div className="text-xs text-muted flex items-center gap-1"><Droplets size={13} /> Water</div>
                  <div className="font-bold mt-1" style={{ color: '#0284c7' }}>{result.recommendedWaterMl} ml</div>
                </div>
              </div>

              <div className="alert alert-success">
                <div>
                  <strong>{result.explanation.summary}</strong>
                  {bmiDelta !== null && (
                    <span className="badge badge-emerald" style={{ marginLeft: 8 }}>
                      {bmiDelta === 0 ? 'Unchanged' : `${bmiDelta > 0 ? '+' : ''}${bmiDelta} vs previous`}
                    </span>
                  )}
                  <div className="mt-1">{result.explanation.guidance}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* History Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Calculation History</h3>
            <p className="card-subtitle">Your saved entries</p>
          </div>
          <span className="badge badge-neutral">{history.length} records</span>
        </div>

        {loadingHistory ? (
          <LoadingSpinner label="Loading history..." />
        ) : history.length === 0 ? (
          <p className="text-sm text-muted">No saved calculations yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Age / Gender</th>
                  <th>Height</th>
                  <th>Weight</th>
                  <th>BMI</th>
                  <th>Category</th>
                  <th>BMR</th>
                  <th>TDEE</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td>{new Date(h.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                    <td>{h.age} yrs · {h.gender}</td>
                    <td>{h.height_cm} cm</td>
                    <td>{h.weight_kg} kg</td>
                    <td><strong>{h.bmi}</strong></td>
                    <td>
                      <span className={`badge ${h.bmi_category === 'Normal Weight' ? 'badge-emerald' : 'badge-amber'}`}>
                        {h.bmi_category}
                      </span>
                    </td>
                    <td>{Math.round(h.bmr)} kcal</td>
                    <td>{Math.round(h.tdee)} kcal</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => setDeleteTarget(h)}
                        aria-label="Delete history entry"
                      >
                        <Trash2 size={16} color="#e11d48" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete History Record"
        message="Are you sure you want to remove this saved BMI/BMR calculation from your history?"
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
