// frontend/src/journal/JournalHistoryPage.tsx

import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ArrowLeft,
  Filter,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import TopBar from '../components/layout/TopBar';
import LoadingScreen from '../components/ui/LoadingScreen';
import LockedPage from '../components/ui/LockedPage';
import { usePlan } from '../hooks/usePlan';
import {
  deleteJournalEntry,
  getJournalEntries,
  JournalEntry,
} from './api';
import {
  getCache,
  setCache,
  invalidateCache,
} from '../lib/dataCache';
import { computeJournalStats } from './journalStats';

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

const money = (
  value: number,
  currency = 'USD'
) =>
  `${value > 0 ? '+' : value < 0 ? '-' : ''}${
    SYMBOLS[currency] || '$'
  }${Math.abs(value).toFixed(2)}`;

const formatDate = (value: string) =>
  new Date(
    `${value}T00:00:00`
  ).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export default function JournalHistoryPage() {
  const {
    plan,
    loading: planLoading,
  } = usePlan();

  const [entries, setEntries] =
    useState<JournalEntry[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [year, setYear] = useState('all');
  const [month, setMonth] = useState('all');
  const [outcome, setOutcome] = useState('all');
  const [setup, setSetup] = useState('all');
  const [bias, setBias] = useState('all');

  const load = async (force = false) => {
    if (force) {
      invalidateCache('journal-entries');
    }

    if (!force) {
      const cached =
        getCache<JournalEntry[]>(
          'journal-entries'
        );

      if (cached) {
        setEntries(cached);
        setLoading(false);
        return;
      }
    }

    try {
      setLoading(true);

      const data =
        await getJournalEntries();

      setEntries(data);
      setCache(
        'journal-entries',
        data
      );
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (
      !planLoading &&
      plan === 'pro'
    ) {
      load();
    }
  }, [plan, planLoading]);

  const years = Array.from(
    new Set(
      entries.map((entry) =>
        entry.trade_date.slice(0, 4)
      )
    )
  ).sort().reverse();

  const filtered = useMemo(
    () =>
      entries.filter((entry) => {
        const date =
          new Date(
            `${entry.trade_date}T00:00:00`
          );

        return (
          (year === 'all' ||
            date
              .getFullYear()
              .toString() === year) &&
          (month === 'all' ||
            String(
              date.getMonth() + 1
            ).padStart(2, '0') === month) &&
          (outcome === 'all' ||
            entry.outcome === outcome) &&
          (setup === 'all' ||
            entry.setup_type === setup) &&
          (bias === 'all' ||
            entry.bias_alignment === bias)
        );
      }),
    [
      entries,
      year,
      month,
      outcome,
      setup,
      bias,
    ]
  );

  const stats =
    computeJournalStats(filtered);

  const clearFilters = () => {
    setYear('all');
    setMonth('all');
    setOutcome('all');
    setSetup('all');
    setBias('all');
  };

  const remove = async (id: number) => {
    if (
      !window.confirm(
        'Delete this journal entry?'
      )
    ) {
      return;
    }

    await deleteJournalEntry(id);
    await load(true);
  };

  if (planLoading) {
    return (
      <LoadingScreen label="Loading journal history" />
    );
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
    return (
      <LoadingScreen label="Loading journal history" />
    );
  }

  return (
    <div className="min-h-screen">
      <TopBar
        title="Journal History"
        subtitle="Filter and review every recorded trade"
        onRefresh={() => load(true)}
        loading={loading}
      />

      <div className="p-5 lg:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/app/journal"
            className="flex items-center gap-2 text-xs font-semibold text-blue-400"
          >
            <ArrowLeft size={14} />
            Back to journal
          </Link>

          <span
            className="text-xs"
            style={{
              color: 'var(--text-muted)',
            }}
          >
            {filtered.length} trade
            {filtered.length === 1 ? '' : 's'} in
            view
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            [
              'Trades',
              stats.totalTrades,
              '',
            ],
            [
              'Win rate',
              `${stats.winRate.toFixed(1)}%`,
              '',
            ],
            [
              'P&L',
              money(
                stats.totalPnl,
                stats.primaryCurrency
              ),
              stats.totalPnl >= 0
                ? 'up'
                : 'down',
            ],
            [
              'Expectancy',
              money(
                stats.expectancy,
                stats.primaryCurrency
              ),
              stats.expectancy >= 0
                ? 'up'
                : 'down',
            ],
          ].map(([label, value, state]) => (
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
                className="text-xl font-bold mt-1"
                style={{
                  color:
                    state === 'up'
                      ? '#22c55e'
                      : state === 'down'
                        ? '#ef4444'
                        : 'var(--text)',
                }}
              >
                {value}
              </p>
            </div>
          ))}
        </div>

        <div
          className="rounded-2xl p-4"
          style={{
            background:
              'var(--bg-secondary)',
            border:
              '1px solid var(--border)',
          }}
        >
          <div className="flex items-center gap-2 mb-3">
            <Filter
              size={15}
              className="text-blue-400"
            />

            <p className="text-sm font-semibold text-foreground">
              Filters
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2">
            <select
              value={year}
              onChange={(event) =>
                setYear(event.target.value)
              }
            >
              <option value="all">
                All years
              </option>

              {years.map((value) => (
                <option
                  key={value}
                  value={value}
                >
                  {value}
                </option>
              ))}
            </select>

            <select
              value={month}
              onChange={(event) =>
                setMonth(event.target.value)
              }
            >
              <option value="all">
                All months
              </option>

              {Array.from(
                { length: 12 },
                (_, index) => {
                  const value = String(
                    index + 1
                  ).padStart(2, '0');

                  return (
                    <option
                      key={value}
                      value={value}
                    >
                      {new Date(
                        2000,
                        index,
                        1
                      ).toLocaleString('en', {
                        month: 'long',
                      })}
                    </option>
                  );
                }
              )}
            </select>

            <select
              value={outcome}
              onChange={(event) =>
                setOutcome(
                  event.target.value
                )
              }
            >
              <option value="all">
                All results
              </option>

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

            <select
              value={setup}
              onChange={(event) =>
                setSetup(
                  event.target.value
                )
              }
            >
              <option value="all">
                All setups
              </option>

              <option value="trend_pullback">
                Trend pullback
              </option>

              <option value="breakout">
                Breakout
              </option>

              <option value="range">
                Range
              </option>

              <option value="reversal">
                Reversal
              </option>

              <option value="news">
                News
              </option>

              <option value="other">
                Other
              </option>
            </select>

            <select
              value={bias}
              onChange={(event) =>
                setBias(
                  event.target.value
                )
              }
            >
              <option value="all">
                All bias tags
              </option>

              <option value="with_bias">
                With bias
              </option>

              <option value="against_bias">
                Against bias
              </option>

              <option value="neutral">
                Neutral
              </option>

              <option value="unknown">
                Unknown
              </option>
            </select>
          </div>

          <button
            onClick={clearFilters}
            className="mt-3 text-xs text-blue-400"
          >
            Clear filters
          </button>
        </div>

        {!filtered.length ? (
          <div
            className="rounded-2xl p-12 text-center"
            style={{
              background:
                'var(--bg-secondary)',
              border:
                '1px solid var(--border)',
            }}
          >
            <p className="text-sm font-semibold text-foreground">
              No trades match these filters
            </p>

            <p
              className="text-xs mt-1"
              style={{
                color: 'var(--text-muted)',
              }}
            >
              Adjust the filters or return to
              the journal to log another trade.
            </p>
          </div>
        ) : (
          <div
            className="rounded-2xl overflow-hidden"
            style={{
              background:
                'var(--bg-secondary)',
              border:
                '1px solid var(--border)',
            }}
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-xs">
                <thead>
                  <tr
                    style={{
                      background:
                        'var(--bg-elevated)',
                    }}
                  >
                    {[
                      'Date',
                      'Pair',
                      'Direction',
                      'Result',
                      'Risk',
                      'R:R',
                      'Setup',
                      'Bias',
                      'P&L',
                      'Notes',
                      '',
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-3 text-left"
                        style={{
                          color:
                            'var(--text-muted)',
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {[...filtered]
                    .sort((a, b) =>
                      b.trade_date.localeCompare(
                        a.trade_date
                      )
                    )
                    .map((entry) => (
                      <tr
                        key={entry.id}
                        style={{
                          borderTop:
                            '1px solid var(--border)',
                        }}
                      >
                        <td className="px-4 py-3 whitespace-nowrap text-foreground">
                          {formatDate(
                            entry.trade_date
                          )}
                        </td>

                        <td className="px-4 py-3 font-bold text-foreground">
                          {entry.pair}
                        </td>

                        <td className="px-4 py-3 capitalize">
                          {entry.direction}
                        </td>

                        <td
                          className="px-4 py-3 font-semibold"
                          style={{
                            color:
                              entry.outcome ===
                              'won'
                                ? '#22c55e'
                                : entry.outcome ===
                                    'lost'
                                  ? '#ef4444'
                                  : '#f59e0b',
                          }}
                        >
                          {entry.outcome}
                        </td>

                        <td className="px-4 py-3">
                          {entry.risk_amount != null
                            ? money(
                                entry.risk_amount,
                                entry.currency ||
                                  'USD'
                              )
                            : '—'}
                        </td>

                        <td className="px-4 py-3">
                          {entry.risk_reward ||
                            '—'}
                        </td>

                        <td className="px-4 py-3">
                          {entry.setup_type
                            ?.replace(
                              /_/g,
                              ' '
                            ) || '—'}
                        </td>

                        <td className="px-4 py-3">
                          {entry.bias_alignment ===
                          'with_bias'
                            ? 'With'
                            : entry.bias_alignment ===
                                'against_bias'
                              ? 'Against'
                              : entry.bias_alignment ||
                                '—'}
                        </td>

                        <td
                          className="px-4 py-3 font-bold"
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
                        </td>

                        <td
                          className="px-4 py-3 max-w-[220px] truncate"
                          title={
                            entry.notes || ''
                          }
                        >
                          {entry.notes || '—'}
                        </td>

                        <td className="px-4 py-3">
                          <button
                            onClick={() =>
                              remove(entry.id)
                            }
                            className="p-1.5 text-red-400 hover:bg-red-400/10 rounded"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}