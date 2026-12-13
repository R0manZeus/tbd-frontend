import React, { useEffect, useState } from 'react';
import TopBar from '../components/layout/TopBar';
import BiasTag from '../components/ui/BiasTag';
import LoadingScreen from '../components/ui/LoadingScreen';
import LockedPage from '../components/ui/LockedPage';
import { usePlan } from '../hooks/usePlan';
import api from '../services/api';
import { getCache, setCache, invalidateCache } from '../lib/dataCache';


const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'NZD', 'CAD', 'CHF'];

const CURRENCY_FLAGS: Record<string, string> = {
  USD: '🇺🇸', EUR: '🇪🇺', GBP: '🇬🇧', JPY: '🇯🇵',
  AUD: '🇦🇺', NZD: '🇳🇿', CAD: '🇨🇦', CHF: '🇨🇭',
};

const HistoricalLog: React.FC = () => {
  const { isFree, loading: planLoading } = usePlan();
  const [scores, setScores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCurrency, setSelectedCurrency] = useState('USD');

  const cacheKey = 'historical-log-scores';

  const fetchScores = async (force = false) => {
    if (force) invalidateCache(cacheKey);

    if (!force) {
      const cached = getCache<any[]>(cacheKey);
      if (cached) {
        setScores(cached);
        setLoading(false);
        return;
      }
    }

    setLoading(true);
    try {
      const res = await api.get('/currency/scores');
      setScores(res.data);
      setCache(cacheKey, res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchScores(false); }, []);

  if (planLoading) {
    return <LoadingScreen label="Loading historical log" />;
  }

  if (isFree) {
    return <LockedPage pageName="Historical Log" />;
  }

  if (loading && scores.length === 0) {
    return <LoadingScreen label="Loading historical log" />;
  }


  const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen">
      <TopBar
        title="Historical Log"
        subtitle="Monthly bias track record"
        onRefresh={() => fetchScores(true)}
        loading={loading}
      />

      <div className="p-6 space-y-6">
        {/* Info Banner */}
        <div className="bg-accent/5 border border-accent/20 rounded-xl p-4">
          <p className="text-xs text-accent font-semibold mb-1">Track Record</p>
          <p className="text-xs text-muted">
            Historical bias scores are recorded monthly. At the end of each month
            the scorecard bias is compared against actual price movement to build
            an accuracy track record. Price confirmation is updated manually after
            month close.
          </p>
        </div>

        {/* Current Month Snapshot */}
        <div>
          <p className="text-xs text-muted uppercase tracking-wider mb-4">
            Current Month — {currentMonth}
          </p>
          {loading ? (
            <div className="grid grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-24 bg-secondary border border-border rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-4">
              {scores
                .sort((a, b) => b.overall_score - a.overall_score)
                .map(score => (
                  <div
                    key={score.currency}
                    className="bg-secondary border border-border rounded-xl p-4"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{CURRENCY_FLAGS[score.currency]}</span>
                        <span className="text-sm font-bold text-foreground">{score.currency}</span>
                      </div>
                      <span className={`text-lg font-bold ${
                        score.overall_score >= 60 ? 'text-bullish' :
                        score.overall_score >= 45 ? 'text-neutral' : 'text-bearish'
                      }`}>
                        {Math.round(score.overall_score)}
                      </span>
                    </div>
                    <BiasTag bias={score.bias} strength={score.bias_strength} size="sm" />
                    <p className="text-xs text-muted mt-2">
                      Updated {new Date(score.score_date).toLocaleDateString('en-GB')}
                    </p>
                  </div>
                ))
              }
            </div>
          )}
        </div>

        {/* Historical Table */}
        <div className="bg-secondary border border-border rounded-xl overflow-hidden">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <p className="text-xs text-muted uppercase tracking-wider">Monthly Bias History</p>
            <select
              value={selectedCurrency}
              onChange={e => setSelectedCurrency(e.target.value)}
              className="bg-primary border border-border rounded-lg px-3 py-2 text-foreground text-xs focus:outline-none focus:border-accent"
            >
              {CURRENCIES.map(c => (
                <option key={c} value={c}>{CURRENCY_FLAGS[c]} {c}</option>
              ))}
            </select>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-center h-32">
              <div className="text-center">
                <p className="text-muted text-sm">Historical data builds over time.</p>
                <p className="text-muted text-xs mt-1">
                  Monthly snapshots are recorded automatically at the end of each month.
                  Check back after month close for track record data.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Accuracy Note */}
        <div className="bg-secondary border border-border rounded-xl p-5">
          <p className="text-xs text-muted uppercase tracking-wider mb-3">How Accuracy is Tracked</p>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="w-10 h-10 rounded-full bg-bullish/10 flex items-center justify-center mx-auto mb-2">
                <span className="text-bullish text-lg">✓</span>
              </div>
              <p className="text-xs text-foreground font-medium">Confirmed</p>
              <p className="text-xs text-muted mt-1">Price moved in the direction of the bias by month close</p>
            </div>
            <div className="text-center">
              <div className="w-10 h-10 rounded-full bg-bearish/10 flex items-center justify-center mx-auto mb-2">
                <span className="text-bearish text-lg">✗</span>
              </div>
              <p className="text-xs text-foreground font-medium">Not Confirmed</p>
              <p className="text-xs text-muted mt-1">Price moved against the bias by month close</p>
            </div>
            <div className="text-center">
              <div className="w-10 h-10 rounded-full bg-neutral/10 flex items-center justify-center mx-auto mb-2">
                <span className="text-neutral text-lg">—</span>
              </div>
              <p className="text-xs text-foreground font-medium">Pending</p>
              <p className="text-xs text-muted mt-1">Month still in progress, outcome not yet determined</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HistoricalLog;