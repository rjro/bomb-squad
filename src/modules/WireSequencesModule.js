import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import { shouldCutSequenceWire } from '../core/rulesData.js';
import { makeCanvasTexture, makeTextTexture } from '../core/textures.js';
import { sound } from '../core/audio.js';

const SEQ_COLORS = ['red', 'blue', 'black'];
const SEQ_COLOR_HEX = { red: 0xd62828, blue: 0x1d6fe8, black: 0x21252b };
const LETTERS = ['A', 'B', 'C'];

export class WireSequencesModule extends BaseModule {
  constructor(opts) {
    super('wire_sequences', 'Wire Sequences', opts);

    // Build 4 panels, 1-3 wires per panel, tracking cumulative color counts (max 9 per color)
    const colorCounts = { red: 0, blue: 0, black: 0 };
    this.panels = [];
    for (let p = 0; p < 4; p++) {
      const wireCount = this.rng.int(2, 3);
      const leftSlots = this.rng.shuffle([0, 1, 2]).slice(0, wireCount).sort((a, b) => a - b);
      const panelWires = [];
      for (const leftIdx of leftSlots) {
        const availableColors = SEQ_COLORS.filter((c) => colorCounts[c] < 9);
        const color = this.rng.pick(availableColors);
        const occIndex = colorCounts[color]++;
        const targetIdx = this.rng.int(0, 2);
        const targetLetter = LETTERS[targetIdx];
        panelWires.push({
          leftIdx,
          targetIdx,
          targetLetter,
          color,
          occIndex,
          shouldCut: shouldCutSequenceWire(color, occIndex, targetLetter),
          cut: false,
        });
      }
      this.panels.push(panelWires);
    }

    this.currentPanel = 0;
    this.highestUnlockedPanel = 0;

    // Central bay frame
    const bay = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.38, 0.06), SHARED_MATS.screenBg);
    bay.position.set(-0.18, -0.04, 0.02);
    this.group.add(bay);

    // Left (1,2,3) and Right (A,B,C) label strips
    const leftY = [0.42, -0.04, -0.5];
    const rightY = [0.42, -0.04, -0.5];
    this.leftY = leftY;
    this.rightY = rightY;

    for (let i = 0; i < 3; i++) {
      const lTex = makeTextTexture(String(i + 1), {
        width: 96, height: 96, bg: '#222831', color: '#e6edf5', font: '900 58px monospace',
      }).tex;
      const lMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: lTex }));
      lMesh.position.set(-0.68, leftY[i], 0.065);
      this.group.add(lMesh);

      const rTex = makeTextTexture(LETTERS[i], {
        width: 96, height: 96, bg: '#222831', color: '#f2c12e', font: '900 58px monospace',
      }).tex;
      const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: rTex }));
      rMesh.position.set(0.32, rightY[i], 0.065);
      this.group.add(rMesh);
    }

    // Panel indicator + UP/DOWN buttons on right side
    this.panelLabelTex = makeCanvasTexture(140, 120, (ctx, w, h) => this._drawPanelBadge(ctx, w, h));
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.28),
      new THREE.MeshBasicMaterial({ map: this.panelLabelTex.tex })
    );
    badge.position.set(0.68, 0.16, 0.05);
    this.group.add(badge);

    // 4 stage LEDs
    this.stageMats = [];
    for (let i = 0; i < 4; i++) {
      const mat = SHARED_MATS.ledOff.clone();
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), mat);
      led.position.set(0.55 + i * 0.085, 0.36, 0.05);
      this.group.add(led);
      this.stageMats.push(mat);
    }

    this._makeNavBtn(0.68, -0.16, '▲', () => this._changePanel(-1));
    this._makeNavBtn(0.68, -0.52, '▼', () => this._changePanel(1));

    // Container for active panel wires + hitboxes
    this.wireContainer = new THREE.Group();
    this.group.add(this.wireContainer);
    this.dynamicHitboxes = [];

    this._renderPanel();
  }

  _drawPanelBadge(ctx, w, h) {
    ctx.fillStyle = '#0c1218';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334152';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#92a5b8';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PANEL', w / 2, 32);
    ctx.fillStyle = this.solved ? '#29f076' : '#f2c12e';
    ctx.font = '900 56px monospace';
    ctx.fillText(this.solved ? 'OK' : `${this.currentPanel + 1}/4`, w / 2, 86);
  }

  _makeNavBtn(x, y, symbol, onTap) {
    const grp = new THREE.Group();
    grp.position.set(x, y, 0.06);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.28, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x333c47, roughness: 0.45, metalness: 0.25 })
    );
    grp.add(body);
    const tex = makeTextTexture(symbol, {
      width: 96, height: 96, bg: '#333c47', color: '#eef4fa', font: 'bold 54px sans-serif',
    }).tex;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.22), new THREE.MeshBasicMaterial({ map: tex }));
    face.position.z = 0.055;
    grp.add(face);
    this.group.add(grp);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.34, 0.2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(x, y, 0.1);
    this.group.add(hit);
    this.addInteractable(hit, {
      onTap: () => {
        if (this.solved) return;
        grp.position.z = 0.025;
        setTimeout(() => { grp.position.z = 0.06; }, 90);
        onTap();
      },
    });
  }

  _clearWireContainer() {
    // Remove previous wire hitboxes from interactables
    this.interactables = this.interactables.filter((m) => !this.dynamicHitboxes.includes(m));
    this.dynamicHitboxes = [];
    while (this.wireContainer.children.length > 0) {
      this.wireContainer.remove(this.wireContainer.children[0]);
    }
  }

  _renderPanel() {
    this._clearWireContainer();
    this.panelLabelTex.redraw((ctx, w, h) => this._drawPanelBadge(ctx, w, h));

    this.stageMats.forEach((mat, idx) => {
      const done = idx < this.highestUnlockedPanel || this.solved;
      const active = idx === this.currentPanel && !this.solved;
      mat.color.setHex(done ? 0x22ee66 : active ? 0xffb824 : 0x1f252b);
      mat.emissive.setHex(done ? 0x16d954 : active ? 0xff9d00 : 0x000000);
      mat.emissiveIntensity = done || active ? 1.6 : 0;
    });

    const wires = this.panels[this.currentPanel];
    wires.forEach((w, idx) => {
      const y1 = this.leftY[w.leftIdx];
      const y2 = this.rightY[w.targetIdx];
      const zLift = 0.14 + idx * 0.045;
      const mat = new THREE.MeshStandardMaterial({
        color: SEQ_COLOR_HEX[w.color],
        roughness: 0.4,
        metalness: 0.1,
      });

      if (!w.cut) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.56, y1, 0.08),
          new THREE.Vector3(-0.28, y1 * 0.65 + y2 * 0.35, zLift),
          new THREE.Vector3(0.02, y1 * 0.35 + y2 * 0.65, zLift),
          new THREE.Vector3(0.2, y2, 0.08),
        ]);
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.038, 10, false), mat);
        this.wireContainer.add(mesh);

        // Oriented hitbox along wire segment
        const dx = 0.76;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        const hit = new THREE.Mesh(
          new THREE.BoxGeometry(len * 0.9, 0.18, 0.16),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hit.position.set(-0.18, (y1 + y2) / 2, zLift);
        hit.rotation.z = Math.atan2(dy, dx);
        this.wireContainer.add(hit);
        this.dynamicHitboxes.push(hit);
        this.addInteractable(hit, {
          onTap: () => this._cutWire(w),
        });
      } else {
        // Cut ends
        const c1 = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.56, y1, 0.08),
          new THREE.Vector3(-0.32, y1 * 0.7 + y2 * 0.3, zLift + 0.04),
        ]);
        const c2 = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.2, y2, 0.08),
          new THREE.Vector3(-0.02, y1 * 0.3 + y2 * 0.7, zLift + 0.04),
        ]);
        this.wireContainer.add(
          new THREE.Mesh(new THREE.TubeGeometry(c1, 8, 0.038, 8, false), mat),
          new THREE.Mesh(new THREE.TubeGeometry(c2, 8, 0.038, 8, false), mat)
        );
      }
    });
  }

  _cutWire(wire) {
    if (this.solved || wire.cut) return;
    wire.cut = true;
    sound.wireSnip();
    this._renderPanel();

    if (!wire.shouldCut) {
      this.triggerStrike(`Wire Sequence: ${wire.color.toUpperCase()} #${wire.occIndex + 1} to ${wire.targetLetter} should NOT be cut`);
    }
  }

  _changePanel(delta) {
    sound.click();
    if (delta < 0) {
      if (this.currentPanel > 0) {
        this.currentPanel--;
        this._renderPanel();
      }
      return;
    }

    // Moving forward: verify all required wires on current panel are cut
    const missing = this.panels[this.currentPanel].some((w) => w.shouldCut && !w.cut);
    if (missing) {
      this.triggerStrike(`Panel ${this.currentPanel + 1} still has an uncut required wire`);
      return;
    }

    if (this.currentPanel === 3) {
      this.highestUnlockedPanel = 4;
      this.markSolved();
      this._renderPanel();
    } else {
      this.currentPanel++;
      this.highestUnlockedPanel = Math.max(this.highestUnlockedPanel, this.currentPanel);
      this._renderPanel();
    }
  }
}
