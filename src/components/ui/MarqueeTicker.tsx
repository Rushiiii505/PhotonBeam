import React from 'react';

interface MarqueeTickerProps {
  items?: string[];
  speedSeconds?: number;
  className?: string;
  isDark?: boolean;
}

export const MarqueeTicker: React.FC<MarqueeTickerProps> = ({
  items = [
    'OPTICAL TRANSFER',
    '0% NETWORK FOOTPRINT',
    'AIR-GAPPED STREAM',
    'ZERO PACKET LEAK',
    '30 FPS TRANSMISSION',
    'CRC32 INTEGRITY VERIFIED',
    'INSTANT IN-BROWSER DECODE',
  ],
  className = '',
  isDark = true,
}) => {
  return (
    <div
      className={`overflow-hidden whitespace-nowrap py-3.5 border-y select-none relative ${
        isDark
          ? 'bg-[#0A0A0C] border-[#27272A] text-slate-400'
          : 'bg-white border-slate-200 text-slate-600'
      } ${className}`}
    >
      <div className="flex animate-marquee">
        {/* First track */}
        <div className="flex items-center gap-8 shrink-0 pr-8">
          {items.map((item, idx) => (
            <div key={`track1-${idx}`} className="flex items-center gap-8">
              <span className="text-xs sm:text-sm font-extrabold tracking-widest uppercase hover:text-[#4353FF] transition-colors">
                {item}
              </span>
              <span className="text-[#4353FF] font-bold text-base">✦</span>
            </div>
          ))}
        </div>
        {/* Duplicate track for seamless infinite loop */}
        <div className="flex items-center gap-8 shrink-0 pr-8" aria-hidden="true">
          {items.map((item, idx) => (
            <div key={`track2-${idx}`} className="flex items-center gap-8">
              <span className="text-xs sm:text-sm font-extrabold tracking-widest uppercase hover:text-[#4353FF] transition-colors">
                {item}
              </span>
              <span className="text-[#4353FF] font-bold text-base">✦</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
