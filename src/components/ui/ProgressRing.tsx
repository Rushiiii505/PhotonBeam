import React from 'react';

interface ProgressRingProps {
  progress: number; // 0 to 100
  size?: number;
  strokeWidth?: number;
  label?: string;
  color?: string;
  bgColor?: string;
  isDark?: boolean;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 80,
  strokeWidth = 6,
  label,
  color = '#4353FF',
  bgColor = 'rgba(67, 83, 255, 0.15)',
  isDark = true,
}) => {
  const normalizedProgress = Math.min(100, Math.max(0, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (normalizedProgress / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background track */}
        <circle
          stroke={bgColor}
          fill="transparent"
          strokeWidth={strokeWidth}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        {/* Animated Progress Stroke */}
        <circle
          stroke={color}
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          style={{
            strokeDashoffset,
            transition: 'stroke-dashoffset 0.15s ease-out',
            strokeLinecap: 'round',
          }}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
      </svg>
      {/* Centered label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-xs font-black font-mono leading-none ${isDark ? 'text-white' : 'text-slate-900'}`}>
          {Math.round(normalizedProgress)}%
        </span>
        {label && (
          <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-400 mt-0.5">
            {label}
          </span>
        )}
      </div>
    </div>
  );
};
