import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  History,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import TopBar from '../components/layout/TopBar';
import LoadingScreen from '../components/ui/LoadingScreen';
import LockedPage from '../components/ui/LockedPage';
import { usePlan } from '../hooks/usePlan';
import {
  getJournalEntries,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  JournalEntry,
} from './api';
import {
  getCache,
  setCache,
  invalidateCache,
  isStale,
} from '../lib/dataCache';
import { computeJournalStats } from './journalStats';

const PAIRS = [
  'EURUSD',
  'GBPUSD',
  'USDJPY',
  'USDCHF',
  'USDCAD',
  'AUDUSD',
  'NZDUSD',
  'EURGBP',
  'EURJPY',
  'GBPJPY',
  'EURCHF',
  'AUDJPY',
  'CADJPY',
  'CHFJPY',
  'EURCAD',
  'EURAUD',
  'GBPCAD',
  'GBPAUD',
  'GBPCHF',
  'AUDCAD',
  'AUDCHF',
  'AUDNZD',
  'CADCHF',
  'NZDJPY',
  'NZDCAD',
  'NZDCHF',
  'XAUUSD',
];

const SETUPS = [
  ['trend_pullback', 'Trend pullback'],
  ['breakout', 'Breakout'],
  ['range', 'Range'],
  ['reversal', 'Reversal'],
  ['news', 'News / event'],
  ['other', 'Other'],
];

const BIASES = [
  ['with_bias', 'With fundamental bias'],
  ['against_bias', 'Against fundamental bias'],
  ['neutral', 'No clear bias / N/A'],
  ['unknown', 'Unknown'],
];

const SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  AUD: 'A$',
  NZD: 'NZ$',
  CAD: 'C$',
  CHF: 'CHF',
};

const JOURNAL_CSV_HEADERS = [
  'pair',
  'direction',
  'outcome',
  'pnl',
  'currency',
  'risk_amount',
  'risk_reward',
  'lot_size',
  'trade_date',
  'entry_time',
  'exit_time',
  'notes',
  'setup_type',
  'bias_alignment',
  'tags',
] as const;

const blank = () => ({
  pair: 'EURUSD',
  direction: 'long',
  outcome: 'won',
  risk_amount: '',
  currency: 'USD',
  risk_reward: '',
  lot_size: '',
  trade_date: new Date().toISOString().slice(0, 10),
  entry_time: '',
  exit_time: '',
  notes: '',
  setup_type: '',
  bias_alignment: '',
});

const parseRR = (value: string) => {
  const cleaned = value.replace(/\s/g, '');

  if (!cleaned) return null;

  const parts = cleaned.includes(':')
    ? cleaned.split(':')
    : cleaned.split('/');

  if (parts.length === 2) {
    const risk = Number(parts[0]);
    const reward = Number(parts[1]);

    return risk > 0 && reward > 0
      ? reward / risk
      : null;
  }

  const number = Number(cleaned);

  return number > 0 ? number : null;
};

const calculatePnl = (
  risk: string,
  riskReward: string,
  outcome: string
) => {
  const amount = Math.abs(Number(risk) || 0);

  if (outcome === 'lost') return -amount;
  if (outcome === 'breakeven') return 0;

  const multiple = parseRR(riskReward);

  return amount * (multiple ?? 1);
};

const money = (value: number, currency = 'USD') =>
  `${value > 0 ? '+' : value < 0 ? '-' : ''}${
    SYMBOLS[currency] || '$'
  }${Math.abs(value).toFixed(2)}`;

const escapeCsv = (value: unknown) => {
  const str = value == null ? '' : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const entriesToCsv = (entries: JournalEntry[]) => {
  const lines = [
    JOURNAL_CSV_HEADERS.join(','),
    ...entries.map((e) =>
      [
        e.pair,
        e.direction,
        e.outcome,
        e.pnl,
        e.currency ?? 'USD',
        e.risk_amount ?? '',
        e.risk_reward ?? '',
        e.lot_size ?? '',
        e.trade_date,
        e.entry_time ?? '',
        e.exit_time ?? '',
        e.notes ?? '',
        e.setup_type ?? '',
        e.bias_alignment ?? '',
        Array.isArray(e.tags) ? e.tags.join('|') : '',
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];
  return lines.join('\n');
};

const downloadTextFile = (
  filename: string,
  content: string,
  mime: string
) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const parseCsv = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  color: 'var(--text)',
  borderRadius: 12,
  padding: '10px 12px',
  fontSize: 13,
};

export default function JournalPage() {
  const {
    plan,
    loading: planLoading,
  } = usePlan();

  const cached =
    getCache<JournalEntry[]>('journal-entries');

  const [entries, setEntries] =
    useState<JournalEntry[]>(cached || []);

  const [loading, setLoading] =
    useState(!cached);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] =
    useState<number | null>(null);

  const [form, setForm] = useState(blank);
  const [showForm, setShowForm] = useState(true);

  const [importing, setImporting] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] =
    useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [calendarMonth, setCalendarMonth] = useState(() => {
    const latestTrade = [...entries].sort((a, b) =>
      b.trade_date.localeCompare(a.trade_date)
    )[0]?.trade_date;

    return new Date(
      latestTrade || new Date().toISOString().slice(0, 10)
    );
  });

  const [selectedCalendarDate, setSelectedCalendarDate] =
    useState<string | null>(null);

  const load = async (force = false) => {
    if (force) {
      invalidateCache('journal-entries');
    }

    if (!force) {
      const cachedEntries =
        getCache<JournalEntry[]>('journal-entries');

      if (cachedEntries) {
        setEntries(cachedEntries);
        setLoading(false);
        if (!isStale('journal-entries')) return;
        // stale → continue and refresh in background (no full-page spinner)
      }
    }

    setLoading(true);

    try {
      const data = await getJournalEntries(force);

      setEntries(data);
      setCache('journal-entries', data);
      setError('');
    } catch (error: any) {
      setError(
        error?.response?.data?.detail ||
          error?.message ||
          'Unable to load journal'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!planLoading && plan === 'pro') {
      load();
    }
  }, [plan, planLoading]);

  const stats = useMemo(
    () => computeJournalStats(entries),
    [entries]
  );

  const preview = calculatePnl(
    form.risk_amount,
    form.risk_reward,
    form.outcome
  );

  const recent = [...entries]
    .sort((a, b) =>
      b.trade_date.localeCompare(a.trade_date)
    )
    .slice(0, 7);

  const equity = useMemo(() => {
    let running = 0;

    return [...entries]
      .sort(
        (a, b) =>
          a.trade_date.localeCompare(b.trade_date) ||
          a.id - b.id
      )
      .map((entry) => {
        running += entry.pnl;

        return {
          ...entry,
          equity: running,
        };
      });
  }, [entries]);

  const calendarData = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(
      year,
      month + 1,
      0
    ).getDate();

    const startOffset = firstDay.getDay();

    const byDate: Record<
      string,
      {
        trades: JournalEntry[];
        pnl: number;
      }
    > = {};

    entries.forEach((entry) => {
      const date = entry.trade_date;

      if (!date) return;

      if (!byDate[date]) {
        byDate[date] = {
          trades: [],
          pnl: 0,
        };
      }

      byDate[date].trades.push(entry);
      byDate[date].pnl += Number(entry.pnl) || 0;
    });

    const cells: Array<{
      date: string | null;
      day: number | null;
      trades: JournalEntry[];
      pnl: number;
    }> = [];

    for (let index = 0; index < startOffset; index += 1) {
      cells.push({
        date: null,
        day: null,
        trades: [],
        pnl: 0,
      });
    }

    for (
      let day = 1;
      day <= daysInMonth;
      day += 1
    ) {
      const date = `${year}-${String(
        month + 1
      ).padStart(2, '0')}-${String(day).padStart(
        2,
        '0'
      )}`;

      cells.push({
        date,
        day,
        trades: byDate[date]?.trades || [],
        pnl: byDate[date]?.pnl || 0,
      });
    }

    return {
      year,
      month,
      monthLabel: calendarMonth.toLocaleDateString(
        undefined,
        {
          month: 'long',
          year: 'numeric',
        }
      ),
      cells,
      byDate,
    };
  }, [calendarMonth, entries]);

  const selectedDayTrades = selectedCalendarDate
    ? calendarData.byDate[selectedCalendarDate]?.trades || []
    : [];

  const selectedDayPnl = selectedCalendarDate
    ? calendarData.byDate[selectedCalendarDate]?.pnl || 0
    : 0;

  const handleExportCsv = () => {
    if (!entries.length) {
      setError('No trades to export.');
      return;
    }
    const csv = entriesToCsv(entries);
    const date = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `tradedbydesign-journal-${date}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    setExportMenuOpen(false);
  };

  const handleExportPdf = () => {
    if (!entries.length) {
      setError('No trades to export.');
      return;
    }

    const rows = entries
      .map(
        (e) => `
      <tr>
        <td>${e.trade_date}</td>
        <td>${e.pair}</td>
        <td>${e.direction}</td>
        <td>${e.outcome}</td>
        <td>${e.pnl}</td>
        <td>${e.currency || 'USD'}</td>
        <td>${e.risk_reward || ''}</td>
        <td>${e.setup_type || ''}</td>
        <td>${e.bias_alignment || ''}</td>
        <td>${(e.notes || '').replace(/</g, '&lt;')}</td>
      </tr>`
      )
      .join('');

    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>TradedByDesign Journal</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #0f172a; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    p { color: #64748b; font-size: 12px; margin: 0 0 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
    th { background: #f1f5f9; }
  </style>
</head>
<body>
  <h1>TradedByDesign — Trade Journal</h1>
  <p>Exported ${new Date().toLocaleString()} · ${entries.length} trades</p>
  <table>
    <thead>
      <tr>
        <th>Date</th><th>Pair</th><th>Dir</th><th>Outcome</th>
        <th>P&L</th><th>Ccy</th><th>R:R</th><th>Setup</th>
        <th>Bias</th><th>Notes</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <script>window.onload = () => window.print()</script>
</body>
</html>`;

    const w = window.open('', '_blank');
    if (!w) {
      setError('Pop-up blocked — allow pop-ups to export PDF.');
      return;
    }
    w.document.write(html);
    w.document.close();
    setExportMenuOpen(false);
  };

  const handleImportCsv = async (file: File) => {
    setImporting(true);
    setError('');

    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length < 2) {
        throw new Error('CSV has no data rows.');
      }

      const headers = rows[0].map((h) => h.trim().toLowerCase());
      const idx = (name: string) => headers.indexOf(name);

      const required = ['pair', 'direction', 'outcome', 'trade_date'];
      for (const col of required) {
        if (idx(col) === -1) {
          throw new Error(`Missing required column: ${col}`);
        }
      }

      let created = 0;
      for (const row of rows.slice(1)) {
        const get = (name: string) => {
          const i = idx(name);
          return i >= 0 ? (row[i] || '').trim() : '';
        };

        const pair = get('pair').toUpperCase().replace(/[^A-Z]/g, '');
        const direction = get('direction').toLowerCase();
        const outcome = get('outcome').toLowerCase();
        const trade_date = get('trade_date').slice(0, 10);
        if (!pair || !direction || !outcome || !trade_date) continue;

        const risk_amount = get('risk_amount')
          ? Number(get('risk_amount'))
          : undefined;
        const pnlRaw = get('pnl');
        const pnl =
          pnlRaw !== ''
            ? Number(pnlRaw)
            : calculatePnl(
                String(risk_amount ?? 0),
                get('risk_reward'),
                outcome
              );

        await createJournalEntry({
          pair,
          direction,
          outcome,
          pnl,
          currency: get('currency') || 'USD',
          risk_amount,
          risk_reward: get('risk_reward') || undefined,
          lot_size: get('lot_size') ? Number(get('lot_size')) : undefined,
          trade_date,
          entry_time: get('entry_time') || undefined,
          exit_time: get('exit_time') || undefined,
          notes: get('notes') || undefined,
          setup_type: get('setup_type') || undefined,
          bias_alignment: get('bias_alignment') || undefined,
          tags: get('tags')
            ? get('tags')
                .split('|')
                .map((t) => t.trim())
                .filter(Boolean)
            : undefined,
        });
        created++;
      }

      await load(true);
      if (created === 0) {
        setError('No valid rows were imported.');
      }
    } catch (err: any) {
      setError(err?.message || 'Import failed.');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const reset = () => {
    setForm(blank());
    setEditing(null);
    setShowForm(true);
  };

  const edit = (entry: JournalEntry) => {
    setEditing(entry.id);

    setForm({
      pair: entry.pair,
      direction: entry.direction,
      outcome: entry.outcome,
      risk_amount:
        entry.risk_amount == null
          ? ''
          : String(entry.risk_amount),
      currency: entry.currency || 'USD',
      risk_reward: entry.risk_reward || '',
      lot_size:
        entry.lot_size == null
          ? ''
          : String(entry.lot_size),
      trade_date: entry.trade_date,
      entry_time:
        entry.entry_time?.slice(0, 16) || '',
      exit_time:
        entry.exit_time?.slice(0, 16) || '',
      notes: entry.notes || '',
      setup_type: entry.setup_type || '',
      bias_alignment:
        entry.bias_alignment || '',
    });

    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const submit = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    if (
      !form.risk_amount &&
      form.outcome !== 'breakeven'
    ) {
      return;
    }

    setSaving(true);

    try {
      const payload: any = {
        pair: form.pair,
        direction: form.direction,
        outcome: form.outcome,
        pnl: preview,
        risk_amount: form.risk_amount
          ? Number(form.risk_amount)
          : 0,
        currency: form.currency,
        risk_reward:
          form.risk_reward || undefined,
        lot_size: form.lot_size
          ? Number(form.lot_size)
          : undefined,
        trade_date: form.trade_date,
        entry_time: form.entry_time
          ? new Date(
              form.entry_time
            ).toISOString()
          : undefined,
        exit_time: form.exit_time
          ? new Date(
              form.exit_time
            ).toISOString()
          : undefined,
        notes: form.notes || undefined,
        setup_type:
          form.setup_type || undefined,
        bias_alignment:
          form.bias_alignment || undefined,
      };

      if (editing != null) {
        await updateJournalEntry(
          editing,
          payload
        );
      } else {
        await createJournalEntry(payload);
      }

      reset();
      await load(true);
    } catch (error: any) {
      setError(
        error?.response?.data?.detail ||
          error?.message ||
          'Unable to save trade'
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    if (
      !window.confirm(
        'Delete this trade?'
      )
    ) {
      return;
    }

    try {
      await deleteJournalEntry(id);
      await load(true);
    } catch (error: any) {
      setError(
        error?.message ||
          'Unable to delete trade'
      );
    }
  };

  if (planLoading) {
    return <LoadingScreen label="Loading journal" />;
  }

  if (plan !== 'pro') {
    return (
      <LockedPage
        pageName="Trade Journal"
        requiredPlan="pro"
      />
    );
  }

  if (loading) {
    return <LoadingScreen label="Loading journal" />;
  }

  return (
    <div className="min-h-screen">
      <TopBar
        title="Trade Journal"
        subtitle="Record risk, outcome and fundamental-bias alignment"
        onRefresh={() => load(true)}
        loading={loading}
      />

      <div className="p-5 lg:p-6 space-y-5">
        {error && (
          <div
            className="rounded-xl p-3 text-xs"
            style={{
              background: '#ef444410',
              border: '1px solid #ef444430',
              color: '#f87171',
            }}
          >
            {error}
          </div>
        )}

        {/* Export / Import */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold"
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
              }}
            >
              <Download size={14} />
              Export
            </button>

            {exportMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setExportMenuOpen(false)}
                />
                <div
                  className="absolute left-0 top-full mt-1 z-20 min-w-[140px] rounded-xl overflow-hidden shadow-lg"
                  style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="w-full text-left px-3 py-2.5 text-xs hover:bg-white/5"
                    style={{ color: 'var(--text)' }}
                  >
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="w-full text-left px-3 py-2.5 text-xs hover:bg-white/5"
                    style={{ color: 'var(--text)' }}
                  >
                    Export PDF
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold disabled:opacity-50"
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
            }}
          >
            <Upload size={14} />
            {importing ? 'Importing…' : 'Import CSV'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImportCsv(file);
            }}
          />
        </div>

        <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
          {[
            [
              'Trades',
              stats.totalTrades,
              '',
            ],
            [
              'Win rate',
              `${stats.winRate.toFixed(1)}%`,
              `${stats.wins}W · ${stats.losses}L`,
            ],
            [
              'P&L',
              money(
                stats.totalPnl,
                stats.primaryCurrency
              ),
              stats.totalPnl >= 0
                ? 'positive'
                : 'negative',
            ],
            [
              'Profit factor',
              stats.profitFactor == null
                ? '—'
                : stats.profitFactor >= 99
                  ? '∞'
                  : stats.profitFactor.toFixed(2),
              '',
            ],
            [
              'Avg R',
              stats.avgRMultiple == null
                ? '—'
                : `${stats.avgRMultiple.toFixed(2)}R`,
              '',
            ],
          ].map(([label, value, sub]) => (
            <div
              key={String(label)}
              className="rounded-2xl p-4"
              style={{
                background:
                  'var(--bg-secondary)',
                border:
                  '1px solid var(--border)',
              }}
            >
              <p
                className="text-[11px] uppercase tracking-wider"
                style={{
                  color:
                    'var(--text-muted)',
                }}
              >
                {label}
              </p>

              <p
                className="text-2xl font-bold mt-1"
                style={{
                  color:
                    sub === 'positive'
                      ? '#22c55e'
                      : sub === 'negative'
                        ? '#ef4444'
                        : 'var(--text)',
                }}
              >
                {value}
              </p>

              <p
                className="text-[11px] mt-1"
                style={{
                  color:
                    'var(--text-muted)',
                }}
              >
                {sub &&
                ![
                  'positive',
                  'negative',
                ].includes(
                  String(sub)
                )
                  ? sub
                  : ' '}
              </p>
            </div>
          ))}
        </div>

        {/* DAILY TRADING CALENDAR */}
        <section
          className="rounded-2xl overflow-hidden"
          style={{
            background:
              'linear-gradient(145deg, var(--bg-secondary), var(--bg-elevated))',
            border:
              '1px solid var(--border)',
            boxShadow:
              '0 18px 45px rgba(0,0,0,0.14)',
          }}
        >
          <div
            className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
            style={{
              borderBottom:
                '1px solid var(--border)',
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(59,130,246,.20), rgba(139,92,246,.18))',
                  border:
                    '1px solid rgba(96,165,250,.25)',
                }}
              >
                <CalendarDays
                  size={19}
                  className="text-blue-400"
                />
              </div>

              <div>
                <p className="text-sm font-semibold text-foreground">
                  Trading calendar
                </p>

                <p
                  className="text-xs mt-1"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Your daily trading activity,
                  P&L and trade count at a
                  glance.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    new Date(
                      calendarData.year,
                      calendarData.month - 1,
                      1
                    )
                  )
                }
                className="p-2 rounded-lg transition-colors hover:bg-white/5"
                style={{
                  color:
                    'var(--text-muted)',
                  border:
                    '1px solid var(--border)',
                }}
                aria-label="Previous month"
              >
                <ChevronLeft size={16} />
              </button>

              <div
                className="min-w-[145px] text-center px-3 py-2 rounded-lg text-sm font-semibold"
                style={{
                  background:
                    'var(--bg-elevated)',
                  border:
                    '1px solid var(--border)',
                }}
              >
                {calendarData.monthLabel}
              </div>

              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    new Date(
                      calendarData.year,
                      calendarData.month + 1,
                      1
                    )
                  )
                }
                className="p-2 rounded-lg transition-colors hover:bg-white/5"
                style={{
                  color:
                    'var(--text-muted)',
                  border:
                    '1px solid var(--border)',
                }}
                aria-label="Next month"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="p-4 lg:p-5">
            <div className="grid grid-cols-7 gap-1.5 mb-2">
              {[
                'Sun',
                'Mon',
                'Tue',
                'Wed',
                'Thu',
                'Fri',
                'Sat',
              ].map((day) => (
                <div
                  key={day}
                  className="text-center text-[10px] uppercase tracking-wider py-2"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarData.cells.map(
                (cell, index) => {
                  if (!cell.date) {
                    return (
                      <div
                        key={`empty-${index}`}
                        className="min-h-[76px] sm:min-h-[88px] rounded-xl"
                        style={{
                          background:
                            'rgba(255,255,255,0.015)',
                          border:
                            '1px solid transparent',
                        }}
                      />
                    );
                  }

                  const isSelected =
                    selectedCalendarDate ===
                    cell.date;

                  const isToday =
                    cell.date ===
                    new Date()
                      .toISOString()
                      .slice(0, 10);

                  const hasTrades =
                    cell.trades.length > 0;

                  const positive =
                    cell.pnl > 0;

                  const negative =
                    cell.pnl < 0;

                  const dayBackground =
                    positive
                      ? 'linear-gradient(145deg, rgba(34,197,94,0.16), rgba(34,197,94,0.055))'
                      : negative
                        ? 'linear-gradient(145deg, rgba(239,68,68,0.16), rgba(239,68,68,0.055))'
                        : hasTrades
                          ? 'var(--bg-elevated)'
                          : 'rgba(255,255,255,0.015)';

                  const dayBorder =
                    positive
                      ? isSelected
                        ? '1px solid rgba(96,165,250,.75)'
                        : '1px solid rgba(34,197,94,.38)'
                      : negative
                        ? isSelected
                          ? '1px solid rgba(96,165,250,.75)'
                          : '1px solid rgba(239,68,68,.38)'
                        : isSelected
                          ? '1px solid rgba(96,165,250,.65)'
                          : '1px solid var(--border)';

                  const dayShadow =
                    isSelected
                      ? positive
                        ? '0 0 0 1px rgba(96,165,250,.18), 0 8px 25px rgba(34,197,94,.12)'
                        : negative
                          ? '0 0 0 1px rgba(96,165,250,.18), 0 8px 25px rgba(239,68,68,.12)'
                          : '0 0 0 1px rgba(96,165,250,.18), 0 8px 25px rgba(37,99,235,.12)'
                      : positive
                        ? '0 6px 18px rgba(34,197,94,.06)'
                        : negative
                          ? '0 6px 18px rgba(239,68,68,.06)'
                          : 'none';

                  const pnlColor =
                    positive
                      ? '#4ade80'
                      : negative
                        ? '#f87171'
                        : 'var(--text-muted)';

                  const dotColor =
                    positive
                      ? '#22c55e'
                      : negative
                        ? '#ef4444'
                        : '#94a3b8';

                  return (
                    <button
                      key={cell.date}
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDate(
                          isSelected
                            ? null
                            : cell.date
                        )
                      }
                      className="min-h-[76px] sm:min-h-[88px] rounded-xl p-2 text-left transition-all duration-200 hover:-translate-y-0.5"
                      style={{
                        background:
                          dayBackground,
                        border:
                          dayBorder,
                        boxShadow:
                          dayShadow,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="text-xs font-semibold"
                          style={{
                            color: isToday
                              ? '#60a5fa'
                              : positive
                                ? '#dcfce7'
                                : negative
                                  ? '#fee2e2'
                                  : 'var(--text)',
                          }}
                        >
                          {cell.day}
                        </span>

                        {isToday && (
                          <span className="text-[8px] uppercase tracking-wider text-blue-400">
                            Today
                          </span>
                        )}
                      </div>

                      {hasTrades ? (
                        <div className="mt-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{
                                background:
                                  dotColor,
                                boxShadow:
                                  positive
                                    ? '0 0 8px rgba(34,197,94,.55)'
                                    : negative
                                      ? '0 0 8px rgba(239,68,68,.55)'
                                      : 'none',
                              }}
                            />

                            <span
                              className="text-[10px]"
                              style={{
                                color:
                                  positive
                                    ? 'rgba(220,252,231,.78)'
                                    : negative
                                      ? 'rgba(254,226,226,.78)'
                                      : 'var(--text-muted)',
                              }}
                            >
                              {cell.trades.length}{' '}
                              {cell.trades.length ===
                              1
                                ? 'trade'
                                : 'trades'}
                            </span>
                          </div>

                          <p
                            className="text-xs sm:text-sm font-bold mt-1"
                            style={{
                              color:
                                pnlColor,
                            }}
                          >
                            {money(
                              cell.pnl,
                              cell.trades[0]
                                ?.currency ||
                                stats.primaryCurrency
                            )}
                          </p>
                        </div>
                      ) : (
                        <p
                          className="text-[10px] mt-4"
                          style={{
                            color:
                              'var(--text-muted)',
                            opacity: 0.45,
                          }}
                        >
                          No trades
                        </p>
                      )}
                    </button>
                  );
                }
              )}
            </div>

            <div
              className="mt-4 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              style={{
                background:
                  'var(--bg-elevated)',
                border:
                  '1px solid var(--border)',
              }}
            >
              {selectedCalendarDate ? (
                <>
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      {new Date(
                        `${selectedCalendarDate}T12:00:00`
                      ).toLocaleDateString(
                        undefined,
                        {
                          weekday:
                            'long',
                          day: 'numeric',
                          month:
                            'long',
                          year: 'numeric',
                        }
                      )}
                    </p>

                    <p
                      className="text-[11px] mt-1"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      {selectedDayTrades.length
                        ? `${selectedDayTrades.length} trade${
                            selectedDayTrades.length ===
                            1
                              ? ''
                              : 's'
                          } logged`
                        : 'No trades logged'}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p
                      className="text-sm font-bold"
                      style={{
                        color:
                          selectedDayPnl > 0
                            ? '#22c55e'
                            : selectedDayPnl < 0
                              ? '#ef4444'
                              : 'var(--text-muted)',
                      }}
                    >
                      {money(
                        selectedDayPnl,
                        selectedDayTrades[0]
                          ?.currency ||
                          stats.primaryCurrency
                      )}
                    </p>

                    {selectedDayTrades.length >
                      0 && (
                      <p
                        className="text-[10px] mt-1"
                        style={{
                          color:
                            'var(--text-muted)',
                        }}
                      >
                        {selectedDayTrades
                          .map(
                            (entry) =>
                              entry.pair
                          )
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-400" />

                    <p
                      className="text-[11px]"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      Select a day to inspect
                      its trading activity.
                    </p>
                  </div>

                  <p
                    className="text-[11px]"
                    style={{
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    Green = positive · red =
                    negative
                  </p>
                </>
              )}
            </div>
          </div>
        </section>

        <div className="grid xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,.65fr)] gap-5">
          <div
            className="rounded-2xl overflow-hidden"
            style={{
              background:
                'var(--bg-secondary)',
              border:
                '1px solid var(--border)',
            }}
          >
            <div
              className="p-5 flex justify-between items-center"
              style={{
                borderBottom:
                  '1px solid var(--border)',
              }}
            >
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {editing != null
                    ? 'Edit trade'
                    : 'Log a trade'}
                </p>

                <p
                  className="text-xs mt-1"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Risk amount drives the P&L
                  calculation.
                </p>
              </div>

              <button
                onClick={() =>
                  setShowForm((value) => !value)
                }
                className="p-2 rounded-lg"
                style={{
                  background:
                    'var(--bg-elevated)',
                  color:
                    'var(--text-muted)',
                }}
              >
                {showForm ? (
                  <X size={16} />
                ) : (
                  <Plus size={16} />
                )}
              </button>
            </div>

            {showForm && (
              <form
                onSubmit={submit}
                className="p-5 space-y-4"
              >
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label>Pair</label>

                    <select
                      value={form.pair}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          pair: event.target.value,
                        })
                      }
                      style={inputStyle}
                    >
                      {PAIRS.map((pair) => (
                        <option key={pair}>
                          {pair}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>Direction</label>

                    <select
                      value={form.direction}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          direction:
                            event.target.value,
                        })
                      }
                      style={inputStyle}
                    >
                      <option value="long">
                        Long
                      </option>

                      <option value="short">
                        Short
                      </option>
                    </select>
                  </div>

                  <div>
                    <label>Outcome</label>

                    <select
                      value={form.outcome}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          outcome:
                            event.target.value,
                        })
                      }
                      style={inputStyle}
                    >
                      <option value="won">
                        Won
                      </option>

                      <option value="lost">
                        Lost
                      </option>

                      <option value="breakeven">
                        Break-even
                      </option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label>Risk amount</label>

                    <input
                      required={
                        form.outcome !==
                        'breakeven'
                      }
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.risk_amount}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          risk_amount:
                            event.target.value,
                        })
                      }
                      placeholder="100"
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label>Risk : Reward</label>

                    <input
                      value={
                        form.risk_reward
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          risk_reward:
                            event.target.value,
                        })
                      }
                      placeholder="1:2"
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label>Currency</label>

                    <select
                      value={form.currency}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          currency:
                            event.target.value,
                        })
                      }
                      style={inputStyle}
                    >
                      {Object.keys(
                        SYMBOLS
                      ).map((currency) => (
                        <option
                          key={currency}
                        >
                          {currency}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div
                  className="rounded-xl p-4 flex items-center justify-between"
                  style={{
                    background:
                      'var(--bg-elevated)',
                    border:
                      '1px solid var(--border)',
                  }}
                >
                  <div>
                    <p
                      className="text-[11px] uppercase tracking-wider"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      Calculated P&L
                    </p>

                    <p
                      className="text-xl font-bold mt-1"
                      style={{
                        color:
                          preview > 0
                            ? '#22c55e'
                            : preview < 0
                              ? '#ef4444'
                              : 'var(--text)',
                      }}
                    >
                      {money(
                        preview,
                        form.currency
                      )}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className="text-[11px]"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      Reward multiple
                    </p>

                    <p className="text-sm font-semibold text-foreground">
                      {parseRR(
                        form.risk_reward
                      ) != null
                        ? `${parseRR(
                            form.risk_reward
                          )!.toFixed(2)}R`
                        : '1.00R default'}
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label>Trade date</label>

                    <input
                      type="date"
                      value={
                        form.trade_date
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          trade_date:
                            event.target.value,
                        })
                      }
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label>Entry time</label>

                    <input
                      type="datetime-local"
                      value={
                        form.entry_time
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          entry_time:
                            event.target.value,
                        })
                      }
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label>Exit time</label>

                    <input
                      type="datetime-local"
                      value={
                        form.exit_time
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          exit_time:
                            event.target.value,
                        })
                      }
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label>Setup</label>

                    <select
                      value={
                        form.setup_type
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          setup_type:
                            event.target.value,
                        })
                      }
                      style={inputStyle}
                    >
                      <option value="">
                        No setup tag
                      </option>

                      {SETUPS.map(
                        ([value, label]) => (
                          <option
                            key={value}
                            value={value}
                          >
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label>
                      Bias alignment
                    </label>

                    <select
                      value={
                        form.bias_alignment
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          bias_alignment:
                            event.target.value,
                        })
                      }
                      style={inputStyle}
                    >
                      <option value="">
                        No bias tag
                      </option>

                      {BIASES.map(
                        ([value, label]) => (
                          <option
                            key={value}
                            value={value}
                          >
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label>Notes</label>

                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        notes:
                          event.target.value,
                      })
                    }
                    placeholder="What did you see? What would you repeat or avoid?"
                    style={{
                      ...inputStyle,
                      resize: 'vertical',
                    }}
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={reset}
                    className="px-4 py-2 rounded-xl text-sm"
                    style={{
                      color:
                        'var(--text-muted)',
                      border:
                        '1px solid var(--border)',
                    }}
                  >
                    Clear
                  </button>

                  <button
                    disabled={saving}
                    className="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-500 text-foreground hover:bg-blue-400 disabled:opacity-50"
                  >
                    {saving
                      ? 'Saving…'
                      : editing != null
                        ? 'Save changes'
                        : 'Log trade'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="space-y-4">
            <div
              className="rounded-2xl p-5"
              style={{
                background:
                  'var(--bg-secondary)',
                border:
                  '1px solid var(--border)',
              }}
            >
              <div className="flex justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Equity snapshot
                  </p>

                  <p
                    className="text-xs mt-1"
                    style={{
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    Cumulative journal P&L
                  </p>
                </div>

                <BarChart3
                  size={17}
                  className="text-blue-400"
                />
              </div>

              <div className="h-28 flex items-end gap-1 mt-5">
                {(equity.length
                  ? equity.slice(-24)
                  : []
                ).map((entry, index) => {
                  const max = Math.max(
                    ...equity
                      .slice(-24)
                      .map((item) =>
                        Math.abs(
                          item.equity
                        )
                      ),
                    1
                  );

                  return (
                    <div
                      key={index}
                      className="flex-1 rounded-t"
                      style={{
                        height: `${Math.max(
                          8,
                          (Math.abs(
                            entry.equity
                          ) /
                            max) *
                            100
                        )}%`,
                        background:
                          entry.equity >= 0
                            ? '#22c55e'
                            : '#ef4444',
                        opacity: 0.75,
                      }}
                    />
                  );
                })}
              </div>

              <p
                className="text-xs mt-3"
                style={{
                  color:
                    'var(--text-muted)',
                }}
              >
                {equity.length
                  ? `Current cumulative P&L ${money(
                      equity[
                        equity.length - 1
                      ].equity,
                      stats.primaryCurrency
                    )}`
                  : 'Log trades to build the curve.'}
              </p>
            </div>

            <div
              className="rounded-2xl p-5"
              style={{
                background:
                  'var(--bg-secondary)',
                border:
                  '1px solid var(--border)',
              }}
            >
              <div className="flex justify-between items-center">
                <p className="text-sm font-semibold text-foreground">
                  Recent trades
                </p>

                <Link
                  to="/app/journal/history"
                  className="text-xs text-blue-400"
                >
                  View history{' '}
                  <ArrowUpRight
                    size={12}
                    className="inline"
                  />
                </Link>
              </div>

              <div className="mt-3 space-y-2">
                {recent.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl"
                    style={{
                      background:
                        'var(--bg-elevated)',
                    }}
                  >
                    <div>
                      <p className="text-xs font-bold text-foreground">
                        {entry.pair}{' '}
                        <span
                          className="font-normal"
                          style={{
                            color:
                              'var(--text-muted)',
                          }}
                        >
                          {entry.direction}
                        </span>
                      </p>

                      <p
                        className="text-[10px] mt-1"
                        style={{
                          color:
                            'var(--text-muted)',
                        }}
                      >
                        {entry.trade_date}
                      </p>
                    </div>

                    <div className="text-right">
                      <p
                        className="text-xs font-bold"
                        style={{
                          color:
                            entry.pnl > 0
                              ? '#22c55e'
                              : entry.pnl < 0
                                ? '#ef4444'
                                : 'var(--text-muted)',
                        }}
                      >
                        {money(
                          entry.pnl,
                          entry.currency ||
                            'USD'
                        )}
                      </p>

                      <button
                        onClick={() =>
                          edit(entry)
                        }
                        className="text-[10px] text-blue-400 mt-1"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() =>
                          remove(entry.id)
                        }
                        className="text-[10px] text-red-400 ml-2"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}

                {!recent.length && (
                  <p
                    className="text-xs py-5 text-center"
                    style={{
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    No trades yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div
          className="rounded-2xl p-4 flex items-center justify-between gap-4"
          style={{
            background:
              'var(--bg-secondary)',
            border:
              '1px solid var(--border)',
          }}
        >
          <div className="flex gap-3">
            <Clock3
              size={17}
              className="text-blue-400"
            />

            <div>
              <p className="text-sm font-semibold text-foreground">
                Journal discipline
              </p>

              <p
                className="text-xs mt-1"
                style={{
                  color:
                    'var(--text-muted)',
                }}
              >
                Risk is captured before outcome
                so the journal can measure
                expectancy and R-multiples
                consistently.
              </p>
            </div>
          </div>

          <Link
            to="/app/journal/history"
            className="hidden sm:flex items-center gap-1 text-xs font-semibold text-blue-400"
          >
            Full history
            <History size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
}