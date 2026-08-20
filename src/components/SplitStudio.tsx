import React, { useState } from 'react';
import { SenderEngine } from './SenderEngine';
import { ReceiverEngine } from './ReceiverEngine';
import type { StreamPacket } from '../types/transfer';
import { StickerBadge } from './ui/StickerBadge';

export const SplitStudio: React.FC = () => {
  const [activePacket, setActivePacket] = useState<StreamPacket | null>(null);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#4353FF] via-[#7C3AED] to-[#0E0E10] text-white shadow-2xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <StickerBadge variant="cyan" tilt="left">
              Simultaneous Testbench
            </StickerBadge>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Optical Split Studio
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-xl">
            Transmit optical QR bursts on the left and capture/reassemble them on the right in real-time.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-black/30 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 text-xs font-mono">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span>Optical Interconnect: <strong>LINKED</strong></span>
        </div>
      </div>

      {/* Split Columns Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Left: Sender Studio */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#4353FF]" />
              <h3 className="font-extrabold text-slate-900 text-base">
                1. Transmitter (TX Screen)
              </h3>
            </div>
            <span className="text-[11px] font-mono font-bold text-[#4353FF] bg-[#EEF1FF] px-2.5 py-0.5 rounded-full">
              Optical Beam Output
            </span>
          </div>

          <SenderEngine
            onPacketEmitted={(packet) => setActivePacket(packet)}
            isCompact={false}
          />
        </div>

        {/* Right: Receiver Cockpit */}
        <div className="p-6 rounded-3xl bg-[#0E0E10] border border-[#27272A] shadow-2xl space-y-4 text-white">
          <div className="flex items-center justify-between pb-3 border-b border-[#27272A]">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-cyan-400" />
              <h3 className="font-extrabold text-white text-base">
                2. Receiver (RX Sensor)
              </h3>
            </div>
            <span className="text-[11px] font-mono font-bold text-cyan-400 bg-cyan-950/60 px-2.5 py-0.5 rounded-full border border-cyan-500/30">
              Optical Reassembly Sensor
            </span>
          </div>

          <ReceiverEngine
            directPacketStream={activePacket}
            isCompact={false}
          />
        </div>
      </div>
    </div>
  );
};
