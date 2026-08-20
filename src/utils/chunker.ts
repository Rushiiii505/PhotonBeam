import type { StreamPacket, FileMetadata, SenderSettings } from '../types/transfer';
import { crc32 } from './crc32';
import { compressData, decompressData } from './compression';

/**
 * Converts Uint8Array to base64 string safely
 */
export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  const chunkSize = 0x8000; // 32KB chunks for memory safety
  for (let i = 0; i < len; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, len));
    binary += String.fromCharCode.apply(null, sub as unknown as number[]);
  }
  return btoa(binary);
}

/**
 * Converts base64 string to Uint8Array safely
 */
export function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Generates a short 6-character random transmission ID
 */
export function generateTransferId(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

/**
 * Slices a File/Blob into a list of StreamPackets
 */
export async function sliceFileIntoPackets(
  file: File | Blob,
  fileName: string,
  settings: SenderSettings
): Promise<{ packets: StreamPacket[]; metadata: FileMetadata }> {
  const buffer = await file.arrayBuffer();
  const rawBytes = new Uint8Array(buffer as ArrayBuffer);
  const fileCrc = crc32(rawBytes);
  const transferId = generateTransferId();

  // Compress entire payload if enabled
  let payloadBytes: Uint8Array = rawBytes;
  let isCompressed = false;
  if (settings.compress) {
    const compressed = compressData(rawBytes);
    // Only use compressed if it actually saved space
    if (compressed.length < rawBytes.length) {
      payloadBytes = compressed;
      isCompressed = true;
    }
  }

  const chunkSize = settings.chunkSize;
  const totalChunks = Math.ceil(payloadBytes.length / chunkSize) || 1;
  const packets: StreamPacket[] = [];

  for (let i = 0; i < totalChunks; i++) {
    const start = i * chunkSize;
    const end = Math.min(start + chunkSize, payloadBytes.length);
    const chunkBytes = payloadBytes.subarray(start, end);
    const chunkCrc = crc32(chunkBytes);
    const base64Data = uint8ArrayToBase64(chunkBytes);

    packets.push({
      v: 1,
      id: transferId,
      n: fileName,
      t: file.type || 'application/octet-stream',
      tot: totalChunks,
      i: i,
      s: file.size,
      c: isCompressed ? true : undefined,
      crc: chunkCrc,
      d: base64Data,
    });
  }

  const metadata: FileMetadata = {
    id: transferId,
    name: fileName,
    type: file.type || 'application/octet-stream',
    size: file.size,
    totalChunks,
    chunkSize,
    crc32: fileCrc,
    compressed: isCompressed,
    compressedSize: isCompressed ? payloadBytes.length : undefined,
  };

  return { packets, metadata };
}

/**
 * Reassembles received packets map into a reconstructed Blob
 */
export function reassemblePacketsIntoBlob(
  packetsMap: Map<number, StreamPacket>,
  totalChunks: number,
  mimeType: string,
  expectedCrc?: number
): { blob: Blob; verified: boolean; calculatedCrc: number } {
  // Collect chunks in sequential order
  const rawChunks: Uint8Array[] = [];
  let isCompressed = false;

  for (let i = 0; i < totalChunks; i++) {
    const packet = packetsMap.get(i);
    if (!packet) {
      throw new Error(`Missing packet frame #${i}`);
    }
    const chunkBytes = base64ToUint8Array(packet.d);
    
    // Verify individual chunk CRC
    const chunkCrc = crc32(chunkBytes);
    if (packet.crc !== undefined && chunkCrc !== packet.crc) {
      console.warn(`CRC mismatch in packet #${i}: expected ${packet.crc}, got ${chunkCrc}`);
    }

    if (packet.c) {
      isCompressed = true;
    }
    rawChunks.push(chunkBytes);
  }

  // Concatenate chunks
  const totalLength = rawChunks.reduce((acc, chunk) => acc + chunk.length, 0);
  const concatenated = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of rawChunks) {
    concatenated.set(chunk, offset);
    offset += chunk.length;
  }

  // Decompress if it was compressed
  let finalBytes: Uint8Array = concatenated;
  if (isCompressed) {
    finalBytes = decompressData(concatenated);
  }

  const calculatedCrc = crc32(finalBytes);
  const verified = expectedCrc ? calculatedCrc === expectedCrc : true;

  const blob = new Blob([finalBytes as unknown as BlobPart], { type: mimeType || 'application/octet-stream' });
  return { blob, verified, calculatedCrc };
}

/**
 * Format bytes into human readable format (e.g. 1.2 MB)
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Format duration in seconds to mm:ss or seconds
 */
export function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}
