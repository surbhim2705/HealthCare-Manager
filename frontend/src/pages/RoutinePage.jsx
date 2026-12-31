import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  XCircle,
  Clock,
  Bell,
  BellOff,
  AlertTriangle,
  RotateCcw,
  Save,
  Coffee,
  Sun,
  Cookie,
  Moon,
} from 'lucide-react';
import { apiRequest, getTodayISO } from '../api/client';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';

const PERIODS = [
  { type: 'Breakfast', icon: Coffee },
  { type: 'Lunch', icon: Sun },
  { type: 'Evening Snacks', icon: Cookie },
  { type: 'Dinner', icon: Moon },
];

export default function RoutinePage() {
  const [date, setDate] = useState(getTodayISO());
  const [data, setData] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [thresholdInput, setThresholdInput] = useState(3);
  const [busyId, setBusyId] = useState(null);
  const [resetOpen, setResetOpen] = useState(false);

  const { showToast } = useToast();

  const loadRoutine = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`/routines?date=${date}`);
      setData(res);
      setThresholdInput(res.settings?.skipAlertThreshold || 3);
    } catch (err) {
      showToast(err.message || 'Could not load daily routine.', 'error');
    } finally {
      setLoading(false);
    }
  }, [date, showToast]);

  useEffect(() => {
    loadRoutine();
  }, [loadRoutine]);

  async function updateSlot(slot, payload) {
    setBusyId(slot.id);
    try {
      const res = await apiRequest(`/routines/${slot.id}`, {
        method: 'PUT',
        body: payload,
      });
      setData((prev) => ({
        ...prev,
        slots: res.slots,
        skipAnalysis: res.skipAnalysis,
        recoveryFoods: res.recoveryFoods,
        progressPct: Math.round((res.skipAnalysis.totalCompleted / Math.max(1, res.slots.length)) * 100),
      }));
      if (payload.status === 'skipped' && res.skipAnalysis.warningTriggered) {
        showToast(`Alert: ${res.skipAnalysis.maxStreak} consecutive meals skipped! Check suggested recovery foods.`, 'warning', 5200);
      } else {
        showToast(res.message || 'Routine updated.', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Could not update slot.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function saveThreshold() {
    const val = Math.max(1, Math.min(10, Number(thresholdInput) || 3));
    try {
      await apiRequest('/routines/settings/rule', {
        method: 'PUT',
        body: { skipAlertThreshold: val },
      });
      showToast(`Skipped-meal warning rule updated to ${val} consecutive meals.`, 'success');
      await loadRoutine();
    } catch (err) {
      showToast(err.message || 'Could not update rule.', 'error');
    }
  }

  async function handleReset() {
    try {
      await apiRequest('/routines/reset-date', { method: 'POST', body: { date } });
      showToast('Routine reset to default schedule.', 'success');
      setResetOpen(false);
      await loadRoutine();
    } catch (err) {
      showToast(err.message || 'Reset failed.', 'error');
    }
  }

  if (loading || !data) return <LoadingSpinner label="Loading daily routine schedule..." />;

  const { slots, skipAnalysis, recoveryFoods, progressPct } = data;
  const visibleSlots = slots.filter((s) => statusFilter === 'all' || s.status === statusFilter);
  const streakPct = Math.min(100, (skipAnalysis.maxStreak / Math.max(1, skipAnalysis.threshold)) * 100);

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Progress */}
      <div className="card">
        <div className="flex items-center justify-between wrap gap-3 mb-4">
          <div>
            <h2 className="card-title flex items-center gap-2">
              <CalendarClock size={19} color="#059669" /> Daily Routine
            </h2>
            <p className="card-subtitle">Track your meal schedule (8 AM – 8 PM)</p>
          </div>
          <div className="flex items-center gap-2 wrap">
            <input type="date" className="input" style={{ width: 'auto' }} value={date} onChange={(e) => setDate(e.target.value)} />
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setResetOpen(true)}>
              <RotateCcw size={14} /> Reset Day
            </button>
          </div>
        </div>

        <div className="grid grid-4 mb-4" style={{ gap: 12 }}>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg-mint-soft)', border: '1px solid var(--emerald-200)' }}>
            <div className="text-xs font-semibold text-emerald">Completion</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--emerald-900)' }}>{progressPct}%</div>
            <div className="progress-track mt-2" style={{ height: 6 }}>
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg-page)', border: '1px solid var(--border)' }}>
            <div className="text-xs font-semibold text-muted">Completed</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--emerald-700)' }}>{skipAnalysis.totalCompleted}</div>
            <div className="text-xs text-muted mt-1">of {slots.length} slots</div>
          </div>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg-page)', border: '1px solid var(--border)' }}>
            <div className="text-xs font-semibold text-muted">Pending</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>{skipAnalysis.totalPending}</div>
            <div className="text-xs text-muted mt-1">remaining today</div>
          </div>
          <div style={{ padding: 14, borderRadius: 14, background: skipAnalysis.warningTriggered ? 'var(--rose-50)' : 'var(--bg-page)', border: `1px solid ${skipAnalysis.warningTriggered ? 'var(--rose-200)' : 'var(--border)'}` }}>
            <div className={`text-xs font-semibold ${skipAnalysis.warningTriggered ? 'text-rose' : 'text-muted'}`}>
              Skip Streak Meter
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: skipAnalysis.warningTriggered ? 'var(--rose-600)' : 'var(--text-primary)' }}>
              {skipAnalysis.maxStreak} / {skipAnalysis.threshold}
            </div>
            <div className="progress-track mt-2" style={{ height: 6 }}>
              <div className={`progress-fill ${skipAnalysis.warningTriggered ? 'rose' : 'amber'}`} style={{ width: `${streakPct}%` }} />
            </div>
          </div>
        </div>

        {/* Filter Chips + Configurable Rule */}
        <div className="flex items-center justify-between wrap gap-3">
          <div className="chip-group">
            {[
              { id: 'all', label: `All (${slots.length})` },
              { id: 'pending', label: `Pending (${skipAnalysis.totalPending})` },
              { id: 'completed', label: `Completed (${skipAnalysis.totalCompleted})` },
              { id: 'skipped', label: `Skipped (${skipAnalysis.totalSkipped})` },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                className={`chip ${statusFilter === chip.id ? 'active' : ''}`}
                onClick={() => setStatusFilter(chip.id)}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted">Warn after</span>
            <input
              type="number"
              min={1}
              max={10}
              className="input"
              style={{ width: 64, padding: '6px 9px' }}
              value={thresholdInput}
              onChange={(e) => setThresholdInput(e.target.value)}
              aria-label="Skipped meal alert threshold"
            />
            <span className="text-muted">skips</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={saveThreshold}>
              <Save size={14} /> Save Rule
            </button>
          </div>
        </div>
      </div>

      {/* Recovery Warning Banner */}
      {skipAnalysis.warningTriggered && (
        <div className="alert alert-warning" role="alert">
          <AlertTriangle size={22} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong style={{ fontSize: '0.96rem' }}>
              You&apos;ve skipped {skipAnalysis.maxStreak} consecutive meals!
            </strong>
            <p className="mt-1">
              Try one of these foods soon to restore your energy:
            </p>
            <div className="flex wrap gap-2 mt-3">
              {recoveryFoods.map((f) => (
                <span key={f.id} className="badge badge-amber" style={{ padding: '6px 12px' }}>
                  {f.name} · {f.calories} cal
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Grouped Visual Timeline */}
      {visibleSlots.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <span>No {statusFilter} meal slots for {date}.</span>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatusFilter('all')}>
              Show All Slots
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {PERIODS.map(({ type, icon: Icon }) => {
            const periodSlots = visibleSlots.filter((s) => s.meal_type === type);
            if (periodSlots.length === 0) return null;
            const periodDone = periodSlots.filter((s) => s.status === 'completed').length;
            return (
              <div key={type} className="card">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="stat-icon emerald" style={{ width: 34, height: 34 }}>
                      <Icon size={17} />
                    </div>
                    <h3 style={{ fontSize: '1.02rem', fontWeight: 700 }}>{type}</h3>
                  </div>
                  <span className="badge badge-emerald">{periodDone}/{periodSlots.length} done</span>
                </div>

                <div className="flex flex-col gap-2">
                  {periodSlots.map((slot) => (
                    <div key={slot.id} className={`routine-slot ${slot.status}`}>
                      <div className="font-bold text-sm" style={{ color: 'var(--emerald-900)' }}>
                        {slot.slot_time}
                      </div>
                      <div className={`timeline-dot ${slot.status}`} />
                      <div style={{ minWidth: 0 }}>
                        <div className="flex items-center gap-2 wrap">
                          <strong style={{ fontSize: '0.94rem' }}>{slot.food_name || 'Planned Meal'}</strong>
                          <span className="badge badge-emerald" style={{ padding: '2px 8px' }}>{slot.calories ?? 0} cal</span>
                          {slot.status === 'completed' && (
                            <span className="badge badge-emerald" style={{ padding: '2px 8px' }}><CheckCircle2 size={11} /> Done</span>
                          )}
                          {slot.status === 'skipped' && (
                            <span className="badge badge-rose" style={{ padding: '2px 8px' }}><XCircle size={11} /> Skipped</span>
                          )}
                          {slot.status === 'pending' && (
                            <span className="badge badge-amber" style={{ padding: '2px 8px' }}><Clock size={11} /> Pending</span>
                          )}
                        </div>
                        {slot.serving_size && (
                          <div className="text-xs text-muted mt-1">{slot.serving_size}</div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 routine-slot-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          disabled={busyId === slot.id}
                          onClick={() => updateSlot(slot, { reminderEnabled: !slot.reminder_enabled })}
                          title={slot.reminder_enabled ? 'Reminder ON (click to mute)' : 'Reminder OFF (click to enable)'}
                          aria-label="Toggle reminder"
                        >
                          {slot.reminder_enabled ? <Bell size={16} color="#059669" /> : <BellOff size={16} color="#94a3b8" />}
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${slot.status === 'completed' ? 'btn-primary' : 'btn-secondary'}`}
                          disabled={busyId === slot.id}
                          onClick={() => updateSlot(slot, { status: 'completed', logToMeals: true })}
                        >
                          Done
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          disabled={busyId === slot.id}
                          onClick={() => updateSlot(slot, { status: 'skipped' })}
                        >
                          Skip
                        </button>
                        {slot.status !== 'pending' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            disabled={busyId === slot.id}
                            onClick={() => updateSlot(slot, { status: 'pending' })}
                          >
                            Undo
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={resetOpen}
        title="Reset Daily Routine"
        message={`Reset all 14 schedule slots for ${date} back to Pending? Your logged meal entries will remain untouched.`}
        confirmLabel="Reset Day"
        danger={false}
        onConfirm={handleReset}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
