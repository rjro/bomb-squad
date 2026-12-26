import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import { KEYPAD_COLUMNS, solveKeypad } from '../core/rulesData.js';
import { makeGlyphTexture } from '../core/textures.js';
import { sound } from '../core/audio.js';

export class KeypadModule extends BaseModule {
  constructor(opts) {
    super('keypad', 'Keypad Symbols', opts);

    // Pick a column and 4 unique symbols whose ordering is unambiguous across all columns
    let picked = null;
    for (let attempt = 0; attempt < 60; attempt++) {
      const col = this.rng.pick(KEYPAD_COLUMNS);
      const candidate = this.rng.shuffle(col).slice(0, 4);
      const matchingCols = KEYPAD_COLUMNS.filter((c) => candidate.every((s) => c.includes(s)));
      if (matchingCols.length === 1) {
        picked = candidate;
        break;
      }
    }
    if (!picked) {
      picked = KEYPAD_COLUMNS[0].slice(0, 4);
    }

    this.symbols = this.rng.shuffle(picked);
    this.order = solveKeypad(this.symbols);
    this.pressedSet = new Set();
    this.nextStep = 0;

    // 2x2 tactile keycaps
    const positions = [
      [-0.44, 0.24],
      [0.34, 0.24],
      [-0.44, -0.48],
      [0.34, -0.48],
    ];

    this.keys = [];
    this.symbols.forEach((symId, idx) => {
      const [x, y] = positions[idx];
      const keyGroup = new THREE.Group();
      keyGroup.position.set(x, y, 0.06);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.62, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xc8c2b2, roughness: 0.55, metalness: 0.08 })
      );
      keyGroup.add(base);

      const glyphTex = makeGlyphTexture(symId);
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.56, 0.52),
        new THREE.MeshBasicMaterial({ map: glyphTex })
      );
      face.position.z = 0.075;
      keyGroup.add(face);

      // Small LED bar at top of key
      const ledMat = SHARED_MATS.ledOff.clone();
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.03), ledMat);
      led.position.set(0, 0.23, 0.08);
      keyGroup.add(led);

      this.group.add(keyGroup);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.64, 0.2),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(x, y, 0.1);
      this.group.add(hit);

      this.addInteractable(hit, {
        onTap: () => this._pressKey(idx),
      });

      this.keys.push({ symId, keyGroup, ledMat, flashTimer: 0 });
    });
  }

  _pressKey(idx) {
    if (this.solved) return;
    const key = this.keys[idx];
    if (this.pressedSet.has(key.symId)) return;

    sound.click();
    key.keyGroup.position.z = 0.02;
    setTimeout(() => {
      if (!this.pressedSet.has(key.symId)) {
        key.keyGroup.position.z = 0.06;
      }
    }, 110);

    if (key.symId === this.order[this.nextStep]) {
      this.pressedSet.add(key.symId);
      this.nextStep++;
      key.keyGroup.position.z = 0.035;
      key.ledMat.color.setHex(0x22ee66);
      key.ledMat.emissive.setHex(0x16d954);
      key.ledMat.emissiveIntensity = 1.8;

      if (this.nextStep >= this.order.length) {
        this.markSolved();
      }
    } else {
      key.ledMat.color.setHex(0xff2b2b);
      key.ledMat.emissive.setHex(0xff1414);
      key.ledMat.emissiveIntensity = 2.0;
      key.flashTimer = 0.5;
      this.triggerStrike('Wrong keypad symbol order');
    }
  }

  update(dt, ctx) {
    super.update(dt, ctx);
    for (const k of this.keys) {
      if (k.flashTimer > 0) {
        k.flashTimer -= dt;
        if (k.flashTimer <= 0 && !this.pressedSet.has(k.symId)) {
          k.ledMat.color.setHex(0x1f252b);
          k.ledMat.emissive.setHex(0x000000);
          k.ledMat.emissiveIntensity = 0;
        }
      }
    }
  }
}
