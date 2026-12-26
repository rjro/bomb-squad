import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import { WIRE_COLORS, WIRE_COLOR_HEX, solveWires } from '../core/rulesData.js';
import { sound } from '../core/audio.js';

export class WiresModule extends BaseModule {
  constructor(opts) {
    super('wires', 'Wires', opts);

    const count = this.rng.int(3, 6);
    this.wires = [];
    for (let i = 0; i < count; i++) {
      this.wires.push(this.rng.pick(WIRE_COLORS));
    }
    this.correctIndex = solveWires(this.wires, this.edgework);
    this.cutFlags = new Array(count).fill(false);

    // Terminal blocks left and right
    const leftBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.48, 0.14), SHARED_MATS.bezelDark);
    leftBlock.position.set(-0.74, -0.05, 0.06);
    const rightBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.48, 0.14), SHARED_MATS.bezelDark);
    rightBlock.position.set(0.74, -0.05, 0.06);
    this.group.add(leftBlock, rightBlock);

    // Recessed wire bay
    const bay = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.42, 0.04), SHARED_MATS.screenBg);
    bay.position.set(0, -0.05, 0.0);
    this.group.add(bay);

    const span = 1.15;
    const step = count > 1 ? span / (count - 1) : 0;
    const startY = 0.52;

    this.wireMeshes = [];

    for (let i = 0; i < count; i++) {
      const y = startY - i * step;
      const colorHex = WIRE_COLOR_HEX[this.wires[i]];
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.42,
        metalness: 0.08,
      });

      // Terminal bolts
      const boltGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.18, 12).rotateX(Math.PI / 2);
      const bL = new THREE.Mesh(boltGeo, SHARED_MATS.metalBright);
      bL.position.set(-0.74, y, 0.08);
      const bR = new THREE.Mesh(boltGeo, SHARED_MATS.metalBright);
      bR.position.set(0.74, y, 0.08);
      this.group.add(bL, bR);

      // Whole curved wire
      const arcZ = 0.18 + (i % 2) * 0.035;
      const sagY = ((i % 3) - 1) * 0.025;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.72, y, 0.11),
        new THREE.Vector3(-0.28, y + sagY, arcZ),
        new THREE.Vector3(0.28, y - sagY, arcZ),
        new THREE.Vector3(0.72, y, 0.11),
      ]);
      const intactMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.042, 10, false), mat);
      this.group.add(intactMesh);

      // Cut halves (hidden until snipped)
      const cutGroup = new THREE.Group();
      cutGroup.visible = false;

      const leftCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.72, y, 0.11),
        new THREE.Vector3(-0.42, y + 0.02, 0.16),
        new THREE.Vector3(-0.18, y - 0.04, 0.24),
      ]);
      const rightCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.72, y, 0.11),
        new THREE.Vector3(0.42, y - 0.02, 0.16),
        new THREE.Vector3(0.18, y + 0.04, 0.24),
      ]);
      const leftHalf = new THREE.Mesh(new THREE.TubeGeometry(leftCurve, 10, 0.042, 10, false), mat);
      const rightHalf = new THREE.Mesh(new THREE.TubeGeometry(rightCurve, 10, 0.042, 10, false), mat);

      // Exposed copper tips
      const tipGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.07, 8).rotateZ(Math.PI / 2);
      const tipL = new THREE.Mesh(tipGeo, SHARED_MATS.copper);
      tipL.position.set(-0.16, y - 0.04, 0.24);
      const tipR = new THREE.Mesh(tipGeo, SHARED_MATS.copper);
      tipR.position.set(0.16, y + 0.04, 0.24);

      cutGroup.add(leftHalf, rightHalf, tipL, tipR);
      this.group.add(cutGroup);

      // Generous invisible hitbox for effortless mobile thumb tapping
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, Math.min(0.22, step * 0.85 || 0.22), 0.26),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.set(0, y, 0.15);
      this.group.add(hitbox);

      this.addInteractable(hitbox, {
        onTap: () => this._cutWire(i),
      });

      this.wireMeshes.push({ intactMesh, cutGroup });
    }
  }

  _cutWire(index) {
    if (this.solved || this.cutFlags[index]) return;
    this.cutFlags[index] = true;
    sound.wireSnip();
    this.wireMeshes[index].intactMesh.visible = false;
    this.wireMeshes[index].cutGroup.visible = true;

    if (index === this.correctIndex) {
      this.markSolved();
    } else {
      this.triggerStrike(`Wrong wire cut (#${index + 1})`);
    }
  }
}
