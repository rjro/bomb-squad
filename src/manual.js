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

const LANG = document.documentElement.lang?.toLowerCase().startsWith('es') ? 'es' : 'en';

const I18N = {
  en: {
    colPrefix: 'COL',
    yes: '★ YES',
    on: '💡 ON',
    none: '—',
    colors: {
      white: 'White',
      redWhite: 'Red / White',
      blueWhite: 'Blue / White',
      redBlue: 'Red & Blue',
    },
    compRules: {
      C: '<span class="rule-tag cut">C — CUT</span>',
      D: '<span class="rule-tag nocut">D — DO NOT CUT</span>',
      S: '<span class="rule-tag cond">S</span> Cut if Serial last digit is <strong>EVEN</strong>',
      P: '<span class="rule-tag cond">P</span> Cut if bomb has a <strong>PARALLEL</strong> port',
      B: '<span class="rule-tag cond">B</span> Cut if bomb has <strong>2+ BATTERIES</strong>',
    },
    ordinals: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'],
    orWord: ' or ',
    seqTitles: { red: 'Red Wires', blue: 'Blue Wires', black: 'Black Wires' },
    seqOccur: 'Occur.',
    seqCutIf: 'Cut if connected to',
    tallyNames: { red: 'RED', blue: 'BLUE', black: 'BLACK' },
    mazeLabel: 'Maze',
    pwMatches: (n) => `${n} match${n === 1 ? '' : 'es'}`,
  },
  es: {
    colPrefix: 'COL',
    yes: '★ SÍ',
    on: '💡 ENC.',
    none: '—',
    colors: {
      white: 'Blanco',
      redWhite: 'Rojo / Blanco',
      blueWhite: 'Azul / Blanco',
      redBlue: 'Rojo y Azul',
    },
    compRules: {
      C: '<span class="rule-tag cut">C — CORTAR</span>',
      D: '<span class="rule-tag nocut">D — NO CORTAR</span>',
      S: '<span class="rule-tag cond">S</span> Cortar si último dígito del Serial es <strong>PAR</strong>',
      P: '<span class="rule-tag cond">P</span> Cortar si tiene puerto <strong>PARALLEL</strong>',
      B: '<span class="rule-tag cond">B</span> Cortar si tiene <strong>2+ BATERÍAS</strong>',
    },
    ordinals: ['1.º', '2.º', '3.º', '4.º', '5.º', '6.º', '7.º', '8.º', '9.º'],
    orWord: ' o ',
    seqTitles: { red: 'Cables Rojos', blue: 'Cables Azules', black: 'Cables Negros' },
    seqOccur: 'Aparic.',
    seqCutIf: 'Cortar si conecta a',
    tallyNames: { red: 'ROJO', blue: 'AZUL', black: 'NEGRO' },
    mazeLabel: 'Laberinto',
    pwMatches: (n) => `${n} coincidencia${n === 1 ? '' : 's'}`,
  },
};

const T = I18N[LANG];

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
        <div class="keypad-col-hdr">${T.colPrefix} ${idx + 1}</div>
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
      .map(([ch, code]) => {
        const pretty = code.replaceAll('.', '•').replaceAll('-', '—');
        return `<div class="morse-char"><strong>${ch}</strong><span>${pretty}</span></div>`;
      })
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
    { key: '0000', color: `<span class="pill white">${T.colors.white}</span>`, star: false, led: false },
    { key: '0010', color: `<span class="pill white">${T.colors.white}</span>`, star: true,  led: false },
    { key: '0001', color: `<span class="pill white">${T.colors.white}</span>`, star: false, led: true },
    { key: '0011', color: `<span class="pill white">${T.colors.white}</span>`, star: true,  led: true },
    { key: '1000', color: `<span class="pill red">${T.colors.redWhite}</span>`, star: false, led: false },
    { key: '1010', color: `<span class="pill red">${T.colors.redWhite}</span>`, star: true,  led: false },
    { key: '1001', color: `<span class="pill red">${T.colors.redWhite}</span>`, star: false, led: true },
    { key: '1011', color: `<span class="pill red">${T.colors.redWhite}</span>`, star: true,  led: true },
    { key: '0100', color: `<span class="pill blue">${T.colors.blueWhite}</span>`, star: false, led: false },
    { key: '0110', color: `<span class="pill blue">${T.colors.blueWhite}</span>`, star: true,  led: false },
    { key: '0101', color: `<span class="pill blue">${T.colors.blueWhite}</span>`, star: false, led: true },
    { key: '0111', color: `<span class="pill blue">${T.colors.blueWhite}</span>`, star: true,  led: true },
    { key: '1100', color: `<span class="pill rb">${T.colors.redBlue}</span>`, star: false, led: false },
    { key: '1110', color: `<span class="pill rb">${T.colors.redBlue}</span>`, star: true,  led: false },
    { key: '1101', color: `<span class="pill rb">${T.colors.redBlue}</span>`, star: false, led: true },
    { key: '1111', color: `<span class="pill rb">${T.colors.redBlue}</span>`, star: true,  led: true },
  ];

  tbody.innerHTML = rows.map((r) => {
    const code = COMPLICATED_WIRE_TABLE[r.key];
    return `
      <tr>
        <td>${r.color}</td>
        <td class="${r.star ? 'badge-hi' : 'badge-dim'}">${r.star ? T.yes : T.none}</td>
        <td class="${r.led ? 'badge-hi' : 'badge-dim'}">${r.led ? T.on : T.none}</td>
        <td style="text-align:left;">${T.compRules[code]}</td>
      </tr>
    `;
  }).join('');
}

// 4. Render Passwords + live pattern filter
function renderPasswords() {
  const el = document.getElementById('manual-passwords');
  const filterInput = document.getElementById('pw-filter');
  const countEl = document.getElementById('pw-match-count');
  if (!el) return;

  const draw = (q = '') => {
    const clean = q.trim().toUpperCase();
    let matches = 0;
    el.innerHTML = PASSWORD_WORDS.map((word) => {
      const match = !clean || [...clean].every((ch, i) => ch === '.' || ch === '?' || ch === '*' || word[i] === ch);
      if (match) matches++;
      const cls = match ? (clean ? 'pw-word pw-hit' : 'pw-word') : 'pw-word pw-dim';
      return `<div class="${cls}">${word}</div>`;
    }).join('');
    if (countEl) {
      countEl.textContent = clean ? T.pwMatches(matches) : '';
    }
  };

  draw();
  if (filterInput) {
    filterInput.addEventListener('input', () => draw(filterInput.value));
  }
  document.getElementById('pw-clear')?.addEventListener('click', () => {
    if (filterInput) {
      filterInput.value = '';
      draw('');
    }
  });
}

// 5. Render Wire Sequences Tables + Interactive Occurrence Tally Counter
function renderWireSequences() {
  const el = document.getElementById('manual-wire-seq');
  if (!el) return;
  const configs = [
    { key: 'red', title: T.seqTitles.red, pill: 'red' },
    { key: 'blue', title: T.seqTitles.blue, pill: 'blue' },
    { key: 'black', title: T.seqTitles.black, pill: 'black' },
  ];

  el.innerHTML = configs.map(({ key, title, pill }) => {
    const rows = WIRE_SEQUENCE_RULES[key].map((letters, idx) => {
      const formatted = letters.split('').join(T.orWord);
      return `<tr data-seq-row="${key}-${idx}"><td>${T.ordinals[idx]}</td><td><strong>${formatted}</strong></td></tr>`;
    }).join('');
    return `
      <div class="seq-col-card">
        <div class="seq-col-head"><span class="pill ${pill}">${title}</span></div>
        <table class="data-table">
          <thead><tr><th>${T.seqOccur}</th><th>${T.seqCutIf}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }).join('');

  const counts = { red: 0, blue: 0, black: 0 };
  const updateCounts = () => {
    ['red', 'blue', 'black'].forEach((c) => {
      const btn = document.getElementById(`tally-${c}`);
      if (btn) btn.textContent = `${T.tallyNames[c]}: ${counts[c]}`;
      for (let i = 0; i < 9; i++) {
        const row = document.querySelector(`[data-seq-row="${c}-${i}"]`);
        if (row) {
          row.classList.toggle('seq-next', i === counts[c]);
          row.classList.toggle('seq-done', i < counts[c]);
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
    inner += `<rect x="${pad}" y="${pad}" width="${cell * 6}" height="${cell * 6}" rx="3" fill="#fcfaf4" stroke="#181d24" stroke-width="3.6"/>`;

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const cx = pad + c * cell + cell / 2;
        const cy = pad + r * cell + cell / 2;
        inner += `<circle cx="${cx}" cy="${cy}" r="2.3" fill="#9aa4b2"/>`;
      }
    }

    for (const [mr, mc] of m.markers) {
      const cx = pad + mc * cell + cell / 2;
      const cy = pad + mr * cell + cell / 2;
      inner += `<circle cx="${cx}" cy="${cy}" r="${cell * 0.37}" fill="rgba(25,168,73,0.12)" stroke="#16a34a" stroke-width="3.2"/>`;
    }

    for (const [r, c] of m.vWalls) {
      const x = pad + (c + 1) * cell;
      const y1 = pad + r * cell;
      const y2 = y1 + cell;
      inner += `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#181d24" stroke-width="3.4" stroke-linecap="round"/>`;
    }

    for (const [r, c] of m.hWalls) {
      const y = pad + (r + 1) * cell;
      const x1 = pad + c * cell;
      const x2 = x1 + cell;
      inner += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#181d24" stroke-width="3.4" stroke-linecap="round"/>`;
    }

    return `
      <div class="maze-card">
        <div class="maze-card-title">${T.mazeLabel} #${m.id}</div>
        <svg viewBox="0 0 ${size} ${size}">${inner}</svg>
      </div>
    `;
  }).join('');
}

// 7. Interactive Memory Scratchpad Reset + Scroll-Spy Active Nav Highlighting
function setupInteractions() {
  document.getElementById('mem-reset')?.addEventListener('click', () => {
    document.querySelectorAll('.mem-note').forEach((inp) => { inp.value = ''; });
  });

  const navLinks = Array.from(document.querySelectorAll('.sticky-nav .nav-link'));
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            navLinks.forEach((a) => {
              const active = a.getAttribute('href') === id;
              a.classList.toggle('active', active);
              if (active) {
                a.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
              }
            });
          }
        });
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0.01 }
    );
    sections.forEach((s) => observer.observe(s));
  }
}

renderKeypad();
renderMorse();
renderComplicatedWires();
renderPasswords();
renderWireSequences();
renderMazes();
setupInteractions();
