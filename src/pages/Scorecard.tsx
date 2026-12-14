import React, { useCallback, useEffect, useMemo, useState } from 'react';
import TopBar from '../components/layout/TopBar';
import BiasTag from '../components/ui/BiasTag';
import ScoreGauge from '../components/ui/ScoreGauge';
import LoadingScreen from '../components/ui/LoadingScreen';
import LockedPage from '../components/ui/LockedPage';
import { usePlan } from '../hooks/usePlan';
import { getCurrencyScores, getCurrencyHistory } from '../services/api';
import { CurrencyScore } from '../types';
import { useNavigate } from 'react-router-dom';
import { formatNumber } from '../utils/formatNumber';

const CURRENCY_FLAGS: Record<string, string> = {
  USD: '🇺🇸',
  EUR: '🇪🇺',
  GBP: '🇬🇧',
  JPY: '🇯🇵',
  AUD: '🇦🇺',
  NZD: '🇳🇿',
  CAD: '🇨🇦',
  CHF: '🇨🇭',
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
};

const Scorecard: React.FC = () => {
  const { isFree, loading: planLoading } = usePlan();

  const [currencies, setCurrencies] = useState<CurrencyScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<CurrencyScore | null>(null);

  const [history, setHistory] = useState<any>({
    overall: [],
    cb: [],
    macro: [],
    cot: [],
  });

  const navigate = useNavigate();

  const [chartView, setChartView] = useState<
    'overall' | 'cb' | 'macro' | 'cot'
  >('overall');

  const chartData =
    chartView === 'overall'
      ? history.overall?.map((x: any) => ({
          date: x.score_date,
          score: x.overall_score,
        }))
      : chartView === 'cb'
        ? history.cb?.map((x: any) => ({
            date: x.source_date,
            score: x.overall_cb_score,
          }))
        : chartView === 'macro'
          ? history.macro?.map((x: any) => ({
              date: x.source_date,
              score: x.overall_macro_score,
            }))
          : history.cot?.map((x: any) => ({
              date: x.report_date,
              score: x.cot_score,
            }));

  const latestScore =
    chartData?.length
      ? chartData[chartData.length - 1].score
      : null;

  const previousScore =
    chartData?.length > 1
      ? chartData[chartData.length - 2].score
      : null;

  const scoreChange =
    latestScore !== null && previousScore !== null
      ? latestScore - previousScore
      : null;

  const latestCB =
    history.cb?.length
      ? history.cb[history.cb.length - 1]
      : null;

  const latestMacro =
    history.macro?.length
      ? history.macro[history.macro.length - 1]
      : null;

  const latestCOT =
    history.cot?.length
      ? history.cot[history.cot.length - 1]
      : null;

  const recentScores = chartData?.slice(-5) || [];

  const momentum =
    recentScores.length >= 5
      ? recentScores[recentScores.length - 1].score -
        recentScores[0].score
      : null;

  const momentumLabel =
    momentum === null
      ? null
      : momentum >= 5
        ? 'Bullish Momentum'
        : momentum <= -5
          ? 'Bearish Momentum'
          : 'Neutral Momentum';

    const fetchHistory = useCallback(async (currency: string) => {
    try {
      const res = await getCurrencyHistory(currency);

      setHistory({
        overall: res.data.overall_scores,
        cb: res.data.cb_scores,
        macro: res.data.macro_scores,
        cot: res.data.cot_scores,
      });
    } catch (err) {
      console.error('History fetch failed:', err);
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);

    try {
      const res = await getCurrencyScores();

      const sorted = res.data.sort(
        (a: CurrencyScore, b: CurrencyScore) =>
          b.overall_score - a.overall_score
      );

      setCurrencies(sorted);

      if (sorted.length > 0) {
        setSelected(sorted[0]);
        fetchHistory(sorted[0].currency);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [fetchHistory]);

    useEffect(() => {
    fetchData();
  }, [fetchData]);

  const scoreTone = (score: number) => {
    if (score >= 60) {
      return {
        text: '#22C55E',
        soft: 'rgba(34,197,94,0.12)',
        border: 'rgba(34,197,94,0.25)',
      };
    }

    if (score >= 45) {
      return {
        text: '#F59E0B',
        soft: 'rgba(245,158,11,0.12)',
        border: 'rgba(245,158,11,0.25)',
      };
    }

    return {
      text: '#EF4444',
      soft: 'rgba(239,68,68,0.12)',
      border: 'rgba(239,68,68,0.25)',
    };
  };

  const chartTone =
    latestScore !== null
      ? scoreTone(Number(latestScore))
      : {
          text: '#3B82F6',
          soft: 'rgba(59,130,246,0.12)',
          border: 'rgba(59,130,246,0.25)',
        };

  const chartPoints = useMemo(() => {
    if (!chartData?.length) return '';

    const width = 760;
    const height = 190;
    const paddingX = 10;
    const paddingY = 18;

    const points = chartData.map((item: any, index: number) => {
      const x =
        chartData.length === 1
          ? width / 2
          : paddingX +
            (index / (chartData.length - 1)) *
              (width - paddingX * 2);

      const score = Math.max(0, Math.min(100, Number(item.score) || 0));

      const y =
        height -
        paddingY -
        (score / 100) * (height - paddingY * 2);

      return `${x},${y}`;
    });

    return points.join(' ');
  }, [chartData]);

  const chartAreaPoints = useMemo(() => {
    if (!chartData?.length) return '';

    const width = 760;
    const height = 190;
    const paddingX = 10;
    const paddingY = 18;

    const points = chartData.map((item: any, index: number) => {
      const x =
        chartData.length === 1
          ? width / 2
          : paddingX +
            (index / (chartData.length - 1)) *
              (width - paddingX * 2);

      const score = Math.max(0, Math.min(100, Number(item.score) || 0));

      const y =
        height -
        paddingY -
        (score / 100) * (height - paddingY * 2);

      return `${x},${y}`;
    });

    return `10,172 ${points.join(' ')} 750,172`;
  }, [chartData]);

  const currentTabTitle =
    chartView === 'overall'
      ? 'Overall Score'
      : chartView === 'cb'
        ? 'Central Bank'
        : chartView === 'macro'
          ? 'Macro'
          : 'COT Positioning';

  const currentTabDescription =
    chartView === 'overall'
      ? 'Combined currency strength across central bank, macro and positioning inputs.'
      : chartView === 'cb'
        ? 'Central-bank stance, policy direction and forward guidance.'
        : chartView === 'macro'
          ? 'Inflation, growth and labour-market conditions.'
          : 'Institutional positioning from CFTC commitments data.';

  if (planLoading) {
    return <LoadingScreen label="Loading scorecard" />;
  }

  if (isFree) {
    return <LockedPage pageName="Scorecard" />;
  }

  if (loading && currencies.length === 0) {
    return <LoadingScreen label="Loading scorecard" />;
  }

  return (
    <div className="min-h-screen">
      <TopBar
        title="Currency Scorecard"
        subtitle="A live view of fundamental currency strength"
        onRefresh={fetchData}
        loading={loading}
      />

      <div className="p-5 lg:p-6 space-y-5">

        {/* ─────────────────────────────────────────────
            PAGE INTRO
        ───────────────────────────────────────────── */}
        <div
          className="relative overflow-hidden rounded-2xl p-5 lg:p-6"
          style={{
            background:
              'linear-gradient(135deg, rgba(30,41,59,0.98) 0%, color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.98) 58%, rgba(37,99,235,0.10) 100%)',
            border: '1px solid rgba(71,85,105,0.65)',
            boxShadow: '0 16px 40px rgba(0,0,0,0.18)',
          }}
        >
          <div
            className="absolute -right-20 -top-20 h-56 w-56 rounded-full blur-3xl"
            style={{
              background: 'rgba(59,130,246,0.12)',
            }}
          />

          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: '#22C55E',
                    boxShadow: '0 0 12px rgba(34,197,94,0.75)',
                  }}
                />
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.18em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Fundamental strength monitor
                </span>
              </div>

              <h1
                className="text-2xl lg:text-3xl font-bold tracking-tight"
                style={{ color: 'var(--text)' }}
              >
                Currency Scorecard
              </h1>

              <p
                className="text-sm mt-2 max-w-2xl leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                Compare the fundamental strength of the major currencies and
                drill into what is driving each score.
              </p>
            </div>

            <div
              className="flex items-center gap-3 rounded-xl px-4 py-3 shrink-0"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.72)',
                border: '1px solid rgba(71,85,105,0.55)',
              }}
            >
              <div className="text-right">
                <p
                  className="text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Currencies tracked
                </p>
                <p
                  className="text-xl font-bold mt-0.5"
                  style={{ color: 'var(--text)' }}
                >
                  {currencies.length}
                </p>
              </div>

              <div
                className="h-9 w-px"
                style={{ backgroundColor: 'var(--border)' }}
              />

              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Model
                </p>
                <p
                  className="text-sm font-semibold mt-0.5"
                  style={{ color: '#60A5FA' }}
                >
                  CB · Macro · COT
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────
            MAIN WORKSPACE
        ───────────────────────────────────────────── */}
        <div className="grid xl:grid-cols-[290px_minmax(0,1fr)] gap-5">

          {/* Currency ranking */}
          <div
            className="rounded-2xl overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              boxShadow: '0 12px 30px rgba(0,0,0,0.14)',
            }}
          >
            <div
              className="px-4 py-4"
              style={{
                borderBottom: '1px solid var(--border)',
                backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.35)',
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p
                    className="text-xs font-bold uppercase tracking-[0.14em]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Currency ranking
                  </p>
                  <p
                    className="text-[11px] mt-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Sorted by overall strength
                  </p>
                </div>

                <span
                  className="text-[10px] font-bold px-2 py-1 rounded-full"
                  style={{
                    color: '#60A5FA',
                    backgroundColor: 'rgba(59,130,246,0.10)',
                    border: '1px solid rgba(59,130,246,0.18)',
                  }}
                >
                  LIVE
                </span>
              </div>
            </div>

            <div className="p-2">
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <div
                    key={i}
                    className="h-[72px] rounded-xl mb-2 animate-pulse"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid #273449',
                    }}
                  />
                ))
              ) : (
                currencies.map((c, index) => {
                  const tone = scoreTone(c.overall_score);
                  const active = selected?.currency === c.currency;

                  return (
                    <button
                      key={c.currency}
                      onClick={() => {
                        setSelected(c);
                        setChartView('overall');
                        fetchHistory(c.currency);
                      }}
                      className="w-full text-left rounded-xl p-3 mb-2 transition-all duration-200"
                      style={{
                        background: active
                          ? 'linear-gradient(135deg, rgba(59,130,246,0.16), var(--bg-secondary))'
                          : 'var(--bg-elevated)',
                        border: active
                          ? '1px solid rgba(59,130,246,0.5)'
                          : '1px solid #273449',
                        boxShadow: active
                          ? '0 0 0 1px rgba(59,130,246,0.08), 0 8px 20px rgba(0,0,0,0.12)'
                          : 'none',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="text-[10px] font-bold w-5"
                          style={{ color: '#475569' }}
                        >
                          #{index + 1}
                        </span>

                        <span className="text-2xl">
                          {CURRENCY_FLAGS[c.currency]}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p
                              className="text-sm font-bold"
                              style={{ color: 'var(--text)' }}
                            >
                              {c.currency}
                            </p>

                            <span
                              className="text-[10px] hidden sm:inline"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {CURRENCY_NAMES[c.currency]}
                            </span>
                          </div>

                          <div className="mt-1">
                            <BiasTag
                              bias={c.bias}
                              size="sm"
                            />
                          </div>
                        </div>

                        <div className="text-right">
                          <p
                            className="text-lg font-bold"
                            style={{ color: tone.text }}
                          >
                            {Math.round(c.overall_score)}
                          </p>

                          <div
                            className="w-12 h-1.5 rounded-full mt-1 overflow-hidden"
                            style={{ backgroundColor: '#273449' }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, c.overall_score)
                                )}%`,
                                backgroundColor: tone.text,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Selected currency */}
          {selected && (
            <div className="min-w-0 space-y-5">

              {/* ─────────────────────────────────────
                  HERO SCORE
              ───────────────────────────────────── */}
              <div
                className="relative overflow-hidden rounded-2xl p-5 lg:p-6"
                style={{
                  background:
                    'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-elevated) 60%, rgba(37,99,235,0.12) 100%)',
                  border: '1px solid var(--border)',
                  boxShadow: '0 16px 36px rgba(0,0,0,0.16)',
                }}
              >
                <div
                  className="absolute right-0 top-0 h-40 w-40 rounded-full blur-3xl"
                  style={{
                    background: chartTone.soft,
                  }}
                />

                <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                  <div className="flex items-start gap-4">
                    <div
                      className="h-16 w-16 lg:h-20 lg:w-20 rounded-2xl flex items-center justify-center text-4xl lg:text-5xl"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.72)',
                        border: '1px solid var(--border)',
                        boxShadow: '0 10px 24px rgba(0,0,0,0.16)',
                      }}
                    >
                      {CURRENCY_FLAGS[selected.currency]}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="text-xs font-bold uppercase tracking-[0.18em]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Selected currency
                        </span>

                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: '#22C55E',
                            boxShadow: '0 0 8px rgba(34,197,94,0.65)',
                          }}
                        />
                      </div>

                      <h2
                        className="text-3xl lg:text-4xl font-black tracking-tight mt-1"
                        style={{ color: 'var(--text)' }}
                      >
                        {selected.currency}
                      </h2>

                      <p
                        className="text-sm mt-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {CURRENCY_NAMES[selected.currency]}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 mt-4">
                        <BiasTag
                          bias={selected.bias}
                          strength={selected.bias_strength}
                        />

                        <button
                          onClick={() =>
                            navigate(`/currencies/${selected.currency}`)
                          }
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all"
                          style={{
                            color: '#60A5FA',
                            backgroundColor: 'rgba(59,130,246,0.10)',
                            border: '1px solid rgba(59,130,246,0.25)',
                          }}
                        >
                          Full currency history
                          <span>→</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-5">
                    <div className="hidden sm:block text-right">
                      <p
                        className="text-[10px] uppercase tracking-[0.16em] font-bold"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Overall strength
                      </p>

                      <p
                        className="text-sm font-semibold mt-1"
                        style={{ color: chartTone.text }}
                      >
                        {selected.overall_score >= 60
                          ? 'Strong'
                          : selected.overall_score >= 45
                            ? 'Neutral'
                            : 'Weak'}
                      </p>
                    </div>

                    <ScoreGauge
                      score={selected.overall_score}
                      size="lg"
                      label="Overall Score"
                    />
                  </div>
                </div>
              </div>

              {/* ─────────────────────────────────────
                  COMPONENT SCORES
              ───────────────────────────────────── */}
              <div className="grid md:grid-cols-3 gap-4">

                <div
                  className="rounded-2xl p-5"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.14em]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Central Bank
                      </p>
                      <p
                        className="text-xs mt-1"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Policy stance
                      </p>
                    </div>

                    <span
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-sm"
                      style={{
                        color: '#60A5FA',
                        backgroundColor: 'rgba(59,130,246,0.10)',
                        border: '1px solid rgba(59,130,246,0.18)',
                      }}
                    >
                      CB
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p
                        className="text-3xl font-black"
                        style={{ color: 'var(--text)' }}
                      >
                        {Math.round(selected.cb_score)}
                      </p>
                      <p
                        className="text-[11px] mt-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        / 100
                      </p>
                    </div>

                    <ScoreGauge
                      score={selected.cb_score}
                      size="sm"
                    />
                  </div>

                  <div
                    className="mt-4 h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-elevated)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${selected.cb_score}%`,
                        background:
                          'linear-gradient(90deg, #2563EB, #60A5FA)',
                      }}
                    />
                  </div>

                  <p
                    className="text-[11px] leading-relaxed mt-3"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Rate direction, policy stance and forward guidance.
                  </p>
                </div>

                <div
                  className="rounded-2xl p-5"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.14em]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Macroeconomic
                      </p>
                      <p
                        className="text-xs mt-1"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Economic pressure
                      </p>
                    </div>

                    <span
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-sm"
                      style={{
                        color: '#22C55E',
                        backgroundColor: 'rgba(34,197,94,0.10)',
                        border: '1px solid rgba(34,197,94,0.18)',
                      }}
                    >
                      M
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p
                        className="text-3xl font-black"
                        style={{ color: 'var(--text)' }}
                      >
                        {Math.round(selected.macro_score)}
                      </p>
                      <p
                        className="text-[11px] mt-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        / 100
                      </p>
                    </div>

                    <ScoreGauge
                      score={selected.macro_score}
                      size="sm"
                    />
                  </div>

                  <div
                    className="mt-4 h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-elevated)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${selected.macro_score}%`,
                        background:
                          'linear-gradient(90deg, #16A34A, #4ADE80)',
                      }}
                    />
                  </div>

                  <p
                    className="text-[11px] leading-relaxed mt-3"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Inflation, GDP growth and unemployment.
                  </p>
                </div>

                <div
                  className="rounded-2xl p-5"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.14em]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        COT Positioning
                      </p>
                      <p
                        className="text-xs mt-1"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Institutional positioning
                      </p>
                    </div>

                    <span
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-sm"
                      style={{
                        color: '#F59E0B',
                        backgroundColor: 'rgba(245,158,11,0.10)',
                        border: '1px solid rgba(245,158,11,0.18)',
                      }}
                    >
                      COT
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p
                        className="text-3xl font-black"
                        style={{ color: 'var(--text)' }}
                      >
                        {selected.cot_score
                          ? Math.round(selected.cot_score)
                          : 'N/A'}
                      </p>

                      <p
                        className="text-[11px] mt-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        / 100
                      </p>
                    </div>

                    <ScoreGauge
                      score={selected.cot_score ?? 50}
                      size="sm"
                    />
                  </div>

                  <div
                    className="mt-4 h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-elevated)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${selected.cot_score ?? 0}%`,
                        background:
                          'linear-gradient(90deg, #D97706, #FBBF24)',
                      }}
                    />
                  </div>

                  <p
                    className="text-[11px] leading-relaxed mt-3"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    CFTC non-commercial positioning data.
                  </p>
                </div>
              </div>

              {/* ─────────────────────────────────────
                  HISTORY / CHART
              ───────────────────────────────────── */}
              <div
                className="rounded-2xl overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  boxShadow: '0 12px 30px rgba(0,0,0,0.12)',
                }}
              >
                <div className="p-5 lg:p-6">

                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: chartTone.text,
                            boxShadow: `0 0 10px ${chartTone.text}`,
                          }}
                        />

                        <p
                          className="text-[10px] font-bold uppercase tracking-[0.16em]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Historical movement
                        </p>
                      </div>

                      <h3
                        className="text-xl font-bold mt-2"
                        style={{ color: 'var(--text)' }}
                      >
                        {currentTabTitle} history
                      </h3>

                      <p
                        className="text-xs mt-1 max-w-xl"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {currentTabDescription}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {(
                        [
                          ['overall', 'Overall'],
                          ['cb', 'Central Bank'],
                          ['macro', 'Macro'],
                          ['cot', 'COT'],
                        ] as const
                      ).map(([key, label]) => {
                        const active = chartView === key;

                        return (
                          <button
                            key={key}
                            onClick={() => setChartView(key)}
                            className="px-3 py-2 rounded-lg text-xs font-bold transition-all"
                            style={{
                              color: active ? '#F8FAFC' : 'var(--text-secondary)',
                              backgroundColor: active
                                ? '#2563EB'
                                : 'var(--bg-elevated)',
                              border: active
                                ? '1px solid #3B82F6'
                                : '1px solid var(--border)',
                              boxShadow: active
                                ? '0 6px 16px rgba(37,99,235,0.22)'
                                : 'none',
                            }}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Chart stats */}
                  <div className="grid sm:grid-cols-3 gap-3 mt-6">

                    <div
                      className="rounded-xl p-4"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid #273449',
                      }}
                    >
                      <p
                        className="text-[10px] uppercase tracking-wider font-bold"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Current
                      </p>

                      <div className="flex items-end justify-between mt-1">
                        <p
                          className="text-2xl font-black"
                          style={{ color: chartTone.text }}
                        >
                          {latestScore !== null
                            ? formatNumber(latestScore)
                            : '—'}
                        </p>

                        {scoreChange !== null && (
                          <span
                            className="text-xs font-bold mb-1"
                            style={{
                              color:
                                scoreChange >= 0
                                  ? '#22C55E'
                                  : '#EF4444',
                            }}
                          >
                            {scoreChange >= 0 ? '▲' : '▼'}{' '}
                            {formatNumber(Math.abs(scoreChange))}
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="rounded-xl p-4"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid #273449',
                      }}
                    >
                      <p
                        className="text-[10px] uppercase tracking-wider font-bold"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Momentum
                      </p>

                      <p
                        className="text-sm font-bold mt-2"
                        style={{
                          color:
                            momentum === null
                              ? 'var(--text-muted)'
                              : momentum >= 5
                                ? '#22C55E'
                                : momentum <= -5
                                  ? '#EF4444'
                                  : '#F59E0B',
                        }}
                      >
                        {momentumLabel || 'Not enough data'}
                      </p>

                      {momentum !== null && (
                        <p
                          className="text-[11px] mt-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {momentum >= 0 ? '+' : ''}
                          {formatNumber(momentum)} pts over last{' '}
                          {recentScores.length} readings
                        </p>
                      )}
                    </div>

                    <div
                      className="rounded-xl p-4"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid #273449',
                      }}
                    >
                      <p
                        className="text-[10px] uppercase tracking-wider font-bold"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Observations
                      </p>

                      <p
                        className="text-2xl font-black mt-1"
                        style={{ color: 'var(--text)' }}
                      >
                        {chartData?.length ?? 0}
                      </p>

                      <p
                        className="text-[11px] mt-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        tracked readings
                      </p>
                    </div>
                  </div>

                  {/* Visual chart */}
                  <div
                    className="relative mt-5 rounded-xl overflow-hidden"
                    style={{
                      height: 230,
                      background:
                        'linear-gradient(180deg, color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.95), color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.72))',
                      border: '1px solid #273449',
                    }}
                  >
                    {chartData?.length ? (
                      <>
                        <div className="absolute inset-0 flex flex-col justify-between py-5 px-4 pointer-events-none">
                          {[100, 75, 50, 25, 0].map(value => (
                            <div
                              key={value}
                              className="flex items-center gap-3"
                            >
                              <span
                                className="w-7 text-[9px] font-medium"
                                style={{ color: '#475569' }}
                              >
                                {value}
                              </span>

                              <div
                                className="flex-1 border-t"
                                style={{
                                  borderColor:
                                    'var(--border)',
                                }}
                              />
                            </div>
                          ))}
                        </div>

                        <svg
                          viewBox="0 0 760 190"
                          preserveAspectRatio="none"
                          className="absolute left-10 right-4 top-5 bottom-5 w-[calc(100%-56px)] h-[calc(100%-40px)]"
                        >
                          <polygon
                            points={chartAreaPoints}
                            fill={chartTone.soft}
                          />

                          <polyline
                            points={chartPoints}
                            fill="none"
                            stroke={chartTone.text}
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            vectorEffect="non-scaling-stroke"
                          />

                          {chartData.map((item: any, index: number) => {
                            const width = 760;
                            const height = 190;
                            const paddingX = 10;
                            const paddingY = 18;

                            const x =
                              chartData.length === 1
                                ? width / 2
                                : paddingX +
                                  (index /
                                    (chartData.length - 1)) *
                                    (width - paddingX * 2);

                            const score = Math.max(
                              0,
                              Math.min(
                                100,
                                Number(item.score) || 0
                              )
                            );

                            const y =
                              height -
                              paddingY -
                              (score / 100) *
                                (height - paddingY * 2);

                            return (
                              <circle
                                key={`${item.date}-${index}`}
                                cx={x}
                                cy={y}
                                r="4"
                                fill={chartTone.text}
                                stroke="var(--bg-elevated)"
                                strokeWidth="2"
                                vectorEffect="non-scaling-stroke"
                              />
                            );
                          })}
                        </svg>

                        <div className="absolute bottom-2 left-12 right-4 flex justify-between">
                          {chartData.length > 0 && (
                            <>
                              <span
                                className="text-[9px]"
                                style={{ color: '#475569' }}
                              >
                                {chartData[0].date}
                              </span>

                              <span
                                className="text-[9px]"
                                style={{ color: '#475569' }}
                              >
                                {
                                  chartData[
                                    chartData.length - 1
                                  ].date
                                }
                              </span>
                            </>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="h-full flex items-center justify-center">
                        <div className="text-center">
                          <p
                            className="text-sm font-semibold"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            No historical data available
                          </p>

                          <p
                            className="text-xs mt-1"
                            style={{ color: '#475569' }}
                          >
                            Historical readings will appear here.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-4">
                    <p
                      className="text-[11px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {chartView === 'overall'
                        ? `${history.overall?.length ?? 0} observations`
                        : chartView === 'cb'
                          ? `${history.cb?.length ?? 0} central bank decisions tracked`
                          : chartView === 'macro'
                            ? `${history.macro?.length ?? 0} macro updates tracked`
                            : `${history.cot?.length ?? 0} COT reports tracked`}
                    </p>

                    <p
                      className="text-[11px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Last updated:{' '}
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {new Date(
                          selected.updated_at
                        ).toLocaleString('en-GB')}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* ─────────────────────────────────────
                  LATEST READING
              ───────────────────────────────────── */}
              <div
                className="rounded-2xl overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                }}
              >
                <div
                  className="px-5 py-4 flex items-center justify-between"
                  style={{
                    borderBottom: '1px solid var(--border)',
                    backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.3)',
                  }}
                >
                  <div>
                    <p
                      className="text-[10px] font-bold uppercase tracking-[0.16em]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Latest reading
                    </p>

                    <h3
                      className="text-lg font-bold mt-1"
                      style={{ color: 'var(--text)' }}
                    >
                      {currentTabTitle}
                    </h3>
                  </div>

                  <div
                    className="px-3 py-2 rounded-lg text-xs font-bold"
                    style={{
                      color: chartTone.text,
                      backgroundColor: chartTone.soft,
                      border: `1px solid ${chartTone.border}`,
                    }}
                  >
                    {latestScore !== null
                      ? `${formatNumber(latestScore)} / 100`
                      : 'No score'}
                  </div>
                </div>

                <div className="p-5">
                  {chartView === 'overall' && (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      {[
                        ['Overall Score', selected.overall_score],
                        ['CB Score', selected.cb_score],
                        ['Macro Score', selected.macro_score],
                        ['COT Score', selected.cot_score],
                        ['Score Date', selected.score_date],
                      ].map(([label, value]) => (
                        <div
                          key={String(label)}
                          className="rounded-xl p-4"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid #273449',
                          }}
                        >
                          <p
                            className="text-[10px] uppercase tracking-wider font-bold"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {label}
                          </p>

                          <p
                            className="text-base font-bold mt-2"
                            style={{ color: 'var(--text)' }}
                          >
                            {typeof value === 'number'
                              ? formatNumber(value)
                              : value || '—'}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {chartView === 'cb' && latestCB && (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">

                      <div
                        className="rounded-xl p-4"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid #273449',
                        }}
                      >
                        <p
                          className="text-[10px] uppercase tracking-wider font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Policy rate
                        </p>

                        <p
                          className="text-xl font-bold mt-2"
                          style={{ color: 'var(--text)' }}
                        >
                          {formatNumber(latestCB.current_rate)}%
                        </p>
                      </div>

                      <div
                        className="rounded-xl p-4"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid #273449',
                        }}
                      >
                        <p
                          className="text-[10px] uppercase tracking-wider font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Decision
                        </p>

                        <p
                          className="text-sm font-bold mt-2"
                          style={{ color: 'var(--text)' }}
                        >
                          {latestCB.rate_decision || '—'}
                        </p>
                      </div>

                      <div
                        className="rounded-xl p-4"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid #273449',
                        }}
                      >
                        <p
                          className="text-[10px] uppercase tracking-wider font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Tone
                        </p>

                        <span
                          className="inline-flex rounded-full px-3 py-1.5 text-xs font-bold mt-2"
                          style={{
                            color:
                              latestCB.tone === 'hawkish'
                                ? '#4ADE80'
                                : latestCB.tone === 'dovish'
                                  ? '#F87171'
                                  : 'var(--text-secondary)',
                            backgroundColor:
                              latestCB.tone === 'hawkish'
                                ? 'rgba(34,197,94,0.12)'
                                : latestCB.tone === 'dovish'
                                  ? 'rgba(239,68,68,0.12)'
                                  : 'rgba(100,116,139,0.12)',
                          }}
                        >
                          {latestCB.tone || 'neutral'}
                        </span>
                      </div>

                      <div
                        className="rounded-xl p-4"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid #273449',
                        }}
                      >
                        <p
                          className="text-[10px] uppercase tracking-wider font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Guidance
                        </p>

                        <span
                          className="inline-flex rounded-full px-3 py-1.5 text-xs font-bold mt-2"
                          style={{
                            color:
                              latestCB.guidance === 'tightening'
                                ? '#4ADE80'
                                : latestCB.guidance === 'easing'
                                  ? '#F87171'
                                  : 'var(--text-secondary)',
                            backgroundColor:
                              latestCB.guidance === 'tightening'
                                ? 'rgba(34,197,94,0.12)'
                                : latestCB.guidance === 'easing'
                                  ? 'rgba(239,68,68,0.12)'
                                  : 'rgba(100,116,139,0.12)',
                          }}
                        >
                          {latestCB.guidance || 'neutral'}
                        </span>
                      </div>

                      <div
                        className="rounded-xl p-4"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid #273449',
                        }}
                      >
                        <p
                          className="text-[10px] uppercase tracking-wider font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Source date
                        </p>

                        <p
                          className="text-sm font-bold mt-2"
                          style={{ color: 'var(--text)' }}
                        >
                          {latestCB.source_date || '—'}
                        </p>
                      </div>

                      <div
                        className="sm:col-span-2 lg:col-span-1 rounded-xl p-4"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid #273449',
                        }}
                      >
                        <p
                          className="text-[10px] uppercase tracking-wider font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          AI summary
                        </p>

                        <p
                          className="text-xs leading-relaxed mt-2"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {latestCB.ai_summary || 'No summary available.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {chartView === 'macro' && latestMacro && (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {[
                        ['Headline CPI', latestMacro.cpi, '%'],
                        ['Core CPI', latestMacro.core_cpi, '%'],
                        ['Inflation Signal', latestMacro.inflation_signal, '/100'],
                        ['GDP Growth', latestMacro.gdp_growth, '%'],
                        ['Unemployment', latestMacro.unemployment, '%'],
                        ['Source Date', latestMacro.source_date, ''],
                      ].map(([label, value, suffix]) => (
                        <div
                          key={String(label)}
                          className="rounded-xl p-4"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid #273449',
                          }}
                        >
                          <p
                            className="text-[10px] uppercase tracking-wider font-bold"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {label}
                          </p>

                          <p
                            className="text-xl font-bold mt-2"
                            style={{ color: 'var(--text)' }}
                          >
                            {value !== null && value !== undefined
                              ? `${formatNumber(value as number)}${suffix}`
                              : '—'}
                          </p>
                        </div>
                      ))}

                      {selected.currency === 'CAD' && (
                        <>
                          {[
                            ['CPI-Trim', latestMacro.cad_cpi_trim],
                            ['CPI-Median', latestMacro.cad_cpi_median],
                            ['CPI-Common', latestMacro.cad_cpi_common],
                          ].map(([label, value]) => (
                            <div
                              key={String(label)}
                              className="rounded-xl p-4"
                              style={{
                                backgroundColor: 'var(--bg-elevated)',
                                border: '1px solid #273449',
                              }}
                            >
                              <p
                                className="text-[10px] uppercase tracking-wider font-bold"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {label}
                              </p>

                              <p
                                className="text-xl font-bold mt-2"
                                style={{ color: 'var(--text)' }}
                              >
                                {value !== null && value !== undefined
                                  ? `${formatNumber(value as number)}%`
                                  : '—'}
                              </p>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  )}

                  {chartView === 'cot' && latestCOT && (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">

                      <div
                        className="rounded-xl p-4"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid #273449',
                        }}
                      >
                        <p
                          className="text-[10px] uppercase tracking-wider font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Sentiment
                        </p>

                        <span
                          className="inline-flex rounded-full px-3 py-1.5 text-xs font-bold mt-2"
                          style={{
                            color:
                              latestCOT.sentiment?.includes('bullish')
                                ? '#4ADE80'
                                : latestCOT.sentiment?.includes('bearish')
                                  ? '#F87171'
                                  : 'var(--text-secondary)',
                            backgroundColor:
                              latestCOT.sentiment?.includes('bullish')
                                ? 'rgba(34,197,94,0.12)'
                                : latestCOT.sentiment?.includes('bearish')
                                  ? 'rgba(239,68,68,0.12)'
                                  : 'rgba(100,116,139,0.12)',
                          }}
                        >
                          {latestCOT.sentiment
                            ?.replace('_', ' ') || 'neutral'}
                        </span>
                      </div>

                      {[
                        ['Net Position', latestCOT.net_position],
                        ['Long Contracts', latestCOT.long_contracts],
                        ['Short Contracts', latestCOT.short_contracts],
                        ['Net Change', latestCOT.net_change],
                        ['Report Date', latestCOT.report_date],
                      ].map(([label, value]) => (
                        <div
                          key={String(label)}
                          className="rounded-xl p-4"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid #273449',
                          }}
                        >
                          <p
                            className="text-[10px] uppercase tracking-wider font-bold"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {label}
                          </p>

                          <p
                            className="text-lg font-bold mt-2"
                            style={{ color: 'var(--text)' }}
                          >
                            {typeof value === 'number'
                              ? value.toLocaleString()
                              : value || '—'}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {!latestCB &&
                    !latestMacro &&
                    !latestCOT &&
                    chartView !== 'overall' && (
                      <div
                        className="rounded-xl p-8 text-center"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid #273449',
                        }}
                      >
                        <p
                          className="text-sm font-semibold"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          No latest reading available.
                        </p>
                      </div>
                    )}
                </div>
              </div>

              {/* ─────────────────────────────────────
                  SCORE COMPOSITION
              ───────────────────────────────────── */}
              <div
                className="rounded-2xl p-5 lg:p-6"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                }}
              >
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div>
                    <p
                      className="text-[10px] font-bold uppercase tracking-[0.16em]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Score composition
                    </p>

                    <h3
                      className="text-lg font-bold mt-1"
                      style={{ color: 'var(--text)' }}
                    >
                      What is driving {selected.currency}?
                    </h3>
                  </div>


                </div>

                <p
                  className="text-xs leading-relaxed mb-6 max-w-3xl"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Each component is scored from 0–100 and feeds into the
                  overall currency score.
                </p>

                <div className="space-y-5">

                  {/* CB */}
                  <div>
                    <div className="flex items-end justify-between mb-2">
                      <div>
                        <p
                          className="text-sm font-semibold"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Central Bank
                        </p>
                      </div>

                      <p
                        className="text-sm font-bold"
                        style={{ color: '#60A5FA' }}
                      >
                        {Math.round(selected.cb_score)}/100
                      </p>
                    </div>

                    <div
                      className="h-3 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${selected.cb_score}%`,
                          background:
                            'linear-gradient(90deg, #2563EB, #60A5FA)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Macro */}
                  <div>
                    <div className="flex items-end justify-between mb-2">
                      <div>
                        <p
                          className="text-sm font-semibold"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Macroeconomic
                        </p>
                      </div>

                      <p
                        className="text-sm font-bold"
                        style={{ color: '#22C55E' }}
                      >
                        {Math.round(selected.macro_score)}/100
                      </p>
                    </div>

                    <div
                      className="h-3 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${selected.macro_score}%`,
                          background:
                            'linear-gradient(90deg, #16A34A, #4ADE80)',
                        }}
                      />
                    </div>
                  </div>

                  {/* COT */}
                  <div>
                    <div className="flex items-end justify-between mb-2">
                      <div>
                        <p
                          className="text-sm font-semibold"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          COT Positioning
                        </p>
                      </div>

                      <p
                        className="text-sm font-bold"
                        style={{ color: '#F59E0B' }}
                      >
                        {selected.cot_score
                          ? Math.round(selected.cot_score)
                          : 'N/A'}
                        /100
                      </p>
                    </div>

                    <div
                      className="h-3 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${selected.cot_score ?? 0}%`,
                          background:
                            'linear-gradient(90deg, #D97706, #FBBF24)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  className="mt-6 pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  style={{
                    borderTop: '1px solid var(--border)',
                  }}
                >
                  <p
                    className="text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Current overall score
                  </p>

                  <div className="flex items-center gap-3">
                    <span
                      className="text-2xl font-black"
                      style={{ color: chartTone.text }}
                    >
                      {formatNumber(selected.overall_score)}
                    </span>

                    <span
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full"
                      style={{
                        color: chartTone.text,
                        backgroundColor: chartTone.soft,
                        border: `1px solid ${chartTone.border}`,
                      }}
                    >
                      Overall
                    </span>
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Scorecard;