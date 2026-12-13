import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Shared "Upgrade to Pro" prompt for any Pro-gated feature. Right now
 * that's only Pair Comparison's "See Analysis" — but this is built as a
 * standalone component specifically so the next Pro feature (Currency
 * Detail charts, etc.) gets the same treatment for free, no copy-paste.
 */
const UpgradePrompt: React.FC<{ message?: string }> = ({
  message = 'Upgrade to Pro to view this.',
}) => (
  <div className="flex items-center justify-between gap-4 rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3">
    <div className="flex items-center gap-2 text-sm" style={{ color: '#F59E0B' }}>
      <span>🔒</span>
      <span>{message}</span>
    </div>
    <Link
      to="/app/billing"
      className="whitespace-nowrap rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
    >
      Upgrade to Pro
    </Link>
  </div>
);

export default UpgradePrompt;