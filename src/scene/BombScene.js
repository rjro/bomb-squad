import * as THREE from 'three';
import { sound } from '../core/audio.js';

export class BombScene {
  constructor(canvas, { onFocusChange }) {
    this.canvas = canvas;
    this.onFocusChange = onFocusChange;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x11151b);
    this.scene.fog = new THREE.FogExp2(0x11151b, 0.025);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(0, 0.4, 11.2);

    this._setupLights();
    this._setupEnvironment();

    // Camera / Bomb orientation state
    this.bombPivot = new THREE.Group();
    this.scene.add(this.bombPivot);
    this.bomb = null;

    this.targetRotY = 0;
    this.targetRotX = 0.08;
    this.curRotY = 0;
    this.curRotX = 0.08;

    this.overviewDistance = this._computeOverviewDistance();
    this.camPosTarget = new THREE.Vector3(0, 0.2, this.overviewDistance);
    this.camLookTarget = new THREE.Vector3(0, 0, 0);
    this.camLookCur = new THREE.Vector3(0, 0, 0);

    this.focusedSlot = null;
    this.shakeIntensity = 0;
    this.autoSpin = false;

    // Pointer / Touch interaction state
    this.raycaster = new THREE.Raycaster();
    this.activePointerId = null;
    this.pointerDownPos = { x: 0, y: 0 };
    this.pointerLastPos = { x: 0, y: 0 };
    this.pointerMoved = false;
    this.heldInteractable = null;

    this._bindEvents();
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xdce8ff, 0x26221e, 0.9);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e0, 1.55);
    key.position.set(5, 8, 9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x7ca6e8, 0.65);
    fill.position.set(-7, -3, 5);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffb464, 0.55);
    rim.position.set(0, 4, -8);
    this.scene.add(rim);
  }

  _setupEnvironment() {
    // Subtle tactical bunker desk backdrop grid far behind
    const grid = new THREE.GridHelper(40, 40, 0x222c38, 0x192029);
    grid.position.y = -5.5;
    this.scene.add(grid);
  }

  _computeOverviewDistance() {
    const aspect = window.innerWidth / window.innerHeight;
    // Frame 6.8 wide x 4.8 tall bomb nicely on portrait phones AND landscape desktops
    if (aspect < 0.72) return 15.2;
    if (aspect < 1.0) return 13.0;
    return 10.6;
  }

  _computeFocusDistance() {
    const aspect = window.innerWidth / window.innerHeight;
    // Frame 2.0 x 2.0 module nicely with thumb room around edges
    return aspect < 0.85 ? 4.4 / Math.max(0.45, aspect) * 0.72 : 3.45;
  }

  setBomb(bombChassis) {
    if (this.bomb) {
      this.bombPivot.remove(this.bomb.group);
    }
    this.bomb = bombChassis;
    this.bombPivot.add(bombChassis.group);
    this.focusedSlot = null;
    this.targetRotY = 0;
    this.targetRotX = 0.08;
    this.curRotY = 0;
    this.curRotX = 0.08;
    this._updateCameraTargets();
    this.onFocusChange?.(null);
  }

  // Preset views for effortless 1-tap inspection on mobile
  setViewPreset(preset) {
    this.unfocus();
    switch (preset) {
      case 'front':
        this.targetRotY = 0;
        this.targetRotX = 0.06;
        break;
      case 'back':
        this.targetRotY = Math.PI;
        this.targetRotX = 0.06;
        break;
      case 'top': // Serial + Indicators
        this.targetRotY = 0;
        this.targetRotX = Math.PI / 2 - 0.06;
        break;
      case 'right': // Batteries
        this.targetRotY = -Math.PI / 2;
        this.targetRotX = 0;
        break;
      case 'bottom': // Ports
        this.targetRotY = 0;
        this.targetRotX = -(Math.PI / 2 - 0.06);
        break;
      default:
        break;
    }
  }

  flipBomb() {
    this.unfocus();
    const isBack = Math.abs(((this.targetRotY % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI) < Math.PI / 2;
    this.targetRotY = isBack ? 0 : Math.PI;
    this.targetRotX = 0.06;
  }

  focusSlot(slot) {
    this.focusedSlot = slot;
    // Rotate bomb straight onto front or back face so camera looks cleanly perpendicular
    this.targetRotY = slot.face === 'front' ? 0 : Math.PI;
    this.targetRotX = 0;
    this._updateCameraTargets();
    this.onFocusChange?.(slot.module);
  }

  unfocus() {
    if (!this.focusedSlot) return;
    this.focusedSlot = null;
    this._updateCameraTargets();
    this.onFocusChange?.(null);
  }

  addShake(amount = 0.35) {
    this.shakeIntensity = Math.min(1.2, this.shakeIntensity + amount);
  }

  _updateCameraTargets() {
    if (this.focusedSlot) {
      const dist = this._computeFocusDistance();
      const s = this.focusedSlot;
      // When targetRotY is 0 (front) or PI (back), world position of slot is:
      const worldX = s.face === 'front' ? s.localPos.x : -s.localPos.x;
      const worldY = s.localPos.y;
      const worldZ = Math.abs(s.localPos.z);
      this.camLookTarget.set(worldX, worldY, worldZ);
      this.camPosTarget.set(worldX, worldY, worldZ + dist);
    } else {
      this.overviewDistance = this._computeOverviewDistance();
      this.camLookTarget.set(0, 0, 0);
      this.camPosTarget.set(0, 0.12, this.overviewDistance);
    }
  }

  _ndcFromEvent(e) {
    const rect = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
  }

  _raycastInteractables(ndc) {
    if (!this.bomb) return null;
    this.raycaster.setFromCamera(ndc, this.camera);
    const list = this.focusedSlot
      ? this.focusedSlot.module.interactables
      : this.bomb.getAllInteractables();
    const hits = this.raycaster.intersectObjects(list, false);
    if (hits.length > 0) {
      return hits[0].object.userData.interactable;
    }
    return null;
  }

  _raycastModuleSlot(ndc) {
    if (!this.bomb) return null;
    this.raycaster.setFromCamera(ndc, this.camera);
    const targets = [];
    for (const s of this.bomb.moduleSlots) {
      if (!s.isGameplay) continue;
      targets.push(s.module.plateMesh, ...s.module.interactables);
    }
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return null;
    const hitObj = hits[0].object;
    const mod = hitObj.userData.moduleRoot || hitObj.userData.interactable?.module;
    if (!mod) return null;
    return this.bomb.moduleSlots.find((s) => s.module === mod) || null;
  }

  _bindEvents() {
    const el = this.canvas;
    el.style.touchAction = 'none';

    el.addEventListener('pointerdown', (e) => {
      sound.unlock();
      if (this.activePointerId !== null) return;
      this.activePointerId = e.pointerId;
      el.setPointerCapture?.(e.pointerId);
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.pointerLastPos = { x: e.clientX, y: e.clientY };
      this.pointerMoved = false;

      if (this.focusedSlot) {
        const ndc = this._ndcFromEvent(e);
        const inter = this._raycastInteractables(ndc);
        if (inter && inter.onDown) {
          this.heldInteractable = inter;
          inter.onDown();
        }
      }
    });

    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      const dx = e.clientX - this.pointerLastPos.x;
      const dy = e.clientY - this.pointerLastPos.y;
      const totalDist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (totalDist > 10) {
        this.pointerMoved = true;
      }

      if (!this.focusedSlot && this.pointerMoved) {
        // Orbit the bomb smoothly with drag
        this.targetRotY += dx * 0.0085;
        this.targetRotX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.targetRotX + dy * 0.0085));
      }
      this.pointerLastPos = { x: e.clientX, y: e.clientY };
    });

    const handleEnd = (e) => {
      if (e.pointerId !== this.activePointerId) return;
      this.activePointerId = null;

      if (this.heldInteractable) {
        const h = this.heldInteractable;
        this.heldInteractable = null;
        h.onUp?.();
        return;
      }

      if (!this.pointerMoved) {
        const ndc = this._ndcFromEvent(e);
        if (this.focusedSlot) {
          const inter = this._raycastInteractables(ndc);
          if (inter) {
            inter.onTap?.();
          } else {
            // Check if tapped outside the focused module -> zoom back out
            const hitSlot = this._raycastModuleSlot(ndc);
            if (!hitSlot || hitSlot !== this.focusedSlot) {
              this.unfocus();
            }
          }
        } else {
          // Overview tap on a gameplay module -> focus straight onto it!
          const slot = this._raycastModuleSlot(ndc);
          if (slot) {
            sound.click();
            this.focusSlot(slot);
          }
        }
      }
    };

    el.addEventListener('pointerup', handleEnd);
    el.addEventListener('pointercancel', handleEnd);

    // Mouse wheel subtle zoom in overview
    el.addEventListener('wheel', (e) => {
      if (this.focusedSlot) return;
      this.overviewDistance = Math.max(7.2, Math.min(18, this.overviewDistance + e.deltaY * 0.005));
      this.camPosTarget.z = this.overviewDistance;
    }, { passive: true });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this._updateCameraTargets();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.focusedSlot) {
        this.unfocus();
      }
    });
  }

  render(dt, gameCtx) {
    if (this.autoSpin && !this.focusedSlot) {
      this.targetRotY += dt * 0.28;
      this.targetRotX = 0.16;
    }
    // Smooth bomb rotation interpolation
    const rotLerp = 1 - Math.exp(-11 * dt);
    this.curRotY += (this.targetRotY - this.curRotY) * rotLerp;
    this.curRotX += (this.targetRotX - this.curRotX) * rotLerp;
    this.bombPivot.rotation.set(this.curRotX, this.curRotY, 0);

    // Smooth camera position & lookAt
    const camLerp = 1 - Math.exp(-9 * dt);
    this.camera.position.lerp(this.camPosTarget, camLerp);
    this.camLookCur.lerp(this.camLookTarget, camLerp);

    // Strike / Explosion camera shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.005) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-5.5 * dt);
    }

    this.camera.position.x += shakeX;
    this.camera.position.y += shakeY;
    this.camera.lookAt(this.camLookCur);

    if (this.bomb) {
      this.bomb.update(dt, {
        ...gameCtx,
        focusedModule: this.focusedSlot?.module || null,
      });
    }

    this.renderer.render(this.scene, this.camera);
  }
}
