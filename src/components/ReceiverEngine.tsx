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
  Scan,
} from 'lucide-react';
import type { StreamPacket, CompletedTransfer, ReceiverMetrics } from '../types/transfer';
import { deserializePacket, reassemblePacketsIntoBlob, formatBytes, formatDuration } from '../utils/chunker';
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
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [lastQrDetected, setLastQrDetected] = useState<boolean>(false);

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

  // Optical Loopback mode (default true in Split View or when directPacketStream is available)
  const [loopbackMode, setLoopbackMode] = useState<boolean>(Boolean(directPacketStream));

  // Refs for zero-restart continuous camera loop
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // State refs so the scanning loop doesn't restart when state updates
  const packetsMapRef = useRef<Map<number, StreamPacket>>(new Map());
  const receivedIndicesRef = useRef<Set<number>>(new Set());
  const currentTransferIdRef = useRef<string | null>(null);
  const totalExpectedRef = useRef<number>(0);
  const isCompletedRef = useRef<boolean>(false);

  const scanStatsRef = useRef({
    framesScanned: 0,
    lastFpsCalculationTime: performance.now(),
    startTime: 0,
    duplicateCount: 0,
  });

  // Ingestion handler using persistent refs
  const handleIngestPacket = useCallback((packet: StreamPacket) => {
    if (!packet || packet.i === undefined || packet.tot === undefined) return;

    // Reset if a new transfer ID is encountered
    if (currentTransferIdRef.current && currentTransferIdRef.current !== packet.id) {
      packetsMapRef.current = new Map();
      receivedIndicesRef.current = new Set();
      isCompletedRef.current = false;
      scanStatsRef.current.startTime = performance.now();
      scanStatsRef.current.duplicateCount = 0;
      setPacketsMap(new Map());
      setReceivedIndices(new Set());
      setCompletedTransfer(null);
    }

    currentTransferIdRef.current = packet.id;
    setCurrentTransferId(packet.id);
    totalExpectedRef.current = packet.tot;
    setTotalExpected(packet.tot);
    setCurrentFileName(packet.n);
    setCurrentFileType(packet.t);
    setCurrentFileSize(packet.s);
    setLastScannedIndex(packet.i);

    if (scanStatsRef.current.startTime === 0) {
      scanStatsRef.current.startTime = performance.now();
    }

    // Check if duplicate
    if (receivedIndicesRef.current.has(packet.i)) {
      scanStatsRef.current.duplicateCount++;
      return;
    }

    // Add packet
    receivedIndicesRef.current.add(packet.i);
    packetsMapRef.current.set(packet.i, packet);

    // Sync state
    setReceivedIndices(new Set(receivedIndicesRef.current));
    setPacketsMap(new Map(packetsMapRef.current));

    // Audio feedback
    const progressRatio = receivedIndicesRef.current.size / packet.tot;
    soundManager.playPacketTick(progressRatio);

    // Check if 100% complete
    if (receivedIndicesRef.current.size === packet.tot && !isCompletedRef.current) {
      isCompletedRef.current = true;
      try {
        const { blob } = reassemblePacketsIntoBlob(
          packetsMapRef.current,
          packet.tot,
          packet.t
        );

        const durationSec = Math.max(0.5, (performance.now() - scanStatsRef.current.startTime) / 1000);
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
          durationSeconds: durationSec,
          averageSpeedKBps: avgSpeed,
          completedAt: new Date(),
        };

        setCompletedTransfer(finished);
        setShowPreviewModal(true);
      } catch (err) {
        console.error('Failed to reassemble packets', err);
      }
    }
  }, []);

  // Sync ref for callback in loop
  const ingestRef = useRef(handleIngestPacket);
  useEffect(() => {
    ingestRef.current = handleIngestPacket;
  }, [handleIngestPacket]);

  // Handle direct packet stream (for Split Studio or Loopback)
  useEffect(() => {
    if ((loopbackMode || directPacketStream) && directPacketStream) {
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
          width: { ideal: 1280, min: 640 },
          height: { ideal: 720, min: 480 },
        },
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = mediaStream;

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play();
      }

      setHasCameraPermission(true);

      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === 'videoinput');
      setCameraDevices(videoInputs);
      if (!selectedDeviceId && videoInputs[0]) {
        setSelectedDeviceId(videoInputs[0].deviceId);
      }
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

  // Mount camera
  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Continuous real-time video scanner loop (never cancels on state updates!)
  useEffect(() => {
    if (hasCameraPermission !== true) return;

    if (!scanCanvasRef.current) {
      scanCanvasRef.current = document.createElement('canvas');
    }
    const canvas = scanCanvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    let isScanning = true;

    const scanFrame = () => {
      if (!isScanning) return;

      const video = videoRef.current;
      const overlayCanvas = overlayCanvasRef.current;
      const overlayCtx = overlayCanvas?.getContext('2d');

      if (video && video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
        const width = video.videoWidth;
        const height = video.videoHeight;

        if (width > 0 && height > 0) {
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }

          if (overlayCanvas && (overlayCanvas.width !== width || overlayCanvas.height !== height)) {
            overlayCanvas.width = width;
            overlayCanvas.height = height;
          }

          // Clear overlay canvas
          if (overlayCtx) {
            overlayCtx.clearRect(0, 0, width, height);
          }

          // Draw video onto scanner canvas
          ctx.drawImage(video, 0, 0, width, height);
          const imageData = ctx.getImageData(0, 0, width, height);

          // Real-time jsQR decode with both inversion attempts
          const qrCode = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'attemptBoth',
          });

          if (qrCode && qrCode.data) {
            setLastQrDetected(true);

            // Draw bounding box on overlay canvas
            if (overlayCtx && qrCode.location) {
              const loc = qrCode.location;
              overlayCtx.strokeStyle = '#06B6D4';
              overlayCtx.lineWidth = 4;
              overlayCtx.beginPath();
              overlayCtx.moveTo(loc.topLeftCorner.x, loc.topLeftCorner.y);
              overlayCtx.lineTo(loc.topRightCorner.x, loc.topRightCorner.y);
              overlayCtx.lineTo(loc.bottomRightCorner.x, loc.bottomRightCorner.y);
              overlayCtx.lineTo(loc.bottomLeftCorner.x, loc.bottomLeftCorner.y);
              overlayCtx.closePath();
              overlayCtx.stroke();

              // Glowing corner nodes
              overlayCtx.fillStyle = '#10B981';
              [loc.topLeftCorner, loc.topRightCorner, loc.bottomRightCorner, loc.bottomLeftCorner].forEach((pt) => {
                overlayCtx.beginPath();
                overlayCtx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
                overlayCtx.fill();
              });
            }

            // Deserialize packet payload
            const parsed = deserializePacket(qrCode.data);
            if (parsed && parsed.d !== undefined) {
              ingestRef.current(parsed);
            }
          } else {
            setLastQrDetected(false);
          }

          scanStatsRef.current.framesScanned++;
        }
      }

      // Telemetry update every 1 second
      const now = performance.now();
      if (now - scanStatsRef.current.lastFpsCalculationTime >= 1000) {
        const elapsed = (now - scanStatsRef.current.lastFpsCalculationTime) / 1000;
        const currentFps = Math.round(scanStatsRef.current.framesScanned / elapsed);
        scanStatsRef.current.framesScanned = 0;
        scanStatsRef.current.lastFpsCalculationTime = now;

        const totalReceived = receivedIndicesRef.current.size;
        const totalExp = totalExpectedRef.current;
        const pct = totalExp > 0 ? (totalReceived / totalExp) * 100 : 0;
        const missing: number[] = [];
        for (let i = 0; i < totalExp; i++) {
          if (!receivedIndicesRef.current.has(i)) missing.push(i);
        }

        const elapsedTotal = scanStatsRef.current.startTime > 0 ? (now - scanStatsRef.current.startTime) / 1000 : 0;
        const currentSpeed = elapsedTotal > 0 ? ((totalReceived * 350) / 1024) / elapsedTotal : 0;
        const eta = currentSpeed > 0 && missing.length > 0 ? (missing.length * 350) / 1024 / currentSpeed : null;

        setMetrics({
          fpsDetected: currentFps,
          speedKBps: currentSpeed,
          packetsReceivedCount: totalReceived,
          totalExpectedPackets: totalExp,
          missingIndices: missing,
          duplicateCount: scanStatsRef.current.duplicateCount,
          corruptedCount: 0,
          elapsedSeconds: elapsedTotal,
          etaSeconds: eta,
          completionPercentage: pct,
        });
      }

      animationFrameRef.current = requestAnimationFrame(scanFrame);
    };

    animationFrameRef.current = requestAnimationFrame(scanFrame);

    return () => {
      isScanning = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [hasCameraPermission]);

  // Reset receiver buffer
  const handleReset = () => {
    packetsMapRef.current = new Map();
    receivedIndicesRef.current = new Set();
    currentTransferIdRef.current = null;
    totalExpectedRef.current = 0;
    isCompletedRef.current = false;
    scanStatsRef.current.startTime = 0;
    scanStatsRef.current.duplicateCount = 0;

    setPacketsMap(new Map());
    setReceivedIndices(new Set());
    setCurrentTransferId(null);
    setTotalExpected(0);
    setCurrentFileName('');
    setLastScannedIndex(null);
    setCompletedTransfer(null);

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
      {/* Cockpit Header */}
      {!isCompact && (
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#27272A]">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Webcam Optical Receiver Cockpit
              </h2>
              <StickerBadge variant="cyan" tilt="left">
                RX Active
              </StickerBadge>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Continuous optical frame scanner reconstructs streams into complete files.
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

                {/* Detected QR Overlay Canvas */}
                <canvas
                  ref={overlayCanvasRef}
                  className="absolute inset-0 w-full h-full pointer-events-none z-10"
                />

                {/* Animated Laser Scanning Line */}
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-laser pointer-events-none z-20" />

                {/* Targeting HUD Reticle */}
                <div className="absolute inset-8 sm:inset-12 border border-cyan-500/30 rounded-2xl pointer-events-none flex flex-col justify-between p-3 z-20">
                  <div className="flex justify-between">
                    <div className="w-6 h-6 border-t-2 border-l-2 border-cyan-400" />
                    <div className="w-6 h-6 border-t-2 border-r-2 border-cyan-400" />
                  </div>

                  <div className="self-center flex items-center justify-center">
                    <div className={`w-12 h-12 rounded-full border border-dashed ${lastQrDetected ? 'border-emerald-400 scale-125' : 'border-cyan-400/50 animate-spin'} transition-all duration-150`} />
                  </div>

                  <div className="flex justify-between">
                    <div className="w-6 h-6 border-b-2 border-l-2 border-cyan-400" />
                    <div className="w-6 h-6 border-b-2 border-r-2 border-cyan-400" />
                  </div>
                </div>

                {/* Live Scanner Telemetry Badge */}
                <div className="absolute top-3 left-3 bg-black/75 backdrop-blur-md px-3 py-1 rounded-full border border-white/15 text-[11px] font-mono text-white flex items-center gap-2 z-30">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  <span>SCANNER: {metrics.fpsDetected} FPS</span>
                </div>

                {/* QR Lock Status Indicator */}
                {lastQrDetected && (
                  <div className="absolute top-3 right-3 bg-emerald-950/80 backdrop-blur-md px-3 py-1 rounded-full border border-emerald-500/50 text-[11px] font-mono text-emerald-300 font-bold flex items-center gap-1.5 z-30 animate-pulse">
                    <Scan className="w-3.5 h-3.5" />
                    <span>OPTICAL LOCK ON</span>
                  </div>
                )}

                {lastScannedIndex !== null && (
                  <div className="absolute bottom-3 left-3 bg-black/75 backdrop-blur-md px-3 py-1 rounded-full border border-emerald-500/40 text-[11px] font-mono text-emerald-400 flex items-center gap-1.5 z-30">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>CAPTURED FRAME #{lastScannedIndex + 1}</span>
                  </div>
                )}
              </div>
            ) : hasCameraPermission === false ? (
              <div className="p-8 text-center space-y-3">
                <CameraOff className="w-12 h-12 text-rose-500 mx-auto" />
                <h4 className="font-bold text-white text-base">Camera Access Blocked / Unavailable</h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Grant camera permissions in your browser or enable <strong className="text-cyan-400">Loopback Mode</strong> to test optical transfer directly!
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
                  <Camera className="w-3.5 h-3.5 text-cyan-400" /> Switch Camera:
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
                <Zap className="w-3 h-3 text-cyan-400" /> Scanner Speed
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
