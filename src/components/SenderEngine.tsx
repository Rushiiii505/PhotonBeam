import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  SkipBack,
  Upload,
  Sliders,
  Zap,
  ShieldCheck,
  Radio,
  Eye,
  Settings,
  Layers,
  Sparkles,
  Film,
  FileText,
  Music,
  Image as ImageIcon,
} from 'lucide-react';
import type { StreamPacket, FileMetadata, SenderSettings } from '../types/transfer';
import { sliceFileIntoPackets, serializePacket, formatBytes, formatDuration } from '../utils/chunker';
import { crc32Hex } from '../utils/crc32';
import { PRESET_FILES, type PresetItem } from '../utils/presets';
import { StickerBadge } from './ui/StickerBadge';

interface SenderEngineProps {
  onPacketEmitted?: (packet: StreamPacket) => void;
  isCompact?: boolean;
}

export const SenderEngine: React.FC<SenderEngineProps> = ({
  onPacketEmitted,
  isCompact = false,
}) => {
  // File and packets state
  const [file, setFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<FileMetadata | null>(null);
  const [packets, setPackets] = useState<StreamPacket[]>([]);
  const [currentFrame, setCurrentFrame] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isProcessingFile, setIsProcessingFile] = useState<boolean>(false);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  // Optical stream settings (tuned for maximum scanner compatibility)
  const [settings, setSettings] = useState<SenderSettings>({
    fps: 12, // 12 FPS is ideal for standard 30fps webcams
    chunkSize: 350, // 350 bytes produces large, easily recognizable QR modules
    ecLevel: 'L', // Level L (7%) gives largest module pixels
    loop: true,
    compress: true,
    highContrast: true,
    showPacketHud: true,
  });

  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [showPacketInspector, setShowPacketInspector] = useState(false);

  // Canvas ref for high-speed QR rendering
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Process and slice file into packets
  const processFile = useCallback(
    async (fileToProcess: File | Blob, fileName: string) => {
      setIsProcessingFile(true);
      try {
        const { packets: slicedPackets, metadata: meta } = await sliceFileIntoPackets(
          fileToProcess,
          fileName,
          settings
        );
        setPackets(slicedPackets);
        setMetadata(meta);
        setCurrentFrame(0);
        setIsPlaying(true);
      } catch (err) {
        console.error('Error slicing file', err);
      } finally {
        setIsProcessingFile(false);
      }
    },
    [settings]
  );

  // Handle Preset selection
  const handleSelectPreset = async (preset: PresetItem) => {
    setSelectedPreset(preset.id);
    setIsProcessingFile(true);
    try {
      const { blob, filename } = await preset.getBlob();
      const syntheticFile = new File([blob], filename, { type: blob.type });
      setFile(syntheticFile);
      await processFile(syntheticFile, filename);
    } catch (err) {
      console.error('Failed to load preset', err);
    } finally {
      setIsProcessingFile(false);
    }
  };

  // Handle Native File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (uploadedFile) {
      setSelectedPreset(null);
      setFile(uploadedFile);
      processFile(uploadedFile, uploadedFile.name);
    }
  };

  // Drag & drop handling
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      setSelectedPreset(null);
      setFile(droppedFile);
      processFile(droppedFile, droppedFile.name);
    }
  };

  // Draw QR code on canvas whenever frame changes
  useEffect(() => {
    if (packets.length === 0 || !canvasRef.current) return;
    const packet = packets[currentFrame];
    if (!packet) return;

    // Use ultra-compact serialized format
    const payload = serializePacket(packet);

    // Render QR onto canvas with proper quiet zone margin
    QRCode.toCanvas(
      canvasRef.current,
      payload,
      {
        errorCorrectionLevel: settings.ecLevel,
        margin: 4, // 4-module quiet zone is critical for webcam readers
        width: 320,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      },
      (err) => {
        if (err) {
          console.warn('QR Render error', err);
        }
      }
    );

    // Notify optical receiver in loopback
    onPacketEmitted?.(packet);
  }, [currentFrame, packets, settings.ecLevel, onPacketEmitted]);

  // Main streaming loop with FPS throttling
  useEffect(() => {
    if (!isPlaying || packets.length === 0) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    const intervalMs = 1000 / settings.fps;

    const streamLoop = (timestamp: number) => {
      if (!lastFrameTimeRef.current) {
        lastFrameTimeRef.current = timestamp;
      }

      const elapsed = timestamp - lastFrameTimeRef.current;

      if (elapsed >= intervalMs) {
        lastFrameTimeRef.current = timestamp - (elapsed % intervalMs);

        setCurrentFrame((prev) => {
          if (prev >= packets.length - 1) {
            if (settings.loop) {
              return 0;
            } else {
              setIsPlaying(false);
              return prev;
            }
          }
          return prev + 1;
        });
      }

      animationFrameRef.current = requestAnimationFrame(streamLoop);
    };

    animationFrameRef.current = requestAnimationFrame(streamLoop);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, packets.length, settings.fps, settings.loop]);

  // Load default preset on mount if empty
  useEffect(() => {
    if (!file && PRESET_FILES[0]) {
      handleSelectPreset(PRESET_FILES[0]);
    }
  }, []);

  const currentPacket = packets[currentFrame];
  const progressPercent = packets.length > 0 ? ((currentFrame + 1) / packets.length) * 100 : 0;
  const estimatedTotalDuration = packets.length > 0 ? packets.length / settings.fps : 0;
  const currentSpeedKBps = ((settings.chunkSize * settings.fps) / 1024);

  return (
    <div className={`w-full ${isCompact ? 'p-0' : 'space-y-6'}`}>
      {/* Studio Header */}
      {!isCompact && (
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4353FF] animate-ping" />
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                Optical Sender Studio
              </h2>
              <StickerBadge variant="blue" tilt="right">
                TX Active
              </StickerBadge>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Streams compressed high-contrast visual packets readable by any webcam scanner.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettingsDrawer(!showSettingsDrawer)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                showSettingsDrawer
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>TX Config</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-[#4353FF] hover:bg-[#3242E6] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#4353FF]/25 transition-all cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Choose Custom File</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        </div>
      )}

      {/* 1-Click Preset Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#4353FF]" /> Instant Test Payloads
          </span>
          <span className="text-[11px] font-normal lowercase text-slate-400">
            {isProcessingFile ? 'Slicing packets...' : '1-click stream ready'}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {PRESET_FILES.map((p) => {
            const isSelected = selectedPreset === p.id;
            return (
              <button
                key={p.id}
                onClick={() => handleSelectPreset(p)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#EEF1FF] border-[#4353FF] text-[#4353FF] shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-[#4353FF] text-white' : 'bg-slate-100 text-slate-600'}`}>
                    {p.category === 'video' ? <Film className="w-3.5 h-3.5" /> : p.category === 'image' ? <ImageIcon className="w-3.5 h-3.5" /> : p.category === 'audio' ? <Music className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate">{p.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{p.sizeEstimate}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Studio Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: File Inspector & Slicing Info */}
        <div className="lg:col-span-4 space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-sm relative overflow-hidden group hover:border-[#4353FF]/50 transition-colors"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold font-mono uppercase tracking-wider text-slate-400">
                Payload Telemetry
              </span>
              {metadata && (
                <span className="text-[11px] font-mono text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Ready
                </span>
              )}
            </div>

            {metadata ? (
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <p className="text-slate-400 text-[10px] uppercase font-bold">File Name</p>
                  <p className="font-bold text-slate-800 text-sm truncate mt-0.5" title={metadata.name}>
                    {metadata.name}
                  </p>
                  <p className="text-slate-500 text-[11px] mt-0.5 truncate">{metadata.type}</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 uppercase">Binary Size</span>
                    <p className="font-bold text-slate-800 text-xs mt-0.5">
                      {formatBytes(metadata.size)}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 uppercase">Total Frames</span>
                    <p className="font-bold text-[#4353FF] text-xs mt-0.5">
                      {metadata.totalChunks} Packets
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 uppercase">Est. Duration</span>
                    <p className="font-bold text-slate-800 text-xs mt-0.5">
                      {formatDuration(estimatedTotalDuration)}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 uppercase">CRC32 Checksum</span>
                    <p className="font-bold text-slate-800 text-[11px] mt-0.5">
                      {crc32Hex(metadata.crc32)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Upload className="w-10 h-10 text-slate-300 mx-auto mb-2 group-hover:text-[#4353FF] transition-colors" />
                <p className="text-xs font-bold text-slate-600">Drag & Drop any file here</p>
                <p className="text-[11px] text-slate-400 mt-1">Video, audio, image, PDF, zip</p>
              </div>
            )}
          </div>

          {/* Quick TX Stats Widget */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white shadow-xl space-y-3 font-mono">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-[#4353FF]" /> Optical Rate
              </span>
              <span className="text-cyan-400 font-bold">{settings.fps} FPS</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" /> Visual Bandwidth
              </span>
              <span className="text-emerald-400 font-bold">{currentSpeedKBps.toFixed(1)} KB/s</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-purple-400" /> Chunk Density
              </span>
              <span className="text-slate-200 font-bold">{settings.chunkSize} Bytes/frame</span>
            </div>
          </div>
        </div>

        {/* Center Column: Rapid QR Screen & Visual HUD */}
        <div className="lg:col-span-8 space-y-4">
          <div className="p-6 rounded-3xl bg-[#0E0E10] border border-[#27272A] shadow-2xl relative flex flex-col items-center justify-center min-h-[380px] overflow-hidden">
            {/* Animated Laser Border Pulse */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#4353FF]/10 via-transparent to-[#7C3AED]/10 pointer-events-none" />

            {/* Top HUD Bar */}
            <div className="w-full flex items-center justify-between px-2 pb-3 mb-2 border-b border-[#27272A] text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-slate-300 font-bold tracking-wider">
                  OPTICAL BEAM TRANSMITTER
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#4353FF] font-black bg-[#4353FF]/20 px-2.5 py-0.5 rounded-full border border-[#4353FF]/40">
                  FRAME #{String(currentFrame + 1).padStart(3, '0')} / {String(packets.length || 0).padStart(3, '0')}
                </span>
              </div>
            </div>

            {/* QR Canvas Display */}
            <div className="relative p-3.5 bg-white rounded-2xl shadow-2xl transition-transform">
              <canvas
                ref={canvasRef}
                width={320}
                height={320}
                className="w-[260px] h-[260px] sm:w-[300px] sm:h-[300px] rounded-lg block"
              />

              {/* High-speed scan reticles */}
              <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-[#4353FF]" />
              <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-[#4353FF]" />
              <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-[#4353FF]" />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-[#4353FF]" />
            </div>

            {/* Interactive Timeline Scrubber */}
            <div className="w-full max-w-md mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Timeline Progress</span>
                <span className="text-slate-200 font-bold">
                  {Math.round(progressPercent)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, packets.length - 1)}
                value={currentFrame}
                onChange={(e) => {
                  setIsPlaying(false);
                  setCurrentFrame(Number(e.target.value));
                }}
                disabled={packets.length === 0}
                className="w-full h-2 bg-[#27272A] rounded-lg appearance-none cursor-pointer accent-[#4353FF]"
              />
            </div>

            {/* Playback Controls Toolbar */}
            <div className="flex items-center justify-center gap-3 mt-4">
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentFrame(0);
                }}
                disabled={packets.length === 0}
                title="Restart Transmission"
                className="p-2.5 rounded-xl bg-[#1C1C22] hover:bg-[#25252E] text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentFrame((p) => Math.max(0, p - 1));
                }}
                disabled={packets.length === 0 || currentFrame <= 0}
                title="Previous Frame"
                className="p-2.5 rounded-xl bg-[#1C1C22] hover:bg-[#25252E] text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsPlaying(!isPlaying)}
                disabled={packets.length === 0}
                className="px-6 py-3 rounded-2xl bg-[#4353FF] hover:bg-[#3242E6] text-white font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-[#4353FF]/40 hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-white" /> Pause Stream
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white" /> Play QR Stream
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentFrame((p) => Math.min(packets.length - 1, p + 1));
                }}
                disabled={packets.length === 0 || currentFrame >= packets.length - 1}
                title="Next Frame"
                className="p-2.5 rounded-xl bg-[#1C1C22] hover:bg-[#25252E] text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              <button
                onClick={() => setShowPacketInspector(!showPacketInspector)}
                className={`p-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                  showPacketInspector
                    ? 'bg-[#4353FF] border-[#4353FF] text-white'
                    : 'bg-[#1C1C22] border-[#27272A] text-slate-400 hover:text-white'
                }`}
                title="Inspect Current Packet Payload"
              >
                <Eye className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Drawer */}
      <AnimatePresence>
        {showSettingsDrawer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-5 rounded-3xl bg-white border border-slate-200 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#4353FF]" /> Optical Transmission Parameters
              </h4>
              <span className="text-xs text-slate-400 font-mono">Camera Optimization Settings</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
              {/* FPS Slider */}
              <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-600">Stream Rate (FPS)</span>
                  <span className="text-[#4353FF]">{settings.fps} FPS</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={24}
                  step={1}
                  value={settings.fps}
                  onChange={(e) => setSettings({ ...settings, fps: Number(e.target.value) })}
                  className="w-full accent-[#4353FF]"
                />
                <p className="text-[10px] text-slate-400">10-15 FPS recommended for webcams</p>
              </div>

              {/* Chunk Size */}
              <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-600">Chunk Density</span>
                  <span className="text-[#4353FF]">{settings.chunkSize} B</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={800}
                  step={50}
                  value={settings.chunkSize}
                  onChange={(e) => {
                    const newChunkSize = Number(e.target.value);
                    setSettings({ ...settings, chunkSize: newChunkSize });
                    if (file) {
                      processFile(file, file.name);
                    }
                  }}
                  className="w-full accent-[#4353FF]"
                />
                <p className="text-[10px] text-slate-400">250-400 B = fastest optical scan</p>
              </div>

              {/* Error Correction Level */}
              <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border">
                <span className="text-slate-600 font-bold block">Error Correction</span>
                <div className="grid grid-cols-4 gap-1">
                  {(['L', 'M', 'Q', 'H'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setSettings({ ...settings, ecLevel: lvl })}
                      className={`py-1 rounded text-center font-bold transition-colors cursor-pointer ${
                        settings.ecLevel === lvl
                          ? 'bg-[#4353FF] text-white'
                          : 'bg-white border text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400">Level L = biggest QR pixels</p>
              </div>

              {/* Loop & Compression */}
              <div className="space-y-2 p-3 rounded-xl bg-slate-50 border flex flex-col justify-center">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.loop}
                    onChange={(e) => setSettings({ ...settings, loop: e.target.checked })}
                    className="accent-[#4353FF] rounded"
                  />
                  <span className="text-slate-700 font-bold text-xs">Continuous Loop</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.compress}
                    onChange={(e) => {
                      const newComp = e.target.checked;
                      setSettings({ ...settings, compress: newComp });
                      if (file) processFile(file, file.name);
                    }}
                    className="accent-[#4353FF] rounded"
                  />
                  <span className="text-slate-700 font-bold text-xs">Deflate Compression</span>
                </label>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Packet Raw Inspector */}
      <AnimatePresence>
        {showPacketInspector && currentPacket && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 rounded-2xl bg-[#0E0E10] border border-[#27272A] text-slate-300 font-mono text-xs overflow-x-auto"
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272A] text-slate-400">
              <span className="font-bold text-[#4353FF]">OPTICAL PACKET PAYLOAD</span>
              <span>Frame #{currentFrame + 1}</span>
            </div>
            <pre className="text-[11px] text-cyan-400 whitespace-pre-wrap break-all">
              {serializePacket(currentPacket)}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
