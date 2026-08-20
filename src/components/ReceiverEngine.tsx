import React, { useState, useEffect, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CameraOff,
  RefreshCw,
  Zap,
  ShieldCheck,
  CheckCircle2,
  Radio,
  Clock,
  Volume2,
  VolumeX,
  Sparkles,
} from 'lucide-react';
import type { StreamPacket, CompletedTransfer, ReceiverMetrics } from '../types/transfer';
import { reassemblePacketsIntoBlob, formatBytes, formatDuration } from '../utils/chunker';
import { PacketMatrix } from './ui/PacketMatrix';
import { StickerBadge } from './ui/StickerBadge';
import { ProgressRing } from './ui/ProgressRing';
import { FilePreviewModal } from './FilePreviewModal';
import { soundManager } from '../utils/audio';

interface ReceiverEngineProps {
  directPacketStream?: StreamPacket | null;
  isCompact?: boolean;
}

export const ReceiverEngine: React.FC<ReceiverEngineProps> = ({
  directPacketStream = null,
  isCompact = false,
}) => {
  // Camera & Streaming State
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [cameraDevices, setCameraDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [isScanning] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Packet Collection & State
  const [_packetsMap, setPacketsMap] = useState<Map<number, StreamPacket>>(new Map());
  const [receivedIndices, setReceivedIndices] = useState<Set<number>>(new Set());
  const [_currentTransferId, setCurrentTransferId] = useState<string | null>(null);
  const [totalExpected, setTotalExpected] = useState<number>(0);
  const [currentFileName, setCurrentFileName] = useState<string>('');
  const [currentFileType, setCurrentFileType] = useState<string>('');
  const [currentFileSize, setCurrentFileSize] = useState<number>(0);
  const [lastScannedIndex, setLastScannedIndex] = useState<number | null>(null);

  // Metrics & Telemetry
  const [metrics, setMetrics] = useState<ReceiverMetrics>({
    fpsDetected: 0,
    speedKBps: 0,
    packetsReceivedCount: 0,
    totalExpectedPackets: 0,
    missingIndices: [],
    duplicateCount: 0,
    corruptedCount: 0,
    elapsedSeconds: 0,
    etaSeconds: null,
    completionPercentage: 0,
  });

  // Completed Transfer & Modal
  const [completedTransfer, setCompletedTransfer] = useState<CompletedTransfer | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);

  // Optical Loopback mode
  const [loopbackMode, setLoopbackMode] = useState<boolean>(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const scanStatsRef = useRef({
    framesScanned: 0,
    lastFpsCalculationTime: performance.now(),
    bytesReceivedSinceLastCalc: 0,
    startTime: 0,
  });

  // Handle incoming parsed packet
  const handleIngestPacket = useCallback((packet: StreamPacket) => {
    // If a new transfer ID is detected, reset map
    setCurrentTransferId((prevId) => {
      if (prevId && prevId !== packet.id) {
        setPacketsMap(new Map());
        setReceivedIndices(new Set());
        scanStatsRef.current.startTime = performance.now();
      }
      return packet.id;
    });

    setCurrentFileName(packet.n);
    setCurrentFileType(packet.t);
    setCurrentFileSize(packet.s);
    setTotalExpected(packet.tot);
    setLastScannedIndex(packet.i);

    setReceivedIndices((prevSet) => {
      if (prevSet.has(packet.i)) {
        setMetrics((m) => ({ ...m, duplicateCount: m.duplicateCount + 1 }));
        return prevSet;
      }

      const nextSet = new Set(prevSet);
      nextSet.add(packet.i);

      // Add to packets map
      setPacketsMap((prevMap) => {
        const nextMap = new Map(prevMap);
        nextMap.set(packet.i, packet);

        // Check if all chunks are captured
        if (nextSet.size === packet.tot && packet.tot > 0) {
          try {
            const { blob } = reassemblePacketsIntoBlob(
              nextMap,
              packet.tot,
              packet.t
            );

            const durationSec = (performance.now() - (scanStatsRef.current.startTime || performance.now())) / 1000;
            const avgSpeed = durationSec > 0 ? (packet.s / 1024) / durationSec : 0;
            const url = URL.createObjectURL(blob);

            const finished: CompletedTransfer = {
              id: packet.id,
              name: packet.n,
              type: packet.t,
              size: packet.s,
              totalChunks: packet.tot,
              blob,
              url,
              durationSeconds: Math.max(0.5, durationSec),
              averageSpeedKBps: avgSpeed,
              completedAt: new Date(),
            };

            setCompletedTransfer(finished);
            setShowPreviewModal(true);
          } catch (err) {
            console.error('Reassembly error', err);
          }
        }

        return nextMap;
      });

      // Sound blip on new packet
      const progressRatio = nextSet.size / packet.tot;
      soundManager.playPacketTick(progressRatio);

      return nextSet;
    });
  }, []);

  // Optical loopback receiver (when connected side-by-side or in demo)
  useEffect(() => {
    if (loopbackMode && directPacketStream) {
      handleIngestPacket(directPacketStream);
    }
  }, [loopbackMode, directPacketStream, handleIngestPacket]);

  // Start webcam feed
  const startCamera = async (deviceId?: string) => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          facingMode: deviceId ? undefined : 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = mediaStream;

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play();
      }

      setHasCameraPermission(true);

      // Enumerate camera devices
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === 'videoinput');
      setCameraDevices(videoInputs);
      if (!selectedDeviceId && videoInputs[0]) {
        setSelectedDeviceId(videoInputs[0].deviceId);
      }

      scanStatsRef.current.startTime = performance.now();
    } catch (err) {
      console.warn('Camera access error', err);
      setHasCameraPermission(false);
    }
  };

  // Stop camera feed
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  // Initialize camera on mount
  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Real-time video frame scanner loop (using jsQR)
  useEffect(() => {
    if (!isScanning || hasCameraPermission !== true) return;

    if (!scanCanvasRef.current) {
      scanCanvasRef.current = document.createElement('canvas');
    }
    const canvas = scanCanvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    let isScanningFrame = false;

    const scanFrame = () => {
      const video = videoRef.current;
      if (video && video.readyState === video.HAVE_ENOUGH_DATA && ctx && !isScanningFrame) {
        isScanningFrame = true;

        // Subsample for fast processing
        const scanWidth = Math.min(video.videoWidth, 640);
        const scanHeight = Math.min(video.videoHeight, 480);

        if (canvas.width !== scanWidth || canvas.height !== scanHeight) {
          canvas.width = scanWidth;
          canvas.height = scanHeight;
        }

        ctx.drawImage(video, 0, 0, scanWidth, scanHeight);
        const imageData = ctx.getImageData(0, 0, scanWidth, scanHeight);

        // Decode QR
        const qrCode = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });

        if (qrCode && qrCode.data) {
          try {
            const parsed = JSON.parse(qrCode.data) as StreamPacket;
            if (parsed.v === 1 && parsed.id && parsed.d !== undefined) {
              handleIngestPacket(parsed);
            }
          } catch {
            // Not a valid photon packet
          }
        }

        scanStatsRef.current.framesScanned++;
        isScanningFrame = false;
      }

      // Calculate FPS and telemetry every 1 second
      const now = performance.now();
      if (now - scanStatsRef.current.lastFpsCalculationTime >= 1000) {
        const elapsed = (now - scanStatsRef.current.lastFpsCalculationTime) / 1000;
        const currentFps = Math.round(scanStatsRef.current.framesScanned / elapsed);
        scanStatsRef.current.framesScanned = 0;
        scanStatsRef.current.lastFpsCalculationTime = now;

        setMetrics((prev) => {
          const totalReceived = receivedIndices.size;
          const pct = totalExpected > 0 ? (totalReceived / totalExpected) * 100 : 0;
          const missing: number[] = [];
          for (let i = 0; i < totalExpected; i++) {
            if (!receivedIndices.has(i)) missing.push(i);
          }

          const elapsedTotal = scanStatsRef.current.startTime > 0 ? (now - scanStatsRef.current.startTime) / 1000 : 0;
          const currentSpeed = elapsedTotal > 0 ? ((totalReceived * 900) / 1024) / elapsedTotal : 0;
          const eta = currentSpeed > 0 && missing.length > 0 ? (missing.length * 900) / 1024 / currentSpeed : null;

          return {
            ...prev,
            fpsDetected: currentFps,
            speedKBps: currentSpeed,
            packetsReceivedCount: totalReceived,
            totalExpectedPackets: totalExpected,
            missingIndices: missing,
            elapsedSeconds: elapsedTotal,
            etaSeconds: eta,
            completionPercentage: pct,
          };
        });
      }

      animationFrameRef.current = requestAnimationFrame(scanFrame);
    };

    animationFrameRef.current = requestAnimationFrame(scanFrame);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isScanning, hasCameraPermission, totalExpected, receivedIndices, handleIngestPacket]);

  // Reset receiver buffer
  const handleReset = () => {
    setPacketsMap(new Map());
    setReceivedIndices(new Set());
    setCurrentTransferId(null);
    setTotalExpected(0);
    setCurrentFileName('');
    setLastScannedIndex(null);
    setCompletedTransfer(null);
    scanStatsRef.current.startTime = performance.now();
    setMetrics({
      fpsDetected: 0,
      speedKBps: 0,
      packetsReceivedCount: 0,
      totalExpectedPackets: 0,
      missingIndices: [],
      duplicateCount: 0,
      corruptedCount: 0,
      elapsedSeconds: 0,
      etaSeconds: null,
      completionPercentage: 0,
    });
  };

  const progress = totalExpected > 0 ? (receivedIndices.size / totalExpected) * 100 : 0;
  const isComplete = totalExpected > 0 && receivedIndices.size === totalExpected;

  return (
    <div className={`w-full ${isCompact ? 'p-0' : 'space-y-6'}`}>
      {/* Cockpit Header (Dark Theme Gintera Style) */}
      {!isCompact && (
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#27272A]">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Webcam Optical Receiver Cockpit
              </h2>
              <StickerBadge variant="cyan" tilt="left">
                RX Scanner
              </StickerBadge>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Live camera feed captures QR packets, tracks matrix integrity, and reconstructs binary files.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Audio Toggle */}
            <button
              onClick={() => {
                const newState = soundManager.toggleSound();
                setSoundEnabled(newState);
              }}
              className={`p-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-[#18181D] border-[#27272A] text-cyan-400 hover:border-cyan-500'
                  : 'bg-[#18181D] border-[#27272A] text-slate-500'
              }`}
              title={soundEnabled ? 'Mute Optical Scanner Sounds' : 'Unmute Optical Scanner Sounds'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Loopback Test Toggle */}
            <button
              onClick={() => setLoopbackMode(!loopbackMode)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold font-mono flex items-center gap-2 transition-all cursor-pointer ${
                loopbackMode
                  ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-lg shadow-cyan-500/20'
                  : 'bg-[#18181D] border-[#27272A] text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{loopbackMode ? 'Loopback Active' : 'Enable Loopback'}</span>
            </button>

            {/* Reset buffer */}
            <button
              onClick={handleReset}
              className="px-3.5 py-2 rounded-xl bg-[#18181D] hover:bg-[#25252E] border border-[#27272A] text-slate-300 hover:text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Buffer</span>
            </button>
          </div>
        </div>
      )}

      {/* Cockpit Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Viewport: Live Camera Feed & Laser Line */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative rounded-3xl bg-[#0A0A0C] border border-[#27272A] overflow-hidden shadow-2xl flex flex-col items-center justify-center min-h-[360px]">
            {/* Live Camera Viewport */}
            {hasCameraPermission === true ? (
              <div className="relative w-full aspect-video bg-black flex items-center justify-center overflow-hidden">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />

                {/* Animated Laser Scanning Line */}
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-laser pointer-events-none" />

                {/* Targeting HUD Reticle */}
                <div className="absolute inset-8 sm:inset-12 border border-cyan-500/40 rounded-2xl pointer-events-none flex flex-col justify-between p-3">
                  <div className="flex justify-between">
                    <div className="w-6 h-6 border-t-2 border-l-2 border-cyan-400" />
                    <div className="w-6 h-6 border-t-2 border-r-2 border-cyan-400" />
                  </div>

                  <div className="self-center flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full border border-dashed border-cyan-400/50 animate-spin" />
                  </div>

                  <div className="flex justify-between">
                    <div className="w-6 h-6 border-b-2 border-l-2 border-cyan-400" />
                    <div className="w-6 h-6 border-b-2 border-r-2 border-cyan-400" />
                  </div>
                </div>

                {/* Live Scanner Telemetry Badge on Camera */}
                <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 text-[11px] font-mono text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  <span>CAM: {metrics.fpsDetected} SCAN/S</span>
                </div>

                {lastScannedIndex !== null && (
                  <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full border border-emerald-500/40 text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>LOCKED FRAME #{lastScannedIndex + 1}</span>
                  </div>
                )}
              </div>
            ) : hasCameraPermission === false ? (
              <div className="p-8 text-center space-y-3">
                <CameraOff className="w-12 h-12 text-rose-500 mx-auto" />
                <h4 className="font-bold text-white text-base">Camera Access Blocked / Unavailable</h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Grant camera permissions in your browser or enable <strong className="text-cyan-400">Loopback Mode</strong> above to test optical transfer directly!
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    onClick={() => startCamera(selectedDeviceId)}
                    className="px-4 py-2 rounded-xl bg-[#4353FF] hover:bg-[#3242E6] text-white text-xs font-bold cursor-pointer"
                  >
                    Retry Camera
                  </button>
                  <button
                    onClick={() => setLoopbackMode(true)}
                    className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500 text-cyan-300 text-xs font-bold cursor-pointer"
                  >
                    Switch to Loopback
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center space-y-3">
                <div className="w-10 h-10 border-2 border-[#4353FF] border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-mono text-slate-400">Initializing optical camera sensor...</p>
              </div>
            )}

            {/* Camera Device Selector Footer */}
            {cameraDevices.length > 1 && (
              <div className="w-full px-4 py-2.5 bg-[#121216] border-t border-[#27272A] flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-cyan-400" /> Switch Sensor:
                </span>
                <select
                  value={selectedDeviceId}
                  onChange={(e) => {
                    setSelectedDeviceId(e.target.value);
                    startCamera(e.target.value);
                  }}
                  className="bg-[#1C1C22] text-white rounded-lg px-2.5 py-1 border border-[#27272A] text-xs focus:outline-none"
                >
                  {cameraDevices.map((device, idx) => (
                    <option key={device.deviceId || idx} value={device.deviceId}>
                      {device.label || `Camera ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Real-time Packet Reassembly Matrix Grid */}
          <PacketMatrix
            totalChunks={totalExpected}
            receivedIndices={receivedIndices}
            currentScanningIndex={lastScannedIndex}
            isDark={true}
          />
        </div>

        {/* Right Cockpit Column: Telemetry & Assembly Status */}
        <div className="lg:col-span-5 space-y-4">
          {/* Active File Ingest Card */}
          <div className="p-5 rounded-3xl bg-[#141418] border border-[#27272A] shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-mono uppercase tracking-wider text-slate-400">
                Incoming Data Stream
              </span>
              <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                isComplete
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                  : receivedIndices.size > 0
                  ? 'bg-[#4353FF]/20 border-[#4353FF]/40 text-[#4353FF] animate-pulse'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}>
                {isComplete ? 'REASSEMBLED' : receivedIndices.size > 0 ? 'STREAMING...' : 'STANDBY'}
              </span>
            </div>

            {currentFileName ? (
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 rounded-2xl bg-[#0E0E10] border border-[#27272A]">
                  <p className="text-slate-500 text-[10px] uppercase font-bold">Detected Payload</p>
                  <p className="font-bold text-slate-100 text-sm truncate mt-0.5" title={currentFileName}>
                    {currentFileName}
                  </p>
                  <p className="text-slate-400 text-[11px] mt-0.5 truncate">{currentFileType}</p>
                </div>

                <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#0E0E10] border border-[#27272A]">
                  <ProgressRing
                    progress={progress}
                    size={72}
                    strokeWidth={6}
                    color="#06B6D4"
                    isDark={true}
                  />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-200">
                      {receivedIndices.size} of {totalExpected} Packets
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatBytes(currentFileSize)} total payload
                    </p>
                    {metrics.etaSeconds !== null && metrics.etaSeconds > 0 && (
                      <p className="text-[10px] text-amber-400 font-bold">
                        ETA: {metrics.etaSeconds.toFixed(1)}s remaining
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-slate-500 font-mono text-xs space-y-2">
                <Radio className="w-8 h-8 text-slate-600 mx-auto animate-pulse" />
                <p>Point camera at any active QR stream to start automatic capture</p>
              </div>
            )}

            {/* Quick Completion Button if Ready */}
            {completedTransfer && (
              <button
                onClick={() => setShowPreviewModal(true)}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" /> View & Download Reassembled File
              </button>
            )}
          </div>

          {/* Telemetry Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3.5 rounded-2xl bg-[#141418] border border-[#27272A]">
              <span className="text-slate-400 text-[10px] uppercase flex items-center gap-1">
                <Zap className="w-3 h-3 text-cyan-400" /> Optical Rate
              </span>
              <p className="text-base font-extrabold text-cyan-400 mt-1">
                {metrics.fpsDetected} FPS
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#141418] border border-[#27272A]">
              <span className="text-slate-400 text-[10px] uppercase flex items-center gap-1">
                <Radio className="w-3 h-3 text-[#4353FF]" /> Bandwidth
              </span>
              <p className="text-base font-extrabold text-white mt-1">
                {metrics.speedKBps.toFixed(1)} KB/s
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#141418] border border-[#27272A]">
              <span className="text-slate-400 text-[10px] uppercase flex items-center gap-1">
                <Clock className="w-3 h-3 text-amber-400" /> Elapsed Time
              </span>
              <p className="text-base font-extrabold text-slate-200 mt-1">
                {formatDuration(metrics.elapsedSeconds)}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#141418] border border-[#27272A]">
              <span className="text-slate-400 text-[10px] uppercase flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" /> Duplicates
              </span>
              <p className="text-base font-extrabold text-slate-400 mt-1">
                {metrics.duplicateCount} frames
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Completion Modal */}
      <FilePreviewModal
        transfer={completedTransfer}
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
      />
    </div>
  );
};
