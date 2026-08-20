# ⚡ PhotonBeam (QRChunk)
> **Optical Data Transfer & Air-Gapped Video/File Streaming Web App**

[![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Network](https://img.shields.io/badge/Network_Footprint-0%25-brightgreen.svg)](#)
[![Air-Gapped](https://img.shields.io/badge/Air--Gap-Active-cyan.svg)](#)

---

## 🌟 Overview

**PhotonBeam** is an optical air-gap data transmission system that transfers arbitrary files (videos, high-res images, encrypted archives, audio, documents) between devices using rapid streams of animated QR code visual bursts and reassembles them in real-time via webcam optical sensors.

Designed with the **Gintera** visual design language:
- High-contrast typography (**Plus Jakarta Sans** & **Inter**)
- Electric royal blue (`#4353FF`) & cyan matrix accents
- Dual light studio & dark cockpit themes
- Mouse-following spotlight cards, tilted sticker badges, and infinite marquee tickers.

---

## 🚀 Key Features

### 1. 📤 Optical Sender Engine (`SenderEngine.tsx`)
- **Binary Slicing**: Slices files into configurable chunk sizes (500B – 1500B).
- **Deflate Compression**: Pako-powered compression for ~2x–3x higher data density per QR frame.
- **High-Throughput Rendering**: Fast HTML5 Canvas QR rendering at **5 to 30 FPS**.
- **Interactive Controls**: Real-time FPS slider, scrubber timeline, QR density controller, error correction levels (L, M, Q, H), and payload schema inspector.
- **Instant Test Presets**: 1-click sample files (WebM Radar Video, Neon Vector Art, Secret Directive, 8-bit Chiptune Audio, Satellite Telemetry JSON).

### 2. 📥 Webcam Optical Receiver Cockpit (`ReceiverEngine.tsx`)
- **Real-Time Video Scanner**: Powered by `jsQR` with animated laser sweep line and viewfinder reticles.
- **Dynamic 10x10 Packet Reassembly Matrix**: Visual glowing tiles tracking pending, active, and captured chunk indices.
- **CRC32 Integrity Verification**: Zero packet corruption guarantee with IEEE 802.3 CRC32 verification.
- **Instant File Downloader & In-Browser Player**: HTML5 Video Player, Image Lightbox, Audio Synthesizer player, Document Inspector, and confetti celebration!
- **Optical Loopback Mode**: Test transmitter and receiver simultaneously on a single screen without a webcam.

### 3. 🧪 Split Studio Testbench (`SplitStudio.tsx`)
- Side-by-side Transmitter + Receiver test arena for single-device evaluation and debugging.

### 4. 📖 Air-Gap Technical Documentation (`DocumentationSection.tsx`)
- Comprehensive mathematical models for visual bandwidth, QR matrix capacities, Reed-Solomon error correction trade-offs, and hardware camera tuning guide.

---

## 🛠️ Tech Stack

- **Framework**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4, Gintera Design System
- **Animations**: Framer Motion
- **Optical Engines**: `qrcode`, `jsqr`, `pako` (Deflate/Inflate)
- **Audio & FX**: Web Audio API Synthesizer, `canvas-confetti`
- **Icons**: `lucide-react`

---

## ⚡ Quick Start

```bash
# Clone the repository
git clone https://github.com/Rushiiii505/PhotonBeam.git

# Navigate to project directory
cd PhotonBeam

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🛡️ Security & Air-Gap Defense

PhotonBeam is immune to:
- ❌ Wi-Fi deauthentication and evil-twin attacks
- ❌ Bluetooth spoofing & BlueBorne vectors
- ❌ BadUSB and hardware port injection attacks
- ❌ Cloud-relay interception and packet sniffers

All bits travel strictly as photons across free air.

---

## 📄 License

MIT License © 2026 PhotonBeam Team.
