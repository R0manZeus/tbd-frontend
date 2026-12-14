import React, { useCallback, useEffect, useMemo, useState } from 'react';
import TopBar from '../components/layout/TopBar';
import BiasTag from '../components/ui/BiasTag';
import ScoreGauge from '../components/ui/ScoreGauge';
import LoadingScreen from '../components/ui/LoadingScreen';
import UpgradePrompt from '../components/ui/UpgradePrompt';
import { usePlan } from '../hooks/usePlan';
import { comparePair, getPairScores, getPairAnalysis } from '../services/api';
import { PairScore } from '../types';
import { Lock, ArrowRight, Sparkles, BarChart3, ShieldCheck } from 'lucide-react';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'NZD', 'CAD', 'CHF'];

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

const CONVICTION_COLORS: Record<string, { color: string; bg: string }> = {
  Extreme: {
    color: '#60A5FA',
    bg: 'rgba(59,130,246,0.10)',
  },
  High: {
    color: '#22C55E',
    bg: 'rgba(34,197,94,0.10)',
  },
  Moderate: {
    color: '#F59E0B',
    bg: 'rgba(245,158,11,0.10)',
  },
  Low: {
    color: 'var(--text-secondary)',
    bg: 'rgba(148,163,184,0.08)',
  },
};

function getConvictionLabel(divergence: number): string {
  if (divergence >= 30) return 'Extreme';
  if (divergence >= 20) return 'High';
  if (divergence >= 10) return 'Moderate';
  return 'Low';
}

function getConsolidationWarning(divergence: number): string | null {
  if (divergence < 3) {
    return 'Scores extremely close — high probability of consolidation. Trade with caution.';
  }

  if (divergence < 7) {
    return 'Scores close — potential for consolidation. Confirm with technical analysis.';
  }

  return null;
}




function formatConvictionSnippet(divergence: number, label: string): string {
  const d = Number.isFinite(divergence) ? divergence.toFixed(0) : '0';
  if (label === 'Extreme')
    return `Wide gap (${d} pts) — very strong relative setup`;
  if (label === 'High')
    return `Clear gap (${d} pts) — solid relative edge`;
  if (label === 'Moderate')
    return `Modest gap (${d} pts) — edge is there, not dominant`;
  return `Narrow gap (${d} pts) — limited relative edge`;
}

type SignalItem = { text: string; side: 'support' | 'conflict' };

/** Supporting / conflicting pillars + plain-language conviction explanation. */
/** Pick the strongest relative CB story between two legs (no number dump). */
function cbDifferential(strong: any, weak: any, strongName: string, weakName: string): string | null {
  const sc = strong?.cb;
  const wc = weak?.cb;
  if (!sc && !wc) return null;

  const sTone = (sc?.tone || '').toLowerCase();
  const wTone = (wc?.tone || '').toLowerCase();
  const sDec = (sc?.rate_decision || '').toLowerCase();
  const wDec = (wc?.rate_decision || '').toLowerCase();
  const sGuide = (sc?.guidance || '').toLowerCase();
  const wGuide = (wc?.guidance || '').toLowerCase();

  // Prefer tone divergence, then decision, then guidance
  if (sTone && wTone && sTone !== wTone) {
    return `${strongName}'s central bank reads more ${sTone} while ${weakName} stays ${wTone}`;
  }
  if (sTone && !wTone) {
    return `${strongName}'s central bank is leaning ${sTone}`;
  }
  if (sDec && wDec && sDec !== wDec) {
    return `${strongName} last ${sDec} while ${weakName} ${wDec}`;
  }
  if (sDec) {
    return `${strongName}'s latest policy move was a ${sDec}`;
  }
  if (sGuide && wGuide && sGuide !== wGuide) {
    return `${strongName} guidance is ${sGuide} versus ${weakName}'s ${wGuide} stance`;
  }
  if (sGuide) {
    return `${strongName} is still signaling ${sGuide} policy`;
  }
  return null;
}

/** Pick the strongest relative macro story (only the clearest gap). */
function macroDifferential(strong: any, weak: any, strongName: string, weakName: string): string | null {
  const sm = strong?.macro;
  const wm = weak?.macro;
  if (!sm && !wm) return null;

  type Gap = { label: string; edge: number; favorStrong: boolean };
  const gaps: Gap[] = [];

  const pair = (
    key: string,
    labelStrong: string,
    labelWeak: string,
    higherIsStronger: boolean
  ) => {
    const s = sm?.[key];
    const w = wm?.[key];
    if (s == null || w == null) return;
    const edge = Number(s) - Number(w);
    if (Math.abs(edge) < 0.3) return; // ignore noise
    const favorStrong = higherIsStronger ? edge > 0 : edge < 0;
    gaps.push({
      label: favorStrong
        ? `${strongName} shows ${labelStrong}`
        : `${weakName} shows ${labelWeak}`,
      edge: Math.abs(edge),
      favorStrong,
    });
  };

  // Inflation: higher often = more hawkish pressure (supports currency if CB reacts)
  // For relative strength narrative: lower unemployment / firmer growth favors currency
  pair('cpi', 'firmer inflation', 'softer inflation', true);
  pair('core_cpi', 'stickier core inflation', 'softer core inflation', true);
  pair('unemployment', 'a tighter labour market', 'a softer labour market', false);
  pair('gdp_growth', 'firmer growth', 'weaker growth', true);

  if (!gaps.length) {
    // fallback single-leg color if only one side has data
    if (sm?.cpi != null && (wm?.cpi == null)) {
      return `${strongName}'s inflation backdrop is the clearer macro input`;
    }
    if (sm?.unemployment != null && wm?.unemployment == null) {
      return `${strongName}'s labour-market print is the clearer macro input`;
    }
    return null;
  }

  gaps.sort((a, b) => b.edge - a.edge);
  const top = gaps[0];
  // Phrase relative to strong side
  if (top.favorStrong) {
    return top.label + ` than ${weakName}`;
  }
  // Gap actually favors weak — still useful as context for conflict
  return top.label + ` than ${strongName}`;
}

/** Positioning differential in plain language. */
function cotDifferential(strong: any, weak: any, strongName: string, weakName: string): string | null {
  const sc = strong?.cot;
  const wc = weak?.cot;
  if (!sc && !wc) return null;

  const sSent = (sc?.sentiment || '').toLowerCase();
  const wSent = (wc?.sentiment || '').toLowerCase();

  if (sSent && wSent && sSent !== wSent) {
    return `positioning is ${sSent} in ${strongName} but ${wSent} in ${weakName}`;
  }
  if (sSent && !wSent) {
    return `speculators are still ${sSent} on ${strongName}`;
  }
  if (wSent && sSent === wSent) {
    return `both sides are ${sSent} in the COT — positioning is not the differentiator`;
  }
  if (wSent) {
    return `speculators remain ${wSent} on ${weakName}`;
  }
  return null;
}

/** Supporting / conflicting pillars + analyst-style conviction explanation. */
function buildConvictionSignals(comparison: any): {
  supporting: SignalItem[];
  conflicting: SignalItem[];
  why: string;
} {
  const base = comparison?.base;
  const quote = comparison?.quote;
  const bias = comparison?.bias || 'neutral';
  const div = Number(comparison?.divergence) || 0;
  const label = comparison?.conviction_label || getConvictionLabel(div);
  const pair =
    comparison?.pair ||
    `${base?.currency || ''}/${quote?.currency || ''}`;

  if (!base || !quote) {
    return {
      supporting: [],
      conflicting: [],
      why: `Not enough leg data yet to explain conviction on ${pair}.`,
    };
  }

  const baseName = base.currency;
  const quoteName = quote.currency;
  const longBias = bias === 'long';
  const shortBias = bias === 'short';
  const strong = longBias ? base : shortBias ? quote : null;
  const weak = longBias ? quote : shortBias ? base : null;
  const strongName = strong?.currency as string | undefined;
  const weakName = weak?.currency as string | undefined;

  const supporting: SignalItem[] = [];
  const conflicting: SignalItem[] = [];
  const EDGE = 3;

  let cbDiff: string | null = null;
  let macroDiff: string | null = null;
  let cotDiff: string | null = null;

  if (strong && weak && strongName && weakName) {
    cbDiff = cbDifferential(strong, weak, strongName, weakName);
    macroDiff = macroDifferential(strong, weak, strongName, weakName);
    cotDiff = cotDifferential(strong, weak, strongName, weakName);

    const components = [
      {
        key: 'cb',
        name: 'Central bank',
        s: Number(strong.cb_score) || 0,
        w: Number(weak.cb_score) || 0,
        diff: cbDiff,
      },
      {
        key: 'macro',
        name: 'Macro',
        s: Number(strong.macro_score) || 0,
        w: Number(weak.macro_score) || 0,
        diff: macroDiff,
      },
      {
        key: 'cot',
        name: 'COT positioning',
        s: Number(strong.cot_score) || 0,
        w: Number(weak.cot_score) || 0,
        diff: cotDiff,
      },
    ];

    for (const c of components) {
      const edge = c.s - c.w;
      if (edge >= EDGE) {
        supporting.push({
          side: 'support',
          text: c.diff
            ? `${c.name}: ${c.diff}`
            : `${c.name} favors ${strongName}`,
        });
      } else if (edge <= -EDGE) {
        conflicting.push({
          side: 'conflict',
          text: c.diff
            ? `${c.name}: ${c.diff}`
            : `${c.name} still leans toward ${weakName}`,
        });
      }
    }

    supporting.sort((a, b) => b.text.length - a.text.length);
  }

  const baseOverall = Math.round(Number(base.overall_score) || 0);
  const quoteOverall = Math.round(Number(quote.overall_score) || 0);
  const direction = longBias
    ? `long ${baseName} / short ${quoteName}`
    : shortBias
      ? `long ${quoteName} / short ${baseName}`
      : 'no clear directional bias';

  let why = '';

  if (!strongName || bias === 'neutral') {
    why =
      `${baseName} and ${quoteName} are close on overall strength (${baseOverall} vs ${quoteOverall}). ` +
      `Neither side has a clear lead, so conviction stays ${String(label).toLowerCase()} and the pair is treated as balanced.`;
  } else {
    // One line on who leads
    let lead =
      `${strongName} holds the fundamental edge over ${weakName} (${baseName} ${baseOverall} vs ${quoteName} ${quoteOverall}), ` +
      `so the working bias is ${direction}.`;

    // Single strongest supporting differential (prefer CB, then macro)
    const supportDiff =
      (Number(strong.cb_score) || 0) - (Number(weak.cb_score) || 0) >= EDGE
        ? cbDiff
        : (Number(strong.macro_score) || 0) - (Number(weak.macro_score) || 0) >= EDGE
          ? macroDiff
          : cbDiff || macroDiff;

    if (supportDiff) {
      lead += ` The clearest support is that ${supportDiff}.`;
    }

    // Single strongest conflicting differential (prefer COT, then whatever fights)
    const conflictDiff =
      (Number(strong.cot_score) || 0) - (Number(weak.cot_score) || 0) <= -EDGE
        ? cotDiff
        : (Number(strong.macro_score) || 0) - (Number(weak.macro_score) || 0) <= -EDGE
          ? macroDiff
          : (Number(strong.cb_score) || 0) - (Number(weak.cb_score) || 0) <= -EDGE
            ? cbDiff
            : cotDiff;

    if (conflictDiff && conflicting.length > 0) {
      lead += ` The main pushback is that ${conflictDiff}, so this is not a clean one-way story.`;
    } else if (conflicting.length === 0) {
      lead += ` Nothing in the three pillars is fighting that bias hard right now.`;
    }

    if (label === 'Extreme') {
      lead +=
        ' Conviction is Extreme — the gap is wide and the relative story is strongly one-sided.';
    } else if (label === 'High') {
      lead +=
        ' Conviction is High — the gap is clear and the stronger side is ahead where it counts.';
    } else if (label === 'Moderate') {
      lead +=
        ' Conviction is Moderate — enough of an edge to work with, not enough to treat as a dominant theme on its own.';
    } else {
      lead +=
        ' Conviction is Low — the gap is tight and easy to fade.';
    }

    why = lead;
  }

  return { supporting, conflicting, why };
}


const FREE_PAIR = {
  base: 'GBP',
  quote: 'USD',
  pair: 'GBP/USD',
};

const PairComparison: React.FC = () => {
  const { isFree, loading: planLoading } = usePlan();

  const [base, setBase] = useState(FREE_PAIR.base);
  const [quote, setQuote] = useState(FREE_PAIR.quote);

  const [comparison, setComparison] = useState<any>(null);
  const [allPairs, setAllPairs] = useState<PairScore[]>([]);

  const [loading, setLoading] = useState(false);
  const [loadingPairs, setLoadingPairs] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedPairs, setExpandedPairs] = useState<Record<string, boolean>>({});
  const [pairAnalyses, setPairAnalyses] = useState<Record<string, string>>({});
  const [loadingAnalysis, setLoadingAnalysis] = useState<Record<string, boolean>>({});
  const [proRequiredPairs, setProRequiredPairs] = useState<Record<string, boolean>>({});

  const toggleAnalysis = async (pair: PairScore) => {
    const key = pair.pair;
    const isOpening = !expandedPairs[key];

    setExpandedPairs(prev => ({
      ...prev,
      [key]: isOpening,
    }));

    if (isOpening && !pairAnalyses[key] && !proRequiredPairs[key]) {
      setLoadingAnalysis(prev => ({
        ...prev,
        [key]: true,
      }));

      try {
        const res = await getPairAnalysis(
          pair.base_currency,
          pair.quote_currency
        );

        setPairAnalyses(prev => ({
          ...prev,
          [key]: res.data.analysis || 'No analysis available yet.',
        }));
      } catch (err: any) {
        if (err.message === 'PRO_REQUIRED') {
          setProRequiredPairs(prev => ({
            ...prev,
            [key]: true,
          }));
        } else {
          setPairAnalyses(prev => ({
            ...prev,
            [key]: 'Failed to load analysis. Please try again.',
          }));
        }
      } finally {
        setLoadingAnalysis(prev => ({
          ...prev,
          [key]: false,
        }));
      }
    }
  };



    const fetchAllPairs = useCallback(async () => {
    setLoadingPairs(true);

    try {
      const res = await getPairScores();

      const seen = new Set();

      const unique = res.data.pairs.filter((p: PairScore) => {
        if (seen.has(p.pair)) return false;

        seen.add(p.pair);
        return true;
      });

      setAllPairs(unique);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPairs(false);
    }
  }, []);

    const fetchComparison = useCallback(async (
    selectedBase: string,
    selectedQuote: string
  ) => {
    if (selectedBase === selectedQuote) {
      setError('Base and quote currencies must be different');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await comparePair(selectedBase, selectedQuote);
      const data = res.data;

      const divergence = data.divergence;

      data.conviction_label = getConvictionLabel(divergence);

      if (data.base.overall_score > data.quote.overall_score) {
        data.bias = 'long';
      } else if (data.base.overall_score < data.quote.overall_score) {
        data.bias = 'short';
      } else {
        data.bias = 'neutral';
      }

      setComparison(data);
    } catch (err) {
      setError('Failed to load comparison data');
    } finally {
      setLoading(false);
    }
  }, []);

    useEffect(() => {
    if (!planLoading) {
      if (isFree) {
        fetchComparison(FREE_PAIR.base, FREE_PAIR.quote);
      } else {
        fetchAllPairs();
      }
    }
  }, [planLoading, isFree, fetchComparison, fetchAllPairs]);

  const sortedPairs = useMemo(() => {
    return [...allPairs].sort(
      (a, b) => b.conviction_score - a.conviction_score
    );
  }, [allPairs]);

  const convColors = comparison
    ? CONVICTION_COLORS[comparison.conviction_label] ||
      CONVICTION_COLORS.Low
    : CONVICTION_COLORS.Low;

  const convictionExplain = comparison
    ? buildConvictionSignals(comparison)
    : null;

  const consolidationWarning = comparison
    ? getConsolidationWarning(comparison.divergence)
    : null;

  if (planLoading) {
    return <LoadingScreen label="Loading pair comparison" />;
  }

  if (loadingPairs && !isFree && allPairs.length === 0) {
    return <LoadingScreen label="Loading pair comparison" />;
  }

  const renderScoreBar = (
    label: string,
    value: number | null | undefined,
    gradient: string
  ) => (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span
          className="text-[11px] font-medium"
          style={{ color: 'var(--text-muted)' }}
        >
          {label}
        </span>

        <span
          className="text-xs font-bold"
          style={{ color: 'var(--border)' }}
        >
          {value !== null && value !== undefined
            ? Math.round(value)
            : 'N/A'}
          {value !== null && value !== undefined ? '/100' : ''}
        </span>
      </div>

      <div
        className="h-1.5 rounded-full overflow-hidden"
        style={{
          backgroundColor: 'var(--border)',
        }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.max(
              0,
              Math.min(100, value ?? 0)
            )}%`,
            background: gradient,
          }}
        />
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen"
      style={{
        background:
          'radial-gradient(circle at 78% 8%, rgba(37,99,235,0.10), transparent 28%), radial-gradient(circle at 12% 45%, rgba(6,182,212,0.06), transparent 25%), var(--bg-primary)',
      }}
    >
      <TopBar
        title="Pair Comparison"
        subtitle={
          isFree
            ? 'GBP/USD fundamental comparison'
            : 'Compare any two currencies side by side'
        }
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
              <Sparkles size={12} />
              Relative currency strength
            </div>

            <h1
              className="text-2xl sm:text-3xl font-bold tracking-tight"
              style={{ color: 'var(--text)' }}
            >
              Compare fundamental strength
            </h1>

            <p
              className="text-sm mt-1 max-w-2xl"
              style={{ color: 'var(--text-muted)' }}
            >
              See which side of a currency pair has the stronger
              fundamental backdrop across central bank, macro and
              positioning factors.
            </p>
          </div>

          <div
            className="flex items-center gap-3 rounded-xl px-4 py-3"
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
            }}
          >
            <BarChart3
              size={16}
              style={{ color: '#60A5FA' }}
            />

            <div>
              <p
                className="text-[10px] uppercase tracking-wider font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                Analysis model
              </p>

              <p
                className="text-xs font-semibold mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                CB · Macro · COT
              </p>
            </div>
          </div>
        </div>

        {/* ============================================================
            PAIR SELECTOR
        ============================================================ */}
        <section
          className="relative overflow-hidden rounded-2xl p-5 sm:p-6"
          style={{
            background:
              'linear-gradient(135deg, var(--bg-secondary), var(--bg-elevated))',
            border: '1px solid rgba(59,130,246,0.20)',
            boxShadow: '0 18px 45px rgba(0,0,0,0.18)',
          }}
        >
          <div
            className="absolute right-0 top-0 w-64 h-64 rounded-full blur-3xl pointer-events-none"
            style={{
              backgroundColor: 'rgba(37,99,235,0.05)',
            }}
          />

          <div className="relative">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-5">
              <div>
                <p
                  className="text-[10px] uppercase tracking-[0.16em] font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Pair builder
                </p>

                <h2
                  className="text-lg font-bold mt-1"
                  style={{ color: 'var(--text)' }}
                >
                  Choose your currencies
                </h2>
              </div>

              {isFree && (
                <div
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold"
                  style={{
                    color: '#93C5FD',
                    backgroundColor:
                      'rgba(59,130,246,0.08)',
                    border:
                      '1px solid rgba(59,130,246,0.18)',
                  }}
                >
                  <Lock size={12} />
                  Free comparison: GBP/USD
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_44px_1fr_auto] items-end gap-3">
              {/* BASE */}
              <div>
                <label
                  className="text-[10px] font-bold uppercase tracking-wider mb-2 block"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Base currency
                </label>

                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg pointer-events-none">
                    {CURRENCY_FLAGS[base]}
                  </span>

                  <select
                    value={base}
                    disabled={isFree}
                    onChange={e => setBase(e.target.value)}
                    className="w-full appearance-none rounded-xl pl-11 pr-4 py-3.5 text-sm font-semibold focus:outline-none disabled:cursor-not-allowed"
                    style={{
                      color: 'var(--text)',
                      backgroundColor: 'var(--bg-secondary)',
                      border:
                        '1px solid rgba(71,85,105,0.65)',
                    }}
                  >
                    {CURRENCIES.map(c => (
                      <option key={c} value={c}>
                        {CURRENCY_NAMES[c]} ({c})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                className="hidden md:flex items-center justify-center h-[48px] rounded-xl"
                style={{
                  backgroundColor:
                    'rgba(30,41,59,0.55)',
                  border:
                    '1px solid var(--border)',
                  color: 'var(--text-muted)',
                }}
              >
                /
              </div>

              {/* QUOTE */}
              <div>
                <label
                  className="text-[10px] font-bold uppercase tracking-wider mb-2 block"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Quote currency
                </label>

                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg pointer-events-none">
                    {CURRENCY_FLAGS[quote]}
                  </span>

                  <select
                    value={quote}
                    disabled={isFree}
                    onChange={e => setQuote(e.target.value)}
                    className="w-full appearance-none rounded-xl pl-11 pr-4 py-3.5 text-sm font-semibold focus:outline-none disabled:cursor-not-allowed"
                    style={{
                      color: 'var(--text)',
                      backgroundColor: 'var(--bg-secondary)',
                      border:
                        '1px solid rgba(71,85,105,0.65)',
                    }}
                  >
                    {CURRENCIES.map(c => (
                      <option key={c} value={c}>
                        {CURRENCY_NAMES[c]} ({c})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                onClick={() =>
                  fetchComparison(
                    isFree ? FREE_PAIR.base : base,
                    isFree ? FREE_PAIR.quote : quote
                  )
                }
                disabled={
                  loading ||
                  base === quote ||
                  isFree
                }
                className="h-[48px] px-6 rounded-xl text-sm font-bold transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                style={{
                  color: '#FFFFFF',
                  background:
                    'linear-gradient(135deg, #2563EB, #3B82F6)',
                  boxShadow:
                    '0 8px 25px rgba(37,99,235,0.25)',
                }}
              >
                {loading ? 'Comparing...' : 'Compare'}
              </button>
            </div>

            {error && (
              <div
                className="mt-4 px-3 py-2.5 rounded-lg text-xs"
                style={{
                  color: '#FCA5A5',
                  backgroundColor:
                    'rgba(239,68,68,0.07)',
                  border:
                    '1px solid rgba(239,68,68,0.15)',
                }}
              >
                {error}
              </div>
            )}

            {!comparison && !loading && (
              <p
                className="text-xs mt-4"
                style={{ color: '#475569' }}
              >
                {isFree
                  ? 'GBP/USD is your included Free-plan comparison.'
                  : 'Select two currencies and compare their fundamental strength.'}
              </p>
            )}
          </div>
        </section>

        {/* ============================================================
            COMPARISON RESULT
        ============================================================ */}
        {comparison && (
          <section className="space-y-4">

            {/* Pair Summary */}
            <div
              className="relative overflow-hidden rounded-2xl p-5 sm:p-6"
              style={{
                background:
                  'linear-gradient(135deg, var(--bg-secondary), var(--bg-elevated))',
                border: '1px solid rgba(59,130,246,0.20)',
                boxShadow: '0 20px 55px rgba(0,0,0,0.20)',
              }}
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">

                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2
                      className="text-3xl sm:text-4xl font-bold tracking-tight"
                      style={{ color: 'var(--text)' }}
                    >
                      {comparison.pair}
                    </h2>

                    <span
                      className="px-2.5 py-1 rounded-full text-[10px] font-bold"
                      style={{
                        color: convColors.color,
                        backgroundColor: convColors.bg,
                        border: `1px solid ${convColors.color}30`,
                      }}
                    >
                      {comparison.conviction_label} conviction
                    </span>
                    <p
                      className="text-[10px] mt-1.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {formatConvictionSnippet(
                        comparison.divergence,
                        comparison.conviction_label
                      )}
                    </p>
                  </div>

                  <p
                    className="text-sm mt-2"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Fundamental divergence across the three core
                    drivers.
                  </p>
                </div>

                <div className="flex items-center gap-5">
                  <div className="text-right">
                    <p
                      className="text-[10px] uppercase tracking-[0.16em] font-bold"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Score divergence
                    </p>

                    <p
                      className="text-3xl font-bold mt-1"
                      style={{ color: 'var(--text)' }}
                    >
                      {comparison.divergence.toFixed(1)}
                    </p>

                    <p
                      className="text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      points
                    </p>
                  </div>

                  <div
                    className="h-14 w-px"
                    style={{
                      backgroundColor:
                        'rgba(71,85,105,0.45)',
                    }}
                  />

                  <div className="text-right">
                    <p
                      className="text-[10px] uppercase tracking-[0.16em] font-bold"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Fundamental bias
                    </p>

                    <p
                      className="text-xl font-bold mt-1"
                      style={{
                        color:
                          comparison.bias === 'long'
                            ? '#22C55E'
                            : comparison.bias === 'short'
                            ? '#EF4444'
                            : '#F59E0B',
                      }}
                    >
                      {comparison.bias === 'long'
                        ? '▲ Long'
                        : comparison.bias === 'short'
                        ? '▼ Short'
                        : '— Equal'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Divergence meter */}
              <div className="mt-6">
                <div className="flex justify-between mb-2">
                  <span
                    className="text-[10px] uppercase tracking-wider font-bold"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Relative strength
                  </span>

                  <span
                    className="text-xs font-bold"
                    style={{ color: convColors.color }}
                  >
                    {comparison.divergence.toFixed(1)} pts
                  </span>
                </div>

                <div
                  className="h-2 rounded-full overflow-hidden"
                  style={{
                    backgroundColor:
                      'var(--border)',
                  }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        comparison.divergence
                      )}%`,
                      background:
                        'linear-gradient(90deg, #2563EB, #22C55E)',
                    }}
                  />
                </div>
              </div>

              {consolidationWarning && (
                <div
                  className="mt-4 rounded-xl p-3.5 flex items-start gap-3"
                  style={{
                    backgroundColor:
                      'rgba(245,158,11,0.07)',
                    border:
                      '1px solid rgba(245,158,11,0.18)',
                  }}
                >
                  <span className="text-sm">⚠️</span>

                  <p
                    className="text-xs leading-relaxed"
                    style={{ color: '#FBBF24' }}
                  >
                    {consolidationWarning}
                  </p>
                </div>
              )}
            </div>


            {/* Explain Conviction */}
            {comparison && convictionExplain && (
              <div
                className="rounded-2xl p-5 space-y-4"
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid rgba(59,130,246,0.18)',
                }}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <p
                      className="text-[10px] uppercase tracking-[0.16em] font-bold"
                      style={{ color: '#60A5FA' }}
                    >
                      Explain conviction
                    </p>
                    <p
                      className="text-sm font-semibold mt-1"
                      style={{ color: 'var(--text)' }}
                    >
                      Why {comparison.pair} is rated{' '}
                      {comparison.conviction_label}
                    </p>
                    <p
                      className="text-xs mt-1.5 leading-relaxed max-w-3xl"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {convictionExplain.why}
                    </p>
                  </div>
                  <span
                    className="text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0"
                    style={{
                      color: convColors.color,
                      backgroundColor: convColors.bg,
                      border: `1px solid ${convColors.color}30`,
                    }}
                  >
                    {comparison.conviction_label} · {comparison.divergence.toFixed(1)} pts
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div
                    className="rounded-xl p-3.5"
                    style={{
                      background: 'rgba(34,197,94,0.06)',
                      border: '1px solid rgba(34,197,94,0.16)',
                    }}
                  >
                    <p
                      className="text-[10px] uppercase tracking-wider font-bold mb-2"
                      style={{ color: '#22C55E' }}
                    >
                      Supporting signals
                    </p>
                    {convictionExplain.supporting.length === 0 ? (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        No clear component edge yet — overall score still diverges.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {convictionExplain.supporting.map((s, i) => (
                          <li
                            key={`sup-${i}`}
                            className="text-xs leading-snug"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            + {s.text}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div
                    className="rounded-xl p-3.5"
                    style={{
                      background: 'rgba(239,68,68,0.06)',
                      border: '1px solid rgba(239,68,68,0.16)',
                    }}
                  >
                    <p
                      className="text-[10px] uppercase tracking-wider font-bold mb-2"
                      style={{ color: '#F87171' }}
                    >
                      Conflicting signals
                    </p>
                    {convictionExplain.conflicting.length === 0 ? (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        No major component fighting the bias.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {convictionExplain.conflicting.map((s, i) => (
                          <li
                            key={`con-${i}`}
                            className="text-xs leading-snug"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            − {s.text}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}


            {/* Side-by-side currencies */}
            <div className="grid lg:grid-cols-2 gap-4">

              {/* BASE */}
              <div
                className="relative overflow-hidden rounded-2xl p-5 sm:p-6"
                style={{
                  background:
                    'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
                  border:
                    comparison.bias === 'long'
                      ? '1px solid rgba(34,197,94,0.32)'
                      : '1px solid var(--border)',
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">
                      {CURRENCY_FLAGS[comparison.base.currency]}
                    </span>

                    <div>
                      <p
                        className="text-xl font-bold"
                        style={{ color: 'var(--text)' }}
                      >
                        {comparison.base.currency}
                      </p>

                      <p
                        className="text-[10px] mt-0.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {CURRENCY_NAMES[
                          comparison.base.currency
                        ]}
                      </p>
                    </div>
                  </div>

                  {comparison.bias === 'long' && (
                    <span
                      className="text-[10px] font-bold px-2.5 py-1 rounded-full"
                      style={{
                        color: '#22C55E',
                        backgroundColor:
                          'rgba(34,197,94,0.08)',
                        border:
                          '1px solid rgba(34,197,94,0.16)',
                      }}
                    >
                      STRONGER
                    </span>
                  )}
                </div>

                <div className="flex justify-center my-6">
                  <ScoreGauge
                    score={comparison.base.overall_score}
                    size="lg"
                    label="Overall"
                  />
                </div>

                <div className="space-y-4">
                  {renderScoreBar(
                    'Central Bank',
                    comparison.base.cb_score,
                    'linear-gradient(90deg, #2563EB, #60A5FA)'
                  )}

                  {renderScoreBar(
                    'Macroeconomic',
                    comparison.base.macro_score,
                    'linear-gradient(90deg, #16A34A, #22C55E)'
                  )}

                  {renderScoreBar(
                    'COT Positioning',
                    comparison.base.cot_score,
                    'linear-gradient(90deg, #D97706, #F59E0B)'
                  )}
                </div>

                <div
                  className="mt-5 pt-4 flex items-center justify-between"
                  style={{
                    borderTop:
                      '1px solid var(--border)',
                  }}
                >
                  <span
                    className="text-[10px] uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Currency bias
                  </span>

                  <BiasTag
                    bias={comparison.base.bias}
                    strength={comparison.base.bias_strength}
                    size="sm"
                  />
                </div>
              </div>

              {/* QUOTE */}
              <div
                className="relative overflow-hidden rounded-2xl p-5 sm:p-6"
                style={{
                  background:
                    'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
                  border:
                    comparison.bias === 'short'
                      ? '1px solid rgba(34,197,94,0.32)'
                      : '1px solid var(--border)',
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">
                      {CURRENCY_FLAGS[comparison.quote.currency]}
                    </span>

                    <div>
                      <p
                        className="text-xl font-bold"
                        style={{ color: 'var(--text)' }}
                      >
                        {comparison.quote.currency}
                      </p>

                      <p
                        className="text-[10px] mt-0.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {CURRENCY_NAMES[
                          comparison.quote.currency
                        ]}
                      </p>
                    </div>
                  </div>

                  {comparison.bias === 'short' && (
                    <span
                      className="text-[10px] font-bold px-2.5 py-1 rounded-full"
                      style={{
                        color: '#22C55E',
                        backgroundColor:
                          'rgba(34,197,94,0.08)',
                        border:
                          '1px solid rgba(34,197,94,0.16)',
                      }}
                    >
                      STRONGER
                    </span>
                  )}
                </div>

                <div className="flex justify-center my-6">
                  <ScoreGauge
                    score={comparison.quote.overall_score}
                    size="lg"
                    label="Overall"
                  />
                </div>

                <div className="space-y-4">
                  {renderScoreBar(
                    'Central Bank',
                    comparison.quote.cb_score,
                    'linear-gradient(90deg, #2563EB, #60A5FA)'
                  )}

                  {renderScoreBar(
                    'Macroeconomic',
                    comparison.quote.macro_score,
                    'linear-gradient(90deg, #16A34A, #22C55E)'
                  )}

                  {renderScoreBar(
                    'COT Positioning',
                    comparison.quote.cot_score,
                    'linear-gradient(90deg, #D97706, #F59E0B)'
                  )}
                </div>

                <div
                  className="mt-5 pt-4 flex items-center justify-between"
                  style={{
                    borderTop:
                      '1px solid var(--border)',
                  }}
                >
                  <span
                    className="text-[10px] uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Currency bias
                  </span>

                  <BiasTag
                    bias={comparison.quote.bias}
                    strength={comparison.quote.bias_strength}
                    size="sm"
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            ALL PAIRS
        ============================================================ */}
        {!isFree && (
          <section
            className="rounded-2xl overflow-hidden"
            style={{
              background:
                'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
              border: '1px solid var(--border)',
              boxShadow: '0 18px 45px rgba(0,0,0,0.15)',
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
                    Market-wide comparison
                  </p>

                  <h3
                    className="text-xl font-bold mt-1"
                    style={{ color: 'var(--text)' }}
                  >
                    All pair conviction scores
                  </h3>

                  <p
                    className="text-xs mt-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Explore relative fundamental strength across
                    the available currency pairs.
                  </p>
                </div>

                <div
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
                  style={{
                    color: 'var(--text-secondary)',
                    backgroundColor:
                      'color-mix(in srgb, var(--bg-secondary) 80%, transparent),0.65)',
                    border:
                      '1px solid var(--border)',
                  }}
                >
                  <ShieldCheck size={13} />
                  Fundamental model
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr
                    style={{
                      borderBottom:
                        '1px solid var(--border)',
                    }}
                  >
                    {[
                      'Pair',
                      'Bias',
                      'Conviction',
                      'Score',
                      'Divergence',
                      '',
                    ].map(header => (
                      <th
                        key={header}
                        className="text-left text-[10px] uppercase tracking-wider font-bold px-5 py-3.5"
                        style={{ color: '#475569' }}
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {loadingPairs ? (
                    [...Array(6)].map((_, i) => (
                      <tr
                        key={i}
                        style={{
                          borderBottom:
                            '1px solid var(--border)',
                        }}
                      >
                        <td colSpan={6} className="px-5 py-4">
                          <div
                            className="h-5 rounded-lg animate-pulse"
                            style={{
                              backgroundColor:
                                'var(--border)',
                            }}
                          />
                        </td>
                      </tr>
                    ))
                  ) : sortedPairs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-12 text-center"
                      >
                        <p
                          className="text-sm"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          No pair data available yet.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    sortedPairs.map(pair => {
                      const colors =
                        CONVICTION_COLORS[
                          pair.conviction_label
                        ] || CONVICTION_COLORS.Low;

                      const isExpanded =
                        expandedPairs[pair.pair];

                      const isGold =
                        pair.base_currency === 'XAU';

                      return (
                        <React.Fragment key={pair.pair}>
                          <tr
                            className={
                              isGold
                                ? ''
                                : 'cursor-pointer transition-colors hover:bg-white/[0.025]'
                            }
                            style={{
                              borderBottom: isExpanded
                                ? 'none'
                                : '1px solid var(--border)',
                            }}
                            onClick={() => {
                              if (isGold) return;

                              setBase(pair.base_currency);
                              setQuote(pair.quote_currency);
                              setComparison(null);
                            }}
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <span className="text-lg">
                                  {CURRENCY_FLAGS[
                                    pair.base_currency
                                  ] || '◈'}
                                </span>

                                <div>
                                  <span
                                    className="text-sm font-bold"
                                    style={{
                                      color: 'var(--text)',
                                    }}
                                  >
                                    {pair.pair}
                                  </span>

                                  <p
                                    className="text-[10px] mt-0.5"
                                    style={{
                                      color: '#475569',
                                    }}
                                  >
                                    {pair.base_currency}{' '}
                                    vs{' '}
                                    {pair.quote_currency}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className="text-xs font-bold"
                                style={{
                                  color:
                                    pair.bias === 'long'
                                      ? '#22C55E'
                                      : pair.bias === 'neutral'
                                      ? '#F59E0B'
                                      : '#EF4444',
                                }}
                              >
                                {pair.bias === 'long'
                                  ? '▲ Long'
                                  : pair.bias === 'neutral'
                                  ? '— Neutral'
                                  : '▼ Short'}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className="inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold"
                                style={{
                                  color: colors.color,
                                  backgroundColor:
                                    colors.bg,
                                  border: `1px solid ${colors.color}25`,
                                }}
                              >
                                {pair.conviction_label}
                              </span>
                              <p
                                className="text-[10px] mt-1 leading-snug"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {formatConvictionSnippet(
                                  Number(pair.score_divergence ?? 0),
                                  pair.conviction_label
                                )}
                              </p>
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div
                                  className="w-20 h-1.5 rounded-full overflow-hidden"
                                  style={{
                                    backgroundColor:
                                      'var(--border)',
                                  }}
                                >
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${Math.max(
                                        0,
                                        Math.min(
                                          100,
                                          pair.conviction_score
                                        )
                                      )}%`,
                                      background:
                                        'linear-gradient(90deg, #2563EB, #60A5FA)',
                                    }}
                                  />
                                </div>

                                <span
                                  className="text-xs font-bold"
                                  style={{
                                    color: 'var(--border)',
                                  }}
                                >
                                  {Math.round(
                                    pair.conviction_score
                                  )}
                                </span>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className="text-xs font-medium"
                                style={{
                                  color: 'var(--text-muted)',
                                }}
                              >
                                {pair.score_divergence.toFixed(1)} pts
                              </span>
                            </td>

                            <td className="px-5 py-4 text-right">
                              <button
                                onClick={e => {
                                  e.stopPropagation();
                                  toggleAnalysis(pair);
                                }}
                                className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-2 rounded-lg transition-all"
                                style={{
                                  color: '#60A5FA',
                                  backgroundColor:
                                    'rgba(59,130,246,0.07)',
                                  border:
                                    '1px solid rgba(59,130,246,0.14)',
                                }}
                              >
                                {isExpanded
                                  ? 'Hide'
                                  : 'Analysis'}

                                <ArrowRight
                                  size={12}
                                  className={
                                    isExpanded
                                      ? 'rotate-90'
                                      : ''
                                  }
                                />
                              </button>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr
                              style={{
                                borderBottom:
                                  '1px solid var(--border)',
                              }}
                            >
                              <td
                                colSpan={6}
                                className="px-5 py-5"
                              >
                                <div
                                  className="rounded-xl p-4"
                                  style={{
                                    backgroundColor:
                                      'rgba(8,15,27,0.65)',
                                    border:
                                      '1px solid var(--border)',
                                  }}
                                >
                                  {loadingAnalysis[
                                    pair.pair
                                  ] ? (
                                    <div className="space-y-3">
                                      <div
                                        className="h-3 w-full rounded animate-pulse"
                                        style={{
                                          backgroundColor:
                                            'var(--border)',
                                        }}
                                      />

                                      <div
                                        className="h-3 w-5/6 rounded animate-pulse"
                                        style={{
                                          backgroundColor:
                                            'var(--border)',
                                        }}
                                      />

                                      <div
                                        className="h-3 w-2/3 rounded animate-pulse"
                                        style={{
                                          backgroundColor:
                                            'var(--border)',
                                        }}
                                      />
                                    </div>
                                  ) : proRequiredPairs[
                                      pair.pair
                                    ] ? (
                                    <UpgradePrompt message="Upgrade to Pro to view this analysis." />
                                  ) : (
                                    <div>
                                      <div className="flex items-center gap-2 mb-3">
                                        <Sparkles
                                          size={14}
                                          style={{
                                            color: '#60A5FA',
                                          }}
                                        />

                                        <span
                                          className="text-[10px] uppercase tracking-wider font-bold"
                                          style={{
                                            color: 'var(--text-muted)',
                                          }}
                                        >
                                          Fundamental analysis
                                        </span>
                                      </div>

                                      <p
                                        className="text-sm leading-relaxed"
                                        style={{
                                          color: 'var(--text-secondary)',
                                        }}
                                      >
                                        {pairAnalyses[
                                          pair.pair
                                        ]}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ============================================================
            FREE PLAN FOOTER
        ============================================================ */}
        {isFree && (
          <section
            className="rounded-2xl p-5 sm:p-6"
            style={{
              background:
                'linear-gradient(135deg, rgba(30,64,175,0.12), rgba(6,182,212,0.05))',
              border:
                '1px solid rgba(59,130,246,0.20)',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    color: '#60A5FA',
                    backgroundColor:
                      'rgba(59,130,246,0.10)',
                  }}
                >
                  <Lock size={16} />
                </div>

                <div>
                  <p
                    className="text-sm font-bold"
                    style={{ color: 'var(--border)' }}
                  >
                    Want the full pair universe?
                  </p>

                  <p
                    className="text-xs mt-1 max-w-xl"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Starter and Pro unlock broader currency
                    comparisons. Pro also unlocks detailed pair
                    analysis.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  window.location.href = '/app/billing';
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap"
                style={{
                  color: '#FFFFFF',
                  background:
                    'linear-gradient(135deg, #2563EB, #3B82F6)',
                  boxShadow:
                    '0 8px 20px rgba(37,99,235,0.20)',
                }}
              >
                View plans
                <ArrowRight size={13} />
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default PairComparison;