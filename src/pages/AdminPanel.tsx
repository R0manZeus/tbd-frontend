import React, { useEffect, useState } from 'react';
import TopBar from '../components/layout/TopBar';
import {
  getMacroComparison,
  getCBSchedule,
  clearApiCache,
  API_BASE,
} from '../services/api';
import { getAuthHeader } from '../auth/keycloak';
import axios from 'axios';


const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'NZD', 'CAD', 'CHF'];

const CURRENCY_FLAGS: Record<string, string> = {
  USD: '🇺🇸', EUR: '🇪🇺', GBP: '🇬🇧', JPY: '🇯🇵',
  AUD: '🇦🇺', NZD: '🇳🇿', CAD: '🇨🇦', CHF: '🇨🇭',
};

const BANK_NAMES: Record<string, string> = {
  USD: 'Federal Reserve',
  EUR: 'European Central Bank',
  GBP: 'Bank of England',
  JPY: 'Bank of Japan',
  AUD: 'Reserve Bank of Australia',
  NZD: 'Reserve Bank of New Zealand',
  CAD: 'Bank of Canada',
  CHF: 'Swiss National Bank',
};

// Expected release frequency in days per indicator
const RELEASE_FREQUENCY: Record<string, number> = {
  cpi: 30,
  gdp_growth: 90,
  unemployment: 30,
  cb_statement: 45,
};

const INDICATOR_LABELS: Record<string, string> = {
  cpi: 'Headline Inflation',
  gdp_growth: 'GDP Growth',
  unemployment: 'Unemployment',
  cb_statement: 'CB Statement',
};

function getDaysSince(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const diff = Date.now() - new Date(dateStr).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function getDaysUntilNext(daysSince: number, frequency: number): number {
  return Math.max(0, frequency - daysSince);
}

function getFreshnessColor(daysSince: number, frequency: number): string {
  const pct = daysSince / frequency;
  if (pct >= 1.1) return '#EF4444'; // overdue
  if (pct >= 0.85) return '#F59E0B'; // due soon
  return '#22C55E'; // fresh
}

const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'cb' | 'macro' | 'freshness' | 'schedule'>('cb');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [macroData, setMacroData] = useState<any[]>([]);
  const [scheduleData, setScheduleData] = useState<any[]>([]);

  // CB Statement form
  const [cbForm, setCbForm] = useState({
    currency: 'USD',
    current_rate: '',
    statement_text: '',
  });

  // Macro update form
  const [macroForm, setMacroForm] = useState({
  currency: 'USD',
  source_date: '',
  cpi: '',
  core_cpi: '',
  cad_cpi_trim: '',
  cad_cpi_median: '',
  cad_cpi_common: '',
  gdp_growth: '',
  unemployment: '',
});

  // Schedule form
  const [scheduleForm, setScheduleForm] = useState({
    currency: 'USD',
    next_decision_date: '',
    next_decision_datetime: '', // datetime-local string, converted to UTC on submit
  });


  const [catalystForm, setCatalystForm] = useState({
    currency: 'USD',
    event_type: 'speech',
    title: '',
    event_datetime: '',
  });

  // Macro release schedule form
  const [macroScheduleForm, setMacroScheduleForm] = useState({
    currency: 'USD',
    indicator: 'cpi',
    release_datetime: '', // datetime-local string, converted to UTC on submit
  });

  useEffect(() => {
    fetchMacroData();
    fetchScheduleData();
  }, []);

  const fetchMacroData = async () => {
    try {
      const res = await getMacroComparison();
      setMacroData(res.data.comparison);
    } catch (err) {
      console.error(err);
    }
  };



  const fetchScheduleData = async () => {
    try {
      const res = await getCBSchedule();
      setScheduleData(res.data.schedule);
    } catch (err) {
      console.error(err);
    }
  };

  const showMessage = (text: string, type: 'success' | 'error') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 5000);
  };

  const submitCBStatement = async () => {
    if (!cbForm.statement_text.trim() || !cbForm.current_rate) {
      showMessage('Please fill in all fields', 'error');
      return;
    }
    setLoading(true);
    try {
      await axios.post(
        `${API_BASE}/admin/cb-statement`,
        {
          currency: cbForm.currency,
          statement_text: cbForm.statement_text,
          current_rate: parseFloat(cbForm.current_rate),
        },
                { headers: await getAuthHeader() }
      );
      showMessage(`✓ ${cbForm.currency} statement accepted. Scoring updates after consuming the policy event.`, 'success');
      setCbForm(prev => ({ ...prev, statement_text: '', current_rate: '' }));
      fetchMacroData();
    } catch (err: any) {
      showMessage(`Error: ${err.response?.data?.detail || err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const submitMacroUpdate = async () => {
    setLoading(true);
    try {
      await axios.post(
        `${API_BASE}/admin/update-macro-manual`,
        {
        currency: macroForm.currency,
        source_date: macroForm.source_date || null,
        cpi: macroForm.cpi ? parseFloat(macroForm.cpi) : null,
        core_cpi: macroForm.core_cpi ? parseFloat(macroForm.core_cpi) : null,
        cad_cpi_trim: macroForm.cad_cpi_trim
          ? parseFloat(macroForm.cad_cpi_trim)
          : null,
        cad_cpi_median: macroForm.cad_cpi_median
          ? parseFloat(macroForm.cad_cpi_median)
          : null,
        cad_cpi_common: macroForm.cad_cpi_common
          ? parseFloat(macroForm.cad_cpi_common)
          : null,
        gdp_growth: macroForm.gdp_growth
          ? parseFloat(macroForm.gdp_growth)
          : null,
        unemployment: macroForm.unemployment
          ? parseFloat(macroForm.unemployment)
          : null,
      },
                { headers: await getAuthHeader() }
      );
      showMessage(`✓ ${macroForm.currency} macro data updated`, 'success');
      setMacroForm(prev => ({
        ...prev,
        source_date: '',
        cpi: '',
        core_cpi: '',
        cad_cpi_trim: '',
        cad_cpi_median: '',
        cad_cpi_common: '',
        gdp_growth: '',
        unemployment: ''
      }));
      fetchMacroData();
    } catch (err: any) {
      showMessage(`Error: ${err.response?.data?.detail || err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };


  const submitCatalystEvent = async () => {
    if (!catalystForm.event_datetime || !catalystForm.title.trim()) {
      showMessage('Title and date/time are required', 'error');
      return;
    }
    setLoading(true);
    try {
      const utcIso = new Date(catalystForm.event_datetime).toISOString();
      await axios.post(
        `${API_BASE}/admin/catalyst-events`,
        {
          currency: catalystForm.currency,
          event_type: catalystForm.event_type,
          title: catalystForm.title.trim(),
          event_datetime: utcIso,
        },
        { headers: await getAuthHeader() }
      );
      clearApiCache();
      showMessage('✓ Catalyst event added — it will show on the Catalyst Calendar', 'success');
      setCatalystForm((prev) => ({ ...prev, title: '', event_datetime: '' }));
    } catch (err: any) {
      showMessage(`Error: ${err.response?.data?.detail || err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };


  const submitScheduleUpdate = async () => {
    if (!scheduleForm.next_decision_datetime) {
      showMessage('Please enter a date and time', 'error');
      return;
    }
    setLoading(true);
    try {
      // new Date(datetimeLocalString) is interpreted in the browser's own
      // local timezone — .toISOString() then converts that exact instant
      // to true UTC. No manual timezone selection needed; this works
      // correctly as long as the admin's computer clock/timezone is set
      // correctly, which it already is.
      const utcIso = new Date(scheduleForm.next_decision_datetime).toISOString();
      await axios.post(
        `${API_BASE}/admin/update-schedule`,
        {
          currency: scheduleForm.currency,
          next_decision_date: utcIso.split('T')[0],
          next_decision_datetime: utcIso,
        },
                { headers: await getAuthHeader() }
      );
      clearApiCache();
      showMessage(`✓ ${scheduleForm.currency} next decision date/time updated`, 'success');
      fetchScheduleData();
    } catch (err: any) {
      showMessage(`Error: ${err.response?.data?.detail || err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const submitMacroScheduleUpdate = async () => {
    if (!macroScheduleForm.release_datetime) {
      showMessage('Please enter a date and time', 'error');
      return;
    }
    setLoading(true);
    try {
      const utcIso = new Date(macroScheduleForm.release_datetime).toISOString();
      await axios.post(
        `${API_BASE}/admin/update-macro-schedule`,
        {
          currency: macroScheduleForm.currency,
          indicator: macroScheduleForm.indicator,
          release_datetime: utcIso,
        },
        { headers: await getAuthHeader() }
      );
      clearApiCache();
      showMessage(`✓ ${macroScheduleForm.currency} ${macroScheduleForm.indicator.toUpperCase()} release date/time updated`, 'success');
    } catch (err: any) {
      showMessage(`Error: ${err.response?.data?.detail || err.message}`, 'error');
    } finally {
      setLoading(false);

    }
  };



  const tabs = [
    { id: 'cb', label: 'CB Statements' },
    { id: 'macro', label: 'Macro Data' },
    { id: 'freshness', label: 'Data Freshness' },
    { id: 'schedule', label: 'Economic Schedule' },
  ] as const;

  return (
    <div className="min-h-screen">
      <TopBar title="Admin Panel" subtitle="Manage data inputs and system updates" />

      <div className="p-6 space-y-6">
        {/* Message */}
        {message && (
          <div
            className="rounded-xl p-4 text-sm font-medium"
            style={{
              backgroundColor: message.type === 'success' ? '#22C55E10' : '#EF444410',
              border: `1px solid ${message.type === 'success' ? '#22C55E30' : '#EF444430'}`,
              color: message.type === 'success' ? '#22C55E' : '#EF4444',
            }}
          >
            {message.text}
          </div>
        )}

        {/* Composite scores are event-driven in the microservice architecture. */}
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-slate-400">
          Composite scores are recalculated by the Scoring service when Macro, Central Bank and COT updates are published. There is no monolithic full-update endpoint in the microservice architecture.
        </div>

        {/* Tabs */}
        <div className="flex gap-1 rounded-xl p-1" style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)', colorScheme: 'light dark' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                backgroundColor: activeTab === tab.id ? '#3B82F6' : 'transparent',
                color: activeTab === tab.id ? '#FFFFFF' : 'var(--text-muted)',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* CB Statement Tab */}
        {activeTab === 'cb' && (
          <div className="space-y-4">
            <div className="rounded-xl p-4" style={{ backgroundColor: '#1E293B10', border: '1px solid #3B82F620' }}>
              <p className="text-xs" style={{ color: '#3B82F6' }}>
                📋 How to use: After a central bank makes a rate decision, paste their official
                statement below. Gemini will automatically analyze the tone, hawkishness level
                and forward guidance, and publishes a policy update. Scoring recalculates composite scores after consuming that event.
              </p>
            </div>

            <div className="rounded-xl p-6 space-y-4" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <h3 className="text-sm font-semibold text-foreground">Submit CB Statement</h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Currency</label>
                  <select
                    value={cbForm.currency}
                    onChange={e => setCbForm(prev => ({ ...prev, currency: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  >
                    {CURRENCIES.map(c => (
                      <option key={c} value={c}>{CURRENCY_FLAGS[c]} {c} — {BANK_NAMES[c]}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Current Rate (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 4.25"
                    value={cbForm.current_rate}
                    onChange={e => setCbForm(prev => ({ ...prev, current_rate: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  />
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    Hike / Hold / Cut is derived automatically from the previous stored rate.
                  </p>
                </div>
              </div>


              <div>
                <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>
                  Statement Text — paste the official CB statement here
                </label>
                <textarea
                  rows={8}
                  placeholder="Paste the full central bank statement here..."
                  value={cbForm.statement_text}
                  onChange={e => setCbForm(prev => ({ ...prev, statement_text: e.target.value }))}
                  className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none resize-none"
                  style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                />
              </div>

              <button
                onClick={submitCBStatement}
                disabled={loading || !cbForm.statement_text.trim()}
                className="px-6 py-2 text-foreground text-sm font-medium rounded-lg disabled:opacity-50"
                style={{ backgroundColor: '#3B82F6' }}
              >
                {loading ? 'Analyzing...' : 'Analyze Statement & Update Scores'}
              </button>
            </div>
          </div>
        )}

        {/* Macro Data Tab */}
        {activeTab === 'macro' && (
          <div className="space-y-4">
            <div className="rounded-xl p-4" style={{ backgroundColor: '#1E293B10', border: '1px solid #3B82F620' }}>
              <p className="text-xs" style={{ color: '#3B82F6' }}>
                📊 Update macro data when new releases come out. Enter the actual published figure.
                CPI and unemployment release monthly. GDP releases quarterly.
              </p>
            </div>

            <div className="rounded-xl p-6 space-y-4" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <h3 className="text-sm font-semibold text-foreground">Update Macro Data</h3>

              <div>
                <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Currency</label>
                <select
                  value={macroForm.currency}
                  onChange={e => setMacroForm(prev => ({ ...prev, currency: e.target.value }))}
                  className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                >
                  {CURRENCIES.map(c => (
                    <option key={c} value={c}>{CURRENCY_FLAGS[c]} {c}</option>
                  ))}
                </select>
                </div>

                <div>
                  <label
                    className="text-xs mb-1 block"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Release Date
                  </label>

                  <input
                    type="date"
                    value={macroForm.source_date}
                    onChange={e =>
                      setMacroForm(prev => ({
                        ...prev,
                        source_date: e.target.value
                      }))
                    }
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border)'
                    }}
                  />

                  <p
                    className="text-xs mt-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Use the actual date the economic data was released.
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-4">

                {/* Headline CPI */}
                <div>
                  <label
                    className="text-xs mb-1 block"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {macroForm.currency === 'NZD' ? 'CPI q/q (%)' : 'CPI y/y (%)'}
                  </label>

                  <input
                    type="number"
                    step="0.01"
                    placeholder={macroForm.currency === 'NZD' ? 'e.g. 0.5' : 'e.g. 2.8'}
                    value={macroForm.cpi}
                    onChange={e =>
                      setMacroForm(prev => ({
                        ...prev,
                        cpi: e.target.value
                      }))
                    }
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border)'
                    }}
                  />
                </div>

                {/* Core CPI */}
                {macroForm.currency === 'CAD' ? (
                  <>
                    {/* CAD CPI-trim */}
                    <div>
                      <label
                        className="text-xs mb-1 block"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        CPI-trim y/y (%)
                      </label>

                      <input
                        type="number"
                        step="0.01"
                        placeholder="e.g. 2.4"
                        value={macroForm.cad_cpi_trim}
                        onChange={e =>
                          setMacroForm(prev => ({
                            ...prev,
                            cad_cpi_trim: e.target.value
                          }))
                        }
                        className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid var(--border)'
                        }}
                      />
                    </div>

                    {/* CAD CPI-median */}
                    <div>
                      <label
                        className="text-xs mb-1 block"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        CPI-median y/y (%)
                      </label>

                      <input
                        type="number"
                        step="0.01"
                        placeholder="e.g. 2.5"
                        value={macroForm.cad_cpi_median}
                        onChange={e =>
                          setMacroForm(prev => ({
                            ...prev,
                            cad_cpi_median: e.target.value
                          }))
                        }
                        className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid var(--border)'
                        }}
                      />
                    </div>

                    {/* CAD CPI-common */}
                    <div>
                      <label
                        className="text-xs mb-1 block"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        CPI-common y/y (%)
                      </label>

                      <input
                        type="number"
                        step="0.01"
                        placeholder="e.g. 2.6"
                        value={macroForm.cad_cpi_common}
                        onChange={e =>
                          setMacroForm(prev => ({
                            ...prev,
                            cad_cpi_common: e.target.value
                          }))
                        }
                        className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid var(--border)'
                        }}
                      />
                    </div>
                  </>
                ) : (
                  /* Normal Core CPI — NZD uses quarterly core CPI */
                  <div>
                    <label
                      className="text-xs mb-1 block"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {macroForm.currency === 'NZD'
                        ? 'Core CPI q/q (%)'
                        : 'Core CPI y/y (%)'}
                    </label>

                    <input
                      type="number"
                      step="0.01"
                      placeholder={macroForm.currency === 'NZD' ? 'e.g. 0.6' : 'e.g. 3.1'}
                      value={macroForm.core_cpi}
                      onChange={e =>
                        setMacroForm(prev => ({
                          ...prev,
                          core_cpi: e.target.value
                        }))
                      }
                      className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border)'
                      }}
                    />
                  </div>
                )}



                {/* GDP Growth */}
                <div>
                  <label
                    className="text-xs mb-1 block"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    GDP Growth y/y (%)
                  </label>

                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 2.1"
                    value={macroForm.gdp_growth}
                    onChange={e =>
                      setMacroForm(prev => ({
                        ...prev,
                        gdp_growth: e.target.value
                      }))
                    }
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border)'
                    }}
                  />
                </div>

                {/* Unemployment */}
                <div>
                  <label
                    className="text-xs mb-1 block"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Unemployment (%)
                  </label>

                  <input
                    type="number"
                    step="0.1"
                    placeholder={
                      macroForm.currency === 'CAD'
                        ? 'e.g. 6.0'
                        : macroForm.currency === 'NZD'
                          ? 'e.g. 5.0'
                          : 'e.g. 4.2'
                    }
                    value={macroForm.unemployment}
                    onChange={e =>
                      setMacroForm(prev => ({
                        ...prev,
                        unemployment: e.target.value
                      }))
                    }
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border)'
                    }}
                  />
                </div>

              </div>

              <p className="text-xs" style={{ color: '#475569' }}>
                Leave fields blank to keep existing values. Only filled fields will be updated.
              </p>

              <button
                onClick={submitMacroUpdate}
                disabled={loading}
                className="px-6 py-2 text-foreground text-sm font-medium rounded-lg disabled:opacity-50"
                style={{ backgroundColor: '#3B82F6' }}
              >
                {loading ? 'Updating...' : 'Update Macro Data'}
              </button>
            </div>



                    {/* Inflation Tracking Reference */}
                    <div
                      className="rounded-xl overflow-hidden"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      <div
                        className="px-5 py-4"
                        style={{ borderBottom: '1px solid var(--border)' }}
                      >
                        <p
                          className="text-xs uppercase tracking-wider font-semibold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Inflation Tracking Reference
                        </p>

                        <p
                          className="text-xs mt-1"
                          style={{ color: '#475569' }}
                        >
                          Use this guide when selecting the inflation series to enter.
                          Track the y/y series for scoring. Use Forex Factory for release
                          dates and the relevant official statistical agency for the
                          published figure.
                        </p>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[1100px]">
                          <thead>
                            <tr style={{ borderBottom: '1px solid var(--border)' }}>
                              <th
                                className="text-left text-xs font-medium px-4 py-3"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Currency
                              </th>
                              <th
                                className="text-left text-xs font-medium px-4 py-3"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Headline inflation — series to track
                              </th>
                              <th
                                className="text-left text-xs font-medium px-4 py-3"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Headline release
                              </th>
                              <th
                                className="text-left text-xs font-medium px-4 py-3"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Core / underlying — series to track
                              </th>
                              <th
                                className="text-left text-xs font-medium px-4 py-3"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Core release
                              </th>
                              <th
                                className="text-left text-xs font-medium px-4 py-3"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Core Source
                              </th>
                              <th
                                className="text-left text-xs font-medium px-4 py-3"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Typical number scale / recent reference
                              </th>
                            </tr>
                          </thead>

                          <tbody>
                            {[
                              {
                                flag: '🇺🇸',
                                currency: 'USD',
                                headline: 'CPI y/y',
                                headlineRelease: 'Monthly',
                                core: 'Core CPI y/y',
                                coreRelease: 'Monthly',
                                coreSource: 'Forex Factory / Trading Economics',
                                reference: 'Headline/core generally in the 2–4% area recently'
                              },
                              {
                                flag: '🇪🇺',
                                currency: 'EUR',
                                headline: 'HICP y/y',
                                headlineRelease: 'Monthly',
                                core: 'Core HICP y/y — excluding energy, food, alcohol & tobacco',
                                coreRelease: 'Monthly',
                                coreSource: 'Forex Factory / Trading Economics',
                                reference: 'Headline around ~2%, core around ~2%'
                              },
                              {
                                flag: '🇬🇧',
                                currency: 'GBP',
                                headline: 'CPI y/y',
                                headlineRelease: 'Monthly',
                                core: 'Core CPI y/y',
                                coreRelease: 'Monthly',
                                coreSource: 'Forex Factory / Trading Economics',
                                reference: 'Headline ~2–4%, core ~2.5–4% recently'
                              },
                              {
                                flag: '🇯🇵',
                                currency: 'JPY',
                                headline: 'CPI y/y',
                                headlineRelease: 'Monthly',
                                core: 'Core CPI y/y — excludes fresh food',
                                coreRelease: 'Monthly',
                                coreSource: 'Forex Factory / Trading Economics',
                                reference: 'Headline/core generally in the 2–4% area recently'
                              },
                              {
                                flag: '🇦🇺',
                                currency: 'AUD',
                                headline: 'CPI y/y',
                                headlineRelease: 'Monthly',
                                core: 'Trimmed Mean y/y',
                                coreRelease: 'Monthly',
                                coreSource: 'https://tradingeconomics.com/australia/core-inflation-rate',
                                reference: 'Headline 3.8%, trimmed mean 3.6% in June 2026'
                              },
                              {
                                flag: '🇳🇿',
                                currency: 'NZD',
                                headline: 'CPI y/y',
                                headlineRelease: 'Quarterly',
                                core: 'RBNZ underlying/core inflation measures',
                                coreRelease: 'Quarterly',
                                coreSource: 'https://www.rbnz.govt.nz/statistics/series/economic-indicators/prices — Sectorial Factor Model',
                                reference: 'Headline 4.1% in June 2026; RBNZ core measures around 2.3%'
                              },
                              {
                                flag: '🇨🇦',
                                currency: 'CAD',
                                headline: 'CPI y/y',
                                headlineRelease: 'Monthly',
                                core: 'CPI-trim / CPI-median / CPI-common y/y',
                                coreRelease: 'Monthly',
                                coreSource: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810025602',
                                reference: 'Headline 2.8% in June 2026; core measures generally around 2–3%'
                              },
                              {
                                flag: '🇨🇭',
                                currency: 'CHF',
                                headline: 'CPI y/y',
                                headlineRelease: 'Monthly',
                                core: 'Swiss core inflation y/y',
                                coreRelease: 'Monthly',
                                coreSource: 'Forex Factory / Trading Economics',
                                reference: 'Very low relative to others: headline 0.5% y/y in June 2026'
                              }
                            ].map(row => (
                              <tr
                                key={row.currency}
                                style={{ borderBottom: '1px solid var(--border)' }}
                              >
                                <td className="px-4 py-3">
                                  <span className="text-sm font-bold text-foreground">
                                    {row.flag} {row.currency}
                                  </span>
                                </td>

                                <td
                                  className="px-4 py-3 text-sm font-medium"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {row.headline}
                                </td>

                                <td
                                  className="px-4 py-3 text-sm"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {row.headlineRelease}
                                </td>

                                <td
                                  className="px-4 py-3 text-sm"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {row.core}
                                </td>

                                <td
                                  className="px-4 py-3 text-sm"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {row.coreRelease}
                                </td>
                                <td
                                  className="px-4 py-3 text-xs"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  {row.coreSource}
                                </td>

                                <td
                                  className="px-4 py-3 text-sm"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  {row.reference}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>



            {/* Current macro values */}
            <div className="rounded-xl overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
                <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Current Macro Values</p>
              </div>
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {[
                      'Currency',
                      'CPI y/y',
                      'Core CPI y/y',
                      'GDP Growth',
                      'Unemployment',
                      'Last Updated'
                    ].map(h => (
                      <th key={h} className="text-left text-xs font-medium px-4 py-3" style={{ color: 'var(--text-muted)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {macroData.map(d => (
                    <tr key={d.currency} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td className="px-4 py-3">
                        <span className="text-sm font-bold text-foreground">{CURRENCY_FLAGS[d.currency]} {d.currency}</span>
                      </td>
                      <td className="px-4 py-3 text-sm" style={{ color: d.cpi ? 'var(--text-secondary)' : '#475569' }}>
                        {d.cpi ? `${d.cpi.toFixed(2)}%` : '—'}
                      </td>
                      <td
                        className="px-4 py-3 text-sm"
                        style={{
                          color: d.core_cpi ? 'var(--text-secondary)' : '#475569'
                        }}
                      >
                        {d.core_cpi ? `${d.core_cpi.toFixed(2)}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-sm" style={{ color: d.gdp_growth ? 'var(--text-secondary)' : '#475569' }}>
                        {d.gdp_growth ? `${d.gdp_growth.toFixed(2)}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-sm" style={{ color: d.unemployment ? 'var(--text-secondary)' : '#475569' }}>
                        {d.unemployment ? `${d.unemployment.toFixed(1)}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs" style={{ color: '#475569' }}>
                        {d.cb_source_date ? new Date(d.cb_source_date).toLocaleDateString('en-GB') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Data Freshness Tab */}
        {activeTab === 'freshness' && (
          <div className="space-y-4">
            <div className="rounded-xl p-4" style={{ backgroundColor: '#1E293B10', border: '1px solid #3B82F620' }}>
              <p className="text-xs" style={{ color: '#3B82F6' }}>
                🕐 Data freshness tracker. Green = fresh. Amber = due soon. Red = overdue.
                CPI and unemployment expected monthly (30 days). GDP quarterly (90 days). CB statements every ~45 days.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {macroData.map(d => {
                const indicators = [
                  { key: 'cb_statement', date: d.cb_source_date, value: d.policy_rate ? `${d.policy_rate}%` : null },
                  { key: 'cpi', date: d.cb_source_date, value: d.cpi ? `${d.cpi?.toFixed(2)}%` : null },
                  { key: 'gdp_growth', date: d.cb_source_date, value: d.gdp_growth ? `${d.gdp_growth?.toFixed(2)}%` : null },
                  { key: 'unemployment', date: d.cb_source_date, value: d.unemployment ? `${d.unemployment?.toFixed(1)}%` : null },
                ];

                return (
                  <div
                    key={d.currency}
                    className="rounded-xl p-5"
                    style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
                  >
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-xl">{CURRENCY_FLAGS[d.currency]}</span>
                      <div>
                        <p className="text-sm font-bold text-foreground">{d.currency}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{BANK_NAMES[d.currency]}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {indicators.map(({ key, date, value }) => {
                        const daysSince = getDaysSince(date);
                        const freq = RELEASE_FREQUENCY[key];
                        const daysUntil = daysSince !== null ? getDaysUntilNext(daysSince, freq) : null;
                        const color = daysSince !== null ? getFreshnessColor(daysSince, freq) : '#475569';

                        return (
                          <div key={key} className="flex items-center justify-between">
                            <div>
                              <p className="text-xs font-medium text-foreground">{INDICATOR_LABELS[key]}</p>
                              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                {value || 'No data'} · {daysSince !== null ? `${daysSince}d ago` : 'Never updated'}
                              </p>
                            </div>
                            <div className="text-right">
                              {daysUntil !== null ? (
                                <>
                                  <p className="text-xs font-bold" style={{ color }}>
                                    {daysUntil === 0 ? 'Due now' : `${daysUntil}d left`}
                                  </p>
                                  <div className="w-16 h-1 rounded-full overflow-hidden mt-1" style={{ backgroundColor: 'var(--border)' }}>
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${Math.min(100, (daysSince! / freq) * 100)}%`,
                                        backgroundColor: color
                                      }}
                                    />
                                  </div>
                                </>
                              ) : (
                                <p className="text-xs" style={{ color: '#EF4444' }}>Missing</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* CB Schedule Tab */}
        {activeTab === 'schedule' && (
          <div className="space-y-4">
            <div className="rounded-xl p-4" style={{ backgroundColor: '#1E293B10', border: '1px solid #3B82F620' }}>
              <p className="text-xs" style={{ color: '#3B82F6' }}>
                📅 Catalyst Calendar = “Add Catalyst Event” below. Dashboard next-meeting date = “Dashboard only” section further down.
              </p>
            </div>

            {/* Flexible catalyst events */}
            <div
              className="rounded-xl p-5 space-y-4"
              style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
            >
              <div>
                <p className="text-sm font-semibold text-foreground">Add Catalyst Event</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Use this for the Catalyst Calendar: speeches, pressers, meetings, symposiums, and rate decisions. Enter the real local date & time.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Currency</label>
                  <select
                    value={catalystForm.currency}
                    onChange={(e) => setCatalystForm((p) => ({ ...p, currency: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  >
                    {['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'NZD', 'CAD', 'CHF'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Event type</label>
                  <select
                    value={catalystForm.event_type}
                    onChange={(e) => setCatalystForm((p) => ({ ...p, event_type: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  >
                    <option value="rate_decision">Rate Decision</option>
                    <option value="speech">Speech</option>
                    <option value="press_conference">Press Conference</option>
                    <option value="meeting">Meeting</option>
                    <option value="symposium">Symposium</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Title</label>
                  <input
                    type="text"
                    value={catalystForm.title}
                    onChange={(e) => setCatalystForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. BOJ Gov Ueda Speaks"
                    className="w-full rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  />
                </div>
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    value={catalystForm.event_datetime}
                    onChange={(e) => setCatalystForm((p) => ({ ...p, event_datetime: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)', colorScheme: 'light dark' }}
                  />
                </div>
              </div>

              <button
                onClick={submitCatalystEvent}
                disabled={loading}
                className="px-6 py-2 text-white text-sm font-medium rounded-lg disabled:opacity-50"
                style={{ backgroundColor: '#3B82F6' }}
              >
                {loading ? 'Saving…' : 'Add Catalyst'}
              </button>

            </div>

            <div className="rounded-xl p-6 space-y-4" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <h3 className="text-sm font-semibold text-foreground mb-1">Dashboard only — next rate decision</h3>
              <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                Does not appear on the Catalyst Calendar. Only updates the dashboard &quot;next CB meeting&quot; date. For the calendar, use Add Catalyst Event above (choose Rate Decision).
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Currency</label>
                  <select
                    value={scheduleForm.currency}
                    onChange={e => setScheduleForm(prev => ({ ...prev, currency: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  >
                    {CURRENCIES.map(c => (
                      <option key={c} value={c}>{CURRENCY_FLAGS[c]} {c} — {BANK_NAMES[c]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Next Decision Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    value={scheduleForm.next_decision_datetime}
                    onChange={e => setScheduleForm(prev => ({ ...prev, next_decision_datetime: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)', colorScheme: 'light dark' }}
                  />
                </div>
              </div>

              <button
                onClick={submitScheduleUpdate}
                disabled={loading}
                className="px-6 py-2 text-foreground text-sm font-medium rounded-lg disabled:opacity-50"
                style={{ backgroundColor: '#3B82F6' }}
              >
                {loading ? 'Updating...' : 'Update Schedule'}
              </button>
            </div>

            {/* Macro Release Schedule */}
            <div className="rounded-xl p-6 space-y-4" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <h3 className="text-sm font-semibold text-foreground">Update Next Macro Release Date</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Adds CPI / NFP / GDP / unemployment (etc.) to the Catalyst Calendar. Pick the real local date and time — do not leave the default clock time.
              </p>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Currency</label>
                  <select
                    value={macroScheduleForm.currency}
                    onChange={e => setMacroScheduleForm(prev => ({ ...prev, currency: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  >
                    {CURRENCIES.map(c => (
                      <option key={c} value={c}>{CURRENCY_FLAGS[c]} {c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Indicator</label>
                  <select
                    value={macroScheduleForm.indicator}
                    onChange={e => setMacroScheduleForm(prev => ({ ...prev, indicator: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  >
                    <option value="cpi">CPI (Headline Inflation)</option>
                    <option value="core_cpi">Core CPI</option>
                    <option value="gdp">GDP</option>
                    <option value="unemployment">Unemployment Rate</option>
                    <option value="employment">Employment Change (NFP)</option>
                    <option value="pmi_manufacturing">PMI Manufacturing</option>
                    <option value="pmi_services">PMI Services</option>
                    <option value="retail_sales">Retail Sales</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--text-muted)' }}>Release Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    value={macroScheduleForm.release_datetime}
                    onChange={e => setMacroScheduleForm(prev => ({ ...prev, release_datetime: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-foreground text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)', colorScheme: 'light dark' }}
                  />
                </div>
              </div>

              <button
                onClick={submitMacroScheduleUpdate}
                disabled={loading}
                className="px-6 py-2 text-foreground text-sm font-medium rounded-lg disabled:opacity-50"
                style={{ backgroundColor: '#F59E0B' }}
              >
                {loading ? 'Updating...' : 'Update Macro Release Date'}
              </button>
            </div>

            {/* Current Schedule */}
            <div className="rounded-xl overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
                <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Current CB Schedule</p>
              </div>
              {scheduleData.map((item, i) => {
                const date = new Date(item.next_decision_date);
                const today = new Date();
                const daysUntil = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                const isPast = daysUntil < 0;
                const isUrgent = daysUntil >= 0 && daysUntil <= 7;

                return (
                  <div
                    key={item.currency}
                    className="flex items-center gap-3 px-5 py-4"
                    style={{ borderBottom: i < scheduleData.length - 1 ? '1px solid var(--border)' : 'none' }}
                  >
                    <span>{CURRENCY_FLAGS[item.currency]}</span>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-foreground">{item.currency}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.bank_name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium" style={{
                        color: isPast ? '#EF4444' : isUrgent ? '#F59E0B' : 'var(--text-secondary)'
                      }}>
                        {date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                      <p className="text-xs" style={{
                        color: isPast ? '#EF4444' : isUrgent ? '#F59E0B' : 'var(--text-muted)'
                      }}>
                        {isPast ? `${Math.abs(daysUntil)}d ago — update needed` : daysUntil === 0 ? 'Today' : `${daysUntil}d away`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;