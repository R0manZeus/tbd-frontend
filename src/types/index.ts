export interface CurrencyScore {
  id: string;
  currency: string;
  cb_score: number;
  macro_score: number;
  cot_score: number | null;
  overall_score: number;
  bias: 'bullish' | 'bearish' | 'neutral';
  bias_strength: 'weak' | 'moderate' | 'strong' | 'extreme';
  score_date: string;
  updated_at: string;
}

export interface PairScore {
  id: string;
  pair: string;
  base_currency: string;
  quote_currency: string;
  score_divergence: number;
  conviction_score: number;
  conviction_label: 'Low' | 'Moderate' | 'High' | 'Extreme';
  bias: 'long' | 'short' | 'neutral';
  ai_insight: string | null;
  score_date: string;
}

export interface CBScore {
  id: string;
  currency: string;
  overall_cb_score: number;
  tone: string;
  guidance: string;
  rate_decision: string;
  current_rate: number;
  ai_summary: string;
  source_date: string;
}

export interface MacroScore {
  id: string;
  currency: string;
  overall_macro_score: number;

  inflation_score: number;
  core_inflation_score: number;
  inflation_signal: number | null;
  inflation_divergence: number | null;

  growth_score: number;
  unemployment_score: number;

  cpi: number | null;
  core_cpi: number | null;
  cad_cpi_trim: number | null;
  cad_cpi_median: number | null;
  cad_cpi_common: number | null;

  gdp_growth: number | null;
  unemployment: number | null;

  source_date: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan: 'starter' | 'pro';
  status: 'trialing' | 'active' | 'cancelled' | 'expired' | 'past_due';
  trial_ends_at: string;
  current_period_end: string | null;
}