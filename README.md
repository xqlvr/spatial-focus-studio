# Spatial Focus Studio

> **Interactive 2D Spatial Acoustic Soundstage & Deep Work Chronometer** — Zero-build, offline-ready browser studio built with procedural Web Audio synthesis, a floating glass workspace, and validated Light/Dark focus telemetry.
>
> **Studio Audio Spasial 2D & Kronometer Fokus Kerja Mendalam** — Aplikasi web mandiri tanpa proses build (*file:// ready*) dengan sintesis suara Web Audio prosedural, kanvas spasial interaktif, analitik fokus tervalidasi, serta ekspor CSV/JSON/PDF.

[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![HTML5](https://img.shields.io/badge/HTML5-Semantic-e34f26.svg)](index.html)
[![CSS3](https://img.shields.io/badge/CSS3-Design_Tokens-1572b6.svg)](styles.css)
[![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla_ES5%2B-f7df1e.svg)](app.js)
[![Offline Ready](https://img.shields.io/badge/Runtime-Offline_%26_file%3A%2F%2F_Ready-059669.svg)](#how-to-use--cara-pakai)
[![Responsive](https://img.shields.io/badge/Responsive-360px%2B_WCAG_AA-257de0.svg)](#preview--architecture)

---

## Preview & Architecture

Spatial Focus Studio uses a **Floating Workspace / Spatial Interface** architecture instead of a generic dashboard grid:

- **2D Polar Soundstage Canvas**: Drag sound nodes (*Soft Rain*, *Deep Brown*, *Alpine Wind*, *Warm Vinyl*, *40Hz Focus*, *Harmonic Pad*, *Hearth Ember*) around the listener origin (`0°`) to control stereo azimuth panning, distance attenuation, and air-absorption low-pass filtering in real time.
- **Zero-Asset Procedural Audio**: Every ambient texture and UI sound effect (`click`, `toggle`, `complete`, `warn`) is synthesized live via `AudioContext`—no external `.mp3`/`.wav` files that can 404.
- **Dual-Theme Architectural Palette**: Explicit Light (warm alabaster `#f1f4f2`) and Dark (deep slate `#0c1012`) token sets with `prefers-color-scheme` support, frosted translucent capsules, and `tabular-nums` telemetry readouts.
- **Interactive Telemetry Drawer**: Slide-over drawer with a custom SVG stacked bar chart (7D / 14D / 30D), 90m dashed reference target, interactive hover/focus tooltips, an accessible Table twin view, and print-ready PDF styles.

---

## Features / Fitur Utama

### English
- **2D Spatial Audio Engine**: Real-time `StereoPannerNode`, distance gain curve, and `BiquadFilterNode` air-absorption modeling across 7 procedural soundscapes.
- **4 Spatial Presets**: One-click stage layouts (*Deep Code*, *Rainy Library*, *Alpine Dawn*, *Night Study*) plus keyboard arrow-key positioning (`Arrow` keys + `Shift` fine nudge + `M` mute).
- **Focus Chronometer**: Configurable Focus / Short Break / Long Break timer with live browser-tab countdown and session logging.
- **Telemetry & Visualization**: Daily focus minutes stacked by category (*Deep Work*, *Creative*, *Study*, *Admin*) with CVD-safe validated Light/Dark series colors and accessible Table view.
- **Full Persistence & Export**: Automatic `localStorage` saving, **Export CSV** (with UTF-8 BOM for Excel/Sheets), **Print / Export PDF**, and **JSON Backup / Import**, plus **Load Demo** and custom non-blocking confirmation **Reset**.

### Bahasa Indonesia
- **Mesin Audio Spasial 2D**: Pemodelan posisi stereo (`StereoPannerNode`), redaman jarak, dan filter serapan udara (*low-pass*) secara real-time untuk 7 generator suara ambient prosedural.
- **4 Preset Spasial Instan**: Tata letak panggung suara siap pakai (*Deep Code*, *Rainy Library*, *Alpine Dawn*, *Night Study*) serta navigasi keyboard (`Arrow` untuk geser node, `M` untuk mute).
- **Kronometer Fokus**: Pengatur waktu Focus / Short / Long Break yang terhubung langsung dengan pencatatan sesi dan kategori kerja.
- **Analitik & Visualisasi**: Grafik batang bertumpuk SVG (7H / 14H / 30H) dengan palet aman buta warna di Light/Dark mode, tooltip interaktif, dan tampilan Tabel aksesibel.
- **Persistensi & Ekspor Lengkap**: Penyimpanan otomatis `localStorage`, **Export CSV** (dengan BOM UTF-8), **Cetak / PDF**, serta **Backup / Import JSON**, dilengkapi tombol **Load Demo** dan **Reset** aman tanpa dialog `alert()`/`confirm()` bawaan.

---

## How to Use / Cara Pakai

1. **Direct Browser (`file://`)**:
   - Clone or download this repository, then double-click `index.html` in any modern browser.
   - Click **Audio Off** in the top-right HUD to initialize the Web Audio synthesizer.
   - Drag sound nodes across the 2D radar stage (or select nodes from the bottom dock) and start your focus timer.
2. **Local Static Server (Optional)**:
   ```bash
   npx serve .
   # or
   python -m http.server 8080
   ```

---

## Tech Stack

- **Markup**: Semantic HTML5 (`index.html`)
- **Styling**: Custom CSS Semantic Tokens, Light/Dark `@media` + `data-theme`, Print PDF `@media print` (`styles.css`)
- **Logic & Audio**: Vanilla JavaScript (`app.js`, classic `defer` script), Web Audio API, HTML5 Canvas 2D, SVG Dataviz
- **Icons & Typography**: Lucide Icons UMD (`0.475.0`), Google Fonts (`Space Grotesk`, `Plus Jakarta Sans`, `JetBrains Mono`)

---

## Project Structure

```text
spatial-focus-studio/
├── index.html      # Semantic HUD, 2D canvas stage, floating panels & analytics drawer
├── styles.css      # Dual-theme CSS tokens, glass capsules, responsive & print styles
├── app.js          # Web Audio synthesizer, 2D stage interaction, chronometer, chart & CSV/JSON export
├── README.md       # Bilingual documentation (EN & ID)
└── .gitignore      # Standard ignore rules
```
