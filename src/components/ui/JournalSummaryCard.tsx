import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getJournalEntries, JournalEntry } from '../../journal/api';
import { computeJournalStats } from '../../journal/journalStats';
import { getCache, setCache } from '../../lib/dataCache';
import { usePlan } from '../../hooks/usePlan';

const formatMoney = (n: number, currency = 'USD') => {
  const symbols: Record<string, string> = { USD: '$', GBP: '£', EUR: '€' };
  const s = symbols[currency] || '$';
  const sign = n > 0 ? '+' : n < 0 ? '-' : '';
  return `${sign}${s}${Math.abs(n).toFixed(2)}`;
};

/** Compact journal performance strip for the Dashboard (Pro only). */
const JournalSummaryCard: React.FC = () => {
  const { plan, loading: planLoading } = usePlan();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (planLoading || plan !== 'pro') {
      setLoading(false);
      return;
    }
    const cacheKey = 'journal-entries';
    const cached = getCache<JournalEntry[]>(cacheKey);
    if (cached) {
      setEntries(cached);
      setLoading(false);
      return;
    }
    getJournalEntries()
      .then(data => {
        setEntries(data);
        setCache(cacheKey, data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [plan, planLoading]);

  if (planLoading || plan !== 'pro') return null;
  if (loading) {
    return (
      <div className="rounded-xl p-5 animate-pulse" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
        <div className="h-4 w-40 rounded bg-slate-700/40 mb-3" />
        <div className="h-8 w-full rounded bg-slate-700/30" />
      </div>
    );
  }

  const stats = computeJournalStats(entries);
  const cur = stats.primaryCurrency;

  return (
    <div
      className="tbd-card tbd-card-hover p-5"
      style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Your trading performance
          </p>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            From your Trade Journal
          </p>
        </div>
        <Link to="/app/journal" className="tbd-btn tbd-btn-primary no-underline text-xs">
          Open journal
        </Link>
      </div>

      {stats.totalTrades === 0 ? (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          No trades logged yet. Open the journal to start tracking risk-based P&amp;L and bias alignment.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Win rate', value: `${stats.winRate.toFixed(1)}%`, color: 'var(--text)' },
            {
              label: 'Total P&L',
              value: formatMoney(stats.totalPnl, cur),
              color: stats.totalPnl >= 0 ? 'var(--bullish)' : 'var(--bearish)',
            },
            {
              label: 'Expectancy',
              value: formatMoney(stats.expectancy, cur),
              color: stats.expectancy >= 0 ? 'var(--bullish)' : 'var(--bearish)',
            },
            {
              label: 'Trades',
              value: String(stats.totalTrades),
              color: 'var(--text)',
            },
          ].map(k => (
            <div
              key={k.label}
              className="rounded-lg p-3 transition-transform hover:scale-[1.02]"
              style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
            >
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {k.label}
              </p>
              <p className="text-lg font-bold mt-1" style={{ color: k.color }}>
                {k.value}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default JournalSummaryCard;