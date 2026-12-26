import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import { shouldCutComplicatedWire } from '../core/rulesData.js';
import { makeStripedWireTexture, makeTextTexture } from '../core/textures.js';
import { sound } from '../core/audio.js';

export class ComplicatedWiresModule extends BaseModule {
  constructor(opts) {
    super('complicated_wires', 'Complicated Wires', opts);

    // Generate 6 wires, guaranteeing at least 1 requires cutting
    const count = 6;
    this.wires = [];
    for (let attempt = 0; attempt < 40; attempt++) {
      const candidate = [];
      for (let i = 0; i < count; i++) {
        candidate.push({
          red: this.rng.chance(0.5),
          blue: this.rng.chance(0.5),
          star: this.rng.chance(0.45),
          led: this.rng.chance(0.45),
          cut: false,
        });
      }
      const cutCount = candidate.filter((w) => shouldCutComplicatedWire(w, this.edgework)).length;
      if (cutCount >= 1 && cutCount <= 5) {
        this.wires = candidate;
        break;
      }
    }
    if (this.wires.length === 0) {
      // Fallback guaranteed cuttable white wire
      this.wires = [
        { red: false, blue: false, star: false, led: false, cut: false },
        { red: true, blue: false, star: true, led: false, cut: false },
        { red: false, blue: true, star: true, led: false, cut: false },
        { red: true, blue: true, star: false, led: true, cut: false },
        { red: false, blue: false, star: false, led: true, cut: false },
        { red: true, blue: false, star: false, led: false, cut: false },
      ];
    }

    // Top LED bar and bottom star bar
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 0.1), SHARED_MATS.bezelDark);
    topBar.position.set(-0.08, 0.56, 0.04);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.26, 0.1), SHARED_MATS.bezelDark);
    botBar.position.set(-0.08, -0.68, 0.04);
    this.group.add(topBar, botBar);

    const bay = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.0, 0.04), SHARED_MATS.screenBg);
    bay.position.set(-0.08, -0.06, 0.0);
    this.group.add(bay);

    const starOnTex = makeTextTexture('★', {
      width: 96, height: 96, bg: '#e8e0c8', color: '#15191f', font: 'bold 72px sans-serif',
    }).tex;
    const starOffTex = makeTextTexture('', {
      width: 96, height: 96, bg: '#2b313a', color: '#2b313a',
    }).tex;

    this.wireVisuals = [];
    const startX = -0.68;
    const stepX = 0.24;

    this.wires.forEach((w, i) => {
      const x = startX + i * stepX;

      // Top LED
      const ledMat = w.led
        ? new THREE.MeshStandardMaterial({ color: 0xfff0b0, emissive: 0xffd24d, emissiveIntensity: 1.8 })
        : SHARED_MATS.ledOff;
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), ledMat);
      led.position.set(x, 0.56, 0.1);
      this.group.add(led);

      // Bottom Star card
      const card = new THREE.Mesh(
        new THREE.PlaneGeometry(0.18, 0.18),
        new THREE.MeshBasicMaterial({ map: w.star ? starOnTex : starOffTex })
      );
      card.position.set(x, -0.68, 0.095);
      this.group.add(card);

      // Wire material (solid white, red/white stripe, blue/white stripe, or red/blue stripe)
      let mat;
      if (w.red && w.blue) {
        mat = new THREE.MeshStandardMaterial({ map: makeStripedWireTexture('#d92828', '#1d6ce0'), roughness: 0.4 });
      } else if (w.red) {
        mat = new THREE.MeshStandardMaterial({ map: makeStripedWireTexture('#d92828', '#eef1f5'), roughness: 0.4 });
      } else if (w.blue) {
        mat = new THREE.MeshStandardMaterial({ map: makeStripedWireTexture('#1d6ce0', '#eef1f5'), roughness: 0.4 });
      } else {
        mat = new THREE.MeshStandardMaterial({ color: 0xedf0f5, roughness: 0.4 });
      }

      const bendX = ((i % 2 === 0) ? 0.03 : -0.03);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0.44, 0.09),
        new THREE.Vector3(x + bendX, 0.12, 0.22),
        new THREE.Vector3(x - bendX, -0.24, 0.22),
        new THREE.Vector3(x, -0.56, 0.09),
      ]);
      const intact = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.036, 10, false), mat);
      this.group.add(intact);

      const cutGroup = new THREE.Group();
      cutGroup.visible = false;
      const topHalf = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(x, 0.44, 0.09),
            new THREE.Vector3(x + 0.03, 0.12, 0.25),
          ]),
          8, 0.036, 8, false
        ),
        mat
      );
      const botHalf = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(x, -0.56, 0.09),
            new THREE.Vector3(x - 0.03, -0.24, 0.25),
          ]),
          8, 0.036, 8, false
        ),
        mat
      );
      cutGroup.add(topHalf, botHalf);
      this.group.add(cutGroup);

      // Generous touch hitbox
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.21, 1.05, 0.28),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(x, -0.06, 0.16);
      this.group.add(hit);

      this.addInteractable(hit, {
        onTap: () => this._cutWire(i),
      });

      this.wireVisuals.push({ intact, cutGroup });
    });
  }

  _cutWire(i) {
    const w = this.wires[i];
    if (this.solved || w.cut) return;
    w.cut = true;
    sound.wireSnip();
    this.wireVisuals[i].intact.visible = false;
    this.wireVisuals[i].cutGroup.visible = true;

    const shouldCut = shouldCutComplicatedWire(w, this.edgework);
    if (!shouldCut) {
      this.triggerStrike(`Complicated wire #${i + 1} should NOT be cut`);
    }

    // Check if every wire that MUST be cut is now cut
    const allRequiredCut = this.wires.every((wire) => {
      return !shouldCutComplicatedWire(wire, this.edgework) || wire.cut;
    });
    if (allRequiredCut) {
      this.markSolved();
    }
  }
}
