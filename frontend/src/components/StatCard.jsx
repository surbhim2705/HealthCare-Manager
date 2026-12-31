import React from 'react';

export default function StatCard({ label, value, icon: Icon, tone = 'emerald', footer, progress }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && (
          <div className={`stat-icon ${tone}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {typeof progress === 'number' && (
        <div className="progress-track" style={{ height: 7 }}>
          <div
            className={`progress-fill ${tone === 'water' ? 'water' : tone === 'amber' ? 'amber' : tone === 'rose' ? 'rose' : ''}`}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
      {footer && <div className="stat-foot">{footer}</div>}
    </div>
  );
}
