import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import { MORSE_WORDS, MORSE_FREQUENCIES, buildMorseTimeline } from '../core/rulesData.js';
import { makeCanvasTexture, makeTextTexture } from '../core/textures.js';
import { sound } from '../core/audio.js';

export class MorseModule extends BaseModule {
  constructor(opts) {
    super('morse', 'Morse Code', opts);

    this.target = this.rng.pick(MORSE_WORDS);
    this.timeline = buildMorseTimeline(this.target.word);
    this.unitDuration = 0.21; // seconds per Morse unit
    this.eventIndex = 0;
    this.eventElapsed = 0;
    this.freqIndex = 0;
    this.lampOn = false;
    this.isFocused = false;

    // Top lamp housing & amber signal bulb
    const lampBase = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.42, 0.12), SHARED_MATS.bezelDark);
    lampBase.position.set(-0.2, 0.56, 0.05);
    this.group.add(lampBase);

    this.lampMat = new THREE.MeshStandardMaterial({
      color: 0x3b2c12,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    const bulb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.11, 0.48, 8, 16).rotateZ(Math.PI / 2),
      this.lampMat
    );
    bulb.position.set(-0.2, 0.56, 0.14);
    this.group.add(bulb);

    // Frequency LCD window
    const radioBezel = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.52, 0.12), SHARED_MATS.bezelDark);
    radioBezel.position.set(0, -0.02, 0.05);
    this.group.add(radioBezel);

    this.freqCanvas = makeCanvasTexture(420, 140, (ctx, w, h) => this._drawFreq(ctx, w, h));
    const freqPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 0.42),
      new THREE.MeshBasicMaterial({ map: this.freqCanvas.tex })
    );
    freqPlane.position.set(0, -0.02, 0.115);
    this.group.add(freqPlane);

    // Tuning buttons: < , TX , >
    this._makeButton(-0.58, -0.58, 0.44, 0.4, '◀', '#2a333d', '#eef4fa', () => this._stepFreq(-1));
    this._makeButton(0, -0.58, 0.58, 0.4, 'TX', '#b53726', '#ffffff', () => this._transmit());
    this._makeButton(0.58, -0.58, 0.44, 0.4, '▶', '#2a333d', '#eef4fa', () => this._stepFreq(1));
  }

  _makeButton(x, y, w, h, label, bg, color, onTap) {
    const grp = new THREE.Group();
    grp.position.set(x, y, 0.06);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.12),
      new THREE.MeshStandardMaterial({ color: bg, roughness: 0.45, metalness: 0.2 })
    );
    grp.add(body);

    const tex = makeTextTexture(label, {
      width: 192,
      height: 128,
      bg,
      color,
      font: '900 62px "SF Pro Display", sans-serif',
    });
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.88, h * 0.84),
      new THREE.MeshBasicMaterial({ map: tex.tex })
    );
    face.position.z = 0.065;
    grp.add(face);
    this.group.add(grp);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.06, h + 0.08, 0.2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(x, y, 0.1);
    this.group.add(hit);

    this.addInteractable(hit, {
      onTap: () => {
        if (this.solved) return;
        grp.position.z = 0.025;
        setTimeout(() => { grp.position.z = 0.06; }, 100);
        onTap();
      },
    });
  }

  _drawFreq(ctx, w, h) {
    ctx.fillStyle = '#0d140f';
    ctx.fillRect(0, 0, w, h);

    // Tuning scale ticks
    const ratio = this.freqIndex / (MORSE_FREQUENCIES.length - 1);
    ctx.strokeStyle = '#254230';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 30);
    ctx.lineTo(w - 28, 30);
    ctx.stroke();

    const needleX = 28 + ratio * (w - 56);
    ctx.fillStyle = '#ff9d24';
    ctx.fillRect(needleX - 4, 16, 8, 28);

    const freqStr = `${MORSE_FREQUENCIES[this.freqIndex]} MHz`;
    ctx.fillStyle = this.solved ? '#29f076' : '#ffb833';
    ctx.shadowColor = this.solved ? '#29f076' : '#ff9900';
    ctx.shadowBlur = 14;
    ctx.font = 'bold 54px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(freqStr, w / 2, h * 0.68);
    ctx.shadowBlur = 0;
  }

  _stepFreq(delta) {
    sound.click();
    this.freqIndex = (this.freqIndex + delta + MORSE_FREQUENCIES.length) % MORSE_FREQUENCIES.length;
    this.freqCanvas.redraw((ctx, w, h) => this._drawFreq(ctx, w, h));
  }

  _transmit() {
    sound.click();
    const chosen = MORSE_FREQUENCIES[this.freqIndex];
    if (chosen === this.target.freq) {
      this._setLamp(false);
      this.markSolved();
      this.freqCanvas.redraw((ctx, w, h) => this._drawFreq(ctx, w, h));
    } else {
      this.triggerStrike(`Morse wrong freq ${chosen} MHz (word: ${this.target.word})`);
    }
  }

  _setLamp(on) {
    if (this.lampOn === on) return;
    this.lampOn = on;
    if (on) {
      this.lampMat.color.setHex(0xffd24d);
      this.lampMat.emissive.setHex(0xffa014);
      this.lampMat.emissiveIntensity = 2.4;
      if (this.isFocused) {
        const curEv = this.timeline[this.eventIndex];
        sound.morseBeep(curEv.units * this.unitDuration * 0.9);
      }
    } else {
      this.lampMat.color.setHex(0x3b2c12);
      this.lampMat.emissive.setHex(0x000000);
      this.lampMat.emissiveIntensity = 0;
    }
  }

  update(dt, ctx) {
    super.update(dt, ctx);
    if (ctx) this.isFocused = ctx.isFocused;
    if (this.solved) return;

    const ev = this.timeline[this.eventIndex];
    if (this.eventElapsed === 0) {
      this._setLamp(ev.on);
    }
    this.eventElapsed += dt;
    if (this.eventElapsed >= ev.units * this.unitDuration) {
      this.eventElapsed = 0;
      this.eventIndex = (this.eventIndex + 1) % this.timeline.length;
      this._setLamp(this.timeline[this.eventIndex].on);
    }
  }
}
