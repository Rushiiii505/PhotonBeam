export interface PresetItem {
  id: string;
  name: string;
  category: 'video' | 'image' | 'audio' | 'document' | 'data';
  description: string;
  type: string;
  sizeEstimate: string;
  icon: string;
  getBlob: () => Promise<{ blob: Blob; filename: string }>;
}

/**
 * Creates a synthetic WAV audio file in browser memory
 */
function createSyntheticWav(frequency = 440, durationSeconds = 2): Blob {
  const sampleRate = 22050;
  const numSamples = durationSeconds * sampleRate;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  // RIFF identifier
  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // SubChunk1Size
  view.setUint16(20, 1, true); // AudioFormat (PCM)
  view.setUint16(22, 1, true); // NumChannels (Mono)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Generate 8-bit melody sequence (Arpeggio: C4, E4, G4, B4, C5)
  const notes = [261.63, 329.63, 392.00, 493.88, 523.25, 659.25, 783.99];
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.floor(t * 4) % notes.length;
    const freq = notes[noteIdx] || frequency;
    // Square / triangle wave hybrid with decay envelope
    const phase = (i * freq * 2 * Math.PI) / sampleRate;
    const env = 1 - ((t * 4) % 1) * 0.7;
    const sample = Math.sin(phase) > 0 ? 0.3 * env : -0.3 * env;
    view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Creates an animated mini video using HTML5 Canvas & MediaRecorder
 */
async function createSyntheticVideo(): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 240;
  const ctx = canvas.getContext('2d');

  if (!ctx || !('MediaRecorder' in window)) {
    // Fallback: return SVG file if video encoding not supported
    return new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="100%" height="100%" fill="#4353FF"/><text x="50%" y="50%" fill="white" font-size="20" text-anchor="middle">Air-Gap Optical Video</text></svg>'], { type: 'image/svg+xml' });
  }

  const stream = canvas.captureStream(20);
  let mediaRecorder: MediaRecorder;
  try {
    mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' });
  } catch {
    mediaRecorder = new MediaRecorder(stream);
  }

  const chunks: Blob[] = [];
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve) => {
    mediaRecorder.onstop = () => {
      resolve(new Blob(chunks, { type: mediaRecorder.mimeType || 'video/webm' }));
    };

    mediaRecorder.start();

    // Render 30 frames (1.5 seconds animation)
    let frame = 0;
    const totalFrames = 30;

    const render = () => {
      if (frame >= totalFrames) {
        mediaRecorder.stop();
        return;
      }

      // Draw futuristic animated graphic
      ctx.fillStyle = '#0E0E10';
      ctx.fillRect(0, 0, 320, 240);

      // Radar rings
      ctx.strokeStyle = '#4353FF';
      ctx.lineWidth = 2;
      const radius = (frame * 5) % 90;
      ctx.beginPath();
      ctx.arc(160, 120, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Glowing center core
      ctx.fillStyle = '#06B6D4';
      ctx.beginPath();
      ctx.arc(160, 120, 14, 0, Math.PI * 2);
      ctx.fill();

      // Optical beam sweep line
      const angle = (frame / totalFrames) * Math.PI * 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(160, 120);
      ctx.lineTo(160 + Math.cos(angle) * 100, 120 + Math.sin(angle) * 100);
      ctx.stroke();

      // HUD Text
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(`AIR-GAP BEAM F#${frame.toString().padStart(2, '0')}`, 20, 30);
      ctx.fillStyle = '#10B981';
      ctx.fillText('STATUS: OPTICAL LOCK 100%', 20, 220);

      frame++;
      setTimeout(render, 40);
    };

    render();
  });
}

/**
 * Creates a high quality vector SVG image
 */
function createSyntheticVectorArt(): Blob {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#4353FF;stop-opacity:1" />
      <stop offset="50%" style="stop-color:#7C3AED;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#06B6D4;stop-opacity:1" />
    </linearGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="8" result="coloredBlur"/>
      <feMerge>
        <feMergeNode in="coloredBlur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <rect width="500" height="500" rx="32" fill="#0E0E10"/>
  <circle cx="250" cy="250" r="180" stroke="url(#grad1)" stroke-width="4" fill="none" opacity="0.4" stroke-dasharray="8 8"/>
  <circle cx="250" cy="250" r="120" stroke="url(#grad1)" stroke-width="6" fill="none" filter="url(#glow)"/>
  
  <!-- Optical QR Matrix Core -->
  <rect x="210" y="210" width="80" height="80" rx="12" fill="url(#grad1)"/>
  <rect x="225" y="225" width="50" height="50" rx="6" fill="#0E0E10"/>
  <rect x="235" y="235" width="30" height="30" rx="3" fill="#38BDF8"/>
  
  <!-- Gintera Typographic Elements -->
  <text x="250" y="100" fill="#FFFFFF" font-family="'Plus Jakarta Sans', sans-serif" font-size="22" font-weight="800" text-anchor="middle" letter-spacing="2">PHOTON BEAM</text>
  <text x="250" y="125" fill="#94A3B8" font-family="'JetBrains Mono', monospace" font-size="12" text-anchor="middle">OPTICAL AIR-GAP PROTOCOL V1.0</text>
  
  <!-- Corner Tech Reticles -->
  <path d="M 40 70 L 40 40 L 70 40" stroke="#4353FF" stroke-width="3" fill="none"/>
  <path d="M 460 70 L 460 40 L 430 40" stroke="#4353FF" stroke-width="3" fill="none"/>
  <path d="M 40 430 L 40 460 L 70 460" stroke="#4353FF" stroke-width="3" fill="none"/>
  <path d="M 460 430 L 460 460 L 430 460" stroke="#4353FF" stroke-width="3" fill="none"/>
  
  <text x="250" y="420" fill="#10B981" font-family="'JetBrains Mono', monospace" font-size="13" font-weight="600" text-anchor="middle">✦ ZERO PACKET LOSS VERIFIED ✦</text>
</svg>`;

  return new Blob([svg], { type: 'image/svg+xml' });
}

/**
 * Creates a top secret mission document
 */
function createSecretDocument(): Blob {
  const content = `# CLASSIFIED AIR-GAP DIRECTIVE: OPERATION PHOTON
**Authorization Level:** ULTRA-CLEARANCE (LEVEL 5)
**Timestamp:** 2026-08-20T20:25:00Z
**Cryptographic Checksum:** CRC32-VERIFIED

---

### 1. MISSION PARAMETERS
This document was transmitted across a physical air-gap using continuous optical light streams at 24 FPS.
Zero RF emissions, zero Bluetooth signals, zero network packets were exchanged over the physical medium.

### 2. PROTOCOL SPECIFICATIONS
- **Modulation:** QR Code High-Density Matrix (Version 10–25)
- **Error Correction:** Reed-Solomon QR Error Correction Level M (15%)
- **Data Integrity:** Cyclic Redundancy Check (CRC32-IEEE)
- **Throughput:** ~22.4 KB/s visual bandwidth

### 3. DEPLOYMENT INSTRUCTIONS
All field agents receiving this transmission must verify the matrix hash before execution.
*Destroy or archive securely upon reception.*

---
*Generated by PhotonBeam Air-Gap Engine.*
`;
  return new Blob([content], { type: 'text/markdown' });
}

/**
 * Creates satellite telemetry JSON
 */
function createTelemetryJson(): Blob {
  const telemetry = {
    system: "PhotonBeam Optical Node Alpha",
    version: "2.4.0",
    transmissionMode: "Air-Gapped Optical Stream",
    coordinates: {
      latitude: 37.7749,
      longitude: -122.4194,
      altitudeMeters: 450.2
    },
    sensors: [
      { id: "OPT-01", name: "Photodiode Array", status: "ONLINE", tempC: 24.5 },
      { id: "OPT-02", name: "Camera Matrix Scanner", status: "ACTIVE", fps: 28.4 },
      { id: "OPT-03", name: "Laser Targeting Alignment", status: "LOCKED", accuracy: "99.98%" }
    ],
    airGapIntegrity: {
      wifiDisabled: true,
      bluetoothDisabled: true,
      cellularDisabled: true,
      physicalIsolation: "CONFIRMED"
    },
    payloadPackets: Array.from({ length: 12 }, (_, i) => ({
      chunkIndex: i,
      checksumValid: true,
      signalToNoiseRatioDb: 34.2 + (i % 3)
    }))
  };

  return new Blob([JSON.stringify(telemetry, null, 2)], { type: 'application/json' });
}

export const PRESET_FILES: PresetItem[] = [
  {
    id: 'secret-doc',
    name: 'AirGap_Directive_Secret.md',
    category: 'document',
    description: 'Classified markdown document with protocol instructions',
    type: 'text/markdown',
    sizeEstimate: '~1.2 KB (1-2 QR frames)',
    icon: 'ShieldCheck',
    getBlob: async () => ({ blob: createSecretDocument(), filename: 'AirGap_Directive_Secret.md' }),
  },
  {
    id: 'vector-art',
    name: 'Photon_Badge_Art.svg',
    category: 'image',
    description: 'High-res glowing neon emblem vector graphic',
    type: 'image/svg+xml',
    sizeEstimate: '~2.1 KB (2-3 QR frames)',
    icon: 'Image',
    getBlob: async () => ({ blob: createSyntheticVectorArt(), filename: 'Photon_Badge_Art.svg' }),
  },
  {
    id: 'telemetry-data',
    name: 'Satellite_Telemetry.json',
    category: 'data',
    description: 'Full sensor telemetry payload with nested air-gap metrics',
    type: 'application/json',
    sizeEstimate: '~1.5 KB (2 QR frames)',
    icon: 'Zap',
    getBlob: async () => ({ blob: createTelemetryJson(), filename: 'Satellite_Telemetry.json' }),
  },
  {
    id: 'chiptune-audio',
    name: 'Optical_Chiptune.wav',
    category: 'audio',
    description: 'Synthesized 8-bit WAV arpeggio chiptune melody',
    type: 'audio/wav',
    sizeEstimate: '~44 KB (25-35 QR frames)',
    icon: 'Radio',
    getBlob: async () => ({ blob: createSyntheticWav(440, 1.2), filename: 'Optical_Chiptune.wav' }),
  },
  {
    id: 'mini-video',
    name: 'Radar_Beam_Loop.webm',
    category: 'video',
    description: 'Live synthesized radar animation video (WebM)',
    type: 'video/webm',
    sizeEstimate: '~28 KB (20-30 QR frames)',
    icon: 'Film',
    getBlob: async () => {
      const blob = await createSyntheticVideo();
      return { blob, filename: 'Radar_Beam_Loop.webm' };
    },
  },
];
