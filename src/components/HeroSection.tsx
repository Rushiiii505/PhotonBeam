import React from 'react';
import { motion } from 'framer-motion';
import {
  QrCode,
  Camera,
  Layers,
  ShieldCheck,
  Zap,
  ArrowRight,
  Sparkles,
  Lock,
  Upload,
} from 'lucide-react';
import { StickerBadge } from './ui/StickerBadge';
import type { AppMode } from '../types/transfer';

interface HeroSectionProps {
  onSelectMode: (mode: AppMode) => void;
  onDropFile: (file: File) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onSelectMode,
  onDropFile,
}) => {
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      onDropFile(droppedFile);
      onSelectMode('send');
    }
  };

  return (
    <div className="relative pt-8 pb-14 overflow-hidden bg-grid-pattern-light border-b border-slate-200/80">
      {/* Decorative Glow Elements */}
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-tr from-[#4353FF]/15 via-[#7C3AED]/10 to-transparent blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-4xl mx-auto space-y-6">
          {/* Top Pill / Badge */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex items-center justify-center gap-2"
          >
            <StickerBadge variant="blue" tilt="left">
              Optical Stream!
            </StickerBadge>
            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest">
              Air-Gapped Optical Protocol
            </span>
          </motion.div>

          {/* Main Headline (Gintera Typography) */}
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight text-slate-950 leading-[1.08]"
          >
            Stream any data <br className="hidden sm:inline" />
            <span className="relative inline-block">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4353FF] via-[#7C3AED] to-[#06B6D4]">
                across air-gaps.
              </span>
              <span className="absolute -bottom-2 left-0 right-0 h-1.5 bg-[#4353FF] rounded-full opacity-30" />
            </span>
          </motion.h1>

          {/* Subtext */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-base sm:text-lg md:text-xl text-slate-600 font-medium max-w-2xl mx-auto leading-relaxed"
          >
            Transfer videos, documents, and archives without Bluetooth, Wi-Fi, or cables.
            Pure light-speed visual packets generated at up to 30 FPS.
          </motion.p>

          {/* Action Callouts & Quick Mode Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-wrap items-center justify-center gap-3 pt-2"
          >
            <button
              onClick={() => onSelectMode('send')}
              className="px-7 py-3.5 rounded-2xl bg-[#4353FF] hover:bg-[#3242E6] text-white font-extrabold text-sm sm:text-base flex items-center gap-2.5 shadow-xl shadow-[#4353FF]/30 hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <QrCode className="w-5 h-5" />
              <span>Launch Sender Stream</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onSelectMode('receive')}
              className="px-7 py-3.5 rounded-2xl bg-[#0E0E10] hover:bg-[#1A1A20] text-white font-extrabold text-sm sm:text-base flex items-center gap-2.5 shadow-xl shadow-black/20 hover:scale-105 active:scale-95 transition-all cursor-pointer border border-slate-800"
            >
              <Camera className="w-5 h-5 text-cyan-400" />
              <span>Webcam RX Cockpit</span>
            </button>

            <button
              onClick={() => onSelectMode('split')}
              className="px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-sm sm:text-base flex items-center gap-2 border border-slate-300 shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <Layers className="w-5 h-5 text-[#7C3AED]" />
              <span>Split Testbench</span>
            </button>
          </motion.div>

          {/* Quick Drop Zone */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className="mt-6 max-w-xl mx-auto p-4 rounded-3xl border-2 border-dashed border-[#4353FF]/40 bg-white/70 backdrop-blur-sm hover:bg-white hover:border-[#4353FF] transition-all cursor-pointer group shadow-md shadow-slate-200/50"
            onClick={() => onSelectMode('send')}
          >
            <div className="flex items-center justify-center gap-3 text-slate-600 group-hover:text-[#4353FF]">
              <Upload className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="text-xs sm:text-sm font-bold font-mono">
                Drop any video or file here for instant optical transmission
              </span>
            </div>
          </motion.div>

          {/* Trust & Air-Gap Feature Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 max-w-3xl mx-auto text-xs font-mono text-slate-600">
            <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs">
              <Lock className="w-3.5 h-3.5 text-[#4353FF]" />
              <span className="font-bold">100% Air-Gapped</span>
            </div>
            <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span className="font-bold">30 FPS Stream</span>
            </div>
            <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span className="font-bold">CRC32 Verified</span>
            </div>
            <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-purple-500" />
              <span className="font-bold">Zero Radio Leak</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
