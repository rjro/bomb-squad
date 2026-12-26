import './styles/manual.css';
import {
  KEYPAD_GLYPHS,
  KEYPAD_COLUMNS,
  MORSE_ALPHABET,
  MORSE_WORDS,
  COMPLICATED_WIRE_TABLE,
  PASSWORD_WORDS,
  WIRE_SEQUENCE_RULES,
  MAZES,
} from './core/rulesData.js';

// 1. Render Keypad 6 Columns directly from KEYPAD_GLYPHS + KEYPAD_COLUMNS
function renderKeypad() {
  const el = document.getElementById('manual-keypad');
  if (!el) return;
  el.innerHTML = KEYPAD_COLUMNS.map((col, idx) => {
    const cells = col.map((symId) => {
      const g = KEYPAD_GLYPHS[symId];
      return `
        <div class="keypad-cell" title="${g.name}">
          <svg viewBox="0 0 100 100" aria-label="${g.name}">${g.svg}</svg>
        </div>
      `;
    }).join('');
    return `
      <div class="keypad-col">
        <div class="keypad-col-hdr">COL ${idx + 1}</div>
        ${cells}
      </div>
    `;
  }).join('');
}

// 2. Render Morse Alphabet + Word Frequencies
function renderMorse() {
  const alphaEl = document.getElementById('manual-morse-alpha');
  if (alphaEl) {
    alphaEl.innerHTML = Object.entries(MORSE_ALPHABET)
      .map(([ch, code]) => `<div class="morse-char"><strong>${ch}</strong><span>${code}</span></div>`)
      .join('');
  }
  const wordsEl = document.getElementById('manual-morse-words');
  if (wordsEl) {
    wordsEl.innerHTML = MORSE_WORDS.map(
      ({ word, freq }) => `<div class="morse-word-card"><strong>${word}</strong><span>${freq} MHz</span></div>`
    ).join('');
  }
}

// 3. Render Complicated Wires 16-row Reference Table
function renderComplicatedWires() {
  const tbody = document.getElementById('manual-comp-wires-body');
  if (!tbody) return;
  const rows = [
    { key: '0000', color: '<span class="pill white">White</span>', star: false, led: false },
    { key: '0010', color: '<span class="pill white">White</span>', star: true,  led: false },
    { key: '0001', color: '<span class="pill white">White</span>', star: false, led: true },
    { key: '0011', color: '<span class="pill white">White</span>', star: true,  led: true },
    { key: '1000', color: '<span class="pill red">Red / White</span>', star: false, led: false },
    { key: '1010', color: '<span class="pill red">Red / White</span>', star: true,  led: false },
    { key: '1001', color: '<span class="pill red">Red / White</span>', star: false, led: true },
    { key: '1011', color: '<span class="pill red">Red / White</span>', star: true,  led: true },
    { key: '0100', color: '<span class="pill blue">Blue / White</span>', star: false, led: false },
    { key: '0110', color: '<span class="pill blue">Blue / White</span>', star: true,  led: false },
    { key: '0101', color: '<span class="pill blue">Blue / White</span>', star: false, led: true },
    { key: '0111', color: '<span class="pill blue">Blue / White</span>', star: true,  led: true },
    { key: '1100', color: '<span class="pill rb">Red &amp; Blue</span>', star: false, led: false },
    { key: '1110', color: '<span class="pill rb">Red &amp; Blue</span>', star: true,  led: false },
    { key: '1101', color: '<span class="pill rb">Red &amp; Blue</span>', star: false, led: true },
    { key: '1111', color: '<span class="pill rb">Red &amp; Blue</span>', star: true,  led: true },
  ];

  const LABELS = {
    C: '<strong style="color:#16803c">C — CUT</strong>',
    D: '<strong style="color:#c42b23">D — DO NOT CUT</strong>',
    S: '<strong>S</strong> — Serial last digit EVEN',
    P: '<strong>P</strong> — Bomb has PARALLEL port',
    B: '<strong>B</strong> — Bomb has 2+ BATTERIES',
  };

  tbody.innerHTML = rows.map((r) => {
    const code = COMPLICATED_WIRE_TABLE[r.key];
    return `
      <tr>
        <td>${r.color}</td>
        <td>${r.star ? '★ YES' : '—'}</td>
        <td>${r.led ? '💡 ON' : '—'}</td>
        <td style="text-align:left;">${LABELS[code]}</td>
      </tr>
    `;
  }).join('');
}

// 4. Render Passwords + Optional quick filter for mobile experts
function renderPasswords() {
  const el = document.getElementById('manual-passwords');
  const filterInput = document.getElementById('pw-filter');
  if (!el) return;

  const draw = (q = '') => {
    const clean = q.trim().toUpperCase();
    el.innerHTML = PASSWORD_WORDS.map((word) => {
      const match = !clean || [...clean].every((ch, i) => ch === '.' || ch === '?' || word[i] === ch);
      const style = match ? '' : 'opacity:0.2;';
      return `<div class="pw-word" style="${style}">${word}</div>`;
    }).join('');
  };

  draw();
  if (filterInput) {
    filterInput.addEventListener('input', () => draw(filterInput.value));
  }
}

// 5. Render Wire Sequences Tables + Interactive Occurrence Tally Counter
function renderWireSequences() {
  const el = document.getElementById('manual-wire-seq');
  if (!el) return;
  const ordinals = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
  const configs = [
    { key: 'red', title: 'Red Wires', pill: 'red' },
    { key: 'blue', title: 'Blue Wires', pill: 'blue' },
    { key: 'black', title: 'Black Wires', pill: 'black' },
  ];

  el.innerHTML = configs.map(({ key, title, pill }) => {
    const rows = WIRE_SEQUENCE_RULES[key].map((letters, idx) => {
      const formatted = letters.split('').join(' or ');
      return `<tr data-seq-row="${key}-${idx}"><td>${ordinals[idx]}</td><td><strong>${formatted}</strong></td></tr>`;
    }).join('');
    return `
      <div>
        <div style="margin-bottom:4px;"><span class="pill ${pill}">${title}</span></div>
        <table class="data-table">
          <thead><tr><th>Occur.</th><th>Cut if connected to</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }).join('');

  // Optional tap-to-tally helper for mobile experts without pen & paper
  const counts = { red: 0, blue: 0, black: 0 };
  const updateCounts = () => {
    ['red', 'blue', 'black'].forEach((c) => {
      const btn = document.getElementById(`tally-${c}`);
      if (btn) btn.textContent = `${c.toUpperCase()}: ${counts[c]}`;
      for (let i = 0; i < 9; i++) {
        const row = document.querySelector(`[data-seq-row="${c}-${i}"]`);
        if (row) {
          row.style.background = i === counts[c] ? '#fff0b3' : i < counts[c] ? '#e6e0cf' : '';
          row.style.opacity = i < counts[c] ? '0.55' : '1';
        }
      }
    });
  };
  ['red', 'blue', 'black'].forEach((c) => {
    document.getElementById(`tally-${c}`)?.addEventListener('click', () => {
      counts[c] = (counts[c] + 1) % 10;
      updateCounts();
    });
  });
  document.getElementById('tally-reset')?.addEventListener('click', () => {
    counts.red = 0; counts.blue = 0; counts.black = 0;
    updateCounts();
  });
  updateCounts();
}

// 6. Render All 9 Mazes as Crisp SVGs Directly from MAZES
function renderMazes() {
  const el = document.getElementById('manual-mazes');
  if (!el) return;

  const size = 180;
  const pad = 12;
  const cell = (size - pad * 2) / 6;

  el.innerHTML = MAZES.map((m) => {
    let inner = '';
    // Outer border
    inner += `<rect x="${pad}" y="${pad}" width="${cell * 6}" height="${cell * 6}" fill="#faf8f2" stroke="#181d24" stroke-width="3.5"/>`;

    // Cell center dots
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const cx = pad + c * cell + cell / 2;
        const cy = pad + r * cell + cell / 2;
        inner += `<circle cx="${cx}" cy="${cy}" r="2.2" fill="#8b95a3"/>`;
      }
    }

    // Green landmark circles
    for (const [mr, mc] of m.markers) {
      const cx = pad + mc * cell + cell / 2;
      const cy = pad + mr * cell + cell / 2;
      inner += `<circle cx="${cx}" cy="${cy}" r="${cell * 0.36}" fill="none" stroke="#19a849" stroke-width="3"/>`;
    }

    // Vertical walls (right of r, c)
    for (const [r, c] of m.vWalls) {
      const x = pad + (c + 1) * cell;
      const y1 = pad + r * cell;
      const y2 = y1 + cell;
      inner += `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#181d24" stroke-width="3.2" stroke-linecap="round"/>`;
    }

    // Horizontal walls (below r, c)
    for (const [r, c] of m.hWalls) {
      const y = pad + (r + 1) * cell;
      const x1 = pad + c * cell;
      const x2 = x1 + cell;
      inner += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#181d24" stroke-width="3.2" stroke-linecap="round"/>`;
    }

    return `
      <div class="maze-card">
        <div class="maze-card-title">Maze #${m.id}</div>
        <svg viewBox="0 0 ${size} ${size}">${inner}</svg>
      </div>
    `;
  }).join('');
}

// 7. Interactive Memory Scratchpad Reset
function setupMemoryScratch() {
  document.getElementById('mem-reset')?.addEventListener('click', () => {
    document.querySelectorAll('.mem-note').forEach((inp) => { inp.value = ''; });
  });
}

renderKeypad();
renderMorse();
renderComplicatedWires();
renderPasswords();
renderWireSequences();
renderMazes();
setupMemoryScratch();
