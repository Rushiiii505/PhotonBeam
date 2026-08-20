<div align="center">

# ⚡ PhotonBeam
### **Optical Air-Gapped Data & Video Streaming Protocol**

<p align="center">
  <em>Stream arbitrary files across physical air-gaps via high-frequency animated QR bursts and reassemble them via webcam in real-time. Zero network footprint. Zero radio emissions.</em>
</p>

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-photonbeam.vercel.app-4353FF?style=for-the-badge&logo=vercel&logoColor=white)](https://photonbeam.vercel.app)
[![GitHub stars](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Rushiiii505/PhotonBeam)
[![License](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](LICENSE)
[![Air-Gap](https://img.shields.io/badge/Air--Gap-100%25_Isolated-06B6D4?style=for-the-badge)](#-security--air-gap-defense-model)

---

### 🌐 **Live Web Application**: [https://photonbeam.vercel.app](https://photonbeam.vercel.app)

---

</div>

<br/>

## 📑 Table of Contents
- [✨ Key Highlights](#-key-highlights)
- [🌌 Visual Design Language (Gintera System)](#-visual-design-language-gintera-system)
- [🔬 How It Works (Optical Pipeline)](#-how-it-works-optical-pipeline)
- [🛠️ Technical Specifications & Engines](#️-technical-specifications--engines)
  - [1. Optical Sender Studio (`SenderEngine.tsx`)](#1-optical-sender-studio-senderenginettsx)
  - [2. Webcam Optical Receiver Cockpit (`ReceiverEngine.tsx`)](#2-webcam-optical-receiver-cockpit-receiverenginettsx)
  - [3. Dynamic Packet Reassembly Matrix](#3-dynamic-packet-reassembly-matrix)
  - [4. Split Studio Testbench (`SplitStudio.tsx`)](#4-split-studio-testbench-splitstudiotsx)
- [📊 Transmission Throughput & Benchmark Matrix](#-transmission-throughput--benchmark-matrix)
- [🛡️ Security & Air-Gap Defense Model](#️-security--air-gap-defense-model)
- [📦 Quick Start & Local Setup](#-quick-start--local-setup)
- [🏗️ Project Architecture](#️-project-architecture)
- [📄 License & Credits](#-license--credits)

---

## ✨ Key Highlights

- **📦 Any File Format**: Stream videos (`.mp4`, `.webm`), images (`.png`, `.svg`, `.jpg`), audio (`.wav`, `.mp3`), archives (`.zip`), and documents (`.pdf`, `.md`, `.json`).
- **🗜️ Pako Deflate Pre-Compression**: Dynamically compresses payloads before QR modulation, effectively boosting transfer density by **40% to 75%**.
- **⚡ 30 FPS Visual Burst Streamer**: High-speed canvas engine with jitter-free delta-time loops delivering up to **~45 KB/s** visual bandwidth.
- **📷 Real-Time Video Frame Scanner**: Multi-frame scanning loop powered by `jsQR` with interactive targeting reticles and animated laser sweep overlay.
- **🧩 Dynamic 10x10 Reassembly Matrix**: Real-time visual tile grid indicating pending, missing, active, and captured chunks.
- **🔒 CRC32-IEEE Checksum Engine**: Ensures zero data corruption upon byte reconstruction.
- **🎉 In-Browser Preview Player**: Built-in HTML5 Video Player, Image Lightbox, Audio Synthesizer Player, and Code Inspector with celebratory confetti.
- **🧪 Single-Device Loopback Testbench**: Built-in simulator allows evaluating the entire streaming and reassembly pipeline on a single screen without requiring webcam hardware.

---

## 🌌 Visual Design Language (Gintera System)

PhotonBeam applies the modern **Gintera** editorial design system:

| Element | Description |
| :--- | :--- |
| **Typography** | Crisp high-contrast headings in `Plus Jakarta Sans` and telemetry in `JetBrains Mono`. |
| **Color Palette** | Electric Royal Blue (`#4353FF`), Neon Cyan (`#06B6D4`), Deep Dark Cockpit (`#0E0E10`), and Studio Light (`#F9FAFC`). |
| **Dual Theming** | Clean light hero and transmitter studio transitioning seamlessly into a dark cockpit scanner deck and working process section. |
| **Micro-Interactions** | Spotlight cards with mouse-following radial glow physics, tilted sticker badges (`Optical Stream!`, `Workflow!`), and infinite marquee ribbons. |

---

## 🔬 How It Works (Optical Pipeline)

```mermaid
flowchart LR
    A[Raw Binary File\nVideo/Doc/ZIP] --> B[Pako Deflate\nCompression]
    B --> C[Binary Slicer\n500B - 1500B Chunks]
    C --> D[JSON Packet Wrapper\n+ CRC32 Checksum]
    D --> E[HTML5 Canvas\n10 - 30 FPS QR Stream]
    E == Photonic Wave Packets\nAcross Free Air ==> F[Webcam Optical Sensor\njsQR Frame Ingest]
    F --> G[10x10 Packet Matrix\nIntegrity Validation]
    G --> H[Binary Concatenation\n& Inflate Decompression]
    H --> I[In-Browser Player\n& File Download]
```

1. **Binary Slicing & Deflation**: The transmitter compresses the raw byte array and slices it into discrete payload chunks, wrapping each with a structured packet header containing the transfer ID, chunk index, total chunks, and CRC32 checksum.
2. **Optical Broadcast**: Rapid sequence of high-density QR codes generated at 10–30 FPS on any display screen.
3. **Webcam Optical Capture**: The receiver webcam reads frames in real-time, ingests non-duplicate packets, and tracks missing chunks in the visual matrix.
4. **Binary Reconstruction**: Once all frames are captured, the binary stream is verified against the cyclic redundancy checksum, reconstructed into a `Blob`, and presented for download or instant playback.

---

## 🛠️ Technical Specifications & Engines

### 1. Optical Sender Studio (`SenderEngine.tsx`)
- **Configurable Frame Rate**: Real-time FPS slider (5 to 30 FPS).
- **Adaptive Chunk Density**: 400B to 1500B bytes per QR frame.
- **Error Correction Levels**: Low (`L` 7%), Medium (`M` 15%), Quartile (`Q` 25%), High (`H` 30%).
- **Interactive Scrubber**: Timeline scrubber with play/pause, step forward/backward, and continuous loop toggle.
- **Instant Test Payloads**:
  - 🎬 *Radar Beam Animation Video* (`.webm`)
  - 🎨 *Photon Badge Vector Emblem* (`.svg`)
  - 🛡️ *Classified Air-Gap Directive* (`.md`)
  - 🎵 *8-Bit Chiptune Melody* (`.wav`)
  - ⚡ *Satellite Sensor Telemetry* (`.json`)

### 2. Webcam Optical Receiver Cockpit (`ReceiverEngine.tsx`)
- **Sensor Pipeline**: Multi-camera device switcher, autofocus, and exposure optimization.
- **Cyberpunk HUD**: Glowing laser sweep animation line (`animate-laser`) with active corner targeting reticles.
- **Live Telemetry**: Real-time FPS recognition, receiving bitrate (KB/s), duplicate packet counters, elapsed duration, and ETA calculator.
- **Sound Synthesizer**: Web Audio API generated optical scanner blips and completion chimes (with toggleable mute).

### 3. Dynamic Packet Reassembly Matrix
- **10x10 Adaptive Grid**: Renders an interactive matrix of all packet blocks.
- **Visual States**:
  - ⬛ *Pending / Missing* (Subtle dark glass tile)
  - ⚡ *Currently Scanning* (Pulsing blue focus ring)
  - 🟢 *Captured & Verified* (Glowing emerald / electric royal blue gradient)
- **Hover Inspection**: Tooltip showing packet index, verification state, and payload status.

### 4. Split Studio Testbench (`SplitStudio.tsx`)
- Side-by-side Transmitter + Receiver live test arena for simultaneous development, demonstration, and single-screen testing.

---

## 📊 Transmission Throughput & Benchmark Matrix

$$\text{Visual Bandwidth} = \text{Chunk Size (Bytes)} \times \text{FPS}$$

| Stream Rate | Chunk Size | Visual Bandwidth | 50 KB Document | 500 KB Image | 2 MB Video |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **10 FPS** | 600 Bytes | **6.0 KB/s** | ~8.3 sec | ~1.3 min | ~5.5 min |
| **15 FPS** | 900 Bytes | **13.5 KB/s** | ~3.7 sec | ~37 sec | ~2.5 min |
| **24 FPS** | 1,200 Bytes | **28.8 KB/s** | ~1.7 sec | ~17 sec | ~1.1 min |
| **30 FPS** | 1,500 Bytes | **45.0 KB/s** | ~1.1 sec | ~11 sec | ~45 sec |

*Note: With Deflate pre-compression enabled, effective transfer speed for structured documents, source code, and vectors increases by **2x to 3x**.*

---

## 🛡️ Security & Air-Gap Defense Model

PhotonBeam provides physical layer isolation against standard cyber exfiltration and interception vectors:

| Threat Vector | Standard Wireless (Wi-Fi / BT / NFC) | PhotonBeam Optical Air-Gap |
| :--- | :---: | :---: |
| **Radio-Frequency Eavesdropping** | ⚠️ Vulnerable | 🛡️ **Immune (0% RF footprint)** |
| **Wi-Fi Deauth & Evil Twin Attacks** | ⚠️ Vulnerable | 🛡️ **Immune (No network stack)** |
| **Bluetooth Exploits (BlueBorne)** | ⚠️ Vulnerable | 🛡️ **Immune (Bluetooth offline)** |
| **BadUSB / Hardware Injection** | ⚠️ Vulnerable | 🛡️ **Immune (Zero cables)** |
| **Cloud Relay & MITM Sniffing** | ⚠️ Vulnerable | 🛡️ **Immune (No servers / P2P Light)** |

---

## 📦 Quick Start & Local Setup

### Prerequisites
- Node.js 18+ or 20+
- npm / pnpm / yarn
- Modern web browser with Webcam access (Chrome, Edge, Safari, Firefox)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Rushiiii505/PhotonBeam.git

# 2. Change into directory
cd PhotonBeam

# 3. Install dependencies
npm install

# 4. Start local development server
npm run dev
```

Visit `http://localhost:5173` in your browser.

### Production Build

```bash
# Typecheck and create production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## 🏗️ Project Architecture

```
PhotonBeam/
├── public/
│   ├── favicon.svg                  # Brand SVG favicon
│   └── icons.svg
├── src/
│   ├── types/
│   │   └── transfer.ts              # StreamPacket, Metadata, and Metrics interfaces
│   ├── utils/
│   │   ├── crc32.ts                 # IEEE 802.3 32-bit CRC checksum engine
│   │   ├── compression.ts           # Pako Deflate/Inflate binary compression
│   │   ├── chunker.ts               # File slicing, base64 encoding & reassembly
│   │   ├── audio.ts                 # Web Audio API optical sound synthesizer
│   │   └── presets.ts               # Built-in instant test payloads (video, audio, etc.)
│   ├── components/
│   │   ├── Navbar.tsx               # Header, layoutId mode switcher & air-gap status
│   │   ├── HeroSection.tsx          # Gintera Light Hero with quick-drop zone
│   │   ├── SenderEngine.tsx         # High-FPS QR burst streamer & controls
│   │   ├── ReceiverEngine.tsx       # Webcam optical scanner & reassembly engine
│   │   ├── SplitStudio.tsx          # Side-by-side simultaneous testbench
│   │   ├── HowItWorksSection.tsx    # Gintera dark process section & spotlight cards
│   │   ├── DocumentationSection.tsx # Technical specifications & FAQ
│   │   ├── FilePreviewModal.tsx     # Rich player, confetti, & download trigger
│   │   └── ui/
│   │       ├── SpotlightCard.tsx    # ReactBits radial mouse-follow glow card
│   │       ├── StickerBadge.tsx     # Gintera tilted sticker badge
│   │       ├── MarqueeTicker.tsx    # Infinite ticker ribbon
│   │       ├── ProgressRing.tsx     # SVG animated telemetry ring
│   │       └── PacketMatrix.tsx     # 10x10 dynamic chunk reassembly grid
│   ├── App.tsx                      # Root application layout
│   ├── main.tsx                     # React entrypoint
│   └── index.css                    # Tailwind CSS v4 & custom Gintera theme tokens
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 📄 License & Credits

- **License**: [MIT License](LICENSE)
- **Design System**: Inspired by the [Gintera Design System](https://dribbble.com) & [ReactBits.dev](https://reactbits.dev) UI patterns.
- **Deployed on Vercel**: [https://photonbeam.vercel.app](https://photonbeam.vercel.app)

---

<div align="center">
  <sub>Built with 💙 for secure, air-gapped optical communications.</sub>
</div>
