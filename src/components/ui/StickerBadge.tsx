import React from 'react';

interface StickerBadgeProps {
  children: React.ReactNode;
  variant?: 'blue' | 'purple' | 'cyan' | 'dark' | 'outline' | 'amber';
  tilt?: 'left' | 'right' | 'none';
  icon?: React.ReactNode;
  className?: string;
}

export const StickerBadge: React.FC<StickerBadgeProps> = ({
  children,
  variant = 'blue',
  tilt = 'left',
  icon,
  className = '',
}) => {
  const variantStyles = {
    blue: 'bg-[#4353FF] text-white shadow-md shadow-[#4353FF]/30 border border-[#4353FF]',
    purple: 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/30 border border-[#7C3AED]',
    cyan: 'bg-[#06B6D4] text-slate-900 shadow-md shadow-[#06B6D4]/30 border border-[#06B6D4] font-bold',
    dark: 'bg-[#0E0E10] text-white border border-slate-700 shadow-sm',
    outline: 'bg-white text-slate-900 border-2 border-slate-900 shadow-sm',
    amber: 'bg-amber-400 text-slate-950 font-bold border border-amber-500 shadow-md shadow-amber-400/20',
  };

  const tiltStyles = {
    left: '-rotate-2 hover:rotate-0 transition-transform duration-200',
    right: 'rotate-2 hover:rotate-0 transition-transform duration-200',
    none: '',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs sm:text-sm font-extrabold tracking-wide uppercase select-none ${variantStyles[variant]} ${tiltStyles[tilt]} ${className}`}
    >
      {icon && <span className="inline-block">{icon}</span>}
      <span>{children}</span>
      <span className="text-[10px] opacity-80">✦</span>
    </span>
  );
};
