import { JournalEntry } from './api';

export type JournalStats = {
  totalTrades: number;
  wins: number;
  losses: number;
  breakevens: number;
  winRate: number;
  totalPnl: number;
  avgWin: number;
  avgLoss: number; // negative number
  profitFactor: number | null; // null if no losses
  expectancy: number;
  avgRisk: number | null;
  avgRMultiple: number | null;
  bestDay: { date: string; pnl: number } | null;
  worstDay: { date: string; pnl: number } | null;
  currentStreak: { type: 'win' | 'loss' | 'none'; count: number };
  withBiasWinRate: number | null;
  againstBiasWinRate: number | null;
  primaryCurrency: string;
};

function rMultiple(entry: JournalEntry): number | null {
  if (entry.risk_amount == null || entry.risk_amount === 0) return null;
  return entry.pnl / Math.abs(entry.risk_amount);
}

export function computeJournalStats(entries: JournalEntry[]): JournalStats {
  const totalTrades = entries.length;
  const wins = entries.filter(e => e.outcome === 'won');
  const losses = entries.filter(e => e.outcome === 'lost');
  const breakevens = entries.filter(e => e.outcome === 'breakeven');
  const winRate = totalTrades > 0 ? (wins.length / totalTrades) * 100 : 0;
  const totalPnl = entries.reduce((s, e) => s + e.pnl, 0);
  const avgWin =
    wins.length > 0 ? wins.reduce((s, e) => s + e.pnl, 0) / wins.length : 0;
  const avgLoss =
    losses.length > 0 ? losses.reduce((s, e) => s + e.pnl, 0) / losses.length : 0;
  const grossWins = wins.reduce((s, e) => s + e.pnl, 0);
  const grossLossAbs = Math.abs(losses.reduce((s, e) => s + e.pnl, 0));
  const profitFactor =
    losses.length === 0
      ? wins.length > 0
        ? Infinity
        : null
      : grossLossAbs === 0
        ? null
        : grossWins / grossLossAbs;
  const expectancy = totalTrades > 0 ? totalPnl / totalTrades : 0;

  const risks = entries
    .map(e => e.risk_amount)
    .filter((v): v is number => v != null && v > 0);
  const avgRisk =
    risks.length > 0 ? risks.reduce((a, b) => a + b, 0) / risks.length : null;

  const rMultis = entries
    .map(rMultiple)
    .filter((v): v is number => v != null && Number.isFinite(v));
  const avgRMultiple =
    rMultis.length > 0
      ? rMultis.reduce((a, b) => a + b, 0) / rMultis.length
      : null;

  const byDay: Record<string, number> = {};
  entries.forEach(e => {
    byDay[e.trade_date] = (byDay[e.trade_date] || 0) + e.pnl;
  });
  const dayEntries = Object.entries(byDay);
  let bestDay: JournalStats['bestDay'] = null;
  let worstDay: JournalStats['worstDay'] = null;
  dayEntries.forEach(([date, pnl]) => {
    if (!bestDay || pnl > bestDay.pnl) bestDay = { date, pnl };
    if (!worstDay || pnl < worstDay.pnl) worstDay = { date, pnl };
  });

  // Streak on chronological order
  const chrono = [...entries].sort((a, b) =>
    a.trade_date.localeCompare(b.trade_date)
  );
  let currentStreak: JournalStats['currentStreak'] = { type: 'none', count: 0 };
  if (chrono.length > 0) {
    const last = chrono[chrono.length - 1];
    if (last.outcome === 'won' || last.outcome === 'lost') {
      const type = last.outcome === 'won' ? 'win' : 'loss';
      let count = 0;
      for (let i = chrono.length - 1; i >= 0; i--) {
        if (chrono[i].outcome === last.outcome) count++;
        else break;
      }
      currentStreak = { type, count };
    }
  }

  const withBias = entries.filter(e => e.bias_alignment === 'with_bias');
  const againstBias = entries.filter(e => e.bias_alignment === 'against_bias');
  const withBiasWinRate =
    withBias.length > 0
      ? (withBias.filter(e => e.outcome === 'won').length / withBias.length) * 100
      : null;
  const againstBiasWinRate =
    againstBias.length > 0
      ? (againstBias.filter(e => e.outcome === 'won').length / againstBias.length) *
        100
      : null;

  const primaryCurrency = entries[0]?.currency || 'USD';

  return {
    totalTrades,
    wins: wins.length,
    losses: losses.length,
    breakevens: breakevens.length,
    winRate,
    totalPnl,
    avgWin,
    avgLoss,
    profitFactor:
      profitFactor === Infinity ? 999 : profitFactor,
    expectancy,
    avgRisk,
    avgRMultiple,
    bestDay,
    worstDay,
    currentStreak,
    withBiasWinRate,
    againstBiasWinRate,
    primaryCurrency,
  };
}


export type BreakdownRow = {
  key: string;
  label: string;
  trades: number;
  wins: number;
  winRate: number;
  totalPnl: number;
  avgPnl: number;
};

const SETUP_LABELS: Record<string, string> = {
  trend_pullback: 'Trend pullback',
  breakout: 'Breakout',
  range: 'Range',
  reversal: 'Reversal',
  news: 'News / event',
  other: 'Other',
};

const BIAS_LABELS: Record<string, string> = {
  with_bias: 'With bias',
  against_bias: 'Against bias',
  neutral: 'Neutral / N/A',
  unknown: 'Unknown',
};

function groupBreakdown(
  entries: JournalEntry[],
  field: 'setup_type' | 'bias_alignment',
  labels: Record<string, string>
): BreakdownRow[] {
  const map = new Map<string, JournalEntry[]>();
  entries.forEach(e => {
    const raw = (e[field] || '').trim();
    const key = raw || '_none';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(e);
  });
  const rows: BreakdownRow[] = [];
  map.forEach((list, key) => {
    const wins = list.filter(e => e.outcome === 'won').length;
    const totalPnl = list.reduce((s, e) => s + e.pnl, 0);
    rows.push({
      key,
      label: key === '_none' ? 'Untagged' : labels[key] || key.replace(/_/g, ' '),
      trades: list.length,
      wins,
      winRate: list.length ? (wins / list.length) * 100 : 0,
      totalPnl,
      avgPnl: list.length ? totalPnl / list.length : 0,
    });
  });
  return rows.sort((a, b) => b.trades - a.trades);
}

export function bySetupBreakdown(entries: JournalEntry[]): BreakdownRow[] {
  return groupBreakdown(entries, 'setup_type', SETUP_LABELS);
}

export function byBiasBreakdown(entries: JournalEntry[]): BreakdownRow[] {
  return groupBreakdown(entries, 'bias_alignment', BIAS_LABELS);
}
