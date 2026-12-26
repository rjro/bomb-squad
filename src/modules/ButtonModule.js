import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import {
  BUTTON_COLORS,
  BUTTON_LABELS,
  STRIP_COLORS,
  BUTTON_COLOR_HEX,
  STRIP_COLOR_HEX,
  solveButton,
} from '../core/rulesData.js';
import { makeTextTexture } from '../core/textures.js';
import { sound } from '../core/audio.js';

export class ButtonModule extends BaseModule {
  constructor(opts) {
    super('button', 'The Button', opts);

    this.color = this.rng.pick(BUTTON_COLORS);
    this.label = this.rng.pick(BUTTON_LABELS);
    this.stripColor = this.rng.pick(STRIP_COLORS);
    this.solution = solveButton(this.color, this.label, this.stripColor, this.edgework);

    this.isPressed = false;
    this.holdTime = 0;
    this.stripLit = false;
    this.lastTimeStr = '05:00';

    // Circular collar base
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.68, 0.14, 32).rotateX(Math.PI / 2),
      SHARED_MATS.bezelDark
    );
    collar.position.set(-0.18, -0.06, 0.06);
    this.group.add(collar);

    // Big glossy dome button
    this.buttonGroup = new THREE.Group();
    this.buttonGroup.position.set(-0.18, -0.06, 0.14);

    const btnMat = new THREE.MeshStandardMaterial({
      color: BUTTON_COLOR_HEX[this.color],
      roughness: 0.28,
      metalness: 0.1,
    });
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.57, 0.18, 32).rotateX(Math.PI / 2),
      btnMat
    );
    this.buttonGroup.add(body);

    const isLight = this.color === 'white' || this.color === 'yellow';
    const textTex = makeTextTexture(this.label, {
      width: 256,
      height: 128,
      bg: '#' + BUTTON_COLOR_HEX[this.color].toString(16).padStart(6, '0'),
      color: isLight ? '#15191f' : '#ffffff',
      font: '900 44px "SF Pro Display", "Segoe UI", sans-serif',
    });
    const cap = new THREE.Mesh(
      new THREE.CircleGeometry(0.49, 32),
      new THREE.MeshBasicMaterial({ map: textTex.tex })
    );
    cap.position.z = 0.095;
    this.buttonGroup.add(cap);
    this.group.add(this.buttonGroup);

    // Glowing indicator strip on the right
    const stripHousing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.18, 0.12), SHARED_MATS.bezelDark);
    stripHousing.position.set(0.68, -0.14, 0.05);
    this.group.add(stripHousing);

    this.stripMat = new THREE.MeshStandardMaterial({
      color: 0x1a2026,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    const stripLight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.02, 0.05), this.stripMat);
    stripLight.position.set(0.68, -0.14, 0.11);
    this.group.add(stripLight);

    // Interactive hitbox covering the whole button
    const hitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.34, 24).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.set(-0.18, -0.06, 0.16);
    this.group.add(hitbox);

    this.addInteractable(hitbox, {
      onDown: () => this._pressDown(),
      onUp: () => this._releaseUp(),
    });
  }

  _pressDown() {
    if (this.solved) return;
    this.isPressed = true;
    this.holdTime = 0;
    this.stripLit = false;
    this.buttonGroup.position.z = 0.07;
    sound.buttonDown();
  }

  _releaseUp() {
    if (!this.isPressed || this.solved) return;
    this.isPressed = false;
    this.buttonGroup.position.z = 0.14;
    this._setStripGlow(false);
    sound.buttonUp();

    const held = this.holdTime >= 0.45;

    if (this.solution.action === 'tap') {
      if (!held) {
        this.markSolved();
      } else {
        this.triggerStrike('Should have tapped immediately, not held');
      }
    } else {
      // Expected HOLD and release on digit
      if (!held) {
        this.triggerStrike('Should have held the button until the strip lit');
      } else if (this.lastTimeStr.includes(this.solution.releaseDigit)) {
        this.markSolved();
      } else {
        this.triggerStrike(`Released at ${this.lastTimeStr}; needed digit ${this.solution.releaseDigit}`);
      }
    }
  }

  _setStripGlow(on) {
    if (on) {
      const hex = STRIP_COLOR_HEX[this.stripColor];
      this.stripMat.color.setHex(hex);
      this.stripMat.emissive.setHex(hex);
      this.stripMat.emissiveIntensity = 1.9;
    } else {
      this.stripMat.color.setHex(0x1a2026);
      this.stripMat.emissive.setHex(0x000000);
      this.stripMat.emissiveIntensity = 0;
    }
  }

  update(dt, ctx) {
    super.update(dt, ctx);
    if (ctx?.timeFormatted) {
      this.lastTimeStr = ctx.timeFormatted;
    }
    if (this.isPressed && !this.solved) {
      this.holdTime += dt;
      if (this.holdTime >= 0.45 && !this.stripLit) {
        this.stripLit = true;
        this._setStripGlow(true);
        sound.click();
      }
    }
  }
}
