import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getCurrencyHistory } from '../services/api';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

type TabKey = 'overall' | 'cb' | 'macro' | 'cot';

const TAB_META: Record<
  TabKey,
  { label: string; title: string; subtitle: string; stroke: string }
> = {
  overall: {
    label: 'Overall',
    title: 'Overall Score History',
    subtitle: 'Historical evolution of the overall currency score.',
    stroke: '#3B82F6',
  },
  cb: {
    label: 'Central Bank',
    title: 'Central Bank History',
    subtitle: 'Policy decisions, tone, and CB score over time.',
    stroke: '#60A5FA',
  },
  macro: {
    label: 'Macro',
    title: 'Macroeconomic History',
    subtitle: 'Inflation, growth, labour market, and macro score.',
    stroke: '#22C55E',
  },
  cot: {
    label: 'COT',
    title: 'COT Positioning History',
    subtitle: 'Institutional positioning and COT score over time.',
    stroke: '#F59E0B',
  },
};

const thStyle: React.CSSProperties = {
  color: '#94A3B8',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  paddingBottom: 12,
  paddingTop: 4,
};

const tdMuted: React.CSSProperties = { color: '#94A3B8' };
const tdMain: React.CSSProperties = { color: '#F1F5F9', fontWeight: 500 };

const CurrencyDetail: React.FC = () => {
  const { currency } = useParams();
  const code = (currency || '').toUpperCase();

  const [history, setHistory] = useState<{
    overall: any[];
    cb: any[];
    macro: any[];
    cot: any[];
  }>({ overall: [], cb: [], macro: [], cot: [] });

  const [activeTab, setActiveTab] = useState<TabKey>('overall');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      if (!code) return;
      setLoading(true);
      setError(null);
      try {
        const res = await getCurrencyHistory(code);
        if (cancelled) return;
        setHistory({
          overall: res.data.overall_scores || [],
          cb: res.data.cb_scores || [],
          macro: res.data.macro_scores || [],
          cot: res.data.cot_scores || [],
        });
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Failed to load history');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [code]);

  const chartData = useMemo(() => {
    if (activeTab === 'overall') {
      return (history.overall || []).map((x: any) => ({
        date: x.score_date,
        score: Number(x.overall_score),
      }));
    }
    if (activeTab === 'cb') {
      return (history.cb || []).map((x: any) => ({
        date: x.source_date,
        score: Number(x.overall_cb_score),
      }));
    }
    if (activeTab === 'macro') {
      return (history.macro || []).map((x: any) => ({
        date: x.source_date,
        score: Number(x.overall_macro_score),
      }));
    }
    return (history.cot || []).map((x: any) => ({
      date: x.report_date,
      score: Number(x.cot_score),
    }));
  }, [activeTab, history]);

  const trackCount =
    activeTab === 'overall'
      ? history.overall?.length || 0
      : activeTab === 'cb'
        ? history.cb?.length || 0
        : activeTab === 'macro'
          ? history.macro?.length || 0
          : history.cot?.length || 0;

  const trackLabel =
    activeTab === 'overall'
      ? 'score snapshots tracked'
      : activeTab === 'cb'
        ? 'policy decisions tracked'
        : activeTab === 'macro'
          ? 'macro releases tracked'
          : 'COT reports tracked';

  const stats = [
    { label: 'Score History', value: history.overall?.length || 0, color: '#60A5FA' },
    { label: 'CB Records', value: history.cb?.length || 0, color: '#93C5FD' },
    { label: 'Macro Releases', value: history.macro?.length || 0, color: '#4ADE80' },
    { label: 'COT Reports', value: history.cot?.length || 0, color: '#FBBF24' },
  ];

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary, #0A0A0F)' }}>
      <div className="p-5 lg:p-6 max-w-6xl mx-auto space-y-5">
        {/* Header — back to Scorecard (entry point from Full currency history) */}
        <div>
          <Link
            to="/app/scorecard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold no-underline mb-3 hover:opacity-80"
            style={{ color: '#60A5FA' }}
          >
            <ArrowLeft size={14} />
            Back to Scorecard
          </Link>
          <h1
            className="text-3xl lg:text-4xl font-bold tracking-tight"
            style={{ color: '#F8FAFC' }}
          >
            {code || '—'}
          </h1>
          <p className="text-sm mt-1.5" style={{ color: '#94A3B8' }}>
            Historical central bank, macroeconomic, COT and score data.
          </p>
        </div>

        {error && (
          <div
            className="rounded-xl px-4 py-3 text-sm font-medium"
            style={{
              background: 'rgba(239,68,68,0.12)',
              border: '1px solid rgba(239,68,68,0.3)',
              color: '#F87171',
            }}
          >
            {error}
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl p-4"
              style={{
                backgroundColor: 'var(--bg-secondary, #12121A)',
                border: '1px solid rgba(148,163,184,0.12)',
              }}
            >
              <p
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: '#64748B' }}
              >
                {s.label}
              </p>
              <p
                className="text-3xl font-bold mt-2 tabular-nums"
                style={{ color: loading ? '#64748B' : s.color }}
              >
                {loading ? '—' : s.value}
              </p>
            </div>
          ))}
        </div>

        {/* Chart + table */}
        <div
          className="rounded-2xl p-5 lg:p-6"
          style={{
            backgroundColor: 'var(--bg-secondary, #12121A)',
            border: '1px solid rgba(148,163,184,0.12)',
          }}
        >
          <div className="flex flex-wrap gap-2 mb-5">
            {(Object.keys(TAB_META) as TabKey[]).map((key) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors"
                  style={{
                    backgroundColor: active ? 'rgba(59,130,246,0.22)' : 'rgba(148,163,184,0.08)',
                    color: active ? '#93C5FD' : '#94A3B8',
                    border: active
                      ? '1px solid rgba(59,130,246,0.45)'
                      : '1px solid rgba(148,163,184,0.12)',
                  }}
                >
                  {TAB_META[key].label}
                </button>
              );
            })}
          </div>

          <div className="mb-5">
            <h3 className="text-lg font-bold" style={{ color: '#F8FAFC' }}>
              {TAB_META[activeTab].title}
            </h3>
            <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>
              {TAB_META[activeTab].subtitle}
            </p>
            <p className="text-[11px] mt-1.5 font-medium" style={{ color: '#64748B' }}>
              {trackCount} {trackLabel}
            </p>
          </div>

          <div className="w-full h-[320px] mb-6">
            {loading ? (
              <div
                className="h-full flex items-center justify-center text-sm"
                style={{ color: '#94A3B8' }}
              >
                Loading chart…
              </div>
            ) : chartData.length === 0 ? (
              <div
                className="h-full flex items-center justify-center text-sm"
                style={{ color: '#94A3B8' }}
              >
                No history for this series yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid stroke="rgba(148,163,184,0.10)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(148,163,184,0.15)' }}
                    tickLine={false}
                    tickFormatter={(value) =>
                      new Date(value).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: '2-digit',
                      })
                    }
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={36}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid rgba(148,163,184,0.2)',
                      borderRadius: 12,
                      color: '#F1F5F9',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                    labelFormatter={(v) =>
                      new Date(v as string).toLocaleDateString('en-GB')
                    }
                    formatter={(value: any) => [
                      Number(value).toFixed(2),
                      activeTab === 'overall'
                        ? 'Overall Score'
                        : activeTab === 'cb'
                          ? 'CB Score'
                          : activeTab === 'macro'
                            ? 'Macro Score'
                            : 'COT Score',
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke={TAB_META[activeTab].stroke}
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: TAB_META[activeTab].stroke, strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Tables — high contrast */}
          <div className="overflow-x-auto rounded-xl" style={{ border: '1px solid rgba(148,163,184,0.10)' }}>
            {activeTab === 'overall' && (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ backgroundColor: 'rgba(148,163,184,0.06)' }}>
                    <th className="text-left px-4" style={thStyle}>
                      Overall
                    </th>
                    <th className="text-left px-4" style={thStyle}>
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(history.overall || [])
                    .slice()
                    .reverse()
                    .map((row: any, idx: number) => (
                      <tr
                        key={idx}
                        style={{
                          borderTop: '1px solid rgba(148,163,184,0.08)',
                          backgroundColor:
                            idx % 2 === 0 ? 'transparent' : 'rgba(148,163,184,0.03)',
                        }}
                      >
                        <td
                          className="py-3.5 px-4 font-bold tabular-nums text-base"
                          style={{ color: '#60A5FA' }}
                        >
                          {Number(row.overall_score).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 font-medium" style={tdMuted}>
                          {new Date(row.score_date).toLocaleDateString('en-GB')}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {activeTab === 'cb' && (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ backgroundColor: 'rgba(148,163,184,0.06)' }}>
                    {['Date', 'Rate', 'Decision', 'Tone', 'Guidance', 'Score'].map(
                      (h) => (
                        <th key={h} className="text-left px-4" style={thStyle}>
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {(history.cb || [])
                    .slice()
                    .reverse()
                    .map((row: any, idx: number) => (
                      <tr
                        key={idx}
                        style={{
                          borderTop: '1px solid rgba(148,163,184,0.08)',
                          backgroundColor:
                            idx % 2 === 0 ? 'transparent' : 'rgba(148,163,184,0.03)',
                        }}
                      >
                        <td className="py-3.5 px-4 font-medium" style={tdMuted}>
                          {new Date(row.source_date).toLocaleDateString('en-GB')}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums" style={tdMain}>
                          {row.current_rate != null ? `${row.current_rate}%` : '—'}
                        </td>
                        <td className="py-3.5 px-4 capitalize" style={tdMain}>
                          {row.rate_decision || '—'}
                        </td>
                        <td className="py-3.5 px-4 capitalize" style={tdMain}>
                          {row.tone || '—'}
                        </td>
                        <td className="py-3.5 px-4 capitalize" style={tdMain}>
                          {row.guidance || '—'}
                        </td>
                        <td
                          className="py-3.5 px-4 font-bold tabular-nums"
                          style={{ color: '#60A5FA' }}
                        >
                          {Number(row.overall_cb_score).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {activeTab === 'macro' && (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ backgroundColor: 'rgba(148,163,184,0.06)' }}>
                    {['Date', 'CPI', 'Core CPI', 'GDP', 'Unemployment', 'Score'].map(
                      (h) => (
                        <th
                          key={h}
                          className={`px-4 ${h === 'Score' ? 'text-right' : 'text-left'}`}
                          style={thStyle}
                        >
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {(history.macro || [])
                    .slice()
                    .reverse()
                    .map((row: any, idx: number) => (
                      <tr
                        key={idx}
                        style={{
                          borderTop: '1px solid rgba(148,163,184,0.08)',
                          backgroundColor:
                            idx % 2 === 0 ? 'transparent' : 'rgba(148,163,184,0.03)',
                        }}
                      >
                        <td className="py-3.5 px-4 font-medium" style={tdMuted}>
                          {new Date(row.source_date).toLocaleDateString('en-GB')}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums" style={tdMain}>
                          {row.cpi != null ? `${Number(row.cpi).toFixed(2)}%` : '—'}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums" style={tdMain}>
                          {row.core_cpi != null
                            ? `${Number(row.core_cpi).toFixed(2)}%`
                            : '—'}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums" style={tdMain}>
                          {row.gdp_growth != null
                            ? `${Number(row.gdp_growth).toFixed(2)}%`
                            : '—'}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums" style={tdMain}>
                          {row.unemployment != null
                            ? `${Number(row.unemployment).toFixed(2)}%`
                            : '—'}
                        </td>
                        <td
                          className="py-3.5 px-4 text-right font-bold tabular-nums"
                          style={{ color: '#22C55E' }}
                        >
                          {Number(row.overall_macro_score).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {activeTab === 'cot' && (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ backgroundColor: 'rgba(148,163,184,0.06)' }}>
                    {[
                      'Date',
                      'Sentiment',
                      'Net Position',
                      'Longs',
                      'Shorts',
                      'Net Change',
                      'Score',
                    ].map((h) => (
                      <th
                        key={h}
                        className={`px-4 ${h === 'Score' ? 'text-right' : 'text-left'}`}
                        style={thStyle}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(history.cot || [])
                    .slice()
                    .reverse()
                    .map((row: any, idx: number) => (
                      <tr
                        key={idx}
                        style={{
                          borderTop: '1px solid rgba(148,163,184,0.08)',
                          backgroundColor:
                            idx % 2 === 0 ? 'transparent' : 'rgba(148,163,184,0.03)',
                        }}
                      >
                        <td className="py-3.5 px-4 font-medium" style={tdMuted}>
                          {new Date(row.report_date).toLocaleDateString('en-GB')}
                        </td>
                        <td className="py-3.5 px-4 capitalize font-semibold" style={tdMain}>
                          {row.sentiment || '—'}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums" style={tdMain}>
                          {row.net_position?.toLocaleString?.() ?? '—'}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums" style={tdMain}>
                          {row.long_contracts?.toLocaleString?.() ?? '—'}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums" style={tdMain}>
                          {row.short_contracts?.toLocaleString?.() ?? '—'}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums" style={tdMain}>
                          {row.net_change?.toLocaleString?.() ?? '—'}
                        </td>
                        <td
                          className="py-3.5 px-4 text-right font-bold tabular-nums"
                          style={{ color: '#F59E0B' }}
                        >
                          {Number(row.cot_score).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {!loading && trackCount === 0 && (
              <p className="text-sm py-8 text-center font-medium" style={{ color: '#94A3B8' }}>
                No rows for this tab yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CurrencyDetail;