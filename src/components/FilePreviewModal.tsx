import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Download,
  CheckCircle2,
  FileText,
  Film,
  Music,
  Image as ImageIcon,
  ShieldCheck,
  Zap,
  Clock,
  X,
  Copy,
  Check,
} from 'lucide-react';
import type { CompletedTransfer } from '../types/transfer';
import { formatBytes, formatDuration } from '../utils/chunker';
import { soundManager } from '../utils/audio';

interface FilePreviewModalProps {
  transfer: CompletedTransfer | null;
  isOpen: boolean;
  onClose: () => void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  transfer,
  isOpen,
  onClose,
}) => {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen && transfer) {
      soundManager.playSuccessChime();
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#4353FF', '#06B6D4', '#10B981', '#7C3AED', '#F59E0B'],
      });

      if (
        transfer.type.startsWith('text/') ||
        transfer.type.includes('json') ||
        transfer.name.endsWith('.md') ||
        transfer.name.endsWith('.txt') ||
        transfer.name.endsWith('.json')
      ) {
        transfer.blob.text().then(setTextContent).catch(() => {});
      } else {
        setTextContent(null);
      }
    }
  }, [isOpen, transfer]);

  if (!isOpen || !transfer) return null;

  const isVideo = transfer.type.startsWith('video/') || transfer.name.endsWith('.webm') || transfer.name.endsWith('.mp4');
  const isImage = transfer.type.startsWith('image/') || transfer.name.endsWith('.svg') || transfer.name.endsWith('.png') || transfer.name.endsWith('.jpg');
  const isAudio = transfer.type.startsWith('audio/') || transfer.name.endsWith('.wav') || transfer.name.endsWith('.mp3');
  const isText = textContent !== null;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = transfer.url;
    a.download = transfer.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyText = () => {
    if (textContent) {
      navigator.clipboard.writeText(textContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-2xl bg-[#141418] border border-[#27272A] rounded-3xl shadow-2xl overflow-hidden text-white max-h-[90vh] flex flex-col"
        >
          {/* Top Banner with Success Glow */}
          <div className="relative px-6 py-5 bg-gradient-to-r from-[#4353FF]/20 via-[#7C3AED]/20 to-emerald-500/20 border-b border-[#27272A] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
                  Air-Gap Optical Transfer Complete!
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  100% Packets Reassembled & CRC32 Verified
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 overflow-y-auto space-y-6">
            {/* File Info Bar */}
            <div className="p-4 rounded-2xl bg-[#0E0E10] border border-[#27272A] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-[#4353FF]/15 border border-[#4353FF]/30 flex items-center justify-center text-[#4353FF] shrink-0">
                  {isVideo ? <Film className="w-6 h-6" /> : isImage ? <ImageIcon className="w-6 h-6" /> : isAudio ? <Music className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
                </div>
                <div className="truncate">
                  <h4 className="font-bold text-slate-100 text-sm truncate" title={transfer.name}>
                    {transfer.name}
                  </h4>
                  <div className="flex items-center gap-3 text-xs font-mono text-slate-400 mt-0.5">
                    <span>{formatBytes(transfer.size)}</span>
                    <span>•</span>
                    <span>{transfer.totalChunks} QR Packets</span>
                    <span>•</span>
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> CRC OK
                    </span>
                  </div>
                </div>
              </div>

              {/* Download Action Button */}
              <button
                onClick={handleDownload}
                className="px-5 py-2.5 rounded-xl bg-[#4353FF] hover:bg-[#3242E6] text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-[#4353FF]/40 transition-all cursor-pointer hover:scale-105 active:scale-95"
              >
                <Download className="w-4 h-4" /> Save File
              </button>
            </div>

            {/* In-Browser Interactive Preview */}
            <div className="rounded-2xl border border-[#27272A] bg-[#0E0E10] overflow-hidden">
              <div className="px-4 py-2.5 bg-[#18181D] border-b border-[#27272A] flex items-center justify-between text-xs font-mono text-slate-400">
                <span className="flex items-center gap-1.5 uppercase font-bold tracking-wider text-slate-300">
                  {isVideo ? 'Video Player' : isImage ? 'Image Preview' : isAudio ? 'Audio Player' : 'Payload Content'}
                </span>
                {isText && (
                  <button
                    onClick={handleCopyText}
                    className="flex items-center gap-1 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>

              <div className="p-4 flex items-center justify-center min-h-48 max-h-72 overflow-auto">
                {isVideo ? (
                  <video
                    src={transfer.url}
                    controls
                    autoPlay
                    loop
                    className="max-h-64 rounded-lg w-full object-contain bg-black"
                  />
                ) : isImage ? (
                  <img
                    src={transfer.url}
                    alt={transfer.name}
                    className="max-h-64 rounded-lg object-contain"
                  />
                ) : isAudio ? (
                  <div className="w-full flex flex-col items-center gap-4 py-4">
                    <div className="w-16 h-16 rounded-full bg-[#4353FF]/20 border border-[#4353FF]/40 flex items-center justify-center text-[#4353FF] animate-pulse">
                      <Music className="w-8 h-8" />
                    </div>
                    <audio src={transfer.url} controls autoPlay className="w-full max-w-md" />
                  </div>
                ) : isText ? (
                  <pre className="w-full text-xs font-mono text-slate-300 p-2 overflow-x-auto whitespace-pre-wrap select-text">
                    {textContent}
                  </pre>
                ) : (
                  <div className="text-center py-6">
                    <FileText className="w-12 h-12 text-slate-600 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-300">Binary payload reassembled</p>
                    <p className="text-xs text-slate-500 font-mono mt-1">Use the download button above to open with your local application</p>
                  </div>
                )}
              </div>
            </div>

            {/* Performance Telemetry Grid */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-[#0E0E10] border border-[#27272A]">
                <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#4353FF]" /> Duration
                </div>
                <div className="text-base font-extrabold font-mono text-white mt-1">
                  {formatDuration(transfer.durationSeconds)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#0E0E10] border border-[#27272A]">
                <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-cyan-400" /> Avg Speed
                </div>
                <div className="text-base font-extrabold font-mono text-cyan-400 mt-1">
                  {transfer.averageSpeedKBps.toFixed(1)} KB/s
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#0E0E10] border border-[#27272A]">
                <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" /> Packet Integrity
                </div>
                <div className="text-base font-extrabold font-mono text-emerald-400 mt-1">
                  100% Zero Loss
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 bg-[#0E0E10] border-t border-[#27272A] flex items-center justify-between">
            <span className="text-xs text-slate-500 font-mono">
              Transfer ID: #{transfer.id}
            </span>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
