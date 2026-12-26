import * as THREE from 'three';
import { KEYPAD_GLYPHS } from './rulesData.js';

export function makeTextTexture(text, opts = {}) {
  const {
    width = 256,
    height = 128,
    bg = '#11161c',
    color = '#e8eef5',
    font = 'bold 54px "JetBrains Mono", "SF Mono", monospace',
    border = null,
    borderWidth = 4,
    subtext = null,
    subColor = '#93a4b8',
  } = opts;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = borderWidth;
    ctx.strokeRect(borderWidth / 2, borderWidth / 2, width - borderWidth, height - borderWidth);
  }

  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, subtext ? height * 0.42 : height / 2);

  if (subtext) {
    ctx.fillStyle = subColor;
    ctx.font = `bold ${Math.floor(height * 0.2)}px monospace`;
    ctx.fillText(subtext, width / 2, height * 0.78);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, canvas, ctx };
}

export function makeCanvasTexture(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return {
    tex,
    canvas,
    ctx,
    redraw(fn) {
      fn(ctx, width, height);
      tex.needsUpdate = true;
    },
  };
}

/**
 * Renders one of our 27 KEYPAD_GLYPHS SVG definitions onto a crisp CanvasTexture.
 */
export function makeGlyphTexture(glyphId, opts = {}) {
  const { bg = '#e7e2d3', fg = '#161b22', size = 256 } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Subtle tactile cream keycap face
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const glyph = KEYPAD_GLYPHS[glyphId];
  if (glyph) {
    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" style="color:${fg}">${glyph.svg}</svg>`;
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, size - 16, size - 16);
      const pad = Math.floor(size * 0.14);
      ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
      tex.needsUpdate = true;
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
  }
  return tex;
}

export function makeStripedWireTexture(hexA, hexB) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const stripeH = 24;
  for (let y = 0; y < 256; y += stripeH) {
    ctx.fillStyle = (Math.floor(y / stripeH) % 2 === 0) ? hexA : hexB;
    ctx.fillRect(0, y, 64, stripeH);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeSerialStickerTexture(serial) {
  return makeCanvasTexture(512, 192, (ctx, w, h) => {
    // Yellow/cream hazard industrial label
    ctx.fillStyle = '#e7dec2';
    ctx.fillRect(0, 0, w, h);

    // Top hazard bar
    ctx.fillStyle = '#c83428';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SERIAL # // UNIT ID', w / 2, 24);

    // Barcode decor
    ctx.fillStyle = '#1b1f24';
    let x = 24;
    for (let i = 0; i < 42; i++) {
      const bw = (i * 7 + serial.charCodeAt(i % serial.length)) % 3 === 0 ? 5 : 2;
      ctx.fillRect(x, 56, bw, 32);
      x += bw + 4;
    }

    // Bold serial number
    ctx.fillStyle = '#111519';
    ctx.font = '900 72px "SF Mono", "Menlo", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(serial, w / 2, 140);

    ctx.strokeStyle = '#1b1f24';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  }).tex;
}
