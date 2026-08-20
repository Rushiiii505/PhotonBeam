import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Clock } from 'lucide-react';

interface PacketMatrixProps {
  totalChunks: number;
  receivedIndices: Set<number>;
  currentScanningIndex?: number | null;
  maxDisplay?: number;
  isDark?: boolean;
  onSelectChunk?: (chunkIdx: number) => void;
}

export const PacketMatrix: React.FC<PacketMatrixProps> = ({
  totalChunks,
  receivedIndices,
  currentScanningIndex = null,
  maxDisplay = 200,
  isDark = true,
  onSelectChunk,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (totalChunks <= 0) {
    return (
      <div className={`p-6 rounded-2xl border text-center ${isDark ? 'bg-[#121215] border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
        <p className="text-xs font-mono">No active transmission packets</p>
      </div>
    );
  }

  // Calculate displayed slice if chunks count is huge
  const displayLimit = Math.min(totalChunks, maxDisplay);
  const items = Array.from({ length: displayLimit }, (_, i) => i);
  const receivedCount = receivedIndices.size;
  const missingCount = Math.max(0, totalChunks - receivedCount);

  return (
    <div className={`p-4 sm:p-5 rounded-2xl border ${isDark ? 'bg-[#121215] border-[#27272A]' : 'bg-slate-50/80 border-slate-200'}`}>
      {/* Header Info */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${receivedCount === totalChunks ? 'bg-emerald-400' : 'bg-[#4353FF]'}`} />
            <span className={`relative inline-flex rounded-full h-2 w-2 ${receivedCount === totalChunks ? 'bg-emerald-500' : 'bg-[#4353FF]'}`} />
          </span>
          <span className={`text-xs font-bold font-mono uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            Reassembly Matrix
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono">
          <span className="text-emerald-400 font-semibold flex items-center gap-1">
            <Check className="w-3 h-3" /> {receivedCount}
          </span>
          {missingCount > 0 && (
            <span className="text-amber-400 font-semibold flex items-center gap-1">
              <Clock className="w-3 h-3" /> {missingCount} left
            </span>
          )}
        </div>
      </div>

      {/* Grid of chunk blocks */}
      <div className="grid grid-cols-10 sm:grid-cols-12 md:grid-cols-16 gap-1.5 max-h-56 overflow-y-auto pr-1 py-1">
        {items.map((idx) => {
          const isReceived = receivedIndices.has(idx);
          const isCurrent = currentScanningIndex === idx;

          return (
            <motion.button
              key={idx}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onSelectChunk?.(idx)}
              whileHover={{ scale: 1.25, zIndex: 20 }}
              whileTap={{ scale: 0.95 }}
              className={`relative aspect-square rounded-md flex items-center justify-center text-[9px] font-mono font-bold transition-all duration-150 cursor-pointer ${
                isReceived
                  ? 'bg-gradient-to-br from-emerald-500 to-[#4353FF] text-white shadow-sm shadow-emerald-500/20'
                  : isCurrent
                  ? 'bg-[#4353FF] text-white ring-2 ring-[#4353FF] ring-offset-1 ring-offset-black animate-pulse'
                  : isDark
                  ? 'bg-[#1C1C22] text-slate-600 hover:bg-[#25252E] hover:text-slate-400'
                  : 'bg-slate-200 text-slate-400 hover:bg-slate-300 hover:text-slate-700'
              }`}
              title={`Frame #${idx + 1} (${isReceived ? 'Captured' : 'Missing'})`}
            >
              {idx + 1}

              {/* Status Glow for Received */}
              {isReceived && (
                <span className="absolute inset-0 rounded-md bg-emerald-400/20 pointer-events-none" />
              )}
            </motion.button>
          );
        })}
      </div>

      {totalChunks > maxDisplay && (
        <p className="text-[10px] font-mono text-slate-500 mt-2 text-center">
          + {totalChunks - maxDisplay} more frames not shown in visual grid
        </p>
      )}

      {/* Interactive Tooltip Bar */}
      <AnimatePresence>
        {hoveredIdx !== null && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className={`mt-3 pt-2 border-t flex items-center justify-between text-xs font-mono ${
              isDark ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-700'
            }`}
          >
            <span className="font-semibold">
              Frame #{hoveredIdx + 1} of {totalChunks}
            </span>
            <span className={receivedIndices.has(hoveredIdx) ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
              {receivedIndices.has(hoveredIdx) ? '✓ CAPTURED & VERIFIED' : '⏳ WAITING SCAN'}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
