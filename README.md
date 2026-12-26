# BOMB SQUAD

A mobile-friendly, touch-first 3D cooperative bomb defusal game built with **Three.js** — inspired by *Keep Talking and Nobody Explodes*.

One player (the **Defuser**) handles the 3D bomb on their phone, tablet, or laptop. One or more **Experts** read the companion **Defusal Manual** (`manual.html`) on another device (scannable via the built-in QR code on the start screen) and talk the Defuser through all 10 modules before time runs out.

## 10 Included Modules

1. **Wires** — 3 to 6 colored 3D insulated wires with terminal snip animations.
2. **The Button** — Press-and-hold dome button with a glowing side strip and timer-digit release rules.
3. **Keypad Symbols** — 2×2 tactile keycaps with 27 custom SVG glyphs across 6 manual columns.
4. **Simon Says** — 4 glowing diamond pads with musical tones and strike/vowel translation tables.
5. **Memory** — 5-stage numbered keypad referencing previous positions and labels.
6. **Morse Code** — Blinking amber signal lamp transmitting 16 words in real Morse code + MHz radio tuner.
7. **Complicated Wires** — Striped/solid vertical wires with top LEDs and bottom stars.
8. **Password** — 5 rotating LCD letter tumblers matching 1 unique word out of 35.
9. **Wire Sequences** — 4 sequential shutter panels tracking cumulative Red/Blue/Black wire counts.
10. **Maze** — 6×6 LED dot-matrix with 9 invisible-walled mazes and landmark circles.

Plus full 3D bomb **Edgework** on the casing sides: **Serial Number**, **AA & D Batteries**, **Lit/Unlit Indicators**, and **Port Plates** — all inspectable via smooth 1-finger 3D rotation or 1-tap quick-view buttons.

## Quick Start (LAN Play)

```bash
npm install
npm run dev
```

Open on your LAN:
- **Bomb Game:** `http://<your-lan-ip>:5173/`
- **Expert Manual (English):** `http://<your-lan-ip>:5173/manual.html`
- **Expert Manual (Español):** `http://<your-lan-ip>:5173/manual-es.html`

## Verify Rules & Build

```bash
npm test
npm run build
```
