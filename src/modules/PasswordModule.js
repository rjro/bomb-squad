import * as THREE from 'three';
import { BaseModule, SHARED_MATS } from './BaseModule.js';
import { PASSWORD_WORDS, findMatchingPasswords } from '../core/rulesData.js';
import { makeCanvasTexture, makeTextTexture } from '../core/textures.js';
import { sound } from '../core/audio.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export class PasswordModule extends BaseModule {
  constructor(opts) {
    super('password', 'Password', opts);

    this.targetWord = this.rng.pick(PASSWORD_WORDS);
    this.columns = this._generateUniqueColumns(this.targetWord);
    this.indices = [0, 0, 0, 0, 0];

    // Ensure starting displayed word isn't already the solution
    if (this._currentWord() === this.targetWord) {
      this.indices[0] = 1;
    }

    // Main green LCD window across the middle
    const lcdBezel = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.56, 0.12), SHARED_MATS.bezelDark);
    lcdBezel.position.set(0, 0.08, 0.05);
    this.group.add(lcdBezel);

    this.lcdCanvas = makeCanvasTexture(512, 160, (ctx, w, h) => this._drawLcd(ctx, w, h));
    const lcdFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 0.44),
      new THREE.MeshBasicMaterial({ map: this.lcdCanvas.tex })
    );
    lcdFace.position.set(0, 0.08, 0.115);
    this.group.add(lcdFace);

    // 5 columns of ▲ / ▼ buttons
    const startX = -0.64;
    const stepX = 0.32;
    for (let col = 0; col < 5; col++) {
      const x = startX + col * stepX;
      this._makeArrowBtn(x, 0.52, '▲', () => this._stepCol(col, -1));
      this._makeArrowBtn(x, -0.34, '▼', () => this._stepCol(col, 1));
    }

    // Wide SUBMIT button at the bottom
    const subGrp = new THREE.Group();
    subGrp.position.set(0, -0.7, 0.06);
    const subBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.28, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x3b4552, roughness: 0.45, metalness: 0.3 })
    );
    subGrp.add(subBody);
    const subTex = makeTextTexture('SUBMIT', {
      width: 256, height: 80, bg: '#3b4552', color: '#eef4fa', font: '900 40px "SF Pro Display", sans-serif',
    });
    const subFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 0.22),
      new THREE.MeshBasicMaterial({ map: subTex.tex })
    );
    subFace.position.z = 0.065;
    subGrp.add(subFace);
    this.group.add(subGrp);

    const subHit = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.34, 0.2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    subHit.position.set(0, -0.7, 0.1);
    this.group.add(subHit);
    this.addInteractable(subHit, {
      onTap: () => {
        if (this.solved) return;
        subGrp.position.z = 0.025;
        setTimeout(() => { subGrp.position.z = 0.06; }, 100);
        this._submit();
      },
    });
  }

  _generateUniqueColumns(target) {
    for (let attempt = 0; attempt < 80; attempt++) {
      const cols = [];
      for (let i = 0; i < 5; i++) {
        const pool = ALPHABET.filter((ch) => ch !== target[i]);
        const distractors = this.rng.shuffle(pool).slice(0, 5);
        cols.push(this.rng.shuffle([target[i], ...distractors]));
      }
      const matches = findMatchingPasswords(cols);
      if (matches.length === 1 && matches[0] === target) {
        return cols;
      }
    }
    // Fallback deterministic non-colliding columns
    return target.split('').map((ch) => {
      const extras = ['Q', 'X', 'Z', 'J', 'V', 'K'].filter((c) => c !== ch).slice(0, 5);
      return this.rng.shuffle([ch, ...extras]);
    });
  }

  _makeArrowBtn(x, y, symbol, onTap) {
    const grp = new THREE.Group();
    grp.position.set(x, y, 0.06);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.45, metalness: 0.25 })
    );
    grp.add(body);
    const tex = makeTextTexture(symbol, {
      width: 96, height: 96, bg: '#2a313a', color: '#e2eaf2', font: 'bold 54px sans-serif',
    });
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.18),
      new THREE.MeshBasicMaterial({ map: tex.tex })
    );
    face.position.z = 0.055;
    grp.add(face);
    this.group.add(grp);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.29, 0.28, 0.2),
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

  _currentWord() {
    return this.columns.map((col, i) => col[this.indices[i]]).join('');
  }

  _drawLcd(ctx, w, h) {
    ctx.fillStyle = '#0a1911';
    ctx.fillRect(0, 0, w, h);

    const colW = w / 5;
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = '#1b3b29';
      ctx.lineWidth = 4;
      ctx.strokeRect(i * colW + 4, 8, colW - 8, h - 16);

      const ch = this.columns[i][this.indices[i]];
      ctx.fillStyle = this.solved ? '#35ff82' : '#7ef5a8';
      ctx.shadowColor = '#2be86e';
      ctx.shadowBlur = 12;
      ctx.font = '900 84px "SF Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, i * colW + colW / 2, h / 2 + 4);
    }
    ctx.shadowBlur = 0;
  }

  _stepCol(col, delta) {
    sound.click();
    const len = this.columns[col].length;
    this.indices[col] = (this.indices[col] + delta + len) % len;
    this.lcdCanvas.redraw((ctx, w, h) => this._drawLcd(ctx, w, h));
  }

  _submit() {
    sound.click();
    const word = this._currentWord();
    if (word === this.targetWord) {
      this.markSolved();
      this.lcdCanvas.redraw((ctx, w, h) => this._drawLcd(ctx, w, h));
    } else {
      this.triggerStrike(`Password "${word}" incorrect`);
    }
  }
}
