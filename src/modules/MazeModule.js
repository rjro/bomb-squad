import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import { MAZES, canMoveInMaze, mazeDistance } from '../core/rulesData.js';
import { makeCanvasTexture, makeTextTexture } from '../core/textures.js';
import { sound } from '../core/audio.js';

export class MazeModule extends BaseModule {
  constructor(opts) {
    super('maze', 'Maze', opts);

    this.maze = this.rng.pick(MAZES);

    // Pick start and goal cells at least BFS distance 4 apart
    let start = [0, 0];
    let goal = [5, 5];
    for (let attempt = 0; attempt < 60; attempt++) {
      const sr = this.rng.int(0, 5);
      const sc = this.rng.int(0, 5);
      const gr = this.rng.int(0, 5);
      const gc = this.rng.int(0, 5);
      const dist = mazeDistance(this.maze, [sr, sc], [gr, gc]);
      if (dist >= 4) {
        start = [sr, sc];
        goal = [gr, gc];
        break;
      }
    }
    this.pos = start.slice();
    this.goal = goal.slice();
    this.pulseTime = 0;
    this.blockedFlash = null; // { r, c, dr, dc, timer }

    // 6x6 LED Matrix Display
    const gridBezel = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.16, 0.1), SHARED_MATS.bezelDark);
    gridBezel.position.set(0, -0.02, 0.04);
    this.group.add(gridBezel);

    this.gridCanvas = makeCanvasTexture(384, 384, (ctx, w, h) => this._drawGrid(ctx, w, h));
    const gridFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.06, 1.06),
      new THREE.MeshBasicMaterial({ map: this.gridCanvas.tex })
    );
    gridFace.position.set(0, -0.02, 0.095);
    this.group.add(gridFace);

    // 4 Directional D-pad buttons around the grid
    this._makeDirBtn(0, 0.72, 0.44, 0.24, '▲', -1, 0);
    this._makeDirBtn(0, -0.76, 0.44, 0.24, '▼', 1, 0);
    this._makeDirBtn(-0.74, -0.02, 0.24, 0.44, '◄', 0, -1);
    this._makeDirBtn(0.74, -0.02, 0.24, 0.44, '►', 0, 1);
  }

  _makeDirBtn(x, y, w, h, label, dr, dc) {
    const grp = new THREE.Group();
    grp.position.set(x, y, 0.06);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x323b46, roughness: 0.45, metalness: 0.25 })
    );
    grp.add(body);
    const tex = makeTextTexture(label, {
      width: 96, height: 96, bg: '#323b46', color: '#eef4fa', font: 'bold 52px sans-serif',
    }).tex;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.8, h * 0.8),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    face.position.z = 0.055;
    grp.add(face);
    this.group.add(grp);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.22),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(x, y, 0.1);
    this.group.add(hit);

    this.addInteractable(hit, {
      onTap: () => {
        if (this.solved) return;
        grp.position.z = 0.025;
        setTimeout(() => { grp.position.z = 0.06; }, 90);
        this._tryMove(dr, dc);
      },
    });
  }

  _drawGrid(ctx, w, h) {
    ctx.fillStyle = '#071018';
    ctx.fillRect(0, 0, w, h);

    const pad = 26;
    const cell = (w - pad * 2) / 6;

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const cx = pad + c * cell + cell / 2;
        const cy = pad + r * cell + cell / 2;

        // Subtle grid node
        ctx.fillStyle = '#25425c';
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();

        // Landmark green circle
        const isMarker = this.maze.markers.some(([mr, mc]) => mr === r && mc === c);
        if (isMarker) {
          ctx.strokeStyle = '#22ee66';
          ctx.lineWidth = 5;
          ctx.shadowColor = '#18dd55';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.36, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // Goal red triangle
        if (r === this.goal[0] && c === this.goal[1]) {
          ctx.fillStyle = this.solved ? '#29f076' : '#ff3333';
          ctx.shadowColor = this.solved ? '#29f076' : '#ff2222';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(cx, cy - cell * 0.28);
          ctx.lineTo(cx + cell * 0.25, cy + cell * 0.22);
          ctx.lineTo(cx - cell * 0.25, cy + cell * 0.22);
          ctx.closePath();
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // Player white glowing square/dot
        if (r === this.pos[0] && c === this.pos[1]) {
          const pulse = 0.88 + 0.16 * Math.sin(this.pulseTime * 6);
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = '#88ddff';
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.21 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }

    // Flash red wall briefly on collision
    if (this.blockedFlash) {
      const { r, c, dr, dc } = this.blockedFlash;
      const x1 = pad + c * cell;
      const y1 = pad + r * cell;
      ctx.strokeStyle = '#ff2a2a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      if (dr === -1) { ctx.moveTo(x1, y1); ctx.lineTo(x1 + cell, y1); }
      if (dr === 1) { ctx.moveTo(x1, y1 + cell); ctx.lineTo(x1 + cell, y1 + cell); }
      if (dc === -1) { ctx.moveTo(x1, y1); ctx.lineTo(x1, y1 + cell); }
      if (dc === 1) { ctx.moveTo(x1 + cell, y1); ctx.lineTo(x1 + cell, y1 + cell); }
      ctx.stroke();
    }
  }

  _tryMove(dr, dc) {
    const [r, c] = this.pos;
    if (canMoveInMaze(this.maze, r, c, dr, dc)) {
      sound.click();
      this.pos = [r + dr, c + dc];
      if (this.pos[0] === this.goal[0] && this.pos[1] === this.goal[1]) {
        this.markSolved();
      }
      this.gridCanvas.redraw((ctx, w, h) => this._drawGrid(ctx, w, h));
    } else {
      this.blockedFlash = { r, c, dr, dc, timer: 0.65 };
      this.gridCanvas.redraw((ctx, w, h) => this._drawGrid(ctx, w, h));
      this.triggerStrike('Maze wall collision!');
    }
  }

  update(dt, ctx) {
    super.update(dt, ctx);
    this.pulseTime += dt;
    if (this.blockedFlash) {
      this.blockedFlash.timer -= dt;
      if (this.blockedFlash.timer <= 0) {
        this.blockedFlash = null;
        this.gridCanvas.redraw((c, w, h) => this._drawGrid(c, w, h));
      }
    }
  }
}
