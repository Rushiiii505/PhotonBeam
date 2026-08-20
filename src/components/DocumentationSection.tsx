import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { StickerBadge } from './ui/StickerBadge';
import { SpotlightCard } from './ui/SpotlightCard';
import {
  Lock,
  Binary,
  Zap,
  HelpCircle,
  ChevronDown,
  Eye,
  CheckCircle2,
} from 'lucide-react';

export const DocumentationSection: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: 'How does QRChunk / PhotonBeam achieve air-gapped data transfer?',
      a: 'PhotonBeam operates purely through the optical domain. The transmitting device encodes binary data into rapid sequences of high-density QR codes shown on a monitor or phone screen. The receiving device reads these light patterns using its webcam without enabling Wi-Fi, Bluetooth, USB cables, or local networks. Zero radio emissions or network packets are created.',
    },
    {
      q: 'What is the maximum file size that can be transferred?',
      a: 'While there is no theoretical file size limit, optical QR streaming is optimized for files from 1 KB up to 10–25 MB (such as videos, vector graphics, encrypted archive keys, classified directives, audio recordings, or firmware patches). A 2 MB video will stream in ~1.5 to 2 minutes at 20 FPS with 1.2 KB chunks.',
    },
    {
      q: 'What happens if the camera drops a frame during transmission?',
      a: 'The Sender Engine loops continuously until the Receiver captures 100% of all frames. The dynamic Packet Reassembly Matrix on the Receiver tracks exactly which frames have been collected. Once all missing indices are captured in any order, the binary payload is automatically reconstructed and verified via CRC32 checksum.',
    },
    {
      q: 'Why use Deflate compression before QR packetization?',
      a: 'Deflate compression (via pako) compresses repetitive binary data, source code, documents, and vectors by 40% to 75% before base64 encoding. This effectively doubles or triples optical transfer speeds.',
    },
    {
      q: 'Can I transfer files between two physical laptops or phones?',
      a: 'Yes! Open QRChunk in "Send Stream" mode on Laptop A, and open QRChunk in "Receive Camera" mode on Laptop B (or a smartphone). Point Laptop B\'s webcam at Laptop A\'s screen. The stream will begin reassembling immediately.',
    },
  ];

  return (
    <div className="space-y-12 max-w-6xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-2">
          <StickerBadge variant="purple" tilt="left">
            Technical Manual
          </StickerBadge>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-500 font-bold">
            Air-Gap Optical Specs
          </span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900">
          Optical Protocol Specifications.
        </h2>
        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
          In-depth technical architecture, transmission mathematics, and air-gap defense mechanics.
        </p>
      </div>

      {/* 3 Core Architecture Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SpotlightCard
          isDark={false}
          className="p-6 space-y-4 border border-slate-200 shadow-lg"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#EEF1FF] text-[#4353FF] flex items-center justify-center font-bold">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-lg text-slate-900">Air-Gap Isolation</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Eliminates all radio-frequency vulnerabilities (Wi-Fi deauth, Bluetooth spoofing, USB malware injection). Packets travel strictly as photonic wave packets across free air.
          </p>
          <ul className="text-xs font-mono text-slate-600 space-y-1 pt-2 border-t border-slate-100">
            <li className="flex items-center gap-1.5 text-emerald-600">
              <CheckCircle2 className="w-3.5 h-3.5" /> 0% Radio Footprint
            </li>
            <li className="flex items-center gap-1.5 text-emerald-600">
              <CheckCircle2 className="w-3.5 h-3.5" /> Zero Cloud Relays
            </li>
            <li className="flex items-center gap-1.5 text-emerald-600">
              <CheckCircle2 className="w-3.5 h-3.5" /> Physical Optical Medium
            </li>
          </ul>
        </SpotlightCard>

        <SpotlightCard
          isDark={false}
          className="p-6 space-y-4 border border-slate-200 shadow-lg"
        >
          <div className="w-10 h-10 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center font-bold">
            <Binary className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-lg text-slate-900">QR Matrix Density</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Dynamic chunk sizing adapts between 500 and 1500 bytes per frame with Reed-Solomon Error Correction Level M (15% data restoration capability) and CRC32-IEEE checksums.
          </p>
          <ul className="text-xs font-mono text-slate-600 space-y-1 pt-2 border-t border-slate-100">
            <li className="flex items-center gap-1.5 text-slate-700">
              <span>•</span> QR Version: 12 to 24 Adaptive
            </li>
            <li className="flex items-center gap-1.5 text-slate-700">
              <span>•</span> Reed-Solomon: 15% Parity
            </li>
            <li className="flex items-center gap-1.5 text-slate-700">
              <span>•</span> Hash: 32-bit CRC Poly 0xEDB88320
            </li>
          </ul>
        </SpotlightCard>

        <SpotlightCard
          isDark={false}
          className="p-6 space-y-4 border border-slate-200 shadow-lg"
        >
          <div className="w-10 h-10 rounded-2xl bg-purple-50 text-[#7C3AED] flex items-center justify-center font-bold">
            <Zap className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-lg text-slate-900">Visual Bandwidth</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Throughput scales with display refresh rate and webcam frame rates. A 25 FPS stream with 1.2 KB chunks delivers over ~30 KB/s pure optical transfer speed.
          </p>
          <ul className="text-xs font-mono text-slate-600 space-y-1 pt-2 border-t border-slate-100">
            <li className="flex items-center gap-1.5 text-slate-700">
              <span>•</span> 15 FPS @ 900B = ~13.2 KB/s
            </li>
            <li className="flex items-center gap-1.5 text-slate-700">
              <span>•</span> 24 FPS @ 1200B = ~28.1 KB/s
            </li>
            <li className="flex items-center gap-1.5 text-slate-700">
              <span>•</span> 30 FPS @ 1500B = ~43.9 KB/s
            </li>
          </ul>
        </SpotlightCard>
      </div>

      {/* Optical Tuning Tips Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0E0E10] border border-[#27272A] text-white shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-[#27272A] pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#4353FF]/20 text-[#4353FF]">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                Hardware Camera Tuning & Alignment Guide
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Maximize FPS recognition and minimize duplicate/dropped frames
              </p>
            </div>
          </div>
          <StickerBadge variant="cyan" tilt="none">
            Pro Tips
          </StickerBadge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[#141418] border border-[#27272A] space-y-2">
            <span className="font-mono font-bold text-cyan-400 uppercase">1. Screen Brightness</span>
            <p className="text-slate-300 leading-relaxed">
              Set the transmitting display brightness to 70–90%. Avoid reflections or direct sunlight shining on the screen surface.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#141418] border border-[#27272A] space-y-2">
            <span className="font-mono font-bold text-[#4353FF] uppercase">2. Focal Distance</span>
            <p className="text-slate-300 leading-relaxed">
              Position the webcam 20–40 cm from the screen so the QR code occupies ~60% of the active video viewport.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#141418] border border-[#27272A] space-y-2">
            <span className="font-mono font-bold text-emerald-400 uppercase">3. FPS Synchronization</span>
            <p className="text-slate-300 leading-relaxed">
              Match transmitter FPS to camera capability. 12–18 FPS provides the most reliable capture rate across standard webcams.
            </p>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="space-y-4">
        <h3 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#4353FF]" /> Frequently Asked Questions
        </h3>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left font-bold text-slate-900 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base">{faq.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 transition-transform duration-200 shrink-0 ${
                      isOpen ? 'rotate-180 text-[#4353FF]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="px-6 pb-4 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100"
                  >
                    {faq.a}
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
