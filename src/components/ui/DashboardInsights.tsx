import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PairScore, CurrencyScore } from '../../types';
import { getCache, setCache } from '../../lib/dataCache';

type Catalyst = {
  id?: string | number;
  title?: string;
  event?: string;
  name?: string;
  currency?: string;
  date?: string;
  event_date?: string;
  type?: string;
  impact?: string;
};

type Props = {
  topPairs: PairScore[];
  currencies: CurrencyScore[];
  isFree: boolean;
};

function startOfWeek(d = new Date()) {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfWeek(d = new Date()) {
  const s = startOfWeek(d);
  const e = new Date(s);
  e.setDate(e.getDate() + 6);
  e.setHours(23, 59, 59, 999);
  return e;
}

function pairBiasLabel(pair: PairScore) {
  const bias = (pair as any).bias || (pair as any).direction;
  if (bias === 'long' || bias === 'bullish') return { text: 'Long bias', color: 'var(--bullish)' };
  if (bias === 'short' || bias === 'bearish') return { text: 'Short bias', color: 'var(--bearish)' };
  // fallback from scores if present
  const base = (pair as any).base_score ?? (pair as any).base?.overall_score;
  const quote = (pair as any).quote_score ?? (pair as any).quote?.overall_score;
  if (typeof base === 'number' && typeof quote === 'number') {
    if (base > quote) return { text: 'Long bias', color: 'var(--bullish)' };
    if (base < quote) return { text: 'Short bias', color: 'var(--bearish)' };
  }
  return { text: 'Neutral', color: 'var(--text-muted)' };
}

function pairSnippet(pair: PairScore): string {
  const label = (pair as any).conviction_label as string | undefined;
  const div = Number(
    (pair as any).score_divergence ?? (pair as any).divergence ?? NaN
  );
  const hasDiv = Number.isFinite(div);
  const d = hasDiv ? Math.round(div) : null;

  if (label && d != null) {
    if (label === 'Extreme') return `Extreme conviction · ${d} pt gap`;
    if (label === 'High') return `High conviction · ${d} pt gap`;
    if (label === 'Moderate') return `Moderate conviction · ${d} pt gap`;
    if (label === 'Low') return `Low conviction · ${d} pt gap`;
    return `${label} · ${d} pt gap`;
  }
  if (label) return `${label} conviction`;
  if (d != null) return `${d} pt score gap`;
  return 'Open pair for full breakdown';
}


/**
 * Top pair biases + this week's catalysts for the Dashboard.
 * Catalysts load via dynamic import so missing api export won't break the build path in tests.
 */
const DashboardInsights: React.FC<Props> = ({ topPairs, currencies, isFree }) => {
  const [catalysts, setCatalysts] = useState<Catalyst[]>([]);
  const [catLoading, setCatLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const cacheKey = 'dashboard-catalysts-week';
    const cached = getCache<Catalyst[]>(cacheKey);
    if (cached) {
      setCatalysts(cached);
      setCatLoading(false);
    }

    (async () => {
      try {
        const api = await import('../../services/api');
        const getCatalysts = (api as any).getCatalysts;
        if (!getCatalysts) {
          setCatLoading(false);
          return;
        }
        const res = await getCatalysts();
        const list: Catalyst[] = res?.data?.catalysts || res?.data || [];
        if (!cancelled) {
          setCatalysts(Array.isArray(list) ? list : []);
          setCache(cacheKey, Array.isArray(list) ? list : []);
        }
      } catch (err) {
        console.error('Catalysts load failed', err);
      } finally {
        if (!cancelled) setCatLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const top3 = useMemo(() => {
    if (topPairs?.length) return topPairs.slice(0, 3);
    // Free fallback: build GBPUSD-style bias from currency scores
    if (currencies.length >= 2) {
      const sorted = [...currencies].sort((a, b) => b.overall_score - a.overall_score);
      const pairs: PairScore[] = [];
      if (sorted.length >= 2) {
        const a = sorted[0];
        const b = sorted[1];
        pairs.push({
          pair: `${a.currency}${b.currency}`,
          base_currency: a.currency,
          quote_currency: b.currency,
          base_score: a.overall_score,
          quote_score: b.overall_score,
          bias: a.overall_score > b.overall_score ? 'long' : 'short',
        } as unknown as PairScore);
      }
      return pairs.slice(0, 3);
    }
    return [];
  }, [topPairs, currencies]);

  const weekCatalysts = useMemo(() => {
    const from = startOfWeek();
    const to = endOfWeek();
    return catalysts
      .map(c => {
        const raw = c.date || c.event_date || '';
        const dt = raw ? new Date(raw) : null;
        return { ...c, _dt: dt };
      })
      .filter(c => c._dt && !Number.isNaN(c._dt.getTime()) && c._dt >= from && c._dt <= to)
      .sort((a, b) => (a._dt!.getTime() - b._dt!.getTime()))
      .slice(0, 5);
  }, [catalysts]);

  return (
    <div className="grid md:grid-cols-2 gap-4">
      {/* Top 3 pair biases */}
      <div
        className="tbd-card p-5"
        style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Top pair biases
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Highest-conviction crosses right now
            </p>
          </div>
          <Link to="/app/pairs" className="tbd-btn no-underline text-xs">
            All pairs
          </Link>
        </div>

        {top3.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {isFree ? 'Upgrade to see full pair rankings.' : 'No pair data yet.'}
          </p>
        ) : (
          <div className="space-y-2">
            {top3.map((pair, i) => {
              const bias = pairBiasLabel(pair);
              const name = pair.pair || `${(pair as any).base_currency}/${(pair as any).quote_currency}`;
              const snippet = pairSnippet(pair);
              const pairPath = `/app/pairs?base=${encodeURIComponent(
                ((pair as any).base_currency || String(name).split('/')[0] || '').toString()
              )}&quote=${encodeURIComponent(
                ((pair as any).quote_currency || String(name).split('/')[1] || '').toString()
              )}`;
              return (
                <Link
                  key={name + i}
                  to={pairPath}
                  className="tbd-interactive flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 no-underline"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="text-xs font-bold w-5 mt-0.5 shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      #{i + 1}
                    </span>
                    <div className="min-w-0">
                      <span className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                        {name}
                      </span>
                      <p
                        className="text-[11px] mt-0.5 leading-snug truncate"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {snippet}
                      </p>
                    </div>
                  </div>
                  <span
                    className="text-xs font-semibold whitespace-nowrap shrink-0"
                    style={{ color: bias.color }}
                  >
                    {bias.text}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* This week's catalysts */}
      <div
        className="tbd-card p-5"
        style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              This week&apos;s catalysts
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Upcoming CB / macro events
            </p>
          </div>
          <Link to="/app/catalysts" className="tbd-btn no-underline text-xs">
            Full calendar
          </Link>
        </div>

        {catLoading ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Loading events…
          </p>
        ) : weekCatalysts.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            No catalysts scheduled for this week.
          </p>
        ) : (
          <div className="space-y-2">
            {weekCatalysts.map((c, i) => {
              const title = c.title || c.event || c.name || 'Event';
              const dateStr = c._dt
                ? c._dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
                : '';
              return (
                <div
                  key={(c.id ?? i) + title}
                  className="tbd-interactive flex items-start justify-between gap-3 rounded-lg px-3 py-2.5"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                      {title}
                    </p>
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {[c.currency, c.type].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <span className="text-xs whitespace-nowrap font-semibold" style={{ color: 'var(--accent)' }}>
                    {dateStr}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardInsights;