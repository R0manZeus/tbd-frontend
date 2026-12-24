import api from '../services/api';

export type BiasAlignment = 'with_bias' | 'against_bias' | 'neutral' | 'unknown';
export type SetupType = 'trend_pullback' | 'breakout' | 'range' | 'reversal' | 'news' | 'other';

export interface JournalEntry {
  id: number;
  pair: string;
  direction: 'long' | 'short';
  outcome: 'won' | 'lost' | 'breakeven';
  pnl: number;
  currency: string | null;
  risk_amount: number | null;
  risk_reward: string | null;
  lot_size: number | null;
  trade_date: string;
  entry_time: string | null;
  exit_time: string | null;
  notes: string | null;
  setup_type: string | null;
  bias_alignment: string | null;
  tags: string[] | null;
}

export type JournalEntryPayload = {
  pair: string; direction: string; outcome: string; pnl: number; currency?: string;
  risk_amount?: number; risk_reward?: string; lot_size?: number; trade_date: string;
  entry_time?: string; exit_time?: string; notes?: string; setup_type?: string;
  bias_alignment?: string; tags?: string[];
};

export const getJournalEntries = async (
  force = false
): Promise<JournalEntry[]> => {
  const res = await api.get(
    '/journal/entries',
    force
      ? { headers: { 'x-skip-cache': '1' } }
      : undefined
  );

  return res.data.entries as JournalEntry[];
};
export const createJournalEntry = (entry: JournalEntryPayload) => api.post('/journal/entries', entry);
export const updateJournalEntry = (id: number, entry: Partial<JournalEntryPayload>) => api.patch(`/journal/entries/${id}`, entry);
export const deleteJournalEntry = (id: number) => api.delete(`/journal/entries/${id}`);
