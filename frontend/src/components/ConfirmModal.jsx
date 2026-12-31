import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="modal-card" style={{ maxWidth: 420 }}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className={`stat-icon ${danger ? 'rose' : 'amber'}`} style={{ width: 38, height: 38 }}>
              <AlertTriangle size={18} />
            </div>
            <h3 id="confirm-title" style={{ fontSize: '1.08rem' }}>{title}</h3>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onCancel} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <p className="text-secondary text-sm" style={{ lineHeight: 1.6 }}>{message}</p>
        <div className="flex justify-end gap-2 mt-5">
          <button type="button" className="btn btn-outline btn-sm" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
