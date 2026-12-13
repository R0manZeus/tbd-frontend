import React from 'react';
import { Link } from 'react-router-dom';

interface LockedPageProps {
  pageName: string;
  requiredPlan?: 'starter' | 'pro'; // which tier actually unlocks this page
}

const LockedPage: React.FC<LockedPageProps> = ({ pageName, requiredPlan = 'starter' }) => {
  const isPro = requiredPlan === 'pro';

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center px-6">
      <span className="text-4xl">🔒</span>
      <h2 className="text-lg font-bold text-white">{pageName} is a {isPro ? 'Pro' : 'Starter+'} feature</h2>
      <p className="text-sm text-slate-400 max-w-sm">
        {isPro
          ? `${pageName} is included with Pro. Upgrade to unlock it.`
          : `Your Free account only includes the Dashboard for USD and GBP. Upgrade to unlock ${pageName} and every other currency.`}
      </p>
      <Link
        to="/app/billing"
        className="mt-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
      >
        Upgrade to {isPro ? 'Pro' : 'Starter'}
      </Link>
    </div>
  );
};

export default LockedPage;