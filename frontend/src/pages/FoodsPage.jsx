import React, { useCallback, useEffect, useState } from 'react';
import { Search, Plus, Pencil, Trash2, X, Database, LayoutGrid, List, UtensilsCrossed } from 'lucide-react';
import { apiRequest, getTodayISO } from '../api/client';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';

const EMPTY_FORM = {
  name: '',
  calories: '',
  protein_g: '',
  carbs_g: '',
  fat_g: '',
  category: 'Indian Meals',
  serving_size: '1 serving',
};

const CATEGORY_CHOICES = [
  'Breakfast & Grains',
  'Indian Breakfast',
  'Indian Meals',
  'Indian Snacks',
  'Main Meals',
  'Protein & Mains',
  'Fruits & Salads',
  'Dairy & Beverages',
  'Healthy Snacks',
  'Fast Food & Western',
  'Sweets & Desserts',
  'General',
];

export default function FoodsPage() {
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState(['All']);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [origin, setOrigin] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Quick-log modal directly from Food Database!
  const [logFood, setLogFood] = useState(null);
  const [logMealType, setLogMealType] = useState('Breakfast');
  const [logQty, setLogQty] = useState(1);
  const [logging, setLogging] = useState(false);

  const { showToast } = useToast();

  const loadFoods = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (category && category !== 'All') qs.set('category', category);
      if (origin !== 'all') qs.set('origin', origin);
      const data = await apiRequest(`/foods?${qs.toString()}`);
      setFoods(data.foods || []);
      setCategories(data.categories || ['All']);
    } catch (err) {
      showToast(err.message || 'Could not load food database.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, category, origin, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadFoods, 180);
    return () => clearTimeout(timer);
  }, [loadFoods]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
        setLogFood(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(food) {
    setEditing(food);
    setForm({
      name: food.name,
      calories: food.calories,
      protein_g: food.protein_g,
      carbs_g: food.carbs_g,
      fat_g: food.fat_g,
      category: food.category,
      serving_size: food.serving_size,
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        calories: Number(form.calories),
        protein_g: Number(form.protein_g || 0),
        carbs_g: Number(form.carbs_g || 0),
        fat_g: Number(form.fat_g || 0),
        category: form.category,
        serving_size: form.serving_size.trim() || '1 serving',
      };
      if (editing) {
        await apiRequest(`/foods/${editing.id}`, { method: 'PUT', body: payload });
        showToast(`${payload.name} updated successfully.`, 'success');
      } else {
        await apiRequest('/foods', { method: 'POST', body: payload });
        showToast(`${payload.name} added to food database.`, 'success');
      }
      setModalOpen(false);
      await loadFoods();
    } catch (err) {
      showToast(err.message || 'Could not save food item.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickLog(e) {
    e.preventDefault();
    if (!logFood) return;
    setLogging(true);
    try {
      await apiRequest('/meals', {
        method: 'POST',
        body: {
          mealDate: getTodayISO(),
          mealType: logMealType,
          foodItemId: logFood.id,
          quantity: Number(logQty),
          status: 'completed',
        },
      });
      showToast(`Logged ${logFood.name} × ${logQty} to ${logMealType}!`, 'success');
      setLogFood(null);
    } catch (err) {
      showToast(err.message || 'Failed to log food.', 'error');
    } finally {
      setLogging(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/foods/${deleteTarget.id}`, { method: 'DELETE' });
      showToast(`${deleteTarget.name} deleted.`, 'success');
      setDeleteTarget(null);
      await loadFoods();
    } catch (err) {
      showToast(err.message || 'Cannot delete this food item.', 'error');
      setDeleteTarget(null);
    }
  }

  const hasActiveFilters = Boolean(search.trim() || category !== 'All' || origin !== 'all');

  return (
    <div className="flex flex-col gap-5">
      {/* Header / Filters */}
      <div className="card">
        <div className="flex items-center justify-between wrap gap-3 mb-4">
          <div>
            <h2 className="card-title flex items-center gap-2">
              <Database size={19} color="#059669" /> Food Database
            </h2>
            <p className="card-subtitle">Browse foods, check macros, or log a meal</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1" style={{ background: 'var(--bg-page)', padding: 3, borderRadius: 10, border: '1px solid var(--border)' }}>
              <button type="button" className={`btn btn-icon ${viewMode === 'grid' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setViewMode('grid')} title="Card view" aria-label="Card view">
                <LayoutGrid size={16} />
              </button>
              <button type="button" className={`btn btn-icon ${viewMode === 'table' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setViewMode('table')} title="Table view" aria-label="Table view">
                <List size={16} />
              </button>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
              <Plus size={16} /> Add Food
            </button>
          </div>
        </div>

        <div className="grid grid-3" style={{ gap: 12 }}>
          <div className="input-with-icon">
            <Search size={16} className="input-icon" />
            <input
              type="text"
              className="input"
              placeholder="Search foods (e.g. Pohe, Dosa, Eggs)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
            {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
          </select>
          <select className="select" value={origin} onChange={(e) => setOrigin(e.target.value)} aria-label="Filter by source">
            <option value="all">All Sources ({foods.length})</option>
            <option value="original">Standard Foods</option>
            <option value="custom">Custom Foods</option>
          </select>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between mt-3 text-xs text-muted">
            <span>Showing <strong>{foods.length}</strong> matching items</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setCategory('All'); setOrigin('all'); }}>
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="card"><LoadingSpinner label="Loading food items..." /></div>
      ) : foods.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Database size={28} color="#059669" />
            <strong>No matching foods found</strong>
            <span className="text-sm">Try another search keyword or add your own custom food item.</span>
            <button type="button" className="btn btn-primary btn-sm mt-1" onClick={openAdd}><Plus size={14} /> Add Food Item</button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-3">
          {foods.map((food) => {
            const totalMacro = Math.max(1, Number(food.protein_g) + Number(food.carbs_g) + Number(food.fat_g));
            const pPct = (Number(food.protein_g) / totalMacro) * 100;
            const cPct = (Number(food.carbs_g) / totalMacro) * 100;
            const fPct = (Number(food.fat_g) / totalMacro) * 100;
            return (
              <div key={food.id} className="food-card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 style={{ fontSize: '1.02rem', fontWeight: 700 }}>{food.name}</h3>
                    <div className="text-xs text-muted mt-1">{food.serving_size}</div>
                  </div>
                  <span className="badge badge-emerald">{food.calories} kcal</span>
                </div>

                <div className="flex items-center gap-1 wrap">
                  <span className="badge badge-neutral">{food.category}</span>
                  {food.is_original_cpp ? (
                    <span className="badge badge-emerald" style={{ fontSize: '0.68rem' }}>Standard</span>
                  ) : (
                    <span className="badge badge-water" style={{ fontSize: '0.68rem' }}>Custom</span>
                  )}
                </div>

                {/* Macro Composition Bar */}
                <div>
                  <div style={{ display: 'flex', height: 6, borderRadius: 999, overflow: 'hidden', background: '#edf7f1' }}>
                    <div style={{ width: `${pPct}%`, background: '#059669' }} />
                    <div style={{ width: `${cPct}%`, background: '#0ea5e9' }} />
                    <div style={{ width: `${fPct}%`, background: '#f59e0b' }} />
                  </div>
                  <div className="flex justify-between text-xs text-muted mt-1">
                    <span>P {Number(food.protein_g).toFixed(1)}g</span>
                    <span>C {Number(food.carbs_g).toFixed(1)}g</span>
                    <span>F {Number(food.fat_g).toFixed(1)}g</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-1">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => { setLogFood(food); setLogMealType('Breakfast'); setLogQty(1); }}
                  >
                    <UtensilsCrossed size={14} /> Log Meal
                  </button>
                  <button type="button" className="btn btn-ghost btn-icon" onClick={() => openEdit(food)} aria-label={`Edit ${food.name}`}>
                    <Pencil size={15} color="#059669" />
                  </button>
                  <button type="button" className="btn btn-ghost btn-icon" onClick={() => setDeleteTarget(food)} aria-label={`Delete ${food.name}`}>
                    <Trash2 size={15} color="#e11d48" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Food Name</th>
                  <th>Category</th>
                  <th>Serving</th>
                  <th>Calories</th>
                  <th>Protein</th>
                  <th>Carbs</th>
                  <th>Fat</th>
                  <th>Source</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {foods.map((food) => (
                  <tr key={food.id}>
                    <td><strong>{food.name}</strong></td>
                    <td><span className="badge badge-neutral">{food.category}</span></td>
                    <td className="text-muted text-sm">{food.serving_size}</td>
                    <td><strong className="text-emerald">{food.calories} kcal</strong></td>
                    <td>{Number(food.protein_g).toFixed(1)} g</td>
                    <td>{Number(food.carbs_g).toFixed(1)} g</td>
                    <td>{Number(food.fat_g).toFixed(1)} g</td>
                    <td>
                      {food.is_original_cpp ? (
                        <span className="badge badge-emerald">Standard</span>
                      ) : (
                        <span className="badge badge-water">Custom</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button type="button" className="btn btn-secondary btn-sm" style={{ marginRight: 4 }} onClick={() => { setLogFood(food); setLogMealType('Breakfast'); setLogQty(1); }}>
                        Log
                      </button>
                      <button type="button" className="btn btn-ghost btn-icon" onClick={() => openEdit(food)} aria-label={`Edit ${food.name}`}>
                        <Pencil size={15} color="#059669" />
                      </button>
                      <button type="button" className="btn btn-ghost btn-icon" onClick={() => setDeleteTarget(food)} aria-label={`Delete ${food.name}`}>
                        <Trash2 size={15} color="#e11d48" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Log Modal */}
      {logFood && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) setLogFood(null); }}
        >
          <div className="modal-card" style={{ maxWidth: 420 }}>
            <div className="flex items-center justify-between mb-3">
              <h3>Log {logFood.name}</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setLogFood(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleQuickLog} className="flex flex-col gap-3">
              <div className="form-group">
                <label className="form-label">Add to Meal</label>
                <div className="chip-group">
                  {['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'].map((t) => (
                    <button key={t} type="button" className={`chip ${logMealType === t ? 'active' : ''}`} onClick={() => setLogMealType(t)}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Quantity (servings)</label>
                <div className="qty-stepper" style={{ width: 'fit-content' }}>
                  <button type="button" onClick={() => setLogQty((q) => Math.max(0.25, Math.round((q - 0.5) * 4) / 4))}>−</button>
                  <input type="number" step="0.25" min={0.25} max={20} value={logQty} onChange={(e) => setLogQty(Number(e.target.value))} />
                  <button type="button" onClick={() => setLogQty((q) => Math.min(20, Math.round((q + 0.5) * 4) / 4))}>+</button>
                </div>
              </div>
              <div className="alert alert-success" style={{ padding: '10px 14px' }}>
                Today&apos;s total added: <strong>{Math.round(logFood.calories * logQty)} kcal</strong>
              </div>
              <div className="flex justify-end gap-2 mt-2">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setLogFood(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={logging}>
                  {logging ? 'Logging...' : `Log to ${logMealType}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Food Modal */}
      {modalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}
        >
          <div className="modal-card">
            <div className="flex items-center justify-between mb-4">
              <h3>{editing ? `Edit ${editing.name}` : 'Add New Food Item'}</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="flex flex-col gap-3">
              <div className="form-group">
                <label className="form-label">Food Name</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus />
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Calories (kcal)</label>
                  <input type="number" min={0} max={5000} className="input" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Serving Size</label>
                  <input className="input" placeholder="e.g. 1 bowl" value={form.serving_size} onChange={(e) => setForm({ ...form, serving_size: e.target.value })} required />
                </div>
              </div>
              <div className="grid grid-3" style={{ gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Protein (g)</label>
                  <input type="number" step="0.1" min={0} max={500} className="input" value={form.protein_g} onChange={(e) => setForm({ ...form, protein_g: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Carbs (g)</label>
                  <input type="number" step="0.1" min={0} max={500} className="input" value={form.carbs_g} onChange={(e) => setForm({ ...form, carbs_g: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Fat (g)</label>
                  <input type="number" step="0.1" min={0} max={500} className="input" value={form.fat_g} onChange={(e) => setForm({ ...form, fat_g: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORY_CHOICES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-2 mt-3">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Saving...' : (editing ? 'Save Changes' : 'Add Food')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Food Item"
        message={deleteTarget ? `Remove "${deleteTarget.name}" from your food database? Existing meal history snapshots will stay intact.` : ''}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
