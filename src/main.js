import './styles/game.css';
import QRCode from 'qrcode';
import { createRng, randomMissionCode } from './core/rng.js';
import { generateEdgework } from './core/edgework.js';
import { MODULE_CATALOG } from './core/rulesData.js';
import { sound } from './core/audio.js';
import { BombChassis } from './scene/BombChassis.js';
import { BombScene } from './scene/BombScene.js';

const PRESETS = {
  training: { label: 'Training', count: 3, timeSec: 300, maxStrikes: 3 },
  standard: { label: 'Standard', count: 5, timeSec: 300, maxStrikes: 3 },
  veteran:  { label: 'Veteran',  count: 8, timeSec: 420, maxStrikes: 3 },
  full:     { label: 'Full Squad', count: 10, timeSec: 540, maxStrikes: 3 },
};

const MANUAL_META = {
  en: {
    file: './manual.html',
    qrBadge: 'SCAN • EN',
    title: 'FIELD MANUAL — ENGLISH',
    desc: "Scan with your Expert's phone camera or share the LAN link below. Covers all 10 modules + edgework.",
    openLabel: 'OPEN MANUAL ↗',
    copyLabel: '📋 Copy Link',
    copiedLabel: '✓ Copied!',
  },
  es: {
    file: './manual-es.html',
    qrBadge: 'ESCANEAR • ES',
    title: 'MANUAL DE CAMPO — ESPAÑOL',
    desc: 'Escanea con el celular del Experto o comparte el enlace LAN. Incluye los 10 módulos y detalles del chasis.',
    openLabel: 'ABRIR MANUAL ↗',
    copyLabel: '📋 Copiar Enlace',
    copiedLabel: '✓ ¡Copiado!',
  },
};

class BombSquadApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.state = 'lobby'; // lobby | playing | won | lost
    this.timeRemaining = 300;
    this.maxStrikes = 3;
    this.strikes = 0;
    this.solvedCount = 0;
    this.totalModules = 0;
    this.lastSecondTick = -1;
    this.selectedPreset = 'standard';
    this.manualLang = 'en';
    this.customSelectedIds = new Set(MODULE_CATALOG.map((m) => m.id));
    this.missionCode = randomMissionCode();
    this.currentBomb = null;
    this.activeEdgework = null;

    this.scene = new BombScene(this.canvas, {
      onFocusChange: (mod) => this._handleFocusChange(mod),
    });

    this._cacheDom();
    this._initLobby();
    this._bindHud();
    this._renderManualSelector();
    this._spawnShowcaseBomb();

    this.lastTs = performance.now();
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _spawnShowcaseBomb() {
    const rng = createRng('SHOWCASE-MK4');
    const ew = generateEdgework(rng);
    const previewBomb = new BombChassis({
      moduleIds: ['wires', 'button', 'keypad', 'simon', 'maze', 'morse', 'password', 'memory'],
      rng,
      edgework: ew,
      maxStrikes: 3,
      callbacks: {},
    });
    previewBomb.timerModule?.setState('05:00', 0, false);
    this.scene.setBomb(previewBomb);
    this.scene.autoSpin = true;
  }

  _cacheDom() {
    this.elLobby = document.getElementById('lobby-overlay');
    this.elEnd = document.getElementById('end-overlay');
    this.elHud = document.getElementById('hud');
    this.elTimer = document.getElementById('hud-timer');
    this.elStrikes = document.getElementById('hud-strikes');
    this.elProgress = document.getElementById('hud-progress');
    this.elFocusPill = document.getElementById('focus-pill');
    this.elFocusTitle = document.getElementById('focus-title');
    this.elBtnBack = document.getElementById('btn-zoom-out');
    this.elNavBar = document.getElementById('view-nav-bar');
    this.elStrikeFlash = document.getElementById('strike-flash');
    this.elToast = document.getElementById('toast-banner');
    this.elSeedInput = document.getElementById('seed-input');
    this.elCustomGrid = document.getElementById('custom-module-grid');
    this.elCustomPanel = document.getElementById('custom-panel');
    this.elCustomCount = document.getElementById('custom-count');
    this.elTimeInput = document.getElementById('custom-time');
    this.elStrikesInput = document.getElementById('custom-strikes');
    this.elSelectedSummary = document.getElementById('selected-summary');

    // Manual selector DOM
    this.elManualUrl = document.getElementById('manual-url-text');
    this.elManualOpenLink = document.getElementById('manual-open-link');
    this.elManualTitle = document.getElementById('manual-card-title');
    this.elManualDesc = document.getElementById('manual-card-desc');
    this.elQrBadge = document.getElementById('qr-lang-badge');
    this.elBtnCopyManual = document.getElementById('btn-copy-manual');
    this.elQrBox = document.getElementById('manual-qr');
  }

  _renderManualSelector() {
    const meta = MANUAL_META[this.manualLang] || MANUAL_META.en;
    const manualUrl = new URL(meta.file, window.location.href).href;

    if (this.elManualUrl) {
      this.elManualUrl.textContent = manualUrl;
      this.elManualUrl.href = manualUrl;
    }
    if (this.elManualOpenLink) {
      this.elManualOpenLink.href = manualUrl;
      this.elManualOpenLink.textContent = meta.openLabel;
    }
    if (this.elManualTitle) this.elManualTitle.textContent = meta.title;
    if (this.elManualDesc) this.elManualDesc.textContent = meta.desc;
    if (this.elQrBadge) this.elQrBadge.textContent = meta.qrBadge;
    if (this.elBtnCopyManual) this.elBtnCopyManual.textContent = meta.copyLabel;

    if (this.elQrBox) {
      QRCode.toString(manualUrl, {
        type: 'svg',
        margin: 1,
        width: 120,
        color: { dark: '#141920', light: '#ffffff' },
      })
        .then((svg) => {
          this.elQrBox.innerHTML = svg;
        })
        .catch(() => {});
    }
  }

  _updateSummary() {
    if (!this.elSelectedSummary) return;
    if (this.selectedPreset === 'custom') {
      const mins = Math.max(1, Math.min(20, parseInt(this.elTimeInput.value, 10) || 6));
      const strikes = Math.max(1, Math.min(5, parseInt(this.elStrikesInput.value, 10) || 3));
      this.elSelectedSummary.textContent = `${this.customSelectedIds.size} Modules • ${mins}:00 • ${strikes} Strike${strikes === 1 ? '' : 's'}`;
    } else {
      const p = PRESETS[this.selectedPreset] || PRESETS.standard;
      const mins = Math.floor(p.timeSec / 60);
      this.elSelectedSummary.textContent = `${p.count} Modules • ${mins}:00 • ${p.maxStrikes} Strikes`;
    }
    if (this.elCustomCount) {
      this.elCustomCount.textContent = String(this.customSelectedIds.size);
    }
  }

  _initLobby() {
    this.elSeedInput.value = this.missionCode;

    // Language switcher tabs for Manual
    document.querySelectorAll('.lang-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        sound.unlock();
        sound.click();
        this.manualLang = tab.dataset.lang;
        document.querySelectorAll('.lang-tab').forEach((t) => {
          const active = t === tab;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        this._renderManualSelector();
      });
    });

    // Copy LAN manual link
    this.elBtnCopyManual?.addEventListener('click', () => {
      const meta = MANUAL_META[this.manualLang] || MANUAL_META.en;
      const url = new URL(meta.file, window.location.href).href;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
      this.elBtnCopyManual.textContent = meta.copiedLabel;
      setTimeout(() => {
        this.elBtnCopyManual.textContent = meta.copyLabel;
      }, 1500);
    });

    // Difficulty Preset cards
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.unlock();
        sound.click();
        this.selectedPreset = btn.dataset.preset;
        document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.elCustomPanel.classList.toggle('hidden', this.selectedPreset !== 'custom');
        this._updateSummary();
      });
    });

    // Build custom module toggles
    const renderCustomChips = () => {
      this.elCustomGrid.innerHTML = '';
      MODULE_CATALOG.forEach((m) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `mod-chip ${this.customSelectedIds.has(m.id) ? 'active' : ''}`;
        chip.textContent = m.short;
        chip.dataset.id = m.id;
        chip.addEventListener('click', () => {
          if (this.customSelectedIds.has(m.id)) {
            if (this.customSelectedIds.size > 1) {
              this.customSelectedIds.delete(m.id);
              chip.classList.remove('active');
            }
          } else {
            this.customSelectedIds.add(m.id);
            chip.classList.add('active');
          }
          this._updateSummary();
        });
        this.elCustomGrid.appendChild(chip);
      });
      this._updateSummary();
    };
    renderCustomChips();

    // Quick-pick helpers in Custom panel
    document.querySelectorAll('[data-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.quick;
        if (mode === 'all') {
          this.customSelectedIds = new Set(MODULE_CATALOG.map((m) => m.id));
        } else if (mode === 'easy') {
          this.customSelectedIds = new Set(['wires', 'button', 'keypad', 'simon', 'memory']);
        } else if (mode === 'hard') {
          this.customSelectedIds = new Set(['morse', 'complicated_wires', 'password', 'wire_sequences', 'maze']);
        }
        renderCustomChips();
      });
    });

    this.elTimeInput?.addEventListener('input', () => this._updateSummary());
    this.elStrikesInput?.addEventListener('input', () => this._updateSummary());

    document.getElementById('btn-reroll-seed').addEventListener('click', () => {
      this.missionCode = randomMissionCode();
      this.elSeedInput.value = this.missionCode;
    });

    document.getElementById('btn-start-mission').addEventListener('click', () => {
      sound.unlock();
      sound.click();
      this.startMission();
    });

    document.getElementById('btn-play-again').addEventListener('click', () => {
      sound.unlock();
      this.missionCode = randomMissionCode();
      this.elSeedInput.value = this.missionCode;
      this.startMission();
    });

    document.getElementById('btn-return-lobby').addEventListener('click', () => {
      this.state = 'lobby';
      this.scene.autoSpin = true;
      this.elEnd.classList.add('hidden');
      this.elHud.classList.add('hidden');
      this.elLobby.classList.remove('hidden');
    });

    this._updateSummary();
  }

  _bindHud() {
    this.elBtnBack.addEventListener('click', () => {
      sound.click();
      this.scene.unfocus();
    });

    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.click();
        const v = btn.dataset.view;
        if (v === 'flip') this.scene.flipBomb();
        else this.scene.setViewPreset(v);
      });
    });

    const muteBtn = document.getElementById('btn-mute');
    muteBtn.addEventListener('click', () => {
      const nextMuted = !sound.muted;
      sound.setMuted(nextMuted);
      muteBtn.textContent = nextMuted ? '🔇' : '🔊';
    });

    document.getElementById('btn-abort-mission').addEventListener('click', () => {
      this.state = 'lobby';
      this.scene.unfocus();
      this.scene.autoSpin = true;
      this.elHud.classList.add('hidden');
      this.elLobby.classList.remove('hidden');
    });
  }

  startMission() {
    const code = (this.elSeedInput.value || randomMissionCode()).trim().toUpperCase();
    this.missionCode = code;
    const rng = createRng(`${code}-${this.selectedPreset}`);

    let moduleIds = [];
    let timeSec = 300;
    let maxStrikes = 3;

    if (this.selectedPreset === 'custom') {
      moduleIds = rng.shuffle(Array.from(this.customSelectedIds));
      timeSec = Math.max(60, Math.min(1200, (parseInt(this.elTimeInput.value, 10) || 6) * 60));
      maxStrikes = Math.max(1, Math.min(5, parseInt(this.elStrikesInput.value, 10) || 3));
    } else {
      const preset = PRESETS[this.selectedPreset] || PRESETS.standard;
      timeSec = preset.timeSec;
      maxStrikes = preset.maxStrikes;
      const allIds = MODULE_CATALOG.map((m) => m.id);
      moduleIds = rng.shuffle(allIds).slice(0, preset.count);
    }

    this.activeEdgework = generateEdgework(rng);
    this.timeRemaining = timeSec;
    this.maxStrikes = maxStrikes;
    this.strikes = 0;
    this.solvedCount = 0;
    this.totalModules = moduleIds.length;
    this.lastSecondTick = Math.ceil(timeSec);

    const bomb = new BombChassis({
      moduleIds,
      rng,
      edgework: this.activeEdgework,
      maxStrikes,
      callbacks: {
        onSolved: (mod) => this._onModuleSolved(mod),
        onStrike: (mod, reason) => this._onStrike(mod, reason),
      },
    });
    this.currentBomb = bomb;
    this.scene.autoSpin = false;
    this.scene.setBomb(bomb);

    this.state = 'playing';
    this.elLobby.classList.add('hidden');
    this.elEnd.classList.add('hidden');
    this.elHud.classList.remove('hidden');
    this._updateHud();
    this._showToast(`MISSION ${code} ARMED — TAP ANY MODULE TO ZOOM`);
  }

  _handleFocusChange(mod) {
    if (mod) {
      this.elFocusTitle.textContent = mod.title.toUpperCase();
      this.elFocusPill.classList.remove('hidden');
      this.elNavBar.classList.add('hidden');
    } else {
      this.elFocusPill.classList.add('hidden');
      this.elNavBar.classList.remove('hidden');
    }
  }

  _onModuleSolved(mod) {
    this.solvedCount++;
    sound.moduleSolved();
    this._showToast(`✓ ${mod.title.toUpperCase()} DEFUSED`, 'success');
    this._updateHud();

    setTimeout(() => {
      if (this.state === 'playing' && this.scene.focusedSlot?.module === mod) {
        this.scene.unfocus();
      }
    }, 650);

    if (this.solvedCount >= this.totalModules) {
      this._winGame();
    }
  }

  _onStrike(mod, reason) {
    if (this.state !== 'playing') return;
    this.strikes++;
    sound.strike();
    this.scene.addShake(0.45);
    this.elStrikeFlash.classList.remove('hidden');
    this.elStrikeFlash.classList.add('active');
    setTimeout(() => {
      this.elStrikeFlash.classList.remove('active');
      this.elStrikeFlash.classList.add('hidden');
    }, 420);

    this._showToast(`✕ STRIKE ${this.strikes}/${this.maxStrikes}: ${mod.title}`, 'danger');
    this._updateHud();

    if (this.strikes >= this.maxStrikes) {
      this._loseGame(`Maximum strikes reached on ${mod.title}${reason ? ` (${reason})` : ''}`);
    }
  }

  _winGame() {
    this.state = 'won';
    this.scene.unfocus();
    sound.victory();
    this.currentBomb?.timerModule?.setState(this._formatTime(this.timeRemaining), this.strikes, true);

    document.getElementById('end-badge').textContent = 'BOMB DEFUSED';
    document.getElementById('end-badge').className = 'end-badge win';
    document.getElementById('end-title').textContent = 'SQUAD SURVIVED!';
    document.getElementById('end-details').innerHTML = `
      <div>Mission Code: <strong>${this.missionCode}</strong></div>
      <div>Time Remaining: <strong>${this._formatTime(this.timeRemaining)}</strong></div>
      <div>Modules Defused: <strong>${this.solvedCount} / ${this.totalModules}</strong></div>
      <div>Strikes: <strong>${this.strikes}</strong></div>
    `;
    setTimeout(() => this.elEnd.classList.remove('hidden'), 600);
  }

  _loseGame(cause) {
    this.state = 'lost';
    this.scene.unfocus();
    sound.explode();
    this.scene.addShake(1.1);
    this.currentBomb?.triggerExplosion();

    document.getElementById('end-badge').textContent = 'DETONATION';
    document.getElementById('end-badge').className = 'end-badge lose';
    document.getElementById('end-title').textContent = 'BOOM! MISSION FAILED';
    document.getElementById('end-details').innerHTML = `
      <div>Cause: <strong>${cause}</strong></div>
      <div>Mission Code: <strong>${this.missionCode}</strong></div>
      <div>Modules Defused: <strong>${this.solvedCount} / ${this.totalModules}</strong></div>
      <div>Serial #: <strong>${this.activeEdgework?.serial || '—'}</strong></div>
    `;
    setTimeout(() => this.elEnd.classList.remove('hidden'), 950);
  }

  _showToast(msg, kind = 'info') {
    this.elToast.textContent = msg;
    this.elToast.className = `toast-banner ${kind}`;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.elToast.classList.add('hidden');
    }, 2600);
  }

  _formatTime(sec) {
    const clamped = Math.max(0, sec);
    if (clamped < 60) {
      const s = Math.floor(clamped);
      const cs = Math.floor((clamped - s) * 100);
      return `${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
    }
    const mins = Math.floor(clamped / 60);
    const secs = Math.floor(clamped % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  _updateHud() {
    const tStr = this._formatTime(this.timeRemaining);
    this.elTimer.textContent = tStr;
    this.elTimer.classList.toggle('urgent', this.timeRemaining < 60);
    this.elProgress.textContent = `${this.solvedCount}/${this.totalModules}`;

    const slots = Math.max(1, this.maxStrikes - 1);
    let html = '';
    for (let i = 0; i < slots; i++) {
      html += `<span class="strike-x ${i < this.strikes ? 'lit' : ''}">✕</span>`;
    }
    this.elStrikes.innerHTML = html;

    if (this.currentBomb?.timerModule) {
      this.currentBomb.timerModule.setState(tStr, this.strikes, this.state === 'won');
    }
  }

  _loop(ts) {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;

    if (this.state === 'playing') {
      const speed = 1 + this.strikes * 0.25;
      this.timeRemaining -= dt * speed;

      const secInt = Math.ceil(this.timeRemaining);
      if (secInt !== this.lastSecondTick && secInt >= 0) {
        this.lastSecondTick = secInt;
        sound.tick(this.timeRemaining < 60);
      }

      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this._updateHud();
        this._loseGame('Countdown timer reached 00.00');
      } else {
        this._updateHud();
      }
    }

    const tStr = this._formatTime(this.timeRemaining);
    this.scene.render(dt, {
      timeRemaining: this.timeRemaining,
      timeFormatted: tStr,
      strikes: this.strikes,
    });

    requestAnimationFrame((nextTs) => this._loop(nextTs));
  }
}

new BombSquadApp();
