import React, { useEffect, useState } from 'react';
import {
  Check,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import TopBar from '../components/layout/TopBar';
import { useAuth } from '../auth/AuthProvider';

const SUPPORT = 'support@tradedbydesign.com';

const PLANS = [
  {
    key: 'starter',
    name: 'Starter',
    price: '$24',
    period: '/mo',
    annualNote: '$249/year billed annually',
    features: [
      'All 8 currencies',
      'Central bank analysis',
      'Macro scoring',
      'COT positioning',
      'Pair comparison',
      'Full catalyst calendar',
    ],
  },
  {
    key: 'pro',
    name: 'Pro',
    price: '$41',
    period: '/mo',
    annualNote: '$449/year billed annually',
    features: [
      'Everything in Starter',
      'Risk-based trading journal',
      'R:R and P&L analytics',
      'Journal history & stats',
      'Historical data & charts',
      'Pair analysis write-ups',
    ],
  },
];

export default function Billing() {
  const [loading, setLoading] = useState(true);
  const { plan: currentPlan, entitlements, profile } = useAuth();
  const [plan, setPlan] = useState('free');

  useEffect(() => {
    setPlan(entitlements?.plan || profile?.plan || currentPlan || 'free');
    setLoading(false);
  }, [entitlements, profile, currentPlan]);

  if (loading) {
    return (
      <div className="min-h-screen">
        <TopBar
          title="Billing"
          subtitle="Manage your membership"
        />

        <div
          className="p-6 text-sm"
          style={{ color: 'var(--text-muted)' }}
        >
          Loading…
        </div>
      </div>
    );
  }

  const isPro = plan === 'pro';

  return (
    <div className="min-h-screen">
      <TopBar
        title="Billing"
        subtitle="Manage your membership and access level"
      />

      <div className="p-5 lg:p-6 space-y-5 max-w-5xl">
        <div
          className="rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap"
          style={{
            background:
              'linear-gradient(135deg,#3b82f612,#8b5cf612)',
            border: '1px solid #3b82f625',
          }}
        >
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck
                size={18}
                className="text-blue-400"
              />

              <p className="text-sm font-semibold text-foreground">
                Current membership
              </p>
            </div>

            <p className="text-2xl font-bold mt-2 text-foreground">
              {plan === 'free' ? 'Free' : isPro ? 'Pro' : 'Starter'}
            </p>

            <p
              className="text-xs mt-1"
              style={{ color: 'var(--text-muted)' }}
            >
              {isPro
                ? 'Full access to the current paid workspace.'
                : 'Core fundamental-analysis workspace with paid research features.'}
            </p>
          </div>

          <span
            className="px-3 py-1.5 rounded-full text-xs font-semibold"
            style={{
              background: '#22c55e18',
              color: '#4ade80',
            }}
          >
            Active
          </span>
        </div>

        <div>
          <div className="flex items-end justify-between mb-4">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Plans
              </p>

              <p
                className="text-xs mt-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Simple pricing while checkout is being
                finalised.
              </p>
            </div>

            <Sparkles
              size={18}
              className="text-amber-400"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {PLANS.map((currentPlan) => {
              const current =
                plan === currentPlan.key;

              return (
                <div
                  key={currentPlan.key}
                  className="rounded-2xl p-6 relative overflow-hidden"
                  style={{
                    background: 'var(--bg-secondary)',
                    border: `1px solid ${
                      currentPlan.key === 'pro'
                        ? '#3b82f650'
                        : 'var(--border)'
                    }`,
                  }}
                >
                  {currentPlan.key === 'pro' && (
                    <div className="absolute top-0 right-0 px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-bl-xl bg-blue-500/15 text-blue-300">
                      Full workspace
                    </div>
                  )}

                  <p className="text-sm font-bold uppercase tracking-wider text-foreground">
                    {currentPlan.name}
                  </p>

                  <p className="text-4xl font-bold mt-3 text-foreground">
                    {currentPlan.price}
                    <span
                      className="text-sm font-normal"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {currentPlan.period || '/mo'}
                    </span>
                  </p>
                  {currentPlan.annualNote && (
                    <p
                      className="text-xs font-medium mt-1.5"
                      style={{ color: '#4ADE80' }}
                    >
                      {currentPlan.annualNote}
                    </p>
                  )}

                  <ul className="mt-6 space-y-3">
                    {currentPlan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex gap-2 text-sm"
                        style={{
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <Check
                          size={15}
                          className="text-green-400 mt-0.5"
                        />

                        {feature}
                      </li>
                    ))}
                  </ul>

                  {current ? (
                    <div
                      className="mt-7 rounded-xl py-3 text-center text-sm font-semibold"
                      style={{
                        background:
                          'var(--bg-elevated)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      Current plan
                    </div>
                  ) : (
                    <a
                      href={`mailto:${SUPPORT}?subject=Switch to ${currentPlan.name}`}
                      className="mt-7 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold bg-blue-500 text-foreground hover:bg-blue-400 transition"
                    >
                      <Mail size={15} />

                      {currentPlan.key === 'pro'
                        ? 'Upgrade via email'
                        : 'Switch plan'}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div
          className="rounded-2xl p-4 text-xs"
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            color: 'var(--text-muted)',
          }}
        >
          Checkout is not live yet. Plan changes are
          currently handled manually through support.
        </div>
      </div>
    </div>
  );
}