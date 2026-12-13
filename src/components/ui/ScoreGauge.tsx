import React from 'react';

interface ScoreGaugeProps {
  score: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  label,
  size = 'md'
}) => {
  const getColor = (score: number) => {
    if (score >= 60) return '#22C55E';
    if (score >= 45) return '#F59E0B';
    return '#EF4444';
  };

  const sizes = {
    sm: { width: 80, stroke: 6, fontSize: 14 },
    md: { width: 120, stroke: 8, fontSize: 20 },
    lg: { width: 160, stroke: 10, fontSize: 28 },
  };

  const { width, stroke, fontSize } = sizes[size];
  const radius = (width - stroke) / 2;
  const circumference = radius * Math.PI;
  const progress = (score / 100) * circumference;
  const color = getColor(score);

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        width={width}
        height={width / 2 + stroke}
        viewBox={`0 0 ${width} ${width / 2 + stroke}`}
      >
        {/* Background arc */}
        <path
          d={`M ${stroke / 2} ${width / 2} A ${radius} ${radius} 0 0 1 ${width - stroke / 2} ${width / 2}`}
          fill="none"
          stroke='var(--border)'
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        {/* Progress arc */}
        <path
          d={`M ${stroke / 2} ${width / 2} A ${radius} ${radius} 0 0 1 ${width - stroke / 2} ${width / 2}`}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${progress} ${circumference}`}
        />
        {/* Score text */}
        <text
          x={width / 2}
          y={width / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="white"
          fontSize={fontSize}
          fontWeight="bold"
          fontFamily="Inter"
        >
          {Math.round(score)}
        </text>
      </svg>
      {label && (
        <span className="text-xs text-muted font-medium">{label}</span>
      )}
    </div>
  );
};

export default ScoreGauge;