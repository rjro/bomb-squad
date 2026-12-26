import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import { SIMON_COLORS, mapSimonColor } from '../core/rulesData.js';
import { sound } from '../core/audio.js';

const SIMON_VISUALS = {
  red:    { x: 0,     y: 0.44,  base: 0x7c1818, lit: 0xff3030 },
  blue:   { x: -0.44, y: 0,     base: 0x163d7c, lit: 0x2ea0ff },
  yellow: { x: 0.44,  y: 0,     base: 0x7c6414, lit: 0xffe033 },
  green:  { x: 0,     y: -0.44, base: 0x16682c, lit: 0x2ef06a },
};

export class SimonModule extends BaseModule {
  constructor(opts) {
    super('simon', 'Simon Says', opts);

    this.totalStages = this.rng.int(3, 5);
    this.sequence = [];
    for (let i = 0; i < this.totalStages; i++) {
      this.sequence.push(this.rng.pick(SIMON_COLORS));
    }

    this.stage = 1; // 1..totalStages
    this.inputIndex = 0;
    this.hasInteracted = false; // Only play sound after player touches/focuses
    this.currentStrikes = 0;
    this.isFocused = false;

    // Flash cycle state
    this.flashTimer = 0.8;
    this.flashStep = 0;
    this.activeFlashColor = null;
    this.activeFlashRemaining = 0;
    this.userFlashTimers = { red: 0, blue: 0, green: 0, yellow: 0 };

    // Diamond recess base
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 1.12, 0.08),
      SHARED_MATS.bezelDark
    );
    back.rotation.z = Math.PI / 4;
    back.position.set(0, -0.04, 0.03);
    this.group.add(back);

    this.pads = {};
    for (const color of SIMON_COLORS) {
      const cfg = SIMON_VISUALS[color];
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.base,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.3,
        metalness: 0.1,
      });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.14), mat);
      pad.rotation.z = Math.PI / 4;
      pad.position.set(cfg.x, cfg.y - 0.04, 0.1);
      this.group.add(pad);

      this.addInteractable(pad, {
        onTap: () => this._pressColor(color),
      });
      this.pads[color] = { mesh: pad, mat, cfg };
    }
  }

  _setPadLit(color, lit) {
    const p = this.pads[color];
    if (!p) return;
    if (lit) {
      p.mat.color.setHex(p.cfg.lit);
      p.mat.emissive.setHex(p.cfg.lit);
      p.mat.emissiveIntensity = 1.7;
    } else {
      p.mat.color.setHex(p.cfg.base);
      p.mat.emissive.setHex(0x000000);
      p.mat.emissiveIntensity = 0;
    }
  }

  _pressColor(color) {
    if (this.solved) return;
    this.hasInteracted = true;
    this.userFlashTimers[color] = 0.25;
    this._setPadLit(color, true);
    sound.simonTone(color);

    // Pause automatic blinking briefly while player enters sequence
    this.flashTimer = 2.6;
    this.flashStep = 0;
    this.activeFlashColor = null;

    const expectedFlashed = this.sequence[this.inputIndex];
    const expectedPress = mapSimonColor(expectedFlashed, this.edgework.hasVowel, this.currentStrikes);

    if (color === expectedPress) {
      this.inputIndex++;
      if (this.inputIndex >= this.stage) {
        if (this.stage >= this.totalStages) {
          this.markSolved();
        } else {
          this.stage++;
          this.inputIndex = 0;
          this.flashTimer = 1.0;
          this.flashStep = 0;
        }
      }
    } else {
      this.inputIndex = 0;
      this.flashTimer = 1.2;
      this.flashStep = 0;
      this.triggerStrike(`Simon expected ${expectedPress.toUpperCase()}, got ${color.toUpperCase()}`);
    }
  }

  update(dt, ctx) {
    super.update(dt, ctx);
    if (ctx) {
      this.currentStrikes = ctx.strikes;
      this.isFocused = ctx.isFocused;
    }

    // Decay user tap glow
    for (const c of SIMON_COLORS) {
      if (this.userFlashTimers[c] > 0) {
        this.userFlashTimers[c] -= dt;
        if (this.userFlashTimers[c] <= 0 && this.activeFlashColor !== c) {
          this._setPadLit(c, false);
        }
      }
    }

    if (this.solved) return;

    // Sequence playback
    if (this.activeFlashColor) {
      this.activeFlashRemaining -= dt;
      if (this.activeFlashRemaining <= 0) {
        if (this.userFlashTimers[this.activeFlashColor] <= 0) {
          this._setPadLit(this.activeFlashColor, false);
        }
        this.activeFlashColor = null;
      }
      return;
    }

    this.flashTimer -= dt;
    if (this.flashTimer <= 0) {
      const col = this.sequence[this.flashStep];
      this.activeFlashColor = col;
      this.activeFlashRemaining = 0.42;
      this._setPadLit(col, true);
      if (this.isFocused || this.hasInteracted) {
        sound.simonTone(col);
      }

      this.flashStep++;
      if (this.flashStep >= this.stage) {
        this.flashStep = 0;
        this.flashTimer = 1.9; // Pause between sequence loops
      } else {
        this.flashTimer = 0.25; // Gap between flashes
      }
    }
  }
}
