import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { generateEdgework } from '../src/core/edgework.js';
import {
  WIRE_COLORS,
  solveWires,
  BUTTON_COLORS,
  BUTTON_LABELS,
  STRIP_COLORS,
  solveButton,
  KEYPAD_GLYPHS,
  KEYPAD_COLUMNS,
  solveKeypad,
  SIMON_COLORS,
  mapSimonColor,
  solveMemoryStage,
  MORSE_ALPHABET,
  MORSE_WORDS,
  buildMorseTimeline,
  COMPLICATED_WIRE_TABLE,
  shouldCutComplicatedWire,
  PASSWORD_WORDS,
  findMatchingPasswords,
  WIRE_SEQUENCE_RULES,
  shouldCutSequenceWire,
  MAZES,
  mazeDistance,
  MODULE_CATALOG,
} from '../src/core/rulesData.js';

console.log('Running BOMB SQUAD module verification tests...');

// 0. Catalog check
assert.equal(MODULE_CATALOG.length, 10, 'Expected exactly 10 modules in catalog');

// 1. Wires: test 200 random boards (3-6 wires)
for (let i = 0; i < 200; i++) {
  const rng = createRng(`wires-${i}`);
  const ew = generateEdgework(rng);
  const n = rng.int(3, 6);
  const wires = Array.from({ length: n }, () => rng.pick(WIRE_COLORS));
  const idx = solveWires(wires, ew);
  assert.ok(idx >= 0 && idx < n, `Wires solution out of bounds: ${idx} for len ${n}`);
}

// 2. Button: test all combinations across edgework variants
for (let i = 0; i < 40; i++) {
  const rng = createRng(`btn-${i}`);
  const ew = generateEdgework(rng);
  for (const c of BUTTON_COLORS) {
    for (const l of BUTTON_LABELS) {
      for (const s of STRIP_COLORS) {
        const res = solveButton(c, l, s, ew);
        assert.ok(res.action === 'tap' || res.action === 'hold');
        if (res.action === 'hold') {
          assert.ok(['1', '4', '5'].includes(res.releaseDigit));
        }
      }
    }
  }
}

// 3. Keypad: verify all column symbols exist in KEYPAD_GLYPHS & solver finds order
assert.equal(KEYPAD_COLUMNS.length, 6);
for (const col of KEYPAD_COLUMNS) {
  assert.equal(col.length, 7);
  for (const sym of col) {
    assert.ok(KEYPAD_GLYPHS[sym], `Missing glyph SVG for ${sym}`);
  }
  const sample = [col[5], col[1], col[6], col[0]];
  const solved = solveKeypad(sample);
  assert.deepEqual(solved, [col[0], col[1], col[5], col[6]]);
}

// 4. Simon: verify every strike/vowel/color maps to a valid color
for (const hasVowel of [true, false]) {
  for (const strikes of [0, 1, 2, 3]) {
    for (const c of SIMON_COLORS) {
      const mapped = mapSimonColor(c, hasVowel, strikes);
      assert.ok(SIMON_COLORS.includes(mapped), `Invalid simon mapping: ${mapped}`);
    }
  }
}

// 5. Memory: verify 5-stage simulation across 100 seeds
for (let i = 0; i < 100; i++) {
  const rng = createRng(`mem-${i}`);
  const history = [];
  for (let stage = 1; stage <= 5; stage++) {
    const display = rng.int(1, 4);
    const labels = rng.shuffle([1, 2, 3, 4]);
    const pos = solveMemoryStage(stage, display, labels, history);
    assert.ok(pos >= 0 && pos <= 3, `Memory invalid pos ${pos} at stage ${stage}`);
    history.push({ position: pos, label: labels[pos] });
  }
}

// 6. Morse: verify every word letter exists in alphabet, frequencies unique, timeline non-empty
const freqSet = new Set();
for (const entry of MORSE_WORDS) {
  assert.ok(!freqSet.has(entry.freq), `Duplicate Morse freq ${entry.freq}`);
  freqSet.add(entry.freq);
  for (const ch of entry.word) {
    assert.ok(MORSE_ALPHABET[ch], `Missing Morse char ${ch}`);
  }
  const tl = buildMorseTimeline(entry.word);
  assert.ok(tl.length > 5 && tl.some((e) => e.on));
}

// 7. Complicated Wires: verify all 16 combinations exist
assert.equal(Object.keys(COMPLICATED_WIRE_TABLE).length, 16);
const ewSample = generateEdgework(createRng('comp-1'));
for (let mask = 0; mask < 16; mask++) {
  const wire = {
    red: Boolean(mask & 8),
    blue: Boolean(mask & 4),
    star: Boolean(mask & 2),
    led: Boolean(mask & 1),
  };
  const res = shouldCutComplicatedWire(wire, ewSample);
  assert.equal(typeof res, 'boolean');
}

// 8. Password: verify 35 unique 5-letter uppercase words & column matcher
assert.equal(PASSWORD_WORDS.length, 35);
assert.equal(new Set(PASSWORD_WORDS).size, 35);
for (const w of PASSWORD_WORDS) {
  assert.equal(w.length, 5);
  const cols = w.split('').map((ch) => [ch]);
  assert.deepEqual(findMatchingPasswords(cols), [w]);
}

// 9. Wire Sequences: verify 9 occurrences for red/blue/black
for (const color of ['red', 'blue', 'black']) {
  assert.equal(WIRE_SEQUENCE_RULES[color].length, 9);
  for (let i = 0; i < 9; i++) {
    for (const letter of ['A', 'B', 'C']) {
      assert.equal(typeof shouldCutSequenceWire(color, i, letter), 'boolean');
    }
  }
}

// 10. Mazes: verify all 9 mazes have unique marker pairs AND every cell (0..5, 0..5) is reachable from (0,0)!
assert.equal(MAZES.length, 9);
const markerKeys = new Set();
for (const maze of MAZES) {
  const mKey = maze.markers.map(([r, c]) => `${r},${c}`).sort().join('|');
  assert.ok(!markerKeys.has(mKey), `Duplicate maze markers: ${mKey}`);
  markerKeys.add(mKey);

  let unreachable = 0;
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      const dist = mazeDistance(maze, [0, 0], [r, c]);
      if (dist < 0) unreachable++;
    }
  }
  assert.equal(unreachable, 0, `Maze #${maze.id} has ${unreachable} unreachable cells!`);
}

console.log('ALL 10 MODULES VERIFIED SUCCESSFULLY!');
