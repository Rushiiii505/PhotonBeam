import { deflate, inflate } from 'pako';

/**
 * Compresses a Uint8Array using Deflate
 */
export function compressData(data: Uint8Array): Uint8Array {
  try {
    return deflate(data, { level: 6 });
  } catch (err) {
    console.warn('Compression failed, falling back to raw data', err);
    return data;
  }
}

/**
 * Decompresses a Deflated Uint8Array
 */
export function decompressData(data: Uint8Array): Uint8Array {
  try {
    return inflate(data);
  } catch (err) {
    console.error('Decompression error', err);
    throw new Error('Failed to decompress chunk data');
  }
}
