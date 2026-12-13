
import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react';
import { CurrencyScore } from '../../types';
import ScoreGauge from './ScoreGauge';
import BiasTag from './BiasTag';

interface CurrencyCardProps {
  data: CurrencyScore;
  onClick?: () => void;
}

const CURRENCY_FLAGS: Record<
  string,
  string
> = {
  USD: '🇺🇸',
  EUR: '🇪🇺',
  GBP: '🇬🇧',
  JPY: '🇯🇵',
  AUD: '🇦🇺',
  NZD: '🇳🇿',
  CAD: '🇨🇦',
  CHF: '🇨🇭',
};

const scoreColor = (score: number) => {
  if (score >= 65) return '#22c55e';
  if (score <= 35) return '#ef4444';
  return '#f59e0b';
};

const ComponentBar = ({
  label,
  score,
}: {
  label: string;
  score: number | null;
}) => {
  if (score == null) {
    return (
      <div className="flex items-center justify-between">
        <span
          className="text-[11px]"
          style={{
            color: 'var(--text-muted)',
          }}
        >
          {label}
        </span>

        <span
          className="text-[11px]"
          style={{
            color: 'var(--text-muted)',
          }}
        >
          N/A
        </span>
      </div>
    );
  }

  const color = scoreColor(score);

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span
          className="text-[11px]"
          style={{
            color: 'var(--text-muted)',
          }}
        >
          {label}
        </span>

        <span
          className="text-[11px] font-semibold"
          style={{ color }}
        >
          {Math.round(score)}
        </span>
      </div>

      <div
        className="h-1.5 rounded-full overflow-hidden"
        style={{
          background:
            'var(--bg-elevated)',
        }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.max(
              0,
              Math.min(100, score)
            )}%`,
            background: color,
          }}
        />
      </div>
    </div>
  );
};

const CurrencyCard: React.FC<
  CurrencyCardProps
> = ({ data, onClick }) => {
  const score = Number(
    data.overall_score || 0
  );

  const color = scoreColor(score);

  const bias =
    data.bias === 'bullish'
      ? '#22c55e'
      : data.bias === 'bearish'
        ? '#ef4444'
        : '#f59e0b';

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 group"
      style={{
        background:
          'linear-gradient(145deg,var(--bg-secondary),var(--bg-elevated))',
        border:
          '1px solid var(--border)',
        boxShadow:
          '0 8px 25px rgba(0,0,0,.08)',
      }}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span
            className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl"
            style={{
              background:
                'var(--bg-primary)',
              border:
                '1px solid var(--border)',
            }}
          >
            {CURRENCY_FLAGS[data.currency] ||
              '🌐'}
          </span>

          <div>
            <p
              className="text-base font-bold"
              style={{
                color: 'var(--text)',
              }}
            >
              {data.currency}
            </p>

            <p
              className="text-[10px] mt-0.5"
              style={{
                color:
                  'var(--text-muted)',
              }}
            >
              Updated{' '}
              {new Date(
                data.score_date
              ).toLocaleDateString(
                'en-GB',
                {
                  day: 'numeric',
                  month: 'short',
                }
              )}
            </p>
          </div>
        </div>

        <ChevronRight
          size={15}
          className="group-hover:translate-x-0.5 transition-transform"
          style={{
            color: 'var(--text-muted)',
          }}
        />
      </div>

      <div className="flex items-center justify-between mt-5">
        <div className="flex justify-center">
          <ScoreGauge
            score={data.overall_score}
            size="md"
          />
        </div>

        <div className="text-right">
          <BiasTag
            bias={data.bias}
            strength={data.bias_strength}
            size="sm"
          />

          <div
            className="flex items-center justify-end gap-1 mt-2 text-[10px] font-semibold"
            style={{ color: bias }}
          >
            {data.bias === 'bullish' ? (
              <ArrowUpRight size={12} />
            ) : data.bias === 'bearish' ? (
              <ArrowDownRight size={12} />
            ) : null}

            {data.bias_strength ||
              data.bias}
          </div>
        </div>
      </div>

      <div
        className="mt-5 pt-4 space-y-3"
        style={{
          borderTop:
            '1px solid var(--border)',
        }}
      >
        <ComponentBar
          label="Central Bank"
          score={data.cb_score}
        />

        <ComponentBar
          label="Macro"
          score={data.macro_score}
        />

        <ComponentBar
          label="COT"
          score={data.cot_score}
        />
      </div>

      <div
        className="mt-4 flex items-center justify-between text-[10px]"
        style={{
          color: 'var(--text-muted)',
        }}
      >
        <span>
          Overall positioning
        </span>

        <span
          className="font-semibold"
          style={{ color }}
        >
          {score.toFixed(1)}/100
        </span>
      </div>
    </button>
  );
};

export default CurrencyCard;