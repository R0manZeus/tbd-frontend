import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Clock3,
  Filter,
  Radio,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import axios from 'axios';
import TopBar from '../components/layout/TopBar';
import LoadingScreen from '../components/ui/LoadingScreen';
import { getCatalysts, clearApiCache, API_BASE } from '../services/api';
import {
  getCache,
  setCache,
  invalidateCache,
} from '../lib/dataCache';
import { getAuthHeader } from '../auth/keycloak';
import { useAuth } from '../auth/AuthProvider';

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

const COUNTRY: Record<string, string> = {
  USD: 'US',
  EUR: 'EU',
  GBP: 'GB',
  JPY: 'JP',
  AUD: 'AU',
  NZD: 'NZ',
  CAD: 'CA',
  CHF: 'CH',
};

const EVENT_TYPES = [
  { value: 'rate_decision', label: 'Rate Decision' },
  { value: 'speech', label: 'Speech' },
  { value: 'press_conference', label: 'Press Conference' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'symposium', label: 'Symposium' },
  { value: 'other', label: 'Other' },
];

const MACRO_INDICATORS = [
  { value: 'cpi', label: 'CPI' },
  { value: 'core_cpi', label: 'Core CPI' },
  { value: 'gdp', label: 'GDP' },
  { value: 'unemployment', label: 'Unemployment Rate' },
  { value: 'employment', label: 'Employment Change (NFP)' },
  { value: 'pmi_manufacturing', label: 'PMI Manufacturing' },
  { value: 'pmi_services', label: 'PMI Services' },
  { value: 'retail_sales', label: 'Retail Sales' },
];


function toDatetimeLocalValue(iso: string): string {
  if (!iso || String(iso).length <= 10) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function typeToValue(label: string): string {
  const found = EVENT_TYPES.find(
    (t) => t.label.toLowerCase() === (label || '').toLowerCase()
  );
  if (found) return found.value;
  return (label || 'other').toLowerCase().replace(/\s+/g, '_');
}

function indicatorFromEvent(event: any): string {
  if (event.indicator) return event.indicator;
  const label = (event.event_type || '').toLowerCase();
  const found = MACRO_INDICATORS.find(
    (m) => m.label.toLowerCase() === label || m.value === label
  );
  return found?.value || 'cpi';
}

export default function CatalystCalendar() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const { isAdmin } = useAuth();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    currency: 'USD',
    event_type: 'speech',
    title: '',
    event_datetime: '',
    indicator: 'cpi',
  });

  const cacheKey = 'catalyst-calendar';



  const load = async (force = false) => {
    if (force) invalidateCache(cacheKey);

    if (!force) {
      const cached = getCache<any[]>(cacheKey);
      if (cached) {
        setEvents(cached);
        setLoading(false);
      } else {
        setLoading(true);
      }
    } else {
      setLoading(true);
    }

    try {
      const response = await getCatalysts();
      const next = response.data.catalysts || [];
      setEvents(next);
      setCache(cacheKey, next);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(true);
  }, []);

  const types = useMemo(
    () =>
      Array.from(
        new Set(events.map((event) => event.event_type).filter(Boolean))
      ),
    [events]
  );

  const filtered = events
    .filter((event) => filter === 'all' || event.event_type === filter)
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  const openEdit = (event: any) => {
    if (!event?.id) return;
    if (
      event.source !== 'catalyst_events' &&
      event.source !== 'macro_schedule'
    ) {
      return;
    }
    setEditing(event);
    setEditForm({
      currency: event.currency || 'USD',
      event_type: typeToValue(event.event_type),
      title: event.title || '',
      event_datetime: toDatetimeLocalValue(event.date),
      indicator: indicatorFromEvent(event),
    });
  };

  const saveEdit = async () => {
    if (!editing?.id || !editForm.event_datetime) return;
    setBusyId(editing.id);
    try {
      const utcIso = new Date(editForm.event_datetime).toISOString();
      const headers = await getAuthHeader();

      if (editing.source === 'macro_schedule') {
        await axios.patch(
          `${API_BASE}/admin/macro-schedule/${editing.id}`,
          {
            currency: editForm.currency,
            indicator: editForm.indicator,
            release_datetime: utcIso,
          },
          { headers }
        );
      } else {
        if (!editForm.title.trim()) return;
        await axios.patch(
          `${API_BASE}/admin/catalyst-events/${editing.id}`,
          {
            currency: editForm.currency,
            event_type: editForm.event_type,
            title: editForm.title.trim(),
            event_datetime: utcIso,
          },
          { headers }
        );
      }

      clearApiCache();
      setEditing(null);
      await load(true);
    } catch (err) {
      console.error(err);
      alert('Failed to update event');
    } finally {
      setBusyId(null);
    }
  };

  const removeEvent = async (event: any) => {
    if (!event?.id) return;
    if (
      event.source !== 'catalyst_events' &&
      event.source !== 'macro_schedule'
    ) {
      return;
    }
    if (!window.confirm(`Delete "${event.title}"?`)) return;
    setBusyId(event.id);
    try {
      const headers = await getAuthHeader();
      if (event.source === 'macro_schedule') {
        await axios.delete(`${API_BASE}/admin/macro-schedule/${event.id}`, {
          headers,
        });
      } else {
        await axios.delete(`${API_BASE}/admin/catalyst-events/${event.id}`, {
          headers,
        });
      }
      clearApiCache();
      await load(true);
    } catch (err) {
      console.error(err);
      alert('Failed to delete event');
    } finally {
      setBusyId(null);
    }
  };

  if (loading && events.length === 0) {
    return <LoadingScreen label="Loading catalysts" />;
  }

  return (
    <div className="min-h-screen">
      <TopBar
        title="Catalyst Calendar"
        subtitle="High-impact events from Admin"
        onRefresh={() => load(true)}
        loading={loading}
      />

      <div className="p-5 lg:p-6 space-y-4">
        <div
          className="rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
          }}
        >
          <div className="flex items-center gap-2 text-sm">
            <Filter size={15} style={{ color: 'var(--text-muted)' }} />
            <span style={{ color: 'var(--text-muted)' }}>Event filter</span>
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl px-3 py-2 text-sm"
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
            }}
          >
            <option value="all">All catalysts</option>
            {types.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3">
          {filtered.map((event, index) => {
            const eventDate = new Date(event.date);
            const hasTime =
              event.has_time !== false && String(event.date).length > 10;
            const month = eventDate
              .toLocaleString(undefined, { month: 'short' })
              .toUpperCase();
            const day = eventDate.getDate();
            const currency = event.currency || '';
            const title =
              event.title || `${currency} ${event.event_type || 'Event'}`;
            const canManage =
              isAdmin &&
              event.id != null &&
              (event.source === 'catalyst_events' ||
                event.source === 'macro_schedule');

            return (
              <div
                key={`${event.source}-${event.id || index}-${event.date}-${index}`}
                className="rounded-2xl p-4 flex items-center gap-4"
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                }}
              >
                <div
                  className="w-14 shrink-0 rounded-xl text-center py-2"
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <p
                    className="text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {month}
                  </p>
                  <p className="text-lg font-bold text-foreground leading-none mt-0.5">
                    {day}
                  </p>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {COUNTRY[currency] || currency}
                    </span>
                    <span className="text-sm font-bold text-foreground">
                      {FLAGS[currency] || ''} {currency}
                    </span>
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        color: '#93c5fd',
                        background: '#3b82f620',
                      }}
                    >
                      {event.event_type}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-foreground mt-1 truncate">
                    {title}
                  </p>

                  <p
                    className="text-xs mt-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {eventDate.toLocaleDateString('en-GB', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                <div className="text-right shrink-0 flex flex-col items-end gap-2">
                  {hasTime ? (
                    <>
                      <div className="flex items-center gap-1 justify-end text-xs font-semibold text-foreground">
                        <Clock3 size={13} />
                        {eventDate.toLocaleTimeString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                      <p
                        className="text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        your time
                      </p>
                    </>
                  ) : (
                    <p
                      className="text-xs font-semibold"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Time TBD
                    </p>
                  )}

                  {canManage && (
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        title="Edit"
                        disabled={busyId === event.id}
                        onClick={() => openEdit(event)}
                        className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-500/10 disabled:opacity-50"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        disabled={busyId === event.id}
                        onClick={() => removeEvent(event)}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {!filtered.length && (
          <div
            className="rounded-2xl p-12 text-center"
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
            }}
          >
            <Radio size={25} className="mx-auto text-blue-400" />
            <p className="mt-3 text-sm font-semibold text-foreground">
              No catalysts in this view
            </p>
            <p
              className="text-xs mt-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Add via Admin → Add Catalyst Event, or Update Next Macro Release Date.
            </p>
          </div>
        )}

        <div
          className="flex gap-2 text-xs"
          style={{ color: 'var(--text-muted)' }}
        >
          <CalendarDays size={14} />
          Past events drop off automatically.
        </div>
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.65)' }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-5 space-y-4"
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
            }}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">
                {editing.source === 'macro_schedule'
                  ? 'Edit macro release'
                  : 'Edit catalyst'}
              </p>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 rounded-lg"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>
                  Currency
                </label>
                <select
                  value={editForm.currency}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, currency: e.target.value }))
                  }
                  className="w-full rounded-lg px-3 py-2 text-sm"
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                    color: 'var(--text)',
                  }}
                >
                  {['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'NZD', 'CAD', 'CHF'].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </select>
              </div>

              {editing.source === 'macro_schedule' ? (
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>
                    Indicator
                  </label>
                  <select
                    value={editForm.indicator}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, indicator: e.target.value }))
                    }
                    className="w-full rounded-lg px-3 py-2 text-sm"
                    style={{
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      color: 'var(--text)',
                    }}
                  >
                    {MACRO_INDICATORS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>
                      Event type
                    </label>
                    <select
                      value={editForm.event_type}
                      onChange={(e) =>
                        setEditForm((f) => ({
                          ...f,
                          event_type: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg px-3 py-2 text-sm"
                      style={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border)',
                        color: 'var(--text)',
                      }}
                    >
                      {EVENT_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>
                      Title
                    </label>
                    <input
                      type="text"
                      value={editForm.title}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, title: e.target.value }))
                      }
                      className="w-full rounded-lg px-3 py-2 text-sm"
                      style={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border)',
                        color: 'var(--text)',
                      }}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>
                  Date &amp; time (your local time)
                </label>
                <input
                  type="datetime-local"
                  value={editForm.event_datetime}
                  onChange={(e) =>
                    setEditForm((f) => ({
                      ...f,
                      event_datetime: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg px-3 py-2 text-sm"
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                    color: 'var(--text)',
                    colorScheme: 'light dark',
                  }}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-sm rounded-lg"
                style={{ color: 'var(--text-muted)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveEdit}
                disabled={busyId === editing.id}
                className="px-4 py-2 text-sm font-medium rounded-lg text-white disabled:opacity-50"
                style={{ backgroundColor: '#3B82F6' }}
              >
                {busyId === editing.id ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}