import React, { useEffect, useState } from 'react';
import { Sparkles, AlertCircle, Droplets, Flame, HeartPulse, CheckCircle2, UtensilsCrossed } from 'lucide-react';
import { apiRequest } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import { Link } from 'react-router-dom';

export default function RecommendationsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/recommendations')
      .then((res) => setData(res))
      .catch((err) => setError(err.message || 'Could not load recommendations.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Preparing personalized wellness guidance..." />;
  if (error || !data) {
    return (
      <div className="card">
        <div className="alert alert-danger">{error || 'Unable to load recommendations.'}</div>
      </div>
    );
  }

  const { metrics, focusTitle, focusDescription, macroSplit, recommendedFoods, mealSuggestions, tips, disclaimer } = data;

  return (
    <div className="flex flex-col gap-5">
      {/* Mandatory Clear Non-Medical Disclaimer */}
      <div className="alert alert-info">
        <AlertCircle size={19} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>General Wellness Guidance Disclaimer:</strong> {disclaimer}
        </div>
      </div>

      {/* Hero Summary */}
      <div className="hero-banner">
        <div className="flex items-center justify-between wrap gap-4" style={{ position: 'relative', zIndex: 1 }}>
          <div>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>
              <Sparkles size={13} /> Personalized Plan
            </span>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: 10 }}>{focusTitle}</h2>
            <p style={{ maxWidth: 640, marginTop: 6, opacity: 0.92 }}>{focusDescription}</p>
          </div>
          <Link to="/profile" className="btn" style={{ background: '#fff', color: 'var(--emerald-800)' }}>
            Update Goals
          </Link>
        </div>
      </div>

      {/* Key Suggested Targets */}
      <div className="grid grid-4">
        <div className="card">
          <div className="text-xs text-muted font-semibold flex items-center gap-1"><Flame size={14} color="#059669" /> Suggested Daily Target</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: 6, color: 'var(--emerald-800)' }}>{metrics.suggestedCalories} kcal</div>
          <div className="text-xs text-muted mt-1">TDEE: {metrics.tdee} kcal · BMR: {Math.round(metrics.bmr)} kcal</div>
        </div>
        <div className="card">
          <div className="text-xs text-muted font-semibold flex items-center gap-1"><HeartPulse size={14} color="#059669" /> Current BMI Status</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: 6 }}>{metrics.bmi}</div>
          <span className={`badge mt-1 ${metrics.bmiCategory === 'Normal Weight' ? 'badge-emerald' : 'badge-amber'}`}>{metrics.bmiCategory}</span>
        </div>
        <div className="card">
          <div className="text-xs text-muted font-semibold flex items-center gap-1"><Droplets size={14} color="#0284c7" /> Hydration Goal</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: 6, color: '#0369a1' }}>{metrics.suggestedWaterMl} ml</div>
          <div className="text-xs text-muted mt-1">≈ {Math.round(metrics.suggestedWaterMl / 250)} glasses/day</div>
        </div>
        <div className="card">
          <div className="text-xs text-muted font-semibold">Suggested Macro Split</div>
          <div className="flex gap-2 wrap mt-2">
            <span className="badge badge-emerald">Protein {macroSplit.proteinPct}%</span>
            <span className="badge badge-water">Carbs {macroSplit.carbsPct}%</span>
            <span className="badge badge-amber">Fat {macroSplit.fatPct}%</span>
          </div>
          <div className="text-xs text-muted mt-2">{metrics.activityLabel}</div>
        </div>
      </div>

      {/* Balanced Meal Suggestions */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title flex items-center gap-2"><UtensilsCrossed size={18} color="#059669" /> Balanced Meal Suggestions</h3>
            <p className="card-subtitle">Tailored to your BMI and activity level</p>
          </div>
        </div>
        <div className="grid grid-2">
          {mealSuggestions.map((ms) => (
            <div key={ms.mealType} style={{ padding: 16, borderRadius: 14, background: 'var(--bg-page)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-3">
                <strong>{ms.mealType}</strong>
                <span className="badge badge-emerald">~{ms.targetCalories} kcal target</span>
              </div>
              <div className="flex wrap gap-2">
                {ms.ideas.map((food) => (
                  <span key={food.id} className="badge badge-neutral" style={{ background: 'var(--bg-surface)' }}>
                    {food.name} · {food.calories} cal
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Foods + Healthy Eating Tips */}
      <div className="grid grid-2">
        <div className="card">
          <h3 className="card-title mb-3">Top Recommended Foods For You</h3>
          <div className="flex flex-col gap-2">
            {recommendedFoods.map((food) => (
              <div
                key={food.id}
                className="flex items-center justify-between"
                style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--bg-page)', border: '1px solid var(--border)' }}
              >
                <div>
                  <div className="font-semibold text-sm">{food.name}</div>
                  <div className="text-xs text-muted">{food.category} · {food.serving_size}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted">P {Number(food.protein_g).toFixed(0)}g</span>
                  <span className="badge badge-emerald">{food.calories} cal</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="card-title mb-3">Healthy Eating Tips</h3>
          <div className="flex flex-col gap-3">
            {tips.map((tip, i) => (
              <div key={i} className="flex items-start gap-2" style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-mint-soft)', border: '1px solid var(--emerald-100)' }}>
                <CheckCircle2 size={18} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
                <span className="text-sm" style={{ color: 'var(--emerald-900)', lineHeight: 1.55 }}>{tip}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
