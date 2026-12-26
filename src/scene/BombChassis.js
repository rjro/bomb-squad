import * as THREE from 'three';
import { SHARED_MATS } from '../modules/BaseModule.js';
import { TimerModule } from '../modules/TimerModule.js';
import { createModule } from '../modules/index.js';
import { makeSerialStickerTexture, makeTextTexture } from '../core/textures.js';

const SLOT_X = [-2.08, 0, 2.08];
const SLOT_Y = [1.06, -1.06];
const HALF_D = 0.76; // Half bomb depth; modules sit at z = +/- 0.76

export class BombChassis {
  constructor({ moduleIds, rng, edgework, maxStrikes, callbacks }) {
    this.group = new THREE.Group();
    this.modules = [];
    this.moduleSlots = []; // { module, face: 'front'|'back', localPos, localNormal }
    this.timerModule = null;
    this.debris = [];
    this.exploded = false;

    this._buildCase();
    this._buildEdgework(edgework);
    this._populateModules({ moduleIds, rng, edgework, maxStrikes, callbacks });
  }

  _buildCase() {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x262c33,
      roughness: 0.58,
      metalness: 0.45,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x171b20,
      roughness: 0.45,
      metalness: 0.6,
    });
    const bumperMat = new THREE.MeshStandardMaterial({
      color: 0x1d2126,
      roughness: 0.85,
      metalness: 0.1,
    });

    // Main central chassis block
    const core = new THREE.Mesh(new THREE.BoxGeometry(6.54, 4.46, HALF_D * 2 - 0.04), bodyMat);
    core.castShadow = true;
    core.receiveShadow = true;
    this.group.add(core);

    // Outer metallic frame lips front & back
    const lipH = new THREE.BoxGeometry(6.62, 0.18, 0.14);
    const lipV = new THREE.BoxGeometry(0.18, 4.54, 0.14);
    [-1, 1].forEach((side) => {
      const z = side * (HALF_D - 0.02);
      const t = new THREE.Mesh(lipH, trimMat); t.position.set(0, 2.2, z);
      const b = new THREE.Mesh(lipH, trimMat); b.position.set(0, -2.2, z);
      const l = new THREE.Mesh(lipV, trimMat); l.position.set(-3.24, 0, z);
      const r = new THREE.Mesh(lipV, trimMat); r.position.set(3.24, 0, z);
      this.group.add(t, b, l, r);
    });

    // Rubberized corner bumpers
    const cornerGeo = new THREE.BoxGeometry(0.42, 0.42, HALF_D * 2 + 0.12);
    [[-3.22, 2.18], [3.22, 2.18], [-3.22, -2.18], [3.22, -2.18]].forEach(([cx, cy]) => {
      const c = new THREE.Mesh(cornerGeo, bumperMat);
      c.position.set(cx, cy, 0);
      this.group.add(c);
    });

    // Carry handle on Left Edge (-X)
    const handleGroup = new THREE.Group();
    handleGroup.position.set(-3.42, 0, 0);
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 1.8, 12),
      SHARED_MATS.metalBright
    );
    bar.position.x = -0.22;
    const postGeo = new THREE.BoxGeometry(0.32, 0.16, 0.24);
    const p1 = new THREE.Mesh(postGeo, trimMat); p1.position.set(-0.08, 0.85, 0);
    const p2 = new THREE.Mesh(postGeo, trimMat); p2.position.set(-0.08, -0.85, 0);
    handleGroup.add(bar, p1, p2);
    this.group.add(handleGroup);
  }

  _buildEdgework(edgework) {
    // 1. TOP EDGE (+Y): Serial Number Sticker + Indicators
    const topY = 2.25;
    const serialTex = makeSerialStickerTexture(edgework.serial);
    const serialPlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.06, 0.72),
      SHARED_MATS.bezelDark
    );
    serialPlate.position.set(-1.85, topY, 0);
    const serialFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.84, 0.66),
      new THREE.MeshBasicMaterial({ map: serialTex })
    );
    serialFace.rotation.x = -Math.PI / 2;
    serialFace.position.set(-1.85, topY + 0.035, 0);
    this.group.add(serialPlate, serialFace);

    // Indicators along top edge to the right of Serial
    edgework.indicators.forEach((ind, idx) => {
      const ix = 0.05 + idx * 1.12;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.48), SHARED_MATS.bezelDark);
      box.position.set(ix, topY + 0.04, 0);
      this.group.add(box);

      const ledMat = ind.lit
        ? new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff5c0, emissiveIntensity: 2.2 })
        : SHARED_MATS.ledOff;
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), ledMat);
      led.position.set(ix - 0.28, topY + 0.12, 0);
      this.group.add(led);

      const lblTex = makeTextTexture(ind.label, {
        width: 192,
        height: 96,
        bg: '#10151b',
        color: ind.lit ? '#ffffff' : '#96a5b5',
        font: '900 54px "SF Mono", monospace',
        subtext: ind.lit ? 'LIT' : 'OFF',
        subColor: ind.lit ? '#ffe680' : '#556270',
      }).tex;
      const lbl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.56, 0.34),
        new THREE.MeshBasicMaterial({ map: lblTex })
      );
      lbl.rotation.x = -Math.PI / 2;
      lbl.position.set(ix + 0.14, topY + 0.115, 0);
      this.group.add(lbl);
    });

    // 2. RIGHT EDGE (+X): Battery Holders
    const rightX = 3.29;
    const holderSpacing = 1.18;
    const startBY = ((edgework.batteryHolders.length - 1) * holderSpacing) / 2;

    edgework.batteryHolders.forEach((holder, idx) => {
      const by = startBY - idx * holderSpacing;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.96, 0.88), SHARED_MATS.bezelDark);
      tray.position.set(rightX + 0.04, by, 0);
      this.group.add(tray);

      const cellMat = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.4, metalness: 0.3 });
      const topCopperMat = new THREE.MeshStandardMaterial({ color: 0xd99636, roughness: 0.3, metalness: 0.7 });

      if (holder.type === 'D') {
        // Single chunky D-cell battery
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.64, 18), cellMat);
        cyl.position.set(rightX + 0.18, by, 0);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.224, 0.224, 0.18, 18), topCopperMat);
        band.position.set(rightX + 0.18, by + 0.22, 0);
        const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), SHARED_MATS.metalBright);
        nub.position.set(rightX + 0.18, by + 0.35, 0);
        this.group.add(cyl, band, nub);
      } else {
        // Twin AA-cell batteries side-by-side
        [-0.2, 0.2].forEach((zOff) => {
          const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.68, 14), cellMat);
          cyl.position.set(rightX + 0.15, by, zOff);
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.114, 0.2, 14), topCopperMat);
          band.position.set(rightX + 0.15, by + 0.22, zOff);
          const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), SHARED_MATS.metalBright);
          nub.position.set(rightX + 0.15, by + 0.36, zOff);
          this.group.add(cyl, band, nub);
        });
      }

      // Label tag under battery holder
      const bTex = makeTextTexture(holder.type === 'AA' ? '2x AA' : '1x D', {
        width: 144, height: 64, bg: '#161b21', color: '#f2c12e', font: 'bold 34px monospace',
      }).tex;
      const bLbl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.18),
        new THREE.MeshBasicMaterial({ map: bTex })
      );
      bLbl.rotation.y = Math.PI / 2;
      bLbl.position.set(rightX + 0.125, by - 0.38, 0);
      this.group.add(bLbl);
    });

    // 3. BOTTOM EDGE (-Y): Port Plates
    const botY = -2.25;
    const plateStep = 2.6;
    const startPX = -((edgework.portPlates.length - 1) * plateStep) / 2;

    const PORT_STYLES = {
      PARALLEL: { label: 'PARALLEL', color: '#c4459c', w: 0.85, h: 0.22 },
      SERIAL:   { label: 'SERIAL',   color: '#2b9c90', w: 0.52, h: 0.2 },
      RJ45:     { label: 'RJ-45',    color: '#7a8899', w: 0.28, h: 0.24 },
      DVID:     { label: 'DVI-D',    color: '#d8dde3', w: 0.62, h: 0.22 },
      PS2:      { label: 'PS/2',     color: '#3aa856', w: 0.24, h: 0.24 },
      RCA:      { label: 'RCA',      color: '#d94040', w: 0.34, h: 0.2 },
    };

    edgework.portPlates.forEach((ports, pIdx) => {
      const px = startPX + pIdx * plateStep;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.12, 0.86), SHARED_MATS.plateSteel);
      plate.position.set(px, botY - 0.04, 0);
      this.group.add(plate);

      const step = 1.95 / Math.max(1, ports.length);
      ports.forEach((pType, i) => {
        const st = PORT_STYLES[pType] || { label: pType, color: '#8899aa', w: 0.4, h: 0.2 };
        const x = px - 0.97 + step * (i + 0.5);

        const connector = new THREE.Mesh(
          new THREE.BoxGeometry(Math.min(st.w, step * 0.82), 0.12, st.h),
          new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.4, metalness: 0.25 })
        );
        connector.position.set(x, botY - 0.11, -0.14);
        this.group.add(connector);

        const pTex = makeTextTexture(st.label, {
          width: 192, height: 64, bg: '#161c22', color: '#eef4fa', font: '900 32px monospace',
        }).tex;
        const pLbl = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(0.68, step * 0.9), 0.22),
          new THREE.MeshBasicMaterial({ map: pTex })
        );
        pLbl.rotation.x = Math.PI / 2;
        pLbl.position.set(x, botY - 0.105, 0.22);
        this.group.add(pLbl);
      });
    });
  }

  _populateModules({ moduleIds, rng, edgework, maxStrikes, callbacks }) {
    // Build list of 12 slot descriptors (6 front, 6 back)
    // Front slot 0 (top-left) is ALWAYS the TimerModule.
    const allSlots = [];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        allSlots.push({ face: 'front', x: SLOT_X[c], y: SLOT_Y[r], z: HALF_D, rotY: 0 });
      }
    }
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        allSlots.push({ face: 'back', x: -SLOT_X[c], y: SLOT_Y[r], z: -HALF_D, rotY: Math.PI });
      }
    }

    // Slot 0 = Timer
    const timerSlot = allSlots[0];
    this.timerModule = new TimerModule({ rng, edgework, maxStrikes, callbacks });
    this._mountInSlot(this.timerModule, timerSlot, false);

    // Remaining 11 slots hold gameplay modules (or blank armored cover plates)
    const gameplaySlots = allSlots.slice(1);
    moduleIds.forEach((modId, idx) => {
      if (idx >= gameplaySlots.length) return;
      const mod = createModule(modId, { rng, edgework, callbacks });
      this.modules.push(mod);
      this._mountInSlot(mod, gameplaySlots[idx], true);
    });

    // Fill unused slots with armored blank covers
    for (let i = moduleIds.length; i < gameplaySlots.length; i++) {
      const slot = gameplaySlots[i];
      const cover = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 0.1), SHARED_MATS.plateOlive);
      plate.position.z = -0.05;
      cover.add(plate);
      // Decorative ventilation louvers
      for (let v = -2; v <= 2; v++) {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.05), SHARED_MATS.bezelDark);
        vent.position.set(0, v * 0.24, 0.01);
        cover.add(vent);
      }
      cover.position.set(slot.x, slot.y, slot.z);
      cover.rotation.y = slot.rotY;
      this.group.add(cover);
    }
  }

  _mountInSlot(mod, slot, isGameplay) {
    mod.group.position.set(slot.x, slot.y, slot.z);
    mod.group.rotation.y = slot.rotY;
    this.group.add(mod.group);

    this.moduleSlots.push({
      module: mod,
      isGameplay,
      face: slot.face,
      localPos: new THREE.Vector3(slot.x, slot.y, slot.z),
      localNormal: new THREE.Vector3(0, 0, slot.face === 'front' ? 1 : -1),
      rotY: slot.rotY,
    });
  }

  getAllInteractables() {
    const list = [];
    for (const m of this.modules) {
      list.push(...m.interactables);
    }
    return list;
  }

  getAllModuleRoots() {
    return this.moduleSlots.filter((s) => s.isGameplay).map((s) => s.module.plateMesh);
  }

  triggerExplosion() {
    if (this.exploded) return;
    this.exploded = true;

    // Spawn 28 glowing sparks / steel debris chunks blasting outward
    const shardMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.6, metalness: 0.5 });
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xff8c1a });

    for (let i = 0; i < 32; i++) {
      const isSpark = i % 2 === 0;
      const mesh = new THREE.Mesh(
        isSpark ? new THREE.OctahedronGeometry(0.14) : new THREE.BoxGeometry(0.45, 0.25, 0.14),
        isSpark ? sparkMat : shardMat
      );
      mesh.position.set(
        (Math.random() - 0.5) * 3,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 1.2
      );
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 18,
        Math.random() * 12 + 3,
        (Math.random() - 0.5) * 18
      );
      const spin = new THREE.Vector3(
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12
      );
      this.group.add(mesh);
      this.debris.push({ mesh, vel, spin });
    }
  }

  update(dt, ctx) {
    for (const mod of this.modules) {
      mod.update(dt, {
        ...ctx,
        isFocused: ctx.focusedModule === mod,
      });
    }
    if (this.exploded) {
      for (const d of this.debris) {
        d.vel.y -= 18 * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        d.mesh.rotation.x += d.spin.x * dt;
        d.mesh.rotation.y += d.spin.y * dt;
        d.mesh.rotation.z += d.spin.z * dt;
      }
    }
  }
}
