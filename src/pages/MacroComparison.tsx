import React, { useEffect, useMemo, useState } from 'react';
import { Activity, BarChart3, CalendarDays, Gauge } from 'lucide-react';
import TopBar from '../components/layout/TopBar';
import LoadingScreen from '../components/ui/LoadingScreen';
import LockedPage from '../components/ui/LockedPage';
import { usePlan } from '../hooks/usePlan';
import { getMacroComparison } from '../services/api';
import { getCache, setCache, invalidateCache } from '../lib/dataCache';

const FLAGS: Record<string, string> = {
  USD: '🇺🇸',
  EUR: '🇪🇺',
  GBP: '🇬🇧',
  JPY: '🇯🇵',
  AUD: '🇦🇺',
  NZD: '🇳🇿',
  CAD: '🇨🇦',
  CHF: '🇨🇭',
};

const TONE: Record<string, string> = {
  hawkish: '#22c55e',
  neutral: '#f59e0b',
  dovish: '#ef4444',
};

const BIAS: Record<string, string> = {
  bullish: '#22c55e',
  neutral: '#f59e0b',
  bearish: '#ef4444',
};

const pct = (v: any, d = 2) =>
  v == null ? '—' : `${Number(v).toFixed(d)}%`;

const tone = (v: any) =>
  v ? v.charAt(0).toUpperCase() + v.slice(1) : '—';

export default function MacroComparison() {
  const { isFree, loading: planLoading } = usePlan();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const cacheKey = 'macro-comparison';

  const fetchData = async (force = false) => {
    if (force) invalidateCache(cacheKey);

    if (!force) {
      const cached = getCache<any[]>(cacheKey);

      if (cached) {
        setData(cached);
        setLoading(false);
        return;
      }
    }

    setLoading(true);

    try {
      const response = await getMacroComparison();
      const next = response.data.comparison || [];

      setData(next);
      setCache(cacheKey, next);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const ranked = useMemo(
    () =>
      [...data].sort(
        (a, b) => (b.overall_score ?? 0) - (a.overall_score ?? 0)
      ),
    [data]
  );

  if (planLoading) {
    return <LoadingScreen label="Loading macro data" />;
  }

  if (isFree) {
    return <LockedPage pageName="Macro Data" />;
  }

  if (loading && !data.length) {
    return <LoadingScreen label="Loading macro data" />;
  }

  return (
    <div className="min-h-screen">
      <TopBar
        title="Macro Data"
        subtitle="Compare the economic backdrop behind each currency"
        onRefresh={() => fetchData(true)}
        loading={loading}
      />

      <div className="p-5 lg:p-6 space-y-5">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {[
            ['Currencies', data.length, 'Tracked majors'],
            [
              'Highest score',
              ranked[0]?.overall_score != null
                ? Math.round(ranked[0].overall_score)
                : '—',
              ranked[0]?.currency || '—',
            ],
            [
              'Lowest score',
              ranked.length
                ? Math.round(ranked[ranked.length - 1].overall_score)
                : '—',
              ranked[ranked.length - 1]?.currency || '—',
            ],
            ['Active view', '8', 'Macro markets'],
          ].map(([label, value, sub]) => (
            <div
              key={String(label)}
              className="rounded-2xl p-4"
              style={{
                background:
                  'linear-gradient(135deg,var(--bg-secondary),var(--bg-elevated))',
                border: '1px solid var(--border)',
              }}
            >
              <p
                className="text-[11px] uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                {label}
              </p>

              <p className="text-2xl font-bold mt-1 text-foreground">
                {value}
              </p>

              <p
                className="text-xs mt-1"
                style={{ color: 'var(--text-muted)' }}
              >
                {sub}
              </p>
            </div>
          ))}
        </div>

        <div
          className="rounded-2xl p-4 flex gap-3 items-start"
          style={{
            background: 'linear-gradient(90deg,#3b82f610,transparent)',
            border: '1px solid #3b82f625',
          }}
        >
          <Activity size={17} className="text-blue-400 mt-0.5" />

          <div>
            <p className="text-sm font-semibold text-foreground">
              Read the macro picture, not isolated numbers
            </p>

            <p
              className="text-xs mt-1"
              style={{ color: 'var(--text-muted)' }}
            >
              The table shows the current inputs used to build each
              currency's macro score. Scores are directional context rather
              than trade signals.
            </p>
          </div>
        </div>

        <div
          className="rounded-2xl overflow-hidden"
          style={{
            border: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
          }}
        >
          <div
            className="px-5 py-4 flex items-center justify-between"
            style={{ borderBottom: '1px solid var(--border)' }}
          >
            <div>
              <p className="text-sm font-semibold text-foreground">
                Currency macro matrix
              </p>

              <p
                className="text-xs mt-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Inflation, growth, labour and monetary-policy context
              </p>
            </div>

            <BarChart3
              size={18}
              style={{ color: 'var(--text-muted)' }}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-sm">
              <thead>
                <tr style={{ background: 'var(--bg-elevated)' }}>
                  {[
                    'CURRENCY',
                    'RATE',
                    'CPI',
                    'CORE CPI',
                    'GDP',
                    'UNEMP.',
                    'SIGNAL',
                    'SCORE',
                    'BIAS',
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-4 py-3 text-[11px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {ranked.map((d) => (
                  <tr
                    key={d.currency}
                    className="hover:bg-white/[.025]"
                    style={{ borderTop: '1px solid var(--border)' }}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">
                          {FLAGS[d.currency]}
                        </span>

                        <div>
                          <p className="font-bold text-foreground">
                            {d.currency}
                          </p>

                          <p
                            className="text-[11px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {tone(d.tone)} central bank tone
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="text-center font-medium text-foreground">
                      {pct(d.policy_rate)}
                    </td>

                    <td className="text-center">{pct(d.cpi)}</td>
                    <td className="text-center">{pct(d.core_cpi)}</td>
                    <td className="text-center">{pct(d.gdp_growth)}</td>
                    <td className="text-center">
                      {pct(d.unemployment, 1)}
                    </td>

                    <td className="text-center">
                      {d.inflation_signal != null
                        ? Number(d.inflation_signal).toFixed(1)
                        : '—'}
                    </td>

                    <td className="text-center">
                      <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                        <Gauge size={14} />

                        {d.overall_score != null
                          ? Math.round(d.overall_score)
                          : '—'}
                      </span>
                    </td>

                    <td className="text-center">
                      <span
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
                        style={{
                          color:
                            BIAS[d.bias] || 'var(--text-muted)',
                          background: `${
                            BIAS[d.bias] || 'var(--text-muted)'
                          }18`,
                        }}
                      >
                        {tone(d.bias)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          {ranked.map((d) => (
            <div
              key={d.currency}
              className="rounded-2xl p-5"
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
              }}
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">
                    {FLAGS[d.currency]}
                  </span>

                  <div>
                    <p className="font-bold text-foreground">
                      {d.currency}
                    </p>

                    <p
                      className="text-xs"
                      style={{
                        color:
                          TONE[d.tone] || 'var(--text-muted)',
                      }}
                    >
                      {tone(d.tone)}
                    </p>
                  </div>
                </div>

                <span className="text-2xl font-bold text-foreground">
                  {d.overall_score != null
                    ? Math.round(d.overall_score)
                    : '—'}
                </span>
              </div>

              <div
                className="mt-4 h-1.5 rounded-full"
                style={{ background: 'var(--bg-elevated)' }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, d.overall_score || 0)
                    )}%`,
                    background:
                      TONE[d.tone] || '#3b82f6',
                  }}
                />
              </div>

              <p
                className="text-xs mt-4 leading-5"
                style={{ color: 'var(--text-secondary)' }}
              >
                {d.ai_summary ||
                  'No central-bank summary is currently available.'}
              </p>

              <div
                className="mt-4 flex flex-wrap gap-2 text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                <span
                  className="px-2 py-1 rounded-lg"
                  style={{ background: 'var(--bg-elevated)' }}
                >
                  <CalendarDays
                    size={12}
                    className="inline mr-1"
                  />

                  {d.next_decision_date
                    ? new Date(
                        d.next_decision_date
                      ).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                      })
                    : 'No next date'}
                </span>

                <span
                  className="px-2 py-1 rounded-lg"
                  style={{ background: 'var(--bg-elevated)' }}
                >
                  {tone(d.rate_decision)} decision
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}