import React, { useEffect, useState } from 'react';
import TopBar from '../components/layout/TopBar';
import LoadingScreen from '../components/ui/LoadingScreen';
import LockedPage from '../components/ui/LockedPage';
import { usePlan } from '../hooks/usePlan';
import { getCOTPositioning } from '../services/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Database,
  Info,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';


const CURRENCY_FLAGS: Record<string, string> = {
  USD: '🇺🇸',
  EUR: '🇪🇺',
  GBP: '🇬🇧',
  JPY: '🇯🇵',
  AUD: '🇦🇺',
  NZD: '🇳🇿',
  CAD: '🇨🇦',
  CHF: '🇨🇭',
  XAU: '🪙',
};

const CURRENCY_NAMES: Record<string, string> = {
  USD: 'US Dollar',
  EUR: 'Euro',
  GBP: 'British Pound',
  JPY: 'Japanese Yen',
  AUD: 'Australian Dollar',
  NZD: 'New Zealand Dollar',
  CAD: 'Canadian Dollar',
  CHF: 'Swiss Franc',
  XAU: 'Gold',
};

const SENTIMENT_LABELS: Record<string, string> = {
  strongly_bullish: 'Strongly Bullish',
  bullish: 'Bullish',
  neutral: 'Neutral',
  bearish: 'Bearish',
  strongly_bearish: 'Strongly Bearish',
};

function getSentiment(score: number) {
  if (score >= 75) return 'strongly_bullish';
  if (score >= 60) return 'bullish';
  if (score >= 40) return 'neutral';
  if (score >= 25) return 'bearish';
  return 'strongly_bearish';
}

function getScoreColor(score: number) {
  if (score >= 75) return '#22C55E';
  if (score >= 60) return '#4ADE80';
  if (score >= 40) return '#F59E0B';
  if (score >= 25) return '#FB7185';
  return '#EF4444';
}

function formatNumber(value: number | null | undefined) {
  if (value === null || value === undefined) return '—';
  return value.toLocaleString();
}

const COTPositioning: React.FC = () => {
  const { isFree, loading: planLoading } = usePlan();

  const [cotData, setCotData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);

  const fetchCOTData = async () => {
    setLoading(true);

    try {
      const res = await getCOTPositioning();

      setCotData(res.data.positioning);

      if (res.data.positioning.length > 0) {
        setSelected(res.data.positioning[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCOTData();
  }, []);

  if (planLoading) {
    return <LoadingScreen label="Loading COT positioning" />;
  }

  if (isFree) {
    return <LockedPage pageName="COT Positioning" />;
  }

  if (loading && cotData.length === 0) {
    return <LoadingScreen label="Loading COT positioning" />;
  }

  const chartData = cotData
    .filter(d => d.cot_score !== null)
    .map(d => ({
      currency: d.currency,
      score: Math.round(d.cot_score),
      fill: getScoreColor(d.cot_score),
    }))
    .sort((a, b) => b.score - a.score);

  const availableData = cotData.filter(
    d => d.cot_score !== null
  );

  const bullishCount = availableData.filter(
    d => d.cot_score >= 60
  ).length;

  const bearishCount = availableData.filter(
    d => d.cot_score < 40
  ).length;

  const neutralCount = availableData.filter(
    d => d.cot_score >= 40 && d.cot_score < 60
  ).length;

  const strongest =
    availableData.length > 0
      ? [...availableData].sort(
          (a, b) => b.cot_score - a.cot_score
        )[0]
      : null;

  const weakest =
    availableData.length > 0
      ? [...availableData].sort(
          (a, b) => a.cot_score - b.cot_score
        )[0]
      : null;

  return (
    <div
      className="min-h-screen"
      style={{
        background:
          'radial-gradient(circle at 78% 5%, rgba(37,99,235,0.10), transparent 27%), radial-gradient(circle at 10% 42%, rgba(6,182,212,0.05), transparent 25%), var(--bg-primary)',
      }}
    >
      <TopBar
        title="COT Positioning"
        subtitle="CFTC Commitment of Traders — Institutional positioning"
        onRefresh={fetchCOTData}
        loading={loading}
      />

      <div className="p-4 sm:p-6 lg:p-7 space-y-5">

        {/* ============================================================
            HEADER
        ============================================================ */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.16em] mb-3"
              style={{
                color: '#60A5FA',
                background: 'rgba(59,130,246,0.08)',
                border: '1px solid rgba(59,130,246,0.18)',
              }}
            >
              <Activity size={12} />
              Institutional positioning
            </div>

            <h1
              className="text-2xl sm:text-3xl font-bold tracking-tight"
              style={{ color: 'var(--text)' }}
            >
              Follow institutional positioning
            </h1>

            <p
              className="text-sm mt-1 max-w-2xl"
              style={{ color: 'var(--text-muted)' }}
            >
              Track speculative positioning in currency futures
              and see where institutional exposure is building or
              reversing.
            </p>
          </div>

          <div
            className="flex items-center gap-3 rounded-xl px-4 py-3"
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
            }}
          >
            <Database
              size={16}
              style={{ color: '#60A5FA' }}
            />

            <div>
              <p
                className="text-[10px] uppercase tracking-wider font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                Source
              </p>

              <p
                className="text-xs font-semibold mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                CFTC · Legacy Futures
              </p>
            </div>
          </div>
        </div>

        {/* ============================================================
            WHAT IS COT
        ============================================================ */}
        <section
          className="relative overflow-hidden rounded-2xl p-5 sm:p-6"
          style={{
            background:
              'linear-gradient(135deg, var(--bg-secondary), var(--bg-elevated))',
            border: '1px solid rgba(59,130,246,0.18)',
            boxShadow: '0 18px 45px rgba(0,0,0,0.16)',
          }}
        >
          <div
            className="absolute right-0 top-0 w-56 h-56 rounded-full blur-3xl pointer-events-none"
            style={{
              backgroundColor: 'rgba(37,99,235,0.05)',
            }}
          />

          <div className="relative flex items-start gap-4">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'rgba(59,130,246,0.10)',
                color: '#60A5FA',
              }}
            >
              <Info size={18} />
            </div>

            <div>
              <p
                className="text-xs font-bold uppercase tracking-[0.14em]"
                style={{ color: '#60A5FA' }}
              >
                What is COT data?
              </p>

              <p
                className="text-sm leading-relaxed mt-2 max-w-5xl"
                style={{ color: 'var(--text-secondary)' }}
              >
                The CFTC Commitments of Traders report shows the
                net positioning of non-commercial
                (institutional/speculative) traders in currency
                futures. A high score means institutions are
                heavily net long, while a low score means they are
                heavily net short.
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4">
                <div className="flex items-center gap-2">
                  <CalendarDays
                    size={13}
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <span
                    className="text-[11px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Released every Friday
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Activity
                    size={13}
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <span
                    className="text-[11px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Position data for the prior Tuesday
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            QUICK SNAPSHOT
        ============================================================ */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

          <div
            className="rounded-2xl p-4"
            style={{
              background:
                'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
              border:
                '1px solid var(--border)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] uppercase tracking-wider font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                Tracked
              </span>

              <BarChart3
                size={15}
                style={{ color: '#60A5FA' }}
              />
            </div>

            <p
              className="text-2xl font-bold mt-3"
              style={{ color: 'var(--text)' }}
            >
              {availableData.length}
            </p>

            <p
              className="text-[11px] mt-1"
              style={{ color: '#475569' }}
            >
              markets with data
            </p>
          </div>

          <div
            className="rounded-2xl p-4"
            style={{
              background:
                'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
              border:
                '1px solid rgba(34,197,94,0.16)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] uppercase tracking-wider font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                Bullish
              </span>

              <TrendingUp
                size={15}
                style={{ color: '#22C55E' }}
              />
            </div>

            <p
              className="text-2xl font-bold mt-3"
              style={{ color: '#22C55E' }}
            >
              {bullishCount}
            </p>

            <p
              className="text-[11px] mt-1"
              style={{ color: '#475569' }}
            >
              score ≥ 60
            </p>
          </div>

          <div
            className="rounded-2xl p-4"
            style={{
              background:
                'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
              border:
                '1px solid rgba(245,158,11,0.16)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] uppercase tracking-wider font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                Neutral
              </span>

              <Activity
                size={15}
                style={{ color: '#F59E0B' }}
              />
            </div>

            <p
              className="text-2xl font-bold mt-3"
              style={{ color: '#F59E0B' }}
            >
              {neutralCount}
            </p>

            <p
              className="text-[11px] mt-1"
              style={{ color: '#475569' }}
            >
              score 40–59
            </p>
          </div>

          <div
            className="rounded-2xl p-4"
            style={{
              background:
                'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
              border:
                '1px solid rgba(239,68,68,0.16)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] uppercase tracking-wider font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                Bearish
              </span>

              <TrendingDown
                size={15}
                style={{ color: '#EF4444' }}
              />
            </div>

            <p
              className="text-2xl font-bold mt-3"
              style={{ color: '#EF4444' }}
            >
              {bearishCount}
            </p>

            <p
              className="text-[11px] mt-1"
              style={{ color: '#475569' }}
            >
              score &lt; 40
            </p>
          </div>
        </div>

        {/* ============================================================
            STRONGEST / WEAKEST
        ============================================================ */}
        {strongest && weakest && (
          <div className="grid md:grid-cols-2 gap-4">

            <div
              className="rounded-2xl p-5"
              style={{
                background:
                  'linear-gradient(135deg, rgba(20,83,45,0.16), var(--bg-elevated))',
                border:
                  '1px solid rgba(34,197,94,0.18)',
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p
                    className="text-[10px] uppercase tracking-[0.15em] font-bold"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Strongest positioning
                  </p>

                  <p
                    className="text-xs mt-1"
                    style={{ color: '#475569' }}
                  >
                    Highest COT score
                  </p>
                </div>

                <ArrowUpRight
                  size={18}
                  style={{ color: '#22C55E' }}
                />
              </div>

              <div className="flex items-center gap-4">
                <span className="text-3xl">
                  {CURRENCY_FLAGS[strongest.currency]}
                </span>

                <div>
                  <p
                    className="text-lg font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    {strongest.currency}
                  </p>

                  <p
                    className="text-[11px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {CURRENCY_NAMES[strongest.currency]}
                  </p>
                </div>

                <div className="ml-auto text-right">
                  <p
                    className="text-3xl font-bold"
                    style={{ color: '#22C55E' }}
                  >
                    {Math.round(strongest.cot_score)}
                  </p>

                  <p
                    className="text-[10px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    /100
                  </p>
                </div>
              </div>
            </div>

            <div
              className="rounded-2xl p-5"
              style={{
                background:
                  'linear-gradient(135deg, rgba(127,29,29,0.12), var(--bg-elevated))',
                border:
                  '1px solid rgba(239,68,68,0.16)',
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p
                    className="text-[10px] uppercase tracking-[0.15em] font-bold"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Weakest positioning
                  </p>

                  <p
                    className="text-xs mt-1"
                    style={{ color: '#475569' }}
                  >
                    Lowest COT score
                  </p>
                </div>

                <ArrowDownRight
                  size={18}
                  style={{ color: '#EF4444' }}
                />
              </div>

              <div className="flex items-center gap-4">
                <span className="text-3xl">
                  {CURRENCY_FLAGS[weakest.currency]}
                </span>

                <div>
                  <p
                    className="text-lg font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    {weakest.currency}
                  </p>

                  <p
                    className="text-[11px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {CURRENCY_NAMES[weakest.currency]}
                  </p>
                </div>

                <div className="ml-auto text-right">
                  <p
                    className="text-3xl font-bold"
                    style={{ color: '#EF4444' }}
                  >
                    {Math.round(weakest.cot_score)}
                  </p>

                  <p
                    className="text-[10px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    /100
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            POSITIONING CHART
        ============================================================ */}
        <section
          className="rounded-2xl overflow-hidden"
          style={{
            background:
              'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
            border:
              '1px solid var(--border)',
            boxShadow:
              '0 18px 45px rgba(0,0,0,0.15)',
          }}
        >
          <div
            className="p-5 sm:p-6"
            style={{
              borderBottom:
                '1px solid var(--border)',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p
                  className="text-[10px] uppercase tracking-[0.16em] font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Positioning overview
                </p>

                <h2
                  className="text-xl font-bold mt-1"
                  style={{ color: 'var(--text)' }}
                >
                  Institutional positioning score
                </h2>

                <p
                  className="text-xs mt-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Higher scores indicate stronger net-long
                  positioning.
                </p>
              </div>

              <div className="flex items-center gap-4 text-[10px] font-semibold">
                <span
                  className="flex items-center gap-1.5"
                  style={{ color: '#22C55E' }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: '#22C55E',
                    }}
                  />
                  Bullish
                </span>

                <span
                  className="flex items-center gap-1.5"
                  style={{ color: '#F59E0B' }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: '#F59E0B',
                    }}
                  />
                  Neutral
                </span>

                <span
                  className="flex items-center gap-1.5"
                  style={{ color: '#EF4444' }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: '#EF4444',
                    }}
                  />
                  Bearish
                </span>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            {loading ? (
              <div
                className="h-64 rounded-xl animate-pulse"
                style={{
                  backgroundColor:
                    'var(--border)',
                }}
              />
            ) : (
              <ResponsiveContainer
                width="100%"
                height={280}
              >
                <BarChart
                  data={chartData}
                  margin={{
                    top: 10,
                    right: 10,
                    bottom: 5,
                    left: -18,
                  }}
                  barCategoryGap="28%"
                >
                  <XAxis
                    dataKey="currency"
                    tick={{
                      fill: 'var(--text-muted)',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    domain={[0, 100]}
                    tick={{
                      fill: '#475569',
                      fontSize: 10,
                    }}
                    axisLine={false}
                    tickLine={false}
                    ticks={[0, 25, 50, 75, 100]}
                  />

                  <Tooltip
                    cursor={{
                      fill: 'rgba(59,130,246,0.04)',
                    }}
                    contentStyle={{
                      backgroundColor: 'var(--bg-elevated)',
                      border:
                        '1px solid rgba(71,85,105,0.65)',
                      borderRadius: '12px',
                      color: 'var(--text)',
                      boxShadow:
                        '0 12px 30px rgba(0,0,0,0.25)',
                    }}
                    formatter={(value: any) => [
                      `${value}/100`,
                      'COT Score',
                    ]}
                  />

                  <Bar
                    dataKey="score"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={54}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={entry.fill}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}

            <div className="flex flex-wrap items-center justify-center gap-5 mt-4">
              <div className="flex items-center gap-2">
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    backgroundColor: '#22C55E',
                  }}
                />
                <span
                  className="text-[11px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Bullish · 60+
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    backgroundColor: '#F59E0B',
                  }}
                />
                <span
                  className="text-[11px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Neutral · 40–59
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    backgroundColor: '#EF4444',
                  }}
                />
                <span
                  className="text-[11px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Bearish · &lt;40
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            CURRENCY CARDS
        ============================================================ */}
        <section>
          <div className="flex items-end justify-between mb-4">
            <div>
              <p
                className="text-[10px] uppercase tracking-[0.16em] font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                Positioning by currency
              </p>

              <h2
                className="text-xl font-bold mt-1"
                style={{ color: 'var(--text)' }}
              >
                Current institutional exposure
              </h2>
            </div>

            <span
              className="hidden sm:block text-[10px]"
              style={{ color: '#475569' }}
            >
              Click a market to inspect its details
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="h-64 rounded-2xl animate-pulse"
                  style={{
                    backgroundColor:
                      'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.65)',
                    border:
                      '1px solid var(--border)',
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {cotData.map(d => {
                const hasScore =
                  d.cot_score !== null &&
                  d.cot_score !== undefined;

                const score = hasScore
                  ? d.cot_score
                  : 50;

                const color = getScoreColor(score);
                const sentiment =
                  getSentiment(score);

                const isSelected =
                  selected?.currency === d.currency;

                return (
                  <button
                    key={d.currency}
                    type="button"
                    onClick={() => setSelected(d)}
                    className="text-left rounded-2xl p-5 transition-all duration-200"
                    style={{
                      background: isSelected
                        ? 'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))'
                        : 'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
                      border: isSelected
                        ? '1px solid rgba(59,130,246,0.40)'
                        : '1px solid var(--border)',
                      boxShadow: isSelected
                        ? '0 12px 30px rgba(37,99,235,0.10)'
                        : 'none',
                    }}
                  >
                    {/* Card header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">
                          {CURRENCY_FLAGS[d.currency]}
                        </span>

                        <div>
                          <p
                            className="text-sm font-bold"
                            style={{
                              color: 'var(--text)',
                            }}
                          >
                            {d.currency}
                          </p>

                          <p
                            className="text-[10px] mt-0.5"
                            style={{
                              color: '#475569',
                            }}
                          >
                            {CURRENCY_NAMES[d.currency]}
                          </p>
                        </div>
                      </div>

                      {!hasScore && (
                        <span
                          className="px-2 py-1 rounded-full text-[9px] font-bold"
                          style={{
                            color: 'var(--text-muted)',
                            backgroundColor:
                              'rgba(100,116,139,0.08)',
                            border:
                              '1px solid rgba(100,116,139,0.14)',
                          }}
                        >
                          N/A
                        </span>
                      )}
                    </div>

                    {hasScore ? (
                      <>
                        {/* Score */}
                        <div className="flex items-end justify-between mt-6">
                          <div>
                            <span
                              className="text-4xl font-bold tracking-tight"
                              style={{
                                color: 'var(--text)',
                              }}
                            >
                              {Math.round(score)}
                            </span>

                            <span
                              className="text-xs ml-1"
                              style={{
                                color: '#475569',
                              }}
                            >
                              /100
                            </span>
                          </div>

                          <span
                            className="text-[10px] font-bold px-2.5 py-1 rounded-full"
                            style={{
                              color,
                              backgroundColor: `${color}12`,
                              border: `1px solid ${color}25`,
                            }}
                          >
                            {SENTIMENT_LABELS[
                              sentiment
                            ]}
                          </span>
                        </div>

                        {/* Score bar */}
                        <div
                          className="h-2 rounded-full overflow-hidden mt-4"
                          style={{
                            backgroundColor:
                              'var(--border)',
                          }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(
                                0,
                                Math.min(100, score)
                              )}%`,
                              background: `linear-gradient(90deg, ${color}, ${color}99)`,
                            }}
                          />
                        </div>

                        {/* Position data */}
                        <div
                          className="mt-5 pt-4 space-y-2.5"
                          style={{
                            borderTop:
                              '1px solid var(--border)',
                          }}
                        >
                          <div className="flex justify-between">
                            <span
                              className="text-[11px]"
                              style={{
                                color: 'var(--text-muted)',
                              }}
                            >
                              Net Position
                            </span>

                            <span
                              className="text-[11px] font-semibold"
                              style={{
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {formatNumber(
                                d.net_position
                              )}
                            </span>
                          </div>

                          <div className="flex justify-between">
                            <span
                              className="text-[11px]"
                              style={{
                                color: 'var(--text-muted)',
                              }}
                            >
                              Longs
                            </span>

                            <span
                              className="text-[11px] font-semibold"
                              style={{
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {formatNumber(
                                d.long_contracts
                              )}
                            </span>
                          </div>

                          <div className="flex justify-between">
                            <span
                              className="text-[11px]"
                              style={{
                                color: 'var(--text-muted)',
                              }}
                            >
                              Shorts
                            </span>

                            <span
                              className="text-[11px] font-semibold"
                              style={{
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {formatNumber(
                                d.short_contracts
                              )}
                            </span>
                          </div>

                          <div className="flex justify-between">
                            <span
                              className="text-[11px]"
                              style={{
                                color: 'var(--text-muted)',
                              }}
                            >
                              Weekly Change
                            </span>

                            <span
                              className="text-[11px] font-semibold"
                              style={{
                                color:
                                  d.net_change > 0
                                    ? '#22C55E'
                                    : d.net_change < 0
                                    ? '#EF4444'
                                    : 'var(--text-secondary)',
                              }}
                            >
                              {d.net_change > 0
                                ? '+'
                                : ''}
                              {formatNumber(
                                d.net_change
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Report date */}
                        <div className="flex items-center gap-1.5 mt-4">
                          <CalendarDays
                            size={11}
                            style={{
                              color: '#475569',
                            }}
                          />

                          <p
                            className="text-[10px]"
                            style={{
                              color: '#475569',
                            }}
                          >
                            Report:{' '}
                            {d.report_date
                              ? new Date(
                                  d.report_date
                                ).toLocaleDateString(
                                  'en-GB'
                                )
                              : '—'}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div
                        className="mt-7 rounded-xl p-4"
                        style={{
                          backgroundColor:
                            'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.50)',
                          border:
                            '1px solid var(--border)',
                        }}
                      >
                        <p
                          className="text-xs font-semibold"
                          style={{
                            color: 'var(--text-muted)',
                          }}
                        >
                          No futures contract data
                        </p>

                        <p
                          className="text-[10px] mt-1 leading-relaxed"
                          style={{
                            color: '#475569',
                          }}
                        >
                          Positioning data is not currently
                          available for this market.
                        </p>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* ============================================================
            SELECTED MARKET DETAIL
        ============================================================ */}
        {selected && selected.cot_score !== null && (
          <section
            className="rounded-2xl overflow-hidden"
            style={{
              background:
                'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
              border:
                '1px solid rgba(59,130,246,0.18)',
            }}
          >
            <div
              className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5"
              style={{
                borderBottom:
                  '1px solid var(--border)',
              }}
            >
              <div className="flex items-center gap-4">
                <span className="text-4xl">
                  {CURRENCY_FLAGS[selected.currency]}
                </span>

                <div>
                  <div className="flex items-center gap-3">
                    <h3
                      className="text-xl font-bold"
                      style={{ color: 'var(--text)' }}
                    >
                      {selected.currency}
                    </h3>

                    <span
                      className="text-[10px] font-bold px-2.5 py-1 rounded-full"
                      style={{
                        color: getScoreColor(
                          selected.cot_score
                        ),
                        backgroundColor: `${getScoreColor(
                          selected.cot_score
                        )}12`,
                      }}
                    >
                      {
                        SENTIMENT_LABELS[
                          getSentiment(
                            selected.cot_score
                          )
                        ]
                      }
                    </span>
                  </div>

                  <p
                    className="text-xs mt-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {CURRENCY_NAMES[selected.currency]} ·
                    institutional futures positioning
                  </p>
                </div>
              </div>

              <div className="text-left md:text-right">
                <p
                  className="text-[10px] uppercase tracking-wider font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  COT score
                </p>

                <p
                  className="text-3xl font-bold mt-1"
                  style={{
                    color: getScoreColor(
                      selected.cot_score
                    ),
                  }}
                >
                  {Math.round(selected.cot_score)}
                  <span
                    className="text-sm font-medium ml-1"
                    style={{ color: '#475569' }}
                  >
                    /100
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-slate-800/60">
              <div className="p-5">
                <p
                  className="text-[10px] uppercase tracking-wider font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Net position
                </p>

                <p
                  className="text-lg font-bold mt-2"
                  style={{
                    color:
                      selected.net_position > 0
                        ? '#22C55E'
                        : selected.net_position < 0
                        ? '#EF4444'
                        : 'var(--text-secondary)',
                  }}
                >
                  {selected.net_position > 0
                    ? '+'
                    : ''}
                  {formatNumber(
                    selected.net_position
                  )}
                </p>
              </div>

              <div className="p-5">
                <p
                  className="text-[10px] uppercase tracking-wider font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Long contracts
                </p>

                <p
                  className="text-lg font-bold mt-2"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {formatNumber(
                    selected.long_contracts
                  )}
                </p>
              </div>

              <div className="p-5">
                <p
                  className="text-[10px] uppercase tracking-wider font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Short contracts
                </p>

                <p
                  className="text-lg font-bold mt-2"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {formatNumber(
                    selected.short_contracts
                  )}
                </p>
              </div>

              <div className="p-5">
                <p
                  className="text-[10px] uppercase tracking-wider font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Weekly change
                </p>

                <p
                  className="text-lg font-bold mt-2"
                  style={{
                    color:
                      selected.net_change > 0
                        ? '#22C55E'
                        : selected.net_change < 0
                        ? '#EF4444'
                        : 'var(--text-secondary)',
                  }}
                >
                  {selected.net_change > 0
                    ? '+'
                    : ''}
                  {formatNumber(
                    selected.net_change
                  )}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            DATA SOURCE
        ============================================================ */}
        <section
          className="rounded-2xl p-5"
          style={{
            backgroundColor:
              'var(--bg-elevated)',
            border:
              '1px solid var(--border)',
          }}
        >
          <div className="flex items-start gap-3">
            <Database
              size={15}
              className="mt-0.5 shrink-0"
              style={{ color: '#475569' }}
            />

            <p
              className="text-[11px] leading-relaxed"
              style={{ color: 'var(--text-muted)' }}
            >
              <span
                className="font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Data source:
              </span>{' '}
              U.S. Commodity Futures Trading Commission
              (CFTC) — Legacy Futures Only report.
              Non-commercial positions represent
              speculative/institutional traders. Data is
              updated weekly every Friday. USD positioning
              reflects the U.S. Dollar Index futures.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};


export default COTPositioning;