import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  UtensilsCrossed,
  Plus,
  Trash2,
  Pencil,
  CheckCircle2,
  Clock,
  Coffee,
  Sun,
  Cookie,
  Moon,
  X,
  Search,
} from 'lucide-react';
import { apiRequest, getTodayISO } from '../api/client';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';

const MEAL_META = [
  { type: 'Breakfast', icon: Coffee, timeHint: '8 AM – 10 AM', suggestedShare: 25 },
  { type: 'Lunch', icon: Sun, timeHint: '11 AM – 2 PM', suggestedShare: 35 },
  { type: 'Evening Snacks', icon: Cookie, timeHint: '3 PM – 6 PM', suggestedShare: 15 },
  { type: 'Dinner', icon: Moon, timeHint: '7 PM – 8 PM', suggestedShare: 25 },
];

export default function MealPlannerPage() {
  const [date, setDate] = useState(getTodayISO());
  const [mealData, setMealData] = useState(null);
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState(['All']);
  const [loading, setLoading] = useState(true);

  const [addModal, setAddModal] = useState(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerCategory, setPickerCategory] = useState('All');
  const [addForm, setAddForm] = useState({ foodItemId: '', quantity: 1, notes: '', status: 'completed' });
  const [editItem, setEditItem] = useState(null);
  const [editForm, setEditForm] = useState({ quantity: 1, status: 'completed', notes: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  const loadMeals = useCallback(async () => {
    setLoading(true);
    try {
      const [mealsRes, foodsRes] = await Promise.all([
        apiRequest(`/meals?date=${date}`),
        apiRequest('/foods'),
      ]);
      setMealData(mealsRes);
      setFoods(foodsRes.foods || []);
      setCategories(foodsRes.categories || ['All']);
    } catch (err) {
      showToast(err.message || 'Could not load meal planner.', 'error');
    } finally {
      setLoading(false);
    }
  }, [date, showToast]);

  useEffect(() => {
    loadMeals();
  }, [loadMeals]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setAddModal(null);
        setEditItem(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filteredPickerFoods = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return foods.filter((f) => {
      const matchCat = pickerCategory === 'All' || f.category === pickerCategory;
      const matchQ = !q || f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [foods, pickerSearch, pickerCategory]);

  function openAddModal(mealType) {
    setAddModal(mealType);
    setPickerSearch('');
    setPickerCategory('All');
    setAddForm({
      foodItemId: foods[0]?.id || '',
      quantity: 1,
      notes: '',
      status: 'completed',
    });
  }

  function stepQty(delta, setter, current) {
    const next = Math.max(0.25, Math.min(20, Math.round((Number(current || 1) + delta) * 4) / 4));
    setter(next);
  }

  async function handleAddMeal(e) {
    e.preventDefault();
    if (!addForm.foodItemId) {
      showToast('Please select a food item first.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/meals', {
        method: 'POST',
        body: {
          mealDate: date,
          mealType: addModal,
          foodItemId: Number(addForm.foodItemId),
          quantity: Number(addForm.quantity),
          status: addForm.status,
          notes: addForm.notes.trim() || null,
        },
      });
      showToast(`Added to ${addModal}!`, 'success');
      setAddModal(null);
      await loadMeals();
    } catch (err) {
      showToast(err.message || 'Failed to add meal.', 'error');
    } finally {
      setSaving(false);
    }
  }

  function openEditModal(item) {
    setEditItem(item);
    setEditForm({
      quantity: Number(item.quantity),
      status: item.status,
      notes: item.notes || '',
    });
  }

  async function handleUpdateMeal(e) {
    e.preventDefault();
    if (!editItem) return;
    setSaving(true);
    try {
      await apiRequest(`/meals/${editItem.id}`, {
        method: 'PUT',
        body: {
          quantity: Number(editForm.quantity),
          status: editForm.status,
          notes: editForm.notes.trim() || null,
        },
      });
      showToast('Meal entry updated.', 'success');
      setEditItem(null);
      await loadMeals();
    } catch (err) {
      showToast(err.message || 'Update failed.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/meals/${deleteTarget.id}`, { method: 'DELETE' });
      showToast('Meal removed.', 'success');
      setDeleteTarget(null);
      await loadMeals();
    } catch (err) {
      showToast(err.message || 'Failed to delete meal.', 'error');
    }
  }

  const selectedFood = foods.find((f) => Number(f.id) === Number(addForm.foodItemId));
  const qty = Number(addForm.quantity || 1);
  const previewCalories = selectedFood ? Math.round(Number(selectedFood.calories) * qty) : 0;
  const previewP = selectedFood ? Math.round(Number(selectedFood.protein_g) * qty) : 0;
  const previewC = selectedFood ? Math.round(Number(selectedFood.carbs_g) * qty) : 0;
  const previewF = selectedFood ? Math.round(Number(selectedFood.fat_g) * qty) : 0;

  if (loading || !mealData) return <LoadingSpinner label="Loading your daily meal planner..." />;

  const summary = mealData.summary;
  const pct = Math.min(100, Math.round((summary.caloriesConsumed / Math.max(1, summary.calorieGoal)) * 100));

  return (
    <div className="flex flex-col gap-5">
      {/* Daily Total Summary Bar */}
      <div className="card">
        <div className="flex items-center justify-between wrap gap-3 mb-4">
          <div>
            <h2 className="card-title flex items-center gap-2">
              <UtensilsCrossed size={19} color="#059669" /> Daily Meal Planner
            </h2>
            <p className="card-subtitle">Plan and log your meals for the day</p>
          </div>
          <input type="date" className="input" style={{ width: 'auto' }} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div className="grid grid-4" style={{ gap: 12 }}>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg-mint-soft)', border: '1px solid var(--emerald-200)' }}>
            <div className="text-xs text-emerald font-semibold">Total Consumed</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--emerald-900)' }}>
              {Math.round(summary.caloriesConsumed)} kcal
            </div>
          </div>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg-page)', border: '1px solid var(--border)' }}>
            <div className="text-xs text-muted font-semibold">Daily Goal</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{summary.calorieGoal} kcal</div>
          </div>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg-page)', border: '1px solid var(--border)' }}>
            <div className="text-xs text-muted font-semibold">{summary.caloriesRemaining >= 0 ? 'Remaining' : 'Exceeded By'}</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: summary.caloriesRemaining >= 0 ? 'var(--emerald-700)' : 'var(--rose-600)' }}>
              {Math.round(Math.abs(summary.caloriesRemaining))} kcal
            </div>
          </div>
          <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg-page)', border: '1px solid var(--border)' }}>
            <div className="text-xs text-muted font-semibold">Macros (P / C / F)</div>
            <div style={{ fontSize: '1.08rem', fontWeight: 700, marginTop: 6 }}>
              {Math.round(summary.protein_g)}g · {Math.round(summary.carbs_g)}g · {Math.round(summary.fat_g)}g
            </div>
          </div>
        </div>
        <div className="progress-track mt-4">
          <div className={`progress-fill ${summary.caloriesRemaining < 0 ? 'rose' : ''}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* 4 Meal Sections */}
      <div className="grid grid-2">
        {MEAL_META.map(({ type, icon: Icon, timeHint, suggestedShare }) => {
          const section = mealData.meals[type] || { items: [], totalCalories: 0, completionStatus: 'pending' };
          const mealTarget = Math.round((summary.calorieGoal * suggestedShare) / 100);
          const mealPct = Math.min(100, Math.round((section.totalCalories / Math.max(1, mealTarget)) * 100));

          return (
            <div key={type} className="card flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="stat-icon emerald">
                    <Icon size={19} />
                  </div>
                  <div>
                    <h3 className="card-title">{type}</h3>
                    <div className="text-xs text-muted">{timeHint} · Suggested ~{mealTarget} kcal</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="badge badge-emerald">{Math.round(section.totalCalories)} kcal</span>
                  <span className={`badge ${section.completionStatus === 'completed' ? 'badge-emerald' : section.completionStatus === 'skipped' ? 'badge-rose' : 'badge-neutral'}`}>
                    {section.completionStatus === 'completed' ? <><CheckCircle2 size={12} /> Done</> : section.completionStatus === 'skipped' ? 'Skipped' : <><Clock size={12} /> Pending</>}
                  </span>
                </div>
              </div>

              <div className="progress-track" style={{ height: 6 }}>
                <div className="progress-fill" style={{ width: `${mealPct}%` }} />
              </div>

              {section.items.length === 0 ? (
                <div className="empty-state" style={{ padding: 18 }}>
                  <span className="text-sm">No foods logged for {type.toLowerCase()} yet.</span>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {section.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2"
                      style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--bg-page)', border: '1px solid var(--border)' }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="font-semibold text-sm">
                          {item.food_name_snapshot}{' '}
                          <span className="text-muted font-semibold">× {Number(item.quantity)}</span>
                          {item.status === 'skipped' && <span className="badge badge-rose" style={{ marginLeft: 6 }}>Skipped</span>}
                        </div>
                        <div className="text-xs text-muted">
                          {Math.round(item.total_calories)} cal · P {Math.round(item.protein_g)}g · C {Math.round(item.carbs_g)}g · F {Math.round(item.fat_g)}g
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button type="button" className="btn btn-ghost btn-icon" onClick={() => openEditModal(item)} aria-label="Edit meal">
                          <Pencil size={14} color="#059669" />
                        </button>
                        <button type="button" className="btn btn-ghost btn-icon" onClick={() => setDeleteTarget(item)} aria-label="Delete meal">
                          <Trash2 size={14} color="#e11d48" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button type="button" className="btn btn-secondary btn-sm w-full mt-1" onClick={() => openAddModal(type)}>
                <Plus size={15} /> Add Food to {type}
              </button>
            </div>
          );
        })}
      </div>

      {/* Enhanced Searchable Add Meal Modal */}
      {addModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) setAddModal(null); }}
        >
          <div className="modal-card" style={{ maxWidth: 560 }}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3>Add Food to {addModal}</h3>
                <p className="text-xs text-muted">Search from {foods.length} available food items</p>
              </div>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setAddModal(null)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddMeal} className="flex flex-col gap-3">
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="input-with-icon">
                  <Search size={15} className="input-icon" />
                  <input
                    className="input"
                    placeholder="Type food name (e.g. Pohe)..."
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    autoFocus
                  />
                </div>
                <select className="select" value={pickerCategory} onChange={(e) => setPickerCategory(e.target.value)}>
                  {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
                </select>
              </div>

              <div className="picker-list">
                {filteredPickerFoods.length === 0 ? (
                  <div className="empty-state" style={{ padding: 14 }}>
                    <span className="text-xs">No foods match &ldquo;{pickerSearch}&rdquo;</span>
                  </div>
                ) : (
                  filteredPickerFoods.map((f) => {
                    const isSelected = Number(addForm.foodItemId) === Number(f.id);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        className={`picker-item ${isSelected ? 'selected' : ''}`}
                        onClick={() => setAddForm((prev) => ({ ...prev, foodItemId: f.id }))}
                      >
                        <div>
                          <div className="font-semibold text-sm">{f.name}</div>
                          <div className="text-xs text-muted">
                            {f.serving_size} · P {Number(f.protein_g).toFixed(0)}g · C {Number(f.carbs_g).toFixed(0)}g · F {Number(f.fat_g).toFixed(0)}g
                          </div>
                        </div>
                        <span className="badge badge-emerald">{f.calories} cal</span>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between wrap gap-3">
                <div className="form-group">
                  <label className="form-label">Quantity (servings)</label>
                  <div className="flex items-center gap-2 wrap">
                    <div className="qty-stepper">
                      <button type="button" onClick={() => stepQty(-0.5, (v) => setAddForm((p) => ({ ...p, quantity: v })), addForm.quantity)}>−</button>
                      <input
                        type="number"
                        step="0.25"
                        min={0.25}
                        max={20}
                        value={addForm.quantity}
                        onChange={(e) => setAddForm({ ...addForm, quantity: e.target.value })}
                        required
                      />
                      <button type="button" onClick={() => stepQty(0.5, (v) => setAddForm((p) => ({ ...p, quantity: v })), addForm.quantity)}>+</button>
                    </div>
                    <div className="flex gap-1">
                      {[0.5, 1, 1.5, 2].map((q) => (
                        <button
                          key={q}
                          type="button"
                          className={`chip ${Number(addForm.quantity) === q ? 'active' : ''}`}
                          onClick={() => setAddForm((p) => ({ ...p, quantity: q }))}
                          style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                        >
                          {q}×
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="form-group" style={{ minWidth: 135 }}>
                  <label className="form-label">Status</label>
                  <select className="select" value={addForm.status} onChange={(e) => setAddForm({ ...addForm, status: e.target.value })}>
                    <option value="completed">Completed</option>
                    <option value="pending">Planned</option>
                    <option value="skipped">Skipped</option>
                  </select>
                </div>
              </div>

              {selectedFood && (
                <div className="alert alert-success" style={{ padding: '11px 14px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>
                    <strong>{selectedFood.name}</strong> × {qty}
                  </span>
                  <span className="text-xs font-semibold">
                    {addForm.status === 'skipped' ? '0 kcal (skipped)' : `${previewCalories} kcal · P ${previewP}g · C ${previewC}g · F ${previewF}g`}
                  </span>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <input className="input" placeholder="e.g. Less oil, post-workout" value={addForm.notes} onChange={(e) => setAddForm({ ...addForm, notes: e.target.value })} />
              </div>

              <div className="flex justify-end gap-2 mt-1">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setAddModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving || !selectedFood}>
                  {saving ? 'Adding...' : `Add to ${addModal}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Meal Modal */}
      {editItem && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) setEditItem(null); }}
        >
          <div className="modal-card" style={{ maxWidth: 440 }}>
            <div className="flex items-center justify-between mb-4">
              <h3>Edit {editItem.food_name_snapshot}</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setEditItem(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateMeal} className="flex flex-col gap-3">
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <div className="qty-stepper" style={{ width: '100%', justifyContent: 'space-between' }}>
                    <button type="button" onClick={() => stepQty(-0.5, (v) => setEditForm((p) => ({ ...p, quantity: v })), editForm.quantity)}>−</button>
                    <input type="number" step="0.25" min={0.25} max={20} value={editForm.quantity} onChange={(e) => setEditForm({ ...editForm, quantity: e.target.value })} required />
                    <button type="button" onClick={() => stepQty(0.5, (v) => setEditForm((p) => ({ ...p, quantity: v })), editForm.quantity)}>+</button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="skipped">Skipped</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <input className="input" value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
              <div className="flex justify-end gap-2 mt-2">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditItem(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove Meal Entry"
        message={deleteTarget ? `Remove "${deleteTarget.food_name_snapshot}" from ${deleteTarget.meal_type}? Your calorie totals will update automatically.` : ''}
        confirmLabel="Remove"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
