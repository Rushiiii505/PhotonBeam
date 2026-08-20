import { useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { SenderEngine } from './components/SenderEngine';
import { ReceiverEngine } from './components/ReceiverEngine';
import { SplitStudio } from './components/SplitStudio';
import { HowItWorksSection } from './components/HowItWorksSection';
import { DocumentationSection } from './components/DocumentationSection';
import type { AppMode } from './types/transfer';
import { Radio, ShieldCheck } from 'lucide-react';

export function App() {
  const [currentMode, setCurrentMode] = useState<AppMode>('send');

  const handleSelectMode = (mode: AppMode) => {
    setCurrentMode(mode);
    const deckElement = document.getElementById('transfer-deck');
    if (deckElement) {
      deckElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleDropFile = (_file: File) => {
    setCurrentMode('send');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FAFC] text-slate-900 font-sans selection:bg-[#4353FF] selection:text-white">
      {/* Top Brand Bar */}
      <Navbar currentMode={currentMode} onSelectMode={handleSelectMode} />

      {/* Main Content Area */}
      <main className="flex-1">
        {/* Light Hero Section */}
        <HeroSection onSelectMode={handleSelectMode} onDropFile={handleDropFile} />

        {/* The Live Transfer Deck Section (Dual Light/Dark Cockpit) */}
        <section id="transfer-deck" className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          {currentMode === 'send' && (
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-xl">
              <SenderEngine isCompact={false} />
            </div>
          )}

          {currentMode === 'receive' && (
            <div className="p-6 sm:p-8 rounded-3xl bg-[#0E0E10] border border-[#27272A] shadow-2xl text-white">
              <ReceiverEngine isCompact={false} />
            </div>
          )}

          {currentMode === 'split' && (
            <SplitStudio />
          )}

          {currentMode === 'docs' && (
            <DocumentationSection />
          )}
        </section>

        {/* Working Process Section (Dark Cockpit Theme #0E0E10) */}
        <HowItWorksSection />
      </main>

      {/* Gintera Styled Footer */}
      <footer className="bg-[#0A0A0C] border-t border-[#27272A] text-slate-400 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#4353FF] to-[#7C3AED] flex items-center justify-center text-white">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white font-sans">
                PhotonBeam <span className="text-[#4353FF]">✦ QRChunk</span>
              </p>
              <p className="text-xs text-slate-500 font-mono">
                Optical Air-Gapped Streaming Protocol
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" /> 100% Radio-Silent
            </span>
            <span className="text-slate-600">•</span>
            <span>Zero Server Footprint</span>
            <span className="text-slate-600">•</span>
            <span>MIT License</span>
          </div>

          <div className="text-xs font-mono text-slate-500 text-center md:text-right">
            Designed with <strong className="text-slate-300">Gintera</strong> Design System
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
