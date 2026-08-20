export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface StreamPacket {
  /** Transmission ID to ensure packets from multiple files aren't mixed */
  v: number;       // Protocol version (1)
  id: string;      // Transfer ID (short hash)
  n: string;       // File name
  t: string;       // MIME type
  tot: number;     // Total number of chunks
  i: number;       // Current chunk index (0-indexed)
  s: number;       // Total file size in bytes
  c?: boolean;     // Compressed flag (pako deflate)
  crc: number;     // CRC32 checksum of this chunk's raw payload
  d: string;       // Base64 chunk data
}

export interface FileMetadata {
  id: string;
  name: string;
  type: string;
  size: number;
  totalChunks: number;
  chunkSize: number;
  crc32: number;
  compressed: boolean;
  compressedSize?: number;
}

export interface SenderSettings {
  fps: number;
  chunkSize: number; // 400 - 1600 bytes
  ecLevel: ErrorCorrectionLevel;
  loop: boolean;
  compress: boolean;
  highContrast: boolean;
  showPacketHud: boolean;
}

export interface ReceiverMetrics {
  fpsDetected: number;
  speedKBps: number;
  packetsReceivedCount: number;
  totalExpectedPackets: number;
  missingIndices: number[];
  duplicateCount: number;
  corruptedCount: number;
  elapsedSeconds: number;
  etaSeconds: number | null;
  completionPercentage: number;
}

export interface CompletedTransfer {
  id: string;
  name: string;
  type: string;
  size: number;
  totalChunks: number;
  blob: Blob;
  url: string;
  durationSeconds: number;
  averageSpeedKBps: number;
  completedAt: Date;
}

export type AppMode = 'send' | 'receive' | 'split' | 'docs';
