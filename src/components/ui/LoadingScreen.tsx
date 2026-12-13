import React from 'react';

const LoadingScreen: React.FC<{ label?: string }> = ({ label = 'Loading' }) => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
    <div
      className="h-10 w-10 rounded-full border-2 animate-spin"
      style={{ borderColor: 'var(--border)', borderTopColor: 'var(--accent)' }}
      aria-label="Loading"
    />
    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{label}...</p>
  </div>
);

export default LoadingScreen;