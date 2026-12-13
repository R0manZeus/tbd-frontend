import axios from 'axios';
import { API_BASE, getAccessToken } from '../auth/keycloak';

export { API_BASE };

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const CACHE_TTL_MS = 10 * 60 * 1000;
const getCache = new Map<string, { data: any; expires: number }>();

api.interceptors.response.use((response) => {
  if (response.config.method === 'get') {
    const key = response.config.url || '';
    getCache.set(key, { data: response, expires: Date.now() + CACHE_TTL_MS });
  }
  return response;
});

const originalGet = api.get.bind(api);
api.get = ((url: string, config?: any) => {
  const skipCache = config?.headers?.['x-skip-cache'] === '1';
  if (!skipCache) {
    const cached = getCache.get(url);
    if (cached && cached.expires > Date.now()) return Promise.resolve(cached.data);
  }
  return originalGet(url, config);
}) as typeof api.get;

export const clearApiCache = () => getCache.clear();

export const getCurrencyScores = () => api.get('/currency/scores');
export const getCurrencyScore = (currency: string) => api.get(`/currency/scores/${currency}`);
export const getCurrencyRankings = () => api.get('/currency/rankings');
export const getCBScore = (currency: string) => api.get(`/currency/cb-scores/${currency}`);
export const getMacroScore = (currency: string) => api.get(`/currency/macro-scores/${currency}`);
export const getPairScores = () => api.get('/pairs/scores');
export const comparePair = (base: string, quote: string) => api.get(`/pairs/compare/${base}/${quote}`);
export const getPairAnalysis = (base: string, quote: string) => api.get(`/pairs/analysis/${base}/${quote}`).catch((err) => {
  if (err.response?.status === 403) throw new Error('PRO_REQUIRED');
  throw err;
});
export const getTopPairs = () => api.get('/pairs/top');

const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'NZD', 'CAD', 'CHF'];

// Replaces the former monolith aggregation endpoint by composing only the
// domain-owned read APIs. Missing component records remain null, not fabricated.
export const getMacroComparison = async () => {
  const [scheduleResult, ...currencyResults] = await Promise.all([
    api.get('/macro/cb-schedule').catch(() => ({ data: { schedules: [] } })),
    ...CURRENCIES.map(async (currency) => {
      const [macro, cb, score] = await Promise.all([
        api.get(`/currency/macro-scores/${currency}`).catch(() => null),
        api.get(`/currency/cb-scores/${currency}`).catch(() => null),
        api.get(`/currency/scores/${currency}`).catch(() => null),
      ]);
      return { currency, macro: macro?.data || null, cb: cb?.data || null, score: score?.data || null };
    }),
  ]);
  const schedules = scheduleResult.data.schedules || [];
  const comparison = currencyResults.map(({ currency, macro, cb, score }) => {
    const schedule = schedules.find((item: any) => item.currency === currency);
    return {
      currency,
      policy_rate: cb?.current_rate ?? null,
      tone: cb?.tone ?? null,
      rate_decision: cb?.rate_decision ?? null,
      ai_summary: cb?.ai_summary ?? null,
      cpi: macro?.cpi ?? null,
      core_cpi: macro?.core_cpi ?? macro?.cad_cpi_trim ?? macro?.cad_cpi_median ?? null,
      gdp_growth: macro?.gdp_growth ?? null,
      unemployment: macro?.unemployment ?? null,
      inflation_signal: macro?.inflation_signal ?? null,
      overall_score: score?.overall_score ?? null,
      bias: score?.bias ?? null,
      next_decision_date: schedule?.next_decision_date ?? null,
    };
  });
  return { data: { comparison } };
};

// Risk sentiment was a monolith-only derived endpoint and is not implemented
// in the extracted Scoring API yet. Return an explicit empty value for the UI.
export const getRiskSentiment = async () => ({ data: null });

export const getCBSchedule = () => api.get('/macro/cb-schedule').then((response) => ({
  ...response,
  data: { ...response.data, schedule: response.data.schedules || [] },
}));
export const getCatalysts = () => api.get('/currency/catalysts');
export const updateMacroSchedule = (data: { currency: string; indicator: string; release_date: string }) =>
  api.post('/admin/update-macro-schedule', data);
export const getCOTScore = (currency: string) => api.get(`/currency/cot-scores/${currency}`);
export const getCOTPositioning = () => api.get('/currency/cot-positioning');
export const getCurrencyHistory = (currency: string) => api.get(`/currency/history/${currency}`).then((response) => {
  const history = response.data.history || [];
  return {
    ...response,
    data: {
      ...response.data,
      overall_scores: history,
      cb_scores: history,
      macro_scores: history,
      cot_scores: history,
    },
  };
});
export const getNewsFeed = () => api.get('/news-feed').then((response) => ({
  ...response,
  data: response.data.news || [],
}));

export default api;
