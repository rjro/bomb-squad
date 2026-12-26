import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import { makeCanvasTexture } from '../core/textures.js';

export class TimerModule extends BaseModule {
  constructor(opts) {
    super('timer', 'Countdown Timer', { ...opts, plateMat: SHARED_MATS.bezelDark });
    // Hide standard status LED on timer module
    this.statusLed.visible = false;
    this.statusHousing.visible = false;

    this.maxStrikes = opts.maxStrikes || 3;
    this.strikes = 0;
    this.timeStr = '05:00';
    this.lastRendered = '';
    this.urgentFlash = 0;

    // Strike display bezel (top)
    const strikeBg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.1), SHARED_MATS.screenBg);
    strikeBg.position.set(0, 0.56, 0.04);
    this.group.add(strikeBg);

    this.strikeCanvas = makeCanvasTexture(384, 112, (ctx, w, h) => this._drawStrikes(ctx, w, h));
    const strikeFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 0.34),
      new THREE.MeshBasicMaterial({ map: this.strikeCanvas.tex })
    );
    strikeFace.position.set(0, 0.56, 0.095);
    this.group.add(strikeFace);

    // Main digital clock housing
    const clockBezel = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.88, 0.16), SHARED_MATS.bezelDark);
    clockBezel.position.set(0, -0.14, 0.06);
    this.group.add(clockBezel);

    this.clockCanvas = makeCanvasTexture(512, 240, (ctx, w, h) => this._drawClock(ctx, w, h));
    const clockFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.58, 0.74),
      new THREE.MeshBasicMaterial({ map: this.clockCanvas.tex })
    );
    clockFace.position.set(0, -0.14, 0.145);
    this.group.add(clockFace);

    // Decorative hazard label underneath
    const labelCanvas = makeCanvasTexture(384, 64, (ctx, w, h) => {
      ctx.fillStyle = '#14191f';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#d99b26';
      ctx.font = 'bold 26px "SF Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BOMB SQUAD // MK-IV', w / 2, h / 2);
    });
    const labelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.24),
      new THREE.MeshBasicMaterial({ map: labelCanvas.tex })
    );
    labelMesh.position.set(0, -0.74, 0.02);
    this.group.add(labelMesh);
  }

  _drawStrikes(ctx, w, h) {
    ctx.fillStyle = '#090d11';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2b333d';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    const slots = Math.max(1, this.maxStrikes - 1);
    const step = w / (slots + 1);
    for (let i = 0; i < slots; i++) {
      const cx = step * (i + 1);
      const cy = h / 2;
      const active = i < this.strikes;
      ctx.strokeStyle = active ? '#ff2c2c' : '#2a1a1a';
      ctx.lineWidth = active ? 11 : 7;
      ctx.lineCap = 'round';
      if (active) {
        ctx.shadowColor = '#ff1c1c';
        ctx.shadowBlur = 18;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy - 24);
      ctx.lineTo(cx + 24, cy + 24);
      ctx.moveTo(cx + 24, cy - 24);
      ctx.lineTo(cx - 24, cy + 24);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }

  _drawClock(ctx, w, h) {
    ctx.fillStyle = '#090607';
    ctx.fillRect(0, 0, w, h);

    // Subtle unlit ghost digits
    ctx.fillStyle = 'rgba(130, 20, 20, 0.16)';
    ctx.font = 'bold 148px "SF Mono", "Menlo", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('88:88', w / 2, h / 2 + 6);

    // Active glowing digits
    const glowColor = this.solved ? '#29f076' : '#ff2e2e';
    ctx.fillStyle = glowColor;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 22;
    ctx.fillText(this.timeStr, w / 2, h / 2 + 6);
    ctx.shadowBlur = 0;
  }

  setState(timeStr, strikes, isDefused = false) {
    this.solved = isDefused;
    const strikesChanged = strikes !== this.strikes;
    const key = `${timeStr}|${isDefused}`;
    if (strikesChanged) {
      this.strikes = strikes;
      this.strikeCanvas.redraw((ctx, w, h) => this._drawStrikes(ctx, w, h));
    }
    if (key !== this.lastRendered) {
      this.lastRendered = key;
      this.timeStr = timeStr;
      this.clockCanvas.redraw((ctx, w, h) => this._drawClock(ctx, w, h));
    }
  }
}
