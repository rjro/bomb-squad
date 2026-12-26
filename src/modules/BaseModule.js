import * as THREE from 'three';

// Shared materials to minimize draw-call overhead on mobile GPUs
export const SHARED_MATS = {
  plateDark: new THREE.MeshStandardMaterial({ color: 0x3a414b, roughness: 0.62, metalness: 0.35 }),
  plateOlive: new THREE.MeshStandardMaterial({ color: 0x454d47, roughness: 0.68, metalness: 0.28 }),
  plateSteel: new THREE.MeshStandardMaterial({ color: 0x525b66, roughness: 0.45, metalness: 0.55 }),
  bezelDark: new THREE.MeshStandardMaterial({ color: 0x1d2228, roughness: 0.5, metalness: 0.4 }),
  metalBright: new THREE.MeshStandardMaterial({ color: 0x9aa4b0, roughness: 0.3, metalness: 0.85 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xd98a4a, roughness: 0.35, metalness: 0.85 }),
  screenBg: new THREE.MeshStandardMaterial({ color: 0x0b1116, roughness: 0.2, metalness: 0.1 }),
  ledOff: new THREE.MeshStandardMaterial({ color: 0x1f252b, roughness: 0.3, metalness: 0.1 }),
  ledGreen: new THREE.MeshStandardMaterial({
    color: 0x22ee66,
    emissive: 0x18dd55,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  }),
  ledRed: new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: 0xff1111,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  }),
  ledAmber: new THREE.MeshStandardMaterial({
    color: 0xffb324,
    emissive: 0xff9500,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  }),
};

export class BaseModule {
  constructor(id, title, { rng, edgework, callbacks, plateMat = SHARED_MATS.plateDark }) {
    this.id = id;
    this.title = title;
    this.rng = rng;
    this.edgework = edgework;
    this.callbacks = callbacks;
    this.solved = false;
    this.strikeFlashTimer = 0;

    this.group = new THREE.Group();
    this.group.userData.module = this;
    this.interactables = [];

    // Backing plate (1.92 x 1.92)
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.92, 0.12), plateMat);
    plate.position.z = -0.06;
    plate.receiveShadow = true;
    plate.userData.moduleRoot = this;
    this.group.add(plate);
    this.plateMesh = plate;

    // Outer frame bevel strips
    const frameGeoH = new THREE.BoxGeometry(1.96, 0.06, 0.15);
    const frameGeoV = new THREE.BoxGeometry(0.06, 1.96, 0.15);
    const topF = new THREE.Mesh(frameGeoH, SHARED_MATS.bezelDark);
    topF.position.set(0, 0.95, -0.02);
    const botF = new THREE.Mesh(frameGeoH, SHARED_MATS.bezelDark);
    botF.position.set(0, -0.95, -0.02);
    const leftF = new THREE.Mesh(frameGeoV, SHARED_MATS.bezelDark);
    leftF.position.set(-0.95, 0, -0.02);
    const rightF = new THREE.Mesh(frameGeoV, SHARED_MATS.bezelDark);
    rightF.position.set(0.95, 0, -0.02);
    this.group.add(topF, botF, leftF, rightF);

    // 4 Corner screws
    const screwGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10);
    screwGeo.rotateX(Math.PI / 2);
    [[-0.84, 0.84], [-0.84, -0.84], [0.84, -0.84]].forEach(([sx, sy]) => {
      const s = new THREE.Mesh(screwGeo, SHARED_MATS.metalBright);
      s.position.set(sx, sy, 0.01);
      this.group.add(s);
    });

    // Status LED in top-right corner (unless Timer module overrides)
    this.statusLedMat = SHARED_MATS.ledOff.clone();
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.06, 16).rotateX(Math.PI / 2),
      SHARED_MATS.bezelDark
    );
    housing.position.set(0.76, 0.76, 0.02);
    this.statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), this.statusLedMat);
    this.statusLed.position.set(0.76, 0.76, 0.05);
    this.group.add(housing, this.statusLed);
    this.statusHousing = housing;
  }

  addInteractable(mesh, handlers) {
    mesh.userData.interactable = {
      module: this,
      ...handlers,
    };
    this.interactables.push(mesh);
    return mesh;
  }

  markSolved() {
    if (this.solved) return;
    this.solved = true;
    this.statusLedMat.color.setHex(0x22ee66);
    this.statusLedMat.emissive.setHex(0x16d954);
    this.statusLedMat.emissiveIntensity = 1.8;
    this.callbacks?.onSolved?.(this);
  }

  triggerStrike(reason = '') {
    this.strikeFlashTimer = 0.75;
    this.statusLedMat.color.setHex(0xff2b2b);
    this.statusLedMat.emissive.setHex(0xff1414);
    this.statusLedMat.emissiveIntensity = 2.0;
    this.callbacks?.onStrike?.(this, reason);
  }

  update(dt) {
    if (this.strikeFlashTimer > 0) {
      this.strikeFlashTimer -= dt;
      if (this.strikeFlashTimer <= 0 && !this.solved) {
        this.statusLedMat.color.setHex(0x1f252b);
        this.statusLedMat.emissive.setHex(0x000000);
        this.statusLedMat.emissiveIntensity = 0;
      }
    }
  }
}
