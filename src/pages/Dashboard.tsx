import React, { useEffect, useState } from 'react';
import LoadingScreen from '../components/ui/LoadingScreen';
import TopBar from '../components/layout/TopBar';
import CurrencyCard from '../components/ui/CurrencyCard';
import {
  getCurrencyScores,
  getTopPairs,
  getRiskSentiment,
  getCBSchedule,
  getNewsFeed,
} from '../services/api';
import { CurrencyScore, PairScore } from '../types';
import { useNavigate } from 'react-router-dom';
import { usePlan } from '../hooks/usePlan';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarClock,
  ChevronRight,
  Gauge,
  Lock,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { getCache, setCache, invalidateCache, isStale } from '../lib/dataCache';
import JournalSummaryCard from '../components/ui/JournalSummaryCard';
import DashboardInsights from '../components/ui/DashboardInsights';

const Dashboard: React.FC = () => {
  const { isFree, loading: planLoading } = usePlan();

  type DashboardCache = {
    currencies: CurrencyScore[];
    topPairs: PairScore[];
    riskSentiment: any;
    cbSchedule: any[];
    newsFeed: any[];
  };

    const isDashboardCache = (value: unknown): value is DashboardCache => {
    if (!value || typeof value !== 'object') return false;

    const cache = value as DashboardCache;

    return (
      Array.isArray(cache.currencies) &&
      Array.isArray(cache.topPairs) &&
      Array.isArray(cache.cbSchedule) &&
      Array.isArray(cache.newsFeed)
    );
  };

  const readDashboardCache = (key: string): DashboardCache | null => {
    const cached = getCache<unknown>(key);

    if (cached === null) return null;
    if (isDashboardCache(cached)) return cached;

    invalidateCache(key);
    return null;
  };

  const initialDash =
    readDashboardCache('dashboard:free') ||
    readDashboardCache('dashboard:pro');

  const [currencies, setCurrencies] = useState<CurrencyScore[]>(
    initialDash?.currencies ?? []
  );
  const [topPairs, setTopPairs] = useState<PairScore[]>(
    initialDash?.topPairs ?? []
  );
  const [riskSentiment, setRiskSentiment] = useState<any>(
    initialDash?.riskSentiment ?? null
  );
  const [cbSchedule, setCbSchedule] = useState<any[]>(
    initialDash?.cbSchedule ?? []
  );
  const [loading, setLoading] = useState(!initialDash);
  const [error, setError] = useState<string | null>(null);
  const [newsFeed, setNewsFeed] = useState<any[]>(
    initialDash?.newsFeed ?? []
  );

  const navigate = useNavigate();

  

    const fetchData = async (force = false) => {
    const key = `dashboard:${isFree ? 'free' : 'pro'}`;

    if (force) {
      invalidateCache(key);
      try {
        const { clearApiCache } = await import('../services/api');
        clearApiCache();
      } catch {
        /* ignore */
      }
    }

    const cached = readDashboardCache(key);
    if (cached && !force) {
      setCurrencies(cached.currencies);
      setTopPairs(cached.topPairs);
      setRiskSentiment(cached.riskSentiment);
      setCbSchedule(cached.cbSchedule);
      setNewsFeed(cached.newsFeed);
      setLoading(false);

      if (!isStale(key)) {
        return;
      }
    } else if (!cached) {
      setLoading(true);
    }

    setError(null);

    try {
      const [currencyRes, newsRes] = await Promise.all([
        getCurrencyScores(),
        getNewsFeed(),
      ]);

      let nextTopPairs: PairScore[] = [];
      let nextRisk: any = null;
      let nextSchedule: any[] = [];

      if (!isFree) {
        const [pairsRes, riskRes, scheduleRes] = await Promise.all([
          getTopPairs(),
          getRiskSentiment(),
          getCBSchedule(),
        ]);

        nextTopPairs = pairsRes.data.top_pairs;
        nextRisk = riskRes.data;
        nextSchedule = scheduleRes.data.schedule;
      }

      const payload: DashboardCache = {
        currencies: currencyRes.data,
        topPairs: nextTopPairs,
        riskSentiment: nextRisk,
        cbSchedule: nextSchedule,
        newsFeed: newsRes.data,
      };

      setCurrencies(payload.currencies);
      setTopPairs(payload.topPairs);
      setRiskSentiment(payload.riskSentiment);
      setCbSchedule(payload.cbSchedule);
      setNewsFeed(payload.newsFeed);
      setCache(key, payload);
    } catch (err) {
      console.error('Dashboard data load failed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!planLoading) {
      fetchData(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFree, planLoading]);

  if (planLoading) {
    return <LoadingScreen label="Loading dashboard" />;
  }

  if (loading && currencies.length === 0) {
    return <LoadingScreen label="Loading dashboard" />;
  }

  /*
   * ============================================================
   * FREE DASHBOARD
   * ============================================================
   */
  if (isFree) {
    const gbp = currencies.find(c => c.currency === 'GBP');
    const usd = currencies.find(c => c.currency === 'USD');

    const pairBias =
      gbp && usd
        ? gbp.overall_score > usd.overall_score
          ? 'long'
          : gbp.overall_score < usd.overall_score
            ? 'short'
            : 'neutral'
        : 'neutral';

    const pairDivergence =
      gbp && usd
        ? Math.abs(gbp.overall_score - usd.overall_score)
        : null;

    const pairLabel =
      pairDivergence === null
        ? '—'
        : pairDivergence >= 30
          ? 'Extreme'
          : pairDivergence >= 20
            ? 'High'
            : pairDivergence >= 10
              ? 'Moderate'
              : 'Low';

    const gbpUsdNews = newsFeed.filter(
      item => item.currency === 'GBP' || item.currency === 'USD'
    );

    const lockedCurrencies = [
      'EUR',
      'JPY',
      'AUD',
      'NZD',
      'CAD',
      'CHF',
    ];

    const biasColor =
      pairBias === 'long'
        ? '#22C55E'
        : pairBias === 'short'
          ? '#EF4444'
          : '#F59E0B';

    return (
      <div className="min-h-screen w-full overflow-x-hidden">
        <TopBar
          title="Dashboard"
          subtitle="GBP/USD Fundamental Overview"
          onRefresh={() => fetchData(true)}
          loading={loading}
        />

        <main className="p-4 sm:p-6 lg:p-7 space-y-6">
          {/* =====================================================
              FREE HERO SNAPSHOT
          ====================================================== */}
          <section
            className="relative overflow-hidden rounded-2xl p-5 sm:p-6"
            style={{
              background:
                'radial-gradient(circle at 85% 20%, rgba(59,130,246,0.12), transparent 30%), radial-gradient(circle at 15% 100%, rgba(45,212,191,0.08), transparent 35%), linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-primary) 55%, var(--bg-elevated) 100%)',
              border: '1px solid rgba(96,165,250,0.18)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.22)',
            }}
          >
            <div className="absolute -right-24 -top-24 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl" />
            <div className="absolute -left-24 -bottom-24 w-64 h-64 rounded-full bg-cyan-400/5 blur-3xl" />

            <div className="relative flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.16em]"
                    style={{
                      color: '#60A5FA',
                      backgroundColor: 'rgba(59,130,246,0.10)',
                      border: '1px solid rgba(59,130,246,0.18)',
                    }}
                  >
                    <Activity size={12} />
                    Live fundamental snapshot
                  </span>

                  <span
                    className="w-1.5 h-1.5 rounded-full animate-pulse"
                    style={{
                      backgroundColor: '#22C55E',
                      boxShadow: '0 0 10px rgba(34,197,94,0.7)',
                    }}
                  />
                </div>

                <h1
                  className="text-2xl sm:text-3xl font-bold tracking-tight"
                  style={{ color: 'var(--text)' }}
                >
                  GBP/USD
                  <span
                    className="ml-2 font-medium"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    fundamental bias
                  </span>
                </h1>

                <p
                  className="text-sm mt-2 max-w-xl"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  A live view of the relative fundamental strength between
                  sterling and the US dollar.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch gap-3">
                <div
                  className="rounded-xl px-5 py-4 min-w-[150px]"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.72)',
                    border: '1px solid rgba(148,163,184,0.12)',
                  }}
                >
                  <div className="flex items-center justify-between gap-5">
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      GBP
                    </span>

                    <span style={{ color: '#22C55E' }}>🇬🇧</span>
                  </div>

                  <p
                    className="text-3xl font-bold mt-2"
                    style={{ color: 'var(--text)' }}
                  >
                    {gbp ? Math.round(gbp.overall_score) : '—'}
                  </p>

                  <p
                    className="text-[11px] font-semibold mt-1"
                    style={{
                      color:
                        gbp?.bias === 'bullish'
                          ? '#22C55E'
                          : gbp?.bias === 'bearish'
                            ? '#EF4444'
                            : '#F59E0B',
                    }}
                  >
                    {gbp?.bias_strength || gbp?.bias || 'Pending'}
                  </p>
                </div>

                <div
                  className="rounded-xl px-5 py-4 min-w-[150px]"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.72)',
                    border: '1px solid rgba(148,163,184,0.12)',
                  }}
                >
                  <div className="flex items-center justify-between gap-5">
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      USD
                    </span>

                    <span>🇺🇸</span>
                  </div>

                  <p
                    className="text-3xl font-bold mt-2"
                    style={{ color: 'var(--text)' }}
                  >
                    {usd ? Math.round(usd.overall_score) : '—'}
                  </p>

                  <p
                    className="text-[11px] font-semibold mt-1"
                    style={{
                      color:
                        usd?.bias === 'bullish'
                          ? '#22C55E'
                          : usd?.bias === 'bearish'
                            ? '#EF4444'
                            : '#F59E0B',
                    }}
                  >
                    {usd?.bias_strength || usd?.bias || 'Pending'}
                  </p>
                </div>

                <div
                  className="rounded-xl px-5 py-4 min-w-[170px]"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.72)',
                    border: `1px solid ${biasColor}35`,
                  }}
                >
                  <div className="flex items-center justify-between gap-5">
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Bias
                    </span>

                    {pairBias === 'long' ? (
                      <ArrowUpRight size={16} style={{ color: biasColor }} />
                    ) : pairBias === 'short' ? (
                      <ArrowDownRight size={16} style={{ color: biasColor }} />
                    ) : null}
                  </div>

                  <p
                    className="text-xl font-bold mt-3"
                    style={{ color: biasColor }}
                  >
                    {pairBias === 'long'
                      ? 'Long Bias'
                      : pairBias === 'short'
                        ? 'Short Bias'
                        : 'Neutral'}
                  </p>

                  <p
                    className="text-[11px] mt-1"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {pairDivergence !== null
                      ? `${pairDivergence.toFixed(1)} pts divergence · ${pairLabel}`
                      : 'Awaiting scores'}
                  </p>
                </div>
              </div>
            </div>

            <div className="relative mt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-[0.15em]" style={{ color: 'var(--text-muted)' }}>
                  Relative strength
                </span>

                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {pairDivergence !== null
                    ? `${pairDivergence.toFixed(1)} pts`
                    : '—'}
                </span>
              </div>

              <div
                className="h-2 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--bg-secondary)' }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(5, pairDivergence ?? 0) * 2
                    )}%`,
                    background:
                      pairBias === 'short'
                        ? 'linear-gradient(90deg, #EF4444, #F97316)'
                        : pairBias === 'long'
                          ? 'linear-gradient(90deg, #3B82F6, #22C55E)'
                          : 'linear-gradient(90deg, #3B82F6, #F59E0B)',
                  }}
                />
              </div>
            </div>
          </section>

          {/* =====================================================
              JOURNAL
          ====================================================== */}
          <JournalSummaryCard />

          {/* =====================================================
              INSIGHTS
          ====================================================== */}
          <DashboardInsights
            topPairs={topPairs}
            currencies={currencies}
            isFree={isFree}
          />

          {/* =====================================================
              FREE PLAN CALLOUT
          ====================================================== */}
          <section
            className="relative overflow-hidden rounded-2xl p-5"
            style={{
              background:
                'linear-gradient(135deg, rgba(59,130,246,0.09), rgba(45,212,191,0.035))',
              border: '1px solid rgba(59,130,246,0.16)',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className="flex items-center justify-center w-10 h-10 rounded-xl shrink-0"
                  style={{
                    backgroundColor: 'rgba(59,130,246,0.10)',
                    border: '1px solid rgba(59,130,246,0.15)',
                  }}
                >
                  <Sparkles size={17} style={{ color: '#60A5FA' }} />
                </div>

                <div>
                  <p
                    className="text-sm font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    Your Free Dashboard is focused on GBP/USD
                  </p>

                  <p
                    className="text-xs mt-1 max-w-2xl leading-5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Explore live GBP and USD fundamental scores and the
                    GBP/USD relationship. Upgrade to Starter+ to unlock the
                    remaining currencies and analysis.
                  </p>
                </div>
              </div>

              <button
                onClick={() => navigate('/app/billing')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 transition-all hover:-translate-y-0.5"
                style={{
                  color: '#FFFFFF',
                  background: 'linear-gradient(135deg, #3B82F6, #2563EB)',
                  boxShadow: '0 8px 24px rgba(37,99,235,0.20)',
                }}
              >
                Explore plans
                <ChevronRight size={14} />
              </button>
            </div>
          </section>

          {/* =====================================================
              SCORE MOVERS
          ====================================================== */}
          <section
            className="rounded-2xl overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid rgba(148,163,184,0.10)',
              boxShadow: '0 12px 35px rgba(0,0,0,0.12)',
            }}
          >
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{
                borderBottom: '1px solid rgba(148,163,184,0.08)',
              }}
            >
              <div>
                <div className="flex items-center gap-2">
                  <Zap size={15} style={{ color: '#60A5FA' }} />

                  <h3
                    className="text-sm font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    Recent GBP/USD Score Movers
                  </h3>
                </div>

                <p
                  className="text-[11px] mt-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Recent fundamental developments affecting GBP or USD.
                </p>
              </div>

              <span
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold"
                style={{
                  color: 'var(--text-secondary)',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border)',
                }}
              >
                <Activity size={11} />
                Live feed
              </span>
            </div>

            {gbpUsdNews.length === 0 ? (
              <div className="p-6">
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  No recent material GBP or USD changes.
                </p>
              </div>
            ) : (
              <div>
                {gbpUsdNews.slice(0, 5).map((item: any, index: number) => {
                  const isBullish = item.direction === 'bullish';
                  const isBearish = item.direction === 'bearish';

                  const color = isBullish
                    ? '#22C55E'
                    : isBearish
                      ? '#EF4444'
                      : '#F59E0B';

                  return (
                    <div
                      key={item.id || `${item.currency}-${item.event_type}`}
                      className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-white/[0.025]"
                      style={{
                        borderBottom:
                          index < gbpUsdNews.slice(0, 5).length - 1
                            ? '1px solid rgba(148,163,184,0.07)'
                            : 'none',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0"
                          style={{
                            color,
                            backgroundColor: `${color}10`,
                            border: `1px solid ${color}20`,
                          }}
                        >
                          {item.currency}
                        </div>

                        <div className="min-w-0">
                          <p
                            className="text-sm font-medium truncate"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.headline}
                          </p>

                          <p
                            className="text-[10px] mt-0.5 uppercase tracking-wider"
                            style={{ color: '#475569' }}
                          >
                            {item.event_type || 'Fundamental update'}
                          </p>
                        </div>
                      </div>

                      {typeof item.score_delta === 'number' && (
                        <span
                          className="inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap"
                          style={{ color }}
                        >
                          {isBullish ? (
                            <ArrowUpRight size={13} />
                          ) : isBearish ? (
                            <ArrowDownRight size={13} />
                          ) : null}

                          {item.score_delta > 0 ? '+' : ''}
                          {item.score_delta}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* =====================================================
              CURRENCY SCORES
          ====================================================== */}
          <section>
            <div className="flex items-end justify-between mb-4">
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.18em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Currency strength
                </p>

                <h2
                  className="text-lg font-bold mt-1"
                  style={{ color: 'var(--text)' }}
                >
                  Currency Scores
                </h2>
              </div>

              <span
                className="text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                2 of 8 currencies available
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[gbp, usd].filter(Boolean).map((currency: any) => (
                <div
                  key={currency.currency}
                  className="rounded-2xl overflow-hidden"
                  style={{
                    background:
                      'linear-gradient(145deg, var(--bg-secondary), var(--bg-secondary))',
                    border: '1px solid rgba(96,165,250,0.10)',
                    boxShadow: '0 12px 30px rgba(0,0,0,0.12)',
                  }}
                >
                  <CurrencyCard
                    key={currency.currency}
                    data={currency}
                  />
                </div>
              ))}

              {lockedCurrencies.map(currency => (
                <div
                  key={currency}
                  className="relative rounded-2xl overflow-hidden min-h-[192px]"
                  style={{
                    background:
                      'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
                    border: '1px solid rgba(148,163,184,0.08)',
                  }}
                >
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 30%, rgba(59,130,246,0.05), transparent 50%)',
                    }}
                  />

                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: 'rgba(148,163,184,0.05)',
                        border: '1px solid rgba(148,163,184,0.08)',
                      }}
                    >
                      <Lock size={16} style={{ color: '#475569' }} />
                    </div>

                    <p
                      className="text-sm font-bold mt-3"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {currency}
                    </p>

                    <p
                      className="text-[10px] mt-1 uppercase tracking-wider"
                      style={{ color: '#475569' }}
                    >
                      Starter+ currency
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* =====================================================
              PAIR COMPARISON
          ====================================================== */}
          <section>
            <div className="flex items-end justify-between mb-4">
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.18em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Fundamental relationship
                </p>

                <h2
                  className="text-lg font-bold mt-1"
                  style={{ color: 'var(--text)' }}
                >
                  Pair Comparison
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => navigate('/app/pairs')}
                className="group text-left rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(59,130,246,0.10), var(--bg-secondary))',
                  border: '1px solid rgba(59,130,246,0.15)',
                }}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span
                      className="inline-flex items-center px-2 py-1 rounded-md text-[10px] font-bold"
                      style={{
                        color: '#60A5FA',
                        backgroundColor: 'rgba(59,130,246,0.10)',
                      }}
                    >
                      AVAILABLE
                    </span>

                    <p
                      className="text-2xl font-bold mt-4"
                      style={{ color: 'var(--text)' }}
                    >
                      GBP/USD
                    </p>

                    <p
                      className="text-xs mt-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Fundamental comparison
                    </p>
                  </div>

                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:translate-x-1"
                    style={{
                      backgroundColor: 'rgba(59,130,246,0.10)',
                      border: '1px solid rgba(59,130,246,0.15)',
                    }}
                  >
                    <ChevronRight size={17} style={{ color: '#60A5FA' }} />
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-6">
                  <span
                    className="text-xs font-semibold"
                    style={{ color: biasColor }}
                  >
                    {pairBias === 'long'
                      ? '▲ Long bias'
                      : pairBias === 'short'
                        ? '▼ Short bias'
                        : '— Neutral'}
                  </span>

                  <span style={{ color: 'var(--border)' }}>•</span>

                  <span
                    className="text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {pairDivergence !== null
                      ? `${pairDivergence.toFixed(1)} pt divergence`
                      : 'Awaiting data'}
                  </span>
                </div>
              </button>

              <div
                className="rounded-2xl p-5"
                style={{
                  background:
                    'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
                  border: '1px solid rgba(148,163,184,0.08)',
                }}
              >
                <div className="flex items-start gap-4">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'rgba(148,163,184,0.05)',
                      border: '1px solid rgba(148,163,184,0.08)',
                    }}
                  >
                    <Lock size={16} style={{ color: '#475569' }} />
                  </div>

                  <div>
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: '#475569' }}
                    >
                      Starter+
                    </span>

                    <p
                      className="text-sm font-bold mt-2"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Unlock the remaining pair universe
                    </p>

                    <p
                      className="text-xs mt-1 leading-5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Compare the fundamental strength of all tracked
                      currencies side by side.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    );
  }

  /*
   * ============================================================
   * PRO / PAID DASHBOARD
   * ============================================================
   */

  const sorted = [...currencies].sort(
    (a, b) => b.overall_score - a.overall_score
  );

  const splitPoint =
    sorted.length < 5 ? Math.ceil(sorted.length / 2) : 4;

  const top5 = sorted.slice(0, splitPoint);
  const bottom5 = sorted.slice(splitPoint).reverse();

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

  const sentimentColor =
    riskSentiment?.direction === 'bullish'
      ? '#22C55E'
      : riskSentiment?.direction === 'bearish'
        ? '#EF4444'
        : '#F59E0B';

  const sentimentScore = riskSentiment?.sentiment_score;

  const WHAT_CHANGED_ELIGIBLE_TYPES = ['cb', 'macro'];

  const WHAT_CHANGED_WINDOW_DAYS_BY_TYPE: Record<string, number> = {
    cb: 38,
    macro: 32,
  };

  const WHAT_CHANGED_MAX_ROWS = 5;

  const formatMoveAge = (iso: string | null | undefined): string => {
    if (!iso) return '';
    const ms = Date.now() - new Date(iso).getTime();
    if (!Number.isFinite(ms) || ms < 0) return '';
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return mins <= 1 ? '1m ago' : `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 48) return hrs === 1 ? '1h ago' : `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return days === 1 ? '1d ago' : `${days}d ago`;
  };


  const isEligible = (item: any) => {
    if (!item.created_at) return false;
    if (!WHAT_CHANGED_ELIGIBLE_TYPES.includes(item.event_type)) {
      return false;
    }

    const windowDays =
      WHAT_CHANGED_WINDOW_DAYS_BY_TYPE[item.event_type];

    const cutoff =
      Date.now() - windowDays * 24 * 60 * 60 * 1000;

    return new Date(item.created_at).getTime() >= cutoff;
  };

  const whatChanged = Object.values(
    newsFeed
      .filter(isEligible)
      .filter(
        (item: any) =>
          typeof item.score_delta === 'number' &&
          item.score_delta !== 0
      )
      .reduce((acc: Record<string, any>, item: any) => {
        const existing = acc[item.currency];

        const isNewer =
          !existing ||
          new Date(item.created_at).getTime() >
            new Date(existing.created_at).getTime();

        if (isNewer) {
          acc[item.currency] = item;
        }

        return acc;
      }, {})
  )
    .sort(
      (a: any, b: any) =>
        Math.abs(b.score_delta) - Math.abs(a.score_delta)
    )
    .slice(0, WHAT_CHANGED_MAX_ROWS);

  return (
    <div className="min-h-screen w-full overflow-x-hidden">
      <TopBar
        title="Dashboard"
        subtitle="FX Fundamental Overview"
        onRefresh={() => fetchData(true)}
        loading={loading}
      />

      <main className="p-4 sm:p-6 lg:p-7 space-y-6">
        {error && (
          <div
            className="rounded-xl p-4 text-sm"
            style={{
              backgroundColor: 'rgba(239,68,68,0.06)',
              border: '1px solid rgba(239,68,68,0.15)',
              color: '#F87171',
            }}
          >
            {error}
          </div>
        )}

        {/* =====================================================
            MARKET PULSE HERO
        ====================================================== */}
        <section
          className="relative overflow-hidden rounded-2xl p-5 sm:p-6"
          style={{
            background:
              'radial-gradient(circle at 85% 20%, rgba(59,130,246,0.18), transparent 28%), radial-gradient(circle at 15% 100%, rgba(34,197,94,0.08), transparent 30%), linear-gradient(135deg, #142039 0%, var(--bg-secondary) 52%, #0C1423 100%)',
            border: '1px solid rgba(96,165,250,0.14)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.20)',
          }}
        >
          <div className="absolute right-0 top-0 w-72 h-72 rounded-full bg-blue-500/10 blur-3xl" />

          <div className="relative flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.16em]"
                  style={{
                    color: '#60A5FA',
                    backgroundColor: 'rgba(59,130,246,0.10)',
                    border: '1px solid rgba(59,130,246,0.16)',
                  }}
                >
                  <Activity size={12} />
                  Market pulse
                </span>

                <span
                  className="w-1.5 h-1.5 rounded-full animate-pulse"
                  style={{
                    backgroundColor: '#22C55E',
                    boxShadow: '0 0 10px rgba(34,197,94,0.7)',
                  }}
                />
              </div>

              <h1
                className="text-2xl sm:text-3xl font-bold tracking-tight mt-3"
                style={{ color: 'var(--text)' }}
              >
                Fundamental FX Overview
              </h1>

              <p
                className="text-sm mt-2 max-w-xl"
                style={{ color: 'var(--text-secondary)' }}
              >
                Central-bank stance, macro data and positioning distilled
                into a live view of currency strength.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div
                className="rounded-xl px-4 py-3 min-w-[140px]"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.72)',
                  border: '1px solid rgba(148,163,184,0.10)',
                }}
              >
                <div className="flex items-center gap-2">
                  <Gauge size={14} style={{ color: sentimentColor }} />
                  <span
                    className="text-[10px] uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Market sentiment
                  </span>
                </div>

                <p
                  className="text-xl font-bold mt-2"
                  style={{ color: sentimentColor }}
                >
                  {riskSentiment?.label || '—'}
                </p>

                <p
                  className="text-[10px] mt-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Score:{' '}
                  {sentimentScore > 0 ? '+' : ''}
                  {sentimentScore ?? '—'}
                </p>
              </div>

              <div
                className="hidden sm:block rounded-xl px-4 py-3 min-w-[130px]"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.72)',
                  border: '1px solid rgba(148,163,184,0.10)',
                }}
              >
                <div className="flex items-center gap-2">
                  <BarChart3 size={14} style={{ color: '#60A5FA' }} />
                  <span
                    className="text-[10px] uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Tracked
                  </span>
                </div>

                <p
                  className="text-xl font-bold mt-2"
                  style={{ color: 'var(--text)' }}
                >
                  {currencies.length || 8}
                </p>

                <p
                  className="text-[10px] mt-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  major currencies
                </p>
              </div>
            </div>
          </div>

          <div
            className="relative mt-6 pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px]"
            style={{
              borderTop: '1px solid rgba(148,163,184,0.08)',
              color: 'var(--text-muted)',
            }}
          >
            <span className="flex items-center gap-1.5">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: '#3B82F6' }}
              />
              Central bank
            </span>

            <span className="flex items-center gap-1.5">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: '#22C55E' }}
              />
              Macro
            </span>

            <span className="flex items-center gap-1.5">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: '#A78BFA' }}
              />
              COT positioning
            </span>

            <span className="ml-auto hidden sm:inline">
              Updated from your latest available data
            </span>
          </div>
        </section>

        {/* =====================================================
            SUMMARY METRICS
        ====================================================== */}
        <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          <div
            className="rounded-2xl p-4 sm:p-5"
            style={{
              background:
                'linear-gradient(145deg, var(--bg-secondary), var(--bg-secondary))',
              border: '1px solid rgba(148,163,184,0.10)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] uppercase tracking-[0.15em]"
                style={{ color: 'var(--text-muted)' }}
              >
                Market sentiment
              </span>

              <Activity size={15} style={{ color: sentimentColor }} />
            </div>

            <p
              className="text-xl sm:text-2xl font-bold mt-3"
              style={{ color: sentimentColor }}
            >
              {riskSentiment?.label || '—'}
            </p>

            <p
              className="text-[10px] mt-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Score:{' '}
              {sentimentScore > 0 ? '+' : ''}
              {sentimentScore ?? '—'}
            </p>
          </div>

          <div
            className="rounded-2xl p-4 sm:p-5"
            style={{
              background:
                'linear-gradient(145deg, var(--bg-secondary), var(--bg-secondary))',
              border: '1px solid rgba(148,163,184,0.10)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] uppercase tracking-[0.15em]"
                style={{ color: 'var(--text-muted)' }}
              >
                Currencies tracked
              </span>

              <BarChart3 size={15} style={{ color: '#60A5FA' }} />
            </div>

            <p
              className="text-2xl sm:text-3xl font-bold mt-3"
              style={{ color: 'var(--text)' }}
            >
              8
            </p>

            <p
              className="text-[10px] mt-1"
              style={{ color: 'var(--text-muted)' }}
            >
              major FX currencies
            </p>
          </div>

          <div
            className="rounded-2xl p-4 sm:p-5"
            style={{
              background:
                'linear-gradient(145deg, rgba(34,197,94,0.08), var(--bg-secondary))',
              border: '1px solid rgba(34,197,94,0.12)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] uppercase tracking-[0.15em]"
                style={{ color: 'var(--text-muted)' }}
              >
                Bullish bias
              </span>

              <TrendingUp size={15} style={{ color: '#22C55E' }} />
            </div>

            <p
              className="text-2xl sm:text-3xl font-bold mt-3"
              style={{ color: '#22C55E' }}
            >
              {currencies.filter(c => c.bias === 'bullish').length}
            </p>

            <p
              className="text-[10px] mt-1"
              style={{ color: 'var(--text-muted)' }}
            >
              currencies currently bullish
            </p>
          </div>

          <div
            className="rounded-2xl p-4 sm:p-5"
            style={{
              background:
                'linear-gradient(145deg, rgba(59,130,246,0.08), var(--bg-secondary))',
              border: '1px solid rgba(59,130,246,0.12)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] uppercase tracking-[0.15em]"
                style={{ color: 'var(--text-muted)' }}
              >
                Top conviction
              </span>

              <Zap size={15} style={{ color: '#60A5FA' }} />
            </div>

            <p
              className="text-xl sm:text-2xl font-bold mt-3"
              style={{ color: '#60A5FA' }}
            >
              {topPairs[0]?.pair || '—'}
            </p>

            <p
              className="text-[10px] mt-1"
              style={{ color: 'var(--text-muted)' }}
            >
              strongest current pair setup
            </p>
          </div>
        </section>

        {/* =====================================================
            JOURNAL
        ====================================================== */}
        <JournalSummaryCard />

        {/* =====================================================
            DASHBOARD INSIGHTS
        ====================================================== */}
        <DashboardInsights
          topPairs={topPairs}
          currencies={currencies}
          isFree={isFree}
        />

        {/* =====================================================
            SCORE MOVERS
        ====================================================== */}
        <section
          className="rounded-2xl overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid rgba(148,163,184,0.10)',
          }}
        >
          <div
            className="px-5 py-4 flex items-center justify-between"
            style={{
              borderBottom: '1px solid rgba(148,163,184,0.08)',
            }}
          >
            <div>
              <div className="flex items-center gap-2">
                <Zap size={15} style={{ color: '#60A5FA' }} />

                <h3
                  className="text-sm font-bold"
                  style={{ color: 'var(--text)' }}
                >
                  Score Movers
                </h3>
              </div>

              <p
                className="text-[11px] mt-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Top recent moves — CB (38d), Macro (32d) windows · COT
                excluded
              </p>
            </div>

            <span
              className="hidden sm:inline-flex px-2.5 py-1 rounded-full text-[10px] font-semibold"
              style={{
                color: 'var(--text-muted)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
              }}
            >
              Latest material moves
            </span>
          </div>

          {whatChanged.length === 0 ? (
            <div className="p-6">
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                No material score changes within the current windows.
              </p>
            </div>
          ) : (
            <div>
              {whatChanged.map((item: any, index: number) => {
                const isBullish = item.direction === 'bullish';
                const isBearish = item.direction === 'bearish';

                const deltaColor = isBullish
                  ? '#22C55E'
                  : isBearish
                    ? '#EF4444'
                    : '#F59E0B';

                return (
                  <div
                    key={
                      item.id ||
                      `${item.currency}-${item.event_type}`
                    }
                    className="flex items-center justify-between gap-4 px-5 py-4"
                    style={{
                      borderBottom:
                        index < whatChanged.length - 1
                          ? '1px solid rgba(148,163,184,0.07)'
                          : 'none',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0"
                        style={{
                          color: deltaColor,
                          backgroundColor: `${deltaColor}10`,
                          border: `1px solid ${deltaColor}20`,
                        }}
                      >
                        {item.currency}
                      </div>

                      <div className="min-w-0">
                        <p
                          className="text-sm font-medium truncate"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {item.headline}
                        </p>

                        <p
                          className="text-[10px] mt-1 uppercase tracking-wider"
                          style={{ color: '#475569' }}
                        >
                          {item.event_type || 'Fundamental update'}
                          {item.created_at
                            ? ` · ${formatMoveAge(item.created_at)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <span
                      className="inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap"
                      style={{ color: deltaColor }}
                    >
                      {isBullish ? (
                        <ArrowUpRight size={14} />
                      ) : isBearish ? (
                        <ArrowDownRight size={14} />
                      ) : null}

                      {item.score_delta > 0 ? '+' : ''}
                      {item.score_delta}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* =====================================================
            STRONGEST / WEAKEST
        ====================================================== */}
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Strongest */}
          <div
            className="rounded-2xl overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid rgba(34,197,94,0.10)',
            }}
          >
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{
                borderBottom: '1px solid rgba(148,163,184,0.08)',
              }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: 'rgba(34,197,94,0.08)',
                  }}
                >
                  <TrendingUp size={15} style={{ color: '#22C55E' }} />
                </div>

                <div>
                  <p
                    className="text-sm font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    Strongest currencies
                  </p>

                  <p
                    className="text-[10px] mt-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Highest fundamental scores
                  </p>
                </div>
              </div>
            </div>

            <div className="p-3">
              {loading ? (
                [...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="h-12 rounded-xl mb-2 animate-pulse"
                    style={{ backgroundColor: 'var(--bg-secondary)' }}
                  />
                ))
              ) : (
                top5.map((c, i) => (
                  <button
                    key={c.currency}
                    onClick={() => navigate('/app/scorecard')}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer transition-all hover:bg-white/[0.025] text-left"
                  >
                    <span
                      className="text-[10px] font-bold w-5"
                      style={{ color: '#475569' }}
                    >
                      #{i + 1}
                    </span>

                    <span className="text-base">
                      {CURRENCY_FLAGS[c.currency]}
                    </span>

                    <span
                      className="text-sm font-bold flex-1"
                      style={{ color: 'var(--border)' }}
                    >
                      {c.currency}
                    </span>

                    <div
                      className="w-24 h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-secondary)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(100, c.overall_score)
                          )}%`,
                          background:
                            'linear-gradient(90deg, #3B82F6, #22C55E)',
                        }}
                      />
                    </div>

                    <span
                      className="text-sm font-bold w-8 text-right"
                      style={{ color: '#22C55E' }}
                    >
                      {Math.round(c.overall_score)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Weakest */}
          <div
            className="rounded-2xl overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid rgba(239,68,68,0.10)',
            }}
          >
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{
                borderBottom: '1px solid rgba(148,163,184,0.08)',
              }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: 'rgba(239,68,68,0.08)',
                  }}
                >
                  <TrendingDown size={15} style={{ color: '#EF4444' }} />
                </div>

                <div>
                  <p
                    className="text-sm font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    Weakest currencies
                  </p>

                  <p
                    className="text-[10px] mt-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Lowest fundamental scores
                  </p>
                </div>
              </div>
            </div>

            <div className="p-3">
              {loading ? (
                [...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="h-12 rounded-xl mb-2 animate-pulse"
                    style={{ backgroundColor: 'var(--bg-secondary)' }}
                  />
                ))
              ) : (
                bottom5.map((c, i) => (
                  <button
                    key={c.currency}
                    onClick={() => navigate('/app/scorecard')}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer transition-all hover:bg-white/[0.025] text-left"
                  >
                    <span
                      className="text-[10px] font-bold w-5"
                      style={{ color: '#475569' }}
                    >
                      #{i + 1}
                    </span>

                    <span className="text-base">
                      {CURRENCY_FLAGS[c.currency]}
                    </span>

                    <span
                      className="text-sm font-bold flex-1"
                      style={{ color: 'var(--border)' }}
                    >
                      {c.currency}
                    </span>

                    <div
                      className="w-24 h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-secondary)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(100, c.overall_score)
                          )}%`,
                          background:
                            'linear-gradient(90deg, #F97316, #EF4444)',
                        }}
                      />
                    </div>

                    <span
                      className="text-sm font-bold w-8 text-right"
                      style={{ color: '#EF4444' }}
                    >
                      {Math.round(c.overall_score)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </section>

        {/* =====================================================
            CURRENCY CARDS
        ====================================================== */}
        <section>
          <div className="flex items-end justify-between mb-4">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.18em]"
                style={{ color: 'var(--text-muted)' }}
              >
                Currency universe
              </p>

              <h2
                className="text-lg font-bold mt-1"
                style={{ color: 'var(--text)' }}
              >
                Currency Scores
              </h2>
            </div>

            <span
              className="hidden sm:block text-[10px]"
              style={{ color: 'var(--text-muted)' }}
            >
              Central bank · Macro · COT
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="h-48 rounded-2xl animate-pulse"
                  style={{ backgroundColor: 'var(--bg-secondary)' }}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {currencies.map(currency => (
                <div
                  key={currency.currency}
                  className="rounded-2xl overflow-hidden"
                  style={{
                    background:
                      'linear-gradient(145deg, var(--bg-secondary), var(--bg-secondary))',
                    border: '1px solid rgba(148,163,184,0.10)',
                  }}
                >
                  <CurrencyCard
                    key={currency.currency}
                    data={currency}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* =====================================================
            TOP PAIRS + CB SCHEDULE
        ====================================================== */}
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Top Pairs */}
          <div
            className="rounded-2xl overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid rgba(148,163,184,0.10)',
            }}
          >
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{
                borderBottom: '1px solid rgba(148,163,184,0.08)',
              }}
            >
              <div>
                <p
                  className="text-sm font-bold"
                  style={{ color: 'var(--text)' }}
                >
                  Top conviction pairs
                </p>

                <p
                  className="text-[10px] mt-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Highest fundamental divergence
                </p>
              </div>

              <button
                onClick={() => navigate('/app/pairs')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold"
                style={{ color: '#60A5FA' }}
              >
                View all
                <ChevronRight size={13} />
              </button>
            </div>

            <div className="p-3 space-y-2">
              {topPairs.map((pair, index) => {
                const convictionColor =
                  pair.conviction_label === 'Extreme'
                    ? '#60A5FA'
                    : pair.conviction_label === 'High'
                      ? '#22C55E'
                      : '#F59E0B';

                const biasColor =
                  pair.bias === 'long' ? '#22C55E' : '#EF4444';

                return (
                  <button
                    key={pair.pair}
                    onClick={() => navigate('/app/pairs')}
                    className="w-full text-left rounded-xl px-4 py-3 transition-all hover:bg-white/[0.025]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid rgba(148,163,184,0.07)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="text-[10px] font-mono"
                          style={{ color: '#475569' }}
                        >
                          #{index + 1}
                        </span>

                        <span
                          className="text-sm font-bold"
                          style={{ color: 'var(--border)' }}
                        >
                          {pair.pair}
                        </span>
                      </div>

                      <span
                        className="text-[10px] font-bold px-2 py-1 rounded-full"
                        style={{
                          color: convictionColor,
                          backgroundColor: `${convictionColor}10`,
                          border: `1px solid ${convictionColor}18`,
                        }}
                      >
                        {pair.conviction_label}
                      </span>
                    </div>

                    <div className="flex items-end justify-between mt-3">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: biasColor }}
                      >
                        {pair.bias === 'long'
                          ? '▲ Long'
                          : '▼ Short'}
                      </span>

                      <span
                        className="text-xl font-bold"
                        style={{ color: 'var(--text)' }}
                      >
                        {Math.round(pair.conviction_score)}
                        <span
                          className="text-[10px] font-normal ml-1"
                          style={{ color: '#475569' }}
                        >
                          /100
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CB Schedule */}
          <div
            className="rounded-2xl overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid rgba(148,163,184,0.10)',
            }}
          >
            <div
              className="px-5 py-4"
              style={{
                borderBottom: '1px solid rgba(148,163,184,0.08)',
              }}
            >
              <div className="flex items-center gap-2">
                <CalendarClock
                  size={15}
                  style={{ color: '#60A5FA' }}
                />

                <div>
                  <p
                    className="text-sm font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    Upcoming central-bank decisions
                  </p>

                  <p
                    className="text-[10px] mt-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Next scheduled policy decisions
                  </p>
                </div>
              </div>
            </div>

            <div>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="h-14 animate-pulse"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderBottom: '1px solid rgba(148,163,184,0.05)',
                    }}
                  />
                ))
              ) : (
                cbSchedule.map((item, i) => {
                  const date = new Date(item.next_decision_date);
                  const today = new Date();

                  today.setHours(0, 0, 0, 0);
                  date.setHours(0, 0, 0, 0);

                  const daysUntil = Math.max(
                    0,
                    Math.ceil(
                      (date.getTime() - today.getTime()) /
                        (1000 * 60 * 60 * 24)
                    )
                  );

                  const isUpcoming = daysUntil <= 7;

                  return (
                    <div
                      key={item.currency}
                      className="flex items-center gap-3 px-5 py-3.5"
                      style={{
                        borderBottom:
                          i < cbSchedule.length - 1
                            ? '1px solid rgba(148,163,184,0.06)'
                            : 'none',
                      }}
                    >
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: isUpcoming
                            ? 'rgba(245,158,11,0.08)'
                            : 'rgba(148,163,184,0.04)',
                        }}
                      >
                        <span className="text-sm">
                          {CURRENCY_FLAGS[item.currency]}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <p
                          className="text-xs font-bold"
                          style={{ color: 'var(--border)' }}
                        >
                          {item.currency}
                        </p>

                        <p
                          className="text-[10px] truncate mt-0.5"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {item.bank_name}
                        </p>
                      </div>

                      <div className="text-right">
                        <p
                          className="text-xs font-semibold"
                          style={{
                            color: isUpcoming
                              ? '#F59E0B'
                              : 'var(--text-secondary)',
                          }}
                        >
                          {date.toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </p>

                        <p
                          className="text-[10px] mt-0.5"
                          style={{
                            color: isUpcoming
                              ? '#F59E0B'
                              : '#475569',
                          }}
                        >
                          {daysUntil === 0
                            ? 'Today'
                            : daysUntil === 1
                              ? 'Tomorrow'
                              : `${daysUntil}d`}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* =====================================================
            FOOTER STATUS STRIP
        ====================================================== */}
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.55)',
            border: '1px solid rgba(148,163,184,0.07)',
          }}
        >
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: '#22C55E',
                boxShadow: '0 0 8px rgba(34,197,94,0.6)',
              }}
            />

            <span
              className="text-[10px]"
              style={{ color: 'var(--text-muted)' }}
            >
              TradedbyDesign fundamental engine active
            </span>
          </div>

          <div
            className="flex items-center gap-4 text-[10px]"
            style={{ color: '#475569' }}
          >
            <span>CB</span>
            <span>Macro</span>
            <span>COT</span>
            <span>8 currencies</span>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;