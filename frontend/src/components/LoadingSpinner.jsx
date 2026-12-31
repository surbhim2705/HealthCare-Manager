import React from 'react';

export default function LoadingSpinner({ label = 'Loading...', inline = false }) {
  if (inline) {
    return <span className="spinner spinner-sm" aria-label={label} />;
  }
  return (
    <div className="loading-center">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}
