import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface BiasTagProps {
  bias: 'bullish' | 'bearish' | 'neutral';
  strength?: string;
  size?: 'sm' | 'md';
}

const BiasTag: React.FC<BiasTagProps> = ({ bias, strength, size = 'md' }) => {
  const config = {
    bullish: {
      color: 'text-bullish',
      bg: 'rgba(34, 197, 94, 0.12)',
      icon: TrendingUp,
      label: 'Bullish',
    },
    bearish: {
      color: 'text-bearish',
      bg: 'rgba(239, 68, 68, 0.12)',
      icon: TrendingDown,
      label: 'Bearish',
    },
    neutral: {
      color: 'text-neutral',
      bg: 'rgba(245, 158, 11, 0.12)',
      icon: Minus,
      label: 'Neutral',
    },
  };

  const { color, bg, icon: Icon, label } = config[bias];
  const padding = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${color} ${padding}`}
      style={{ backgroundColor: bg, border: 'none' }}
    >
      <Icon size={size === 'sm' ? 10 : 12} />
      {strength ? `${strength} ${label}` : label}
    </span>
  );
};

export default BiasTag;