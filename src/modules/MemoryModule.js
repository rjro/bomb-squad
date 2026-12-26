import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import { solveMemoryStage } from '../core/rulesData.js';
import { makeCanvasTexture } from '../core/textures.js';
import { sound } from '../core/audio.js';

export class MemoryModule extends BaseModule {
  constructor(opts) {
    super('memory', 'Memory', opts);

    this.stage = 1; // 1..5
    this.history = [];
    this.displayNum = 1;
    this.labels = [1, 2, 3, 4];

    // Large top LCD display
    const screenBezel = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.72, 0.12), SHARED_MATS.bezelDark);
    screenBezel.position.set(-0.22, 0.38, 0.05);
    this.group.add(screenBezel);

    this.displayTex = makeCanvasTexture(256, 160, (ctx, w, h) => this._drawDisplay(ctx, w, h));
    const screenFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.04, 0.6),
      new THREE.MeshBasicMaterial({ map: this.displayTex.tex })
    );
    screenFace.position.set(-0.22, 0.38, 0.115);
    this.group.add(screenFace);

    // 5 Stage indicator bars on the right side (bottom = stage 1, top = stage 5)
    const stageHousing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.32, 0.1), SHARED_MATS.bezelDark);
    stageHousing.position.set(0.66, -0.1, 0.04);
    this.group.add(stageHousing);

    this.stageLedMats = [];
    for (let i = 0; i < 5; i++) {
      const mat = SHARED_MATS.ledOff.clone();
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.05), mat);
      bar.position.set(0.66, -0.58 + i * 0.24, 0.09);
      this.group.add(bar);
      this.stageLedMats.push(mat);
    }

    // 4 Numbered buttons across the bottom
    this.buttons = [];
    for (let i = 0; i < 4; i++) {
      const x = -0.7 + i * 0.34;
      const y = -0.44;
      const btnGroup = new THREE.Group();
      btnGroup.position.set(x, y, 0.06);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.29, 0.56, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xc9be9f, roughness: 0.5, metalness: 0.1 })
      );
      btnGroup.add(base);

      const labelTex = makeCanvasTexture(128, 224, (ctx, w, h) => {
        ctx.fillStyle = '#ddd3b8';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#181c21';
        ctx.font = '900 120px "SF Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('1', w / 2, h / 2);
      });
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.25, 0.48),
        new THREE.MeshBasicMaterial({ map: labelTex.tex })
      );
      face.position.z = 0.075;
      btnGroup.add(face);

      this.group.add(btnGroup);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.62, 0.22),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(x, y, 0.1);
      this.group.add(hit);

      this.addInteractable(hit, {
        onTap: () => this._pressButton(i),
      });

      this.buttons.push({ btnGroup, labelTex });
    }

    this._rollStage();
  }

  _drawDisplay(ctx, w, h) {
    ctx.fillStyle = '#07120c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = this.solved ? '#29f076' : '#f2c12e';
    ctx.shadowColor = this.solved ? '#29f076' : '#ffaa00';
    ctx.shadowBlur = 16;
    ctx.font = '900 112px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.solved ? 'OK' : String(this.displayNum), w / 2, h / 2 + 4);
    ctx.shadowBlur = 0;
  }

  _rollStage() {
    this.displayNum = this.rng.int(1, 4);
    this.labels = this.rng.shuffle([1, 2, 3, 4]);
    this.displayTex.redraw((ctx, w, h) => this._drawDisplay(ctx, w, h));

    this.buttons.forEach((b, idx) => {
      const val = this.labels[idx];
      b.labelTex.redraw((ctx, w, h) => {
        ctx.fillStyle = '#ddd3b8';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#181c21';
        ctx.font = '900 120px "SF Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), w / 2, h / 2);
      });
    });

    this.stageLedMats.forEach((mat, idx) => {
      const lit = idx < this.stage - 1 || this.solved;
      mat.color.setHex(lit ? 0x22ee66 : 0x1f252b);
      mat.emissive.setHex(lit ? 0x16d954 : 0x000000);
      mat.emissiveIntensity = lit ? 1.6 : 0;
    });
  }

  _pressButton(posIdx) {
    if (this.solved) return;
    sound.click();

    const btn = this.buttons[posIdx];
    btn.btnGroup.position.z = 0.02;
    setTimeout(() => { btn.btnGroup.position.z = 0.06; }, 110);

    const expectedPos = solveMemoryStage(this.stage, this.displayNum, this.labels, this.history);

    if (posIdx === expectedPos) {
      this.history.push({ position: posIdx, label: this.labels[posIdx] });
      if (this.stage >= 5) {
        this.markSolved();
        this._rollStage();
      } else {
        this.stage++;
        this._rollStage();
      }
    } else {
      this.stage = 1;
      this.history = [];
      this.triggerStrike(`Memory wrong key at stage (expected pos ${expectedPos + 1})`);
      this._rollStage();
    }
  }
}
