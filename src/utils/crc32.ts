// IEEE 802.3 CRC32 Implementation
const CRC_TABLE = new Uint32Array(256);

for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
  }
  CRC_TABLE[i] = c;
}

/**
 * Calculates 32-bit CRC checksum for a Uint8Array
 */
export function crc32(buf: Uint8Array): number {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

/**
 * Calculates 32-bit CRC checksum for a string
 */
export function crc32String(str: string): number {
  const encoder = new TextEncoder();
  return crc32(encoder.encode(str));
}

/**
 * Hex representation of CRC32
 */
export function crc32Hex(crc: number): string {
  return (crc >>> 0).toString(16).toUpperCase().padStart(8, '0');
}
