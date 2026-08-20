import React from 'react';
import { SpotlightCard } from './ui/SpotlightCard';
import { StickerBadge } from './ui/StickerBadge';
import { MarqueeTicker } from './ui/MarqueeTicker';
import {
  Radio,
  FileCheck,
  Binary,
  Sparkles,
} from 'lucide-react';

export const HowItWorksSection: React.FC = () => {
  const steps = [
    {
      step: 'Step 01',
      title: 'Binary Slicing & Deflation',
      description:
        'Binary streams (video, audio, archives) are compressed via Deflate and sliced into 800–1200 byte chunks wrapped with JSON metadata headers and CRC32 verification checksums.',
      icon: <Binary className="w-8 h-8 text-[#4353FF]" />,
      badge: 'Packets Ready',
      codeSnippet: '{ id: "TX-409", i: 0, tot: 84, crc: 0x9FA8 }',
    },
    {
      step: 'Step 02',
      title: 'High-FPS Optical Broadcast',
      description:
        'The sender engine streams QR bursts at 10–30 frames per second using high-throughput HTML5 canvas. Every display (monitor, tablet, phone) becomes an optical air-gap transmitter.',
      icon: <Radio className="w-8 h-8 text-cyan-400" />,
      badge: '30 FPS Light Stream',
      codeSnippet: 'canvas.renderQR(packet, { ec: "M" })',
    },
    {
      step: 'Step 03',
      title: 'Webcam Matrix Reassembly',
      description:
        'Any standard webcam captures frames in real-time, validates checksums, tracks missing chunks in a dynamic 10x10 matrix, and seamlessly concatenates binary into downloadable files.',
      icon: <FileCheck className="w-8 h-8 text-emerald-400" />,
      badge: 'Zero Loss Verified',
      codeSnippet: 'Blob([chunks], { type: "video/mp4" })',
    },
  ];

  return (
    <section className="bg-[#0E0E10] text-white py-20 border-t border-[#27272A] relative overflow-hidden bg-grid-pattern-dark">
      {/* Radial Background Accent */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-[#4353FF]/10 blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header (Gintera Working Process Style) */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="flex items-center justify-center gap-2">
            <span className="text-xs font-mono font-extrabold uppercase tracking-widest text-[#4353FF]">
              OUR PROCESS
            </span>
            <StickerBadge variant="blue" tilt="right">
              Workflow!
            </StickerBadge>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
            Working process.
          </h2>

          <p className="text-sm sm:text-base text-slate-400 font-medium">
            A mathematically sound, air-gapped optical pipeline with zero network footprint.
          </p>
        </div>

        {/* 3 Spotlight Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {steps.map((item, idx) => (
            <SpotlightCard
              key={idx}
              isDark={true}
              spotlightColor="rgba(67, 83, 255, 0.2)"
              borderGlowColor="rgba(67, 83, 255, 0.5)"
              className="p-8 flex flex-col justify-between group"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-slate-400 bg-white/5 px-3 py-1 rounded-full border border-white/10">
                    {item.step}
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-emerald-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> {item.badge}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 w-fit group-hover:scale-110 transition-transform duration-300">
                  {item.icon}
                </div>

                <div>
                  <h3 className="text-xl font-black tracking-tight text-white mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              {/* Technical Code Snippet Pill */}
              <div className="mt-6 pt-4 border-t border-white/10">
                <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 font-mono text-[11px] text-cyan-300 truncate">
                  <code>{item.codeSnippet}</code>
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </div>

      {/* Infinite Gintera Bottom Marquee */}
      <MarqueeTicker isDark={true} />
    </section>
  );
};
