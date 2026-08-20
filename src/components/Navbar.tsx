import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  QrCode,
  Camera,
  Layers,
  BookOpen,
  Radio,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppMode } from '../types/transfer';
import { soundManager } from '../utils/audio';

interface NavbarProps {
  currentMode: AppMode;
  onSelectMode: (mode: AppMode) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentMode,
  onSelectMode,
}) => {
  const [soundEnabled, setSoundEnabled] = useState(true);

  const navItems: { id: AppMode; label: string; icon: React.ReactNode }[] = [
    { id: 'send', label: 'Send Stream', icon: <QrCode className="w-4 h-4" /> },
    { id: 'receive', label: 'Receive Camera', icon: <Camera className="w-4 h-4" /> },
    { id: 'split', label: 'Split Studio', icon: <Layers className="w-4 h-4" /> },
    { id: 'docs', label: 'Documentation', icon: <BookOpen className="w-4 h-4" /> },
  ];

  const handleToggleSound = () => {
    const newState = soundManager.toggleSound();
    setSoundEnabled(newState);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/85 backdrop-blur-md border-b border-slate-200/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo (PhotonBeam) */}
        <div
          onClick={() => onSelectMode('send')}
          className="flex items-center gap-2.5 cursor-pointer select-none group"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#4353FF] to-[#7C3AED] flex items-center justify-center text-white shadow-lg shadow-[#4353FF]/25 group-hover:scale-105 transition-transform">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1 font-sans">
              <span className="font-black text-lg tracking-tight text-slate-900">Photon</span>
              <span className="font-light text-lg tracking-tight text-[#4353FF]">Beam</span>
              <span className="text-[10px] font-mono font-bold bg-[#EEF1FF] text-[#4353FF] px-1.5 py-0.2 rounded ml-1">
                QRChunk
              </span>
            </div>
          </div>
        </div>

        {/* Mode Switcher Pill with smooth layoutId indicator */}
        <nav className="hidden md:flex items-center p-1 bg-slate-100/90 rounded-2xl border border-slate-200/60">
          {navItems.map((item) => {
            const isActive = currentMode === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectMode(item.id)}
                className={`relative px-4 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
                  isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="mode-pill"
                    className="absolute inset-0 bg-[#4353FF] rounded-xl shadow-md shadow-[#4353FF]/30"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                  />
                )}
                <span className="relative z-10">{item.icon}</span>
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Actions: Air-Gap Status & Sound Toggle */}
        <div className="flex items-center gap-3">
          {/* Live Air-Gap Monitor Badge with Pulsing Indicator */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-mono font-bold shadow-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>Air-Gap Active</span>
          </div>

          {/* Sound Synthesizer Toggle */}
          <button
            onClick={handleToggleSound}
            className="p-2 rounded-xl border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-900 bg-white shadow-xs transition-colors cursor-pointer"
            title={soundEnabled ? 'Mute Audio Chimes' : 'Enable Audio Chimes'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#4353FF]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Bar */}
      <div className="md:hidden flex items-center justify-around border-t border-slate-100 py-2 px-2 bg-slate-50">
        {navItems.map((item) => {
          const isActive = currentMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectMode(item.id)}
              className={`flex flex-col items-center gap-1 py-1 px-2 rounded-lg text-[10px] font-bold ${
                isActive ? 'text-[#4353FF]' : 'text-slate-500'
              }`}
            >
              {item.icon}
              <span>{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
