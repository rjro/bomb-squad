// SINGLE SOURCE OF TRUTH for all 10 BOMB SQUAD modules.
// Used identically by the 3D Three.js game, the Expert Manual (manual.html), and verification tests.

// ============================================================================
// 1. WIRES
// ============================================================================
export const WIRE_COLORS = ['red', 'blue', 'yellow', 'white', 'black'];

export const WIRE_COLOR_HEX = {
  red: 0xd62828,
  blue: 0x1d6fe8,
  yellow: 0xf4c430,
  white: 0xe9ecef,
  black: 0x22262c,
};

export function solveWires(wires, edgework) {
  const n = wires.length;
  const count = (c) => wires.filter((w) => w === c).length;
  const lastIndex = (c) => wires.lastIndexOf(c);
  const lastDigitOdd = edgework.lastDigitOdd;

  if (n === 3) {
    if (count('red') === 0) return 1; // 2nd wire
    if (wires[n - 1] === 'white') return n - 1; // last wire
    if (count('blue') > 1) return lastIndex('blue'); // last blue wire
    return n - 1; // last wire
  }
  if (n === 4) {
    if (count('red') > 1 && lastDigitOdd) return lastIndex('red');
    if (wires[n - 1] === 'yellow' && count('red') === 0) return 0; // 1st wire
    if (count('blue') === 1) return 0; // 1st wire
    if (count('yellow') > 1) return n - 1; // last wire
    return 1; // 2nd wire
  }
  if (n === 5) {
    if (wires[n - 1] === 'black' && lastDigitOdd) return 3; // 4th wire
    if (count('red') === 1 && count('yellow') > 1) return 0; // 1st wire
    if (count('black') === 0) return 1; // 2nd wire
    return 0; // 1st wire
  }
  if (n === 6) {
    if (count('yellow') === 0 && lastDigitOdd) return 2; // 3rd wire
    if (count('yellow') === 1 && count('white') > 1) return 3; // 4th wire
    if (count('red') === 0) return n - 1; // last wire
    return 3; // 4th wire
  }
  throw new Error(`Unsupported wire count: ${n}`);
}

// ============================================================================
// 2. THE BUTTON
// ============================================================================
export const BUTTON_COLORS = ['red', 'blue', 'white', 'yellow'];
export const BUTTON_LABELS = ['ABORT', 'DETONATE', 'HOLD', 'PRESS'];
export const STRIP_COLORS = ['blue', 'white', 'yellow', 'red'];

export const BUTTON_COLOR_HEX = {
  red: 0xd92626,
  blue: 0x1d6ce0,
  white: 0xe8edf2,
  yellow: 0xf2c12e,
};

export const STRIP_COLOR_HEX = {
  blue: 0x2299ff,
  white: 0xf5f9ff,
  yellow: 0xffd52e,
  red: 0xff3b3b,
};

/**
 * Returns { action: 'tap' | 'hold', releaseDigit: '4' | '1' | '5' | null }
 */
export function solveButton(color, label, stripColor, edgework) {
  let action = 'hold';
  if (color === 'blue' && label === 'ABORT') {
    action = 'hold';
  } else if (edgework.batteries > 1 && label === 'DETONATE') {
    action = 'tap';
  } else if (color === 'white' && edgework.hasLitIndicator('CAR')) {
    action = 'hold';
  } else if (edgework.batteries > 2 && edgework.hasLitIndicator('FRK')) {
    action = 'tap';
  } else if (color === 'yellow') {
    action = 'hold';
  } else if (color === 'red' && label === 'HOLD') {
    action = 'tap';
  } else {
    action = 'hold';
  }

  let releaseDigit = null;
  if (action === 'hold') {
    if (stripColor === 'blue') releaseDigit = '4';
    else if (stripColor === 'white') releaseDigit = '1';
    else if (stripColor === 'yellow') releaseDigit = '5';
    else releaseDigit = '1';
  }
  return { action, releaseDigit };
}

// ============================================================================
// 3. KEYPAD SYMBOLS
// 27 crisp, distinct geometric/tactical glyphs drawn in a 100x100 SVG viewBox.
// Both 3D keycap CanvasTextures and manual.html SVGs render these exact shapes.
// ============================================================================
export const KEYPAD_GLYPHS = {
  balloon: {
    name: 'Balloon',
    svg: `<circle cx="50" cy="38" r="22" fill="none" stroke="currentColor" stroke-width="7"/>
          <line x1="50" y1="60" x2="50" y2="88" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <line x1="36" y1="74" x2="64" y2="74" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>`,
  },
  pyramid: {
    name: 'Apex',
    svg: `<path d="M22 82 L50 18 L78 82" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>
          <line x1="34" y1="58" x2="66" y2="58" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <line x1="50" y1="18" x2="50" y2="42" stroke="currentColor" stroke-width="6"/>`,
  },
  lambda: {
    name: 'Lambda',
    svg: `<path d="M26 82 L54 20 M42 46 L74 82" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <line x1="38" y1="20" x2="64" y2="20" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`,
  },
  bolt: {
    name: 'Lightning',
    svg: `<path d="M62 14 L30 52 L54 52 L38 86" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  squid: {
    name: 'Trident',
    svg: `<path d="M24 78 L34 38 L50 54 L66 38 L76 78" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="50" y1="16" x2="50" y2="82" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`,
  },
  hookH: {
    name: 'Hook H',
    svg: `<path d="M28 18 L28 82 M72 18 L72 68 Q72 82 58 82" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <line x1="28" y1="50" x2="72" y2="50" stroke="currentColor" stroke-width="7"/>`,
  },
  crescentDot: {
    name: 'Reverse C',
    svg: `<path d="M32 24 C66 24 72 76 32 76" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <circle cx="44" cy="50" r="6" fill="currentColor"/>`,
  },
  euro: {
    name: 'Double E',
    svg: `<path d="M72 24 C30 24 30 76 72 76" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <line x1="22" y1="44" x2="64" y2="44" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
          <line x1="22" y1="58" x2="64" y2="58" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
          <circle cx="42" cy="14" r="4.5" fill="currentColor"/>
          <circle cx="58" cy="14" r="4.5" fill="currentColor"/>`,
  },
  loopQ: {
    name: 'Curly Q',
    svg: `<path d="M68 24 C34 20 26 48 48 56 C70 64 62 86 30 80" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <circle cx="52" cy="36" r="6" fill="none" stroke="currentColor" stroke-width="5"/>`,
  },
  hollowStar: {
    name: 'Hollow Star',
    svg: `<polygon points="50,14 60,38 86,38 65,54 73,82 50,65 27,82 35,54 14,38 40,38" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/>`,
  },
  upsideQ: {
    name: 'Inverted ?',
    svg: `<circle cx="50" cy="20" r="5.5" fill="currentColor"/>
          <path d="M50 34 L50 48 C50 62 32 62 32 74 C32 84 64 86 68 72" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`,
  },
  copyright: {
    name: 'Target C',
    svg: `<circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" stroke-width="6.5"/>
          <path d="M62 38 A18 18 0 1 0 62 62" fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round"/>`,
  },
  crownW: {
    name: 'Crown',
    svg: `<path d="M18 32 L30 76 L50 44 L70 76 L82 32" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="22" y1="22" x2="78" y2="22" stroke="currentColor" stroke-width="5" stroke-dasharray="10 8" stroke-linecap="round"/>`,
  },
  doubleK: {
    name: 'Mirror K',
    svg: `<line x1="36" y1="18" x2="36" y2="82" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <line x1="64" y1="18" x2="64" y2="82" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <path d="M36 50 L64 26 M36 50 L64 74" fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round"/>`,
  },
  brokenThree: {
    name: 'Broken 3',
    svg: `<path d="M26 24 L68 24 L46 48 C72 48 72 80 30 80" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  flatSix: {
    name: 'Flat 6',
    svg: `<path d="M68 22 C36 22 28 46 28 62 C28 78 40 84 52 84 C66 84 74 74 74 62 C74 50 62 44 48 44 C36 44 28 52 28 62" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`,
  },
  pilcrow: {
    name: 'Paragraph',
    svg: `<path d="M46 52 C26 52 26 20 46 20 L70 20 M52 20 L52 84 M66 20 L66 84" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`,
  },
  btGlyph: {
    name: 'Cross B',
    svg: `<line x1="36" y1="16" x2="36" y2="84" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <line x1="20" y1="26" x2="54" y2="26" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <path d="M36 48 L58 48 C74 48 74 82 54 82 L36 82" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`,
  },
  smiley: {
    name: 'Smiley',
    svg: `<circle cx="34" cy="34" r="6" fill="currentColor"/>
          <circle cx="66" cy="34" r="6" fill="currentColor"/>
          <path d="M22 56 Q50 86 78 56" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <path d="M44 70 L50 84 L56 70" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>`,
  },
  psi: {
    name: 'Psi',
    svg: `<line x1="50" y1="16" x2="50" y2="84" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <path d="M22 28 C22 62 78 62 78 28" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <line x1="34" y1="84" x2="66" y2="84" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`,
  },
  openC: {
    name: 'Forward C',
    svg: `<path d="M68 24 C32 24 28 76 68 76" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <circle cx="56" cy="50" r="6" fill="currentColor"/>`,
  },
  dragon: {
    name: 'Serpent',
    svg: `<path d="M26 24 C56 24 68 40 44 52 C26 60 32 82 64 78" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <path d="M66 18 L76 28 M56 66 L76 82" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>`,
  },
  filledStar: {
    name: 'Solid Star',
    svg: `<polygon points="50,14 60,38 86,38 65,54 73,82 50,65 27,82 35,54 14,38 40,38" fill="currentColor"/>`,
  },
  stitch: {
    name: 'Tracks',
    svg: `<line x1="20" y1="30" x2="80" y2="30" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <line x1="20" y1="70" x2="80" y2="70" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
          <line x1="36" y1="18" x2="28" y2="82" stroke="currentColor" stroke-width="6.5" stroke-linecap="round"/>
          <line x1="70" y1="18" x2="62" y2="82" stroke="currentColor" stroke-width="6.5" stroke-linecap="round"/>`,
  },
  ae: {
    name: 'AE',
    svg: `<path d="M16 80 L38 20 L52 80 M24 58 L46 58" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M82 22 L52 22 L52 78 L82 78 M52 50 L76 50" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  archN: {
    name: 'Arch N',
    svg: `<path d="M24 80 L24 38 C24 20 50 20 50 38 L50 80 M50 48 C50 28 76 28 76 48 L76 80" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`,
  },
  omega: {
    name: 'Omega',
    svg: `<path d="M18 80 L36 80 C20 64 20 22 50 22 C80 22 80 64 64 80 L82 80" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
};

export const KEYPAD_COLUMNS = [
  ['balloon', 'pyramid', 'lambda', 'bolt', 'squid', 'hookH', 'crescentDot'],
  ['euro', 'balloon', 'crescentDot', 'loopQ', 'hollowStar', 'hookH', 'upsideQ'],
  ['copyright', 'crownW', 'loopQ', 'doubleK', 'brokenThree', 'lambda', 'hollowStar'],
  ['flatSix', 'pilcrow', 'btGlyph', 'squid', 'doubleK', 'upsideQ', 'smiley'],
  ['psi', 'smiley', 'btGlyph', 'openC', 'pilcrow', 'dragon', 'filledStar'],
  ['flatSix', 'euro', 'stitch', 'ae', 'psi', 'archN', 'omega'],
];

export function solveKeypad(symbols) {
  const matches = KEYPAD_COLUMNS.filter((col) => symbols.every((s) => col.includes(s)));
  if (matches.length === 0) return null;
  const col = matches[0];
  return symbols.slice().sort((a, b) => col.indexOf(a) - col.indexOf(b));
}

// ============================================================================
// 4. SIMON SAYS
// ============================================================================
export const SIMON_COLORS = ['red', 'blue', 'green', 'yellow'];

export const SIMON_MAPS = {
  vowel: [
    { red: 'blue', blue: 'red', green: 'yellow', yellow: 'green' }, // 0 strikes
    { red: 'yellow', blue: 'green', green: 'blue', yellow: 'red' }, // 1 strike
    { red: 'green', blue: 'red', green: 'yellow', yellow: 'blue' }, // 2+ strikes
  ],
  noVowel: [
    { red: 'blue', blue: 'yellow', green: 'green', yellow: 'red' }, // 0 strikes
    { red: 'red', blue: 'blue', green: 'yellow', yellow: 'green' }, // 1 strike
    { red: 'yellow', blue: 'green', green: 'blue', yellow: 'red' }, // 2+ strikes
  ],
};

export function mapSimonColor(flashedColor, hasVowel, strikes) {
  const table = hasVowel ? SIMON_MAPS.vowel : SIMON_MAPS.noVowel;
  const idx = Math.min(2, Math.max(0, strikes));
  return table[idx][flashedColor];
}

// ============================================================================
// 5. MEMORY
// ============================================================================
/**
 * Evaluates which button index (0..3) must be pressed for a stage (1..5).
 * history: array of { position: 0..3, label: 1..4 } for completed stages.
 */
export function solveMemoryStage(stage, display, labels, history) {
  const posOfLabel = (lbl) => labels.indexOf(lbl);

  if (stage === 1) {
    if (display === 1) return 1; // pos 2
    if (display === 2) return 1; // pos 2
    if (display === 3) return 2; // pos 3
    return 3; // pos 4
  }
  if (stage === 2) {
    if (display === 1) return posOfLabel(4);
    if (display === 2) return history[0].position;
    if (display === 3) return 0; // pos 1
    return history[0].position;
  }
  if (stage === 3) {
    if (display === 1) return posOfLabel(history[1].label);
    if (display === 2) return posOfLabel(history[0].label);
    if (display === 3) return 2; // pos 3
    return posOfLabel(4);
  }
  if (stage === 4) {
    if (display === 1) return history[0].position;
    if (display === 2) return 0; // pos 1
    if (display === 3) return history[1].position;
    return history[1].position;
  }
  // stage 5
  if (display === 1) return posOfLabel(history[0].label);
  if (display === 2) return posOfLabel(history[1].label);
  if (display === 3) return posOfLabel(history[3].label);
  return posOfLabel(history[2].label);
}

// ============================================================================
// 6. MORSE CODE
// ============================================================================
export const MORSE_ALPHABET = {
  A: '.-',   B: '-...', C: '-.-.', D: '-..',  E: '.',
  F: '..-.', G: '--.',  H: '....', I: '..',   J: '.---',
  K: '-.-',  L: '.-..', M: '--',   N: '-.',   O: '---',
  P: '.--.', Q: '--.-', R: '.-.',  S: '...',  T: '-',
  U: '..-',  V: '...-', W: '.--',  X: '-..-', Y: '-.--',
  Z: '--..',
};

export const MORSE_WORDS = [
  { word: 'SHELL',  freq: '3.505' },
  { word: 'HALLS',  freq: '3.515' },
  { word: 'SLICK',  freq: '3.522' },
  { word: 'TRICK',  freq: '3.532' },
  { word: 'BOXES',  freq: '3.535' },
  { word: 'LEAKS',  freq: '3.542' },
  { word: 'STROBE', freq: '3.545' },
  { word: 'BISTRO', freq: '3.552' },
  { word: 'FLICK',  freq: '3.555' },
  { word: 'BOMBS',  freq: '3.565' },
  { word: 'BREAK',  freq: '3.572' },
  { word: 'BRICK',  freq: '3.575' },
  { word: 'STEAK',  freq: '3.582' },
  { word: 'STING',  freq: '3.592' },
  { word: 'VECTOR', freq: '3.595' },
  { word: 'BEATS',  freq: '3.600' },
];

export const MORSE_FREQUENCIES = MORSE_WORDS.map((w) => w.freq);

export function buildMorseTimeline(word) {
  // Unit = 1. Dot=1 on, Dash=3 on, intra-symbol=1 off, letter gap=3 off, word gap=7 off
  const events = [];
  for (let wi = 0; wi < word.length; wi++) {
    const code = MORSE_ALPHABET[word[wi]];
    for (let si = 0; si < code.length; si++) {
      events.push({ on: true, units: code[si] === '-' ? 3 : 1 });
      if (si < code.length - 1) {
        events.push({ on: false, units: 1 });
      }
    }
    if (wi < word.length - 1) {
      events.push({ on: false, units: 3 });
    }
  }
  events.push({ on: false, units: 7 });
  return events;
}

// ============================================================================
// 7. COMPLICATED WIRES
// Bit key: `${red?1:0}${blue?1:0}${star?1:0}${led?1:0}`
// ============================================================================
export const COMPLICATED_WIRE_TABLE = {
  '0000': 'C',
  '0010': 'C',
  '0001': 'D',
  '0011': 'B',
  '1000': 'S',
  '1010': 'C',
  '1001': 'B',
  '1011': 'B',
  '0100': 'S',
  '0110': 'D',
  '0101': 'P',
  '0111': 'P',
  '1100': 'S',
  '1110': 'P',
  '1101': 'S',
  '1111': 'D',
};

export function shouldCutComplicatedWire(wire, edgework) {
  const key = `${wire.red ? 1 : 0}${wire.blue ? 1 : 0}${wire.star ? 1 : 0}${wire.led ? 1 : 0}`;
  const code = COMPLICATED_WIRE_TABLE[key];
  if (code === 'C') return true;
  if (code === 'D') return false;
  if (code === 'S') return !edgework.lastDigitOdd;
  if (code === 'P') return edgework.hasPort('PARALLEL');
  if (code === 'B') return edgework.batteries >= 2;
  return false;
}

// ============================================================================
// 8. PASSWORD
// ============================================================================
export const PASSWORD_WORDS = [
  'ABOUT', 'AFTER', 'AGAIN', 'BELOW', 'COULD',
  'EVERY', 'FIRST', 'FOUND', 'GREAT', 'HOUSE',
  'LARGE', 'LEARN', 'NEVER', 'OTHER', 'PLACE',
  'PLANT', 'POINT', 'RIGHT', 'SMALL', 'SOUND',
  'SPELL', 'STILL', 'STUDY', 'THEIR', 'THERE',
  'THESE', 'THING', 'THINK', 'THREE', 'WATER',
  'WHERE', 'WHICH', 'WORLD', 'WOULD', 'WRITE',
];

export function findMatchingPasswords(columns) {
  return PASSWORD_WORDS.filter((word) => {
    for (let i = 0; i < 5; i++) {
      if (!columns[i].includes(word[i])) return false;
    }
    return true;
  });
}

// ============================================================================
// 9. WIRE SEQUENCES
// Index 0 = 1st occurrence ... Index 8 = 9th occurrence
// ============================================================================
export const WIRE_SEQUENCE_RULES = {
  red:   ['C', 'B', 'A', 'AC', 'B', 'AC', 'ABC', 'AB', 'B'],
  blue:  ['B', 'AC', 'B', 'A', 'B', 'BC', 'C', 'AC', 'A'],
  black: ['ABC', 'AC', 'B', 'AC', 'B', 'BC', 'AB', 'C', 'C'],
};

export function shouldCutSequenceWire(color, occurrenceIndex, targetLetter) {
  const rule = WIRE_SEQUENCE_RULES[color][occurrenceIndex];
  return rule ? rule.includes(targetLetter) : false;
}

// ============================================================================
// 10. MAZE (9 deterministic 6x6 perfect spanning-tree mazes)
// Coordinates: row 0..5 (top to bottom), col 0..5 (left to right)
// Guaranteed 100% connected (every cell reachable from every other cell).
// ============================================================================
function buildPerfectMaze(id, seed, markers) {
  let s = seed >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Start with all internal walls present, carve a spanning tree via randomized DFS
  const vWallSet = new Set(); // "r,c" wall right of (r, c)
  const hWallSet = new Set(); // "r,c" wall below (r, c)
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if (c < 5) vWallSet.add(`${r},${c}`);
      if (r < 5) hWallSet.add(`${r},${c}`);
    }
  }

  const visited = Array.from({ length: 6 }, () => Array(6).fill(false));
  const stack = [[Math.floor(rand() * 6), Math.floor(rand() * 6)]];
  visited[stack[0][0]][stack[0][1]] = true;

  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  while (stack.length > 0) {
    const [r, c] = stack[stack.length - 1];
    const neighbors = [];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 6 && nc >= 0 && nc < 6 && !visited[nr][nc]) {
        neighbors.push([nr, nc, dr, dc]);
      }
    }
    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }
    const [nr, nc, dr, dc] = neighbors[Math.floor(rand() * neighbors.length)];
    if (dr === 1) hWallSet.delete(`${r},${c}`);
    else if (dr === -1) hWallSet.delete(`${nr},${c}`);
    else if (dc === 1) vWallSet.delete(`${r},${c}`);
    else if (dc === -1) vWallSet.delete(`${r},${nc}`);
    visited[nr][nc] = true;
    stack.push([nr, nc]);
  }

  // Remove 2 extra walls so each maze has a couple of tactical loops (feels great to navigate)
  const vAll = Array.from(vWallSet);
  const hAll = Array.from(hWallSet);
  if (vAll.length > 0) vWallSet.delete(vAll[Math.floor(rand() * vAll.length)]);
  if (hAll.length > 0) hWallSet.delete(hAll[Math.floor(rand() * hAll.length)]);

  const parse = (set) => Array.from(set).map((k) => k.split(',').map(Number));
  return {
    id,
    markers,
    vWalls: parse(vWallSet),
    hWalls: parse(hWallSet),
  };
}

export const MAZES = [
  buildPerfectMaze(1, 104729, [[1, 0], [2, 5]]),
  buildPerfectMaze(2, 224737, [[3, 1], [1, 4]]),
  buildPerfectMaze(3, 350377, [[3, 3], [3, 5]]),
  buildPerfectMaze(4, 479909, [[0, 0], [3, 0]]),
  buildPerfectMaze(5, 611953, [[2, 4], [5, 3]]),
  buildPerfectMaze(6, 746773, [[0, 4], [4, 2]]),
  buildPerfectMaze(7, 882377, [[0, 1], [5, 1]]),
  buildPerfectMaze(8, 999983, [[0, 3], [3, 2]]),
  buildPerfectMaze(9, 1299709, [[1, 2], [4, 0]]),
];

export function canMoveInMaze(maze, r, c, dr, dc) {
  const nr = r + dr;
  const nc = c + dc;
  if (nr < 0 || nr > 5 || nc < 0 || nc > 5) return false;
  if (dr === 1) {
    // Moving down: check hWall below (r, c)
    return !maze.hWalls.some(([wr, wc]) => wr === r && wc === c);
  }
  if (dr === -1) {
    // Moving up: check hWall below (r-1, c)
    return !maze.hWalls.some(([wr, wc]) => wr === nr && wc === c);
  }
  if (dc === 1) {
    // Moving right: check vWall right of (r, c)
    return !maze.vWalls.some(([wr, wc]) => wr === r && wc === c);
  }
  if (dc === -1) {
    // Moving left: check vWall right of (r, c-1)
    return !maze.vWalls.some(([wr, wc]) => wr === r && wc === nc);
  }
  return false;
}

export function mazeDistance(maze, start, goal) {
  const visited = new Set([`${start[0]},${start[1]}`]);
  const queue = [[start[0], start[1], 0]];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (queue.length > 0) {
    const [r, c, d] = queue.shift();
    if (r === goal[0] && c === goal[1]) return d;
    for (const [dr, dc] of dirs) {
      if (canMoveInMaze(maze, r, c, dr, dc)) {
        const key = `${r + dr},${c + dc}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push([r + dr, c + dc, d + 1]);
        }
      }
    }
  }
  return -1;
}

// ============================================================================
// EDGEWORK CONSTANTS
// ============================================================================
export const INDICATOR_LABELS = ['SND', 'CLR', 'CAR', 'IND', 'FRQ', 'SIG', 'NSA', 'MSA', 'TRN', 'BOB', 'FRK'];
export const PORT_TYPES = ['PARALLEL', 'SERIAL', 'RJ45', 'DVID', 'PS2', 'RCA'];

// ============================================================================
// MODULE CATALOG METADATA
// ============================================================================
export const MODULE_CATALOG = [
  { id: 'wires',             name: 'Wires',             short: 'Wires',      difficulty: 1 },
  { id: 'button',            name: 'The Button',        short: 'Button',     difficulty: 1 },
  { id: 'keypad',            name: 'Keypad Symbols',    short: 'Keypad',     difficulty: 1 },
  { id: 'simon',             name: 'Simon Says',        short: 'Simon',      difficulty: 2 },
  { id: 'memory',            name: 'Memory',            short: 'Memory',     difficulty: 2 },
  { id: 'morse',             name: 'Morse Code',        short: 'Morse',      difficulty: 3 },
  { id: 'complicated_wires', name: 'Complicated Wires', short: 'Comp. Wires', difficulty: 2 },
  { id: 'password',          name: 'Password',          short: 'Password',   difficulty: 2 },
  { id: 'wire_sequences',    name: 'Wire Sequences',    short: 'Wire Seq.',  difficulty: 3 },
  { id: 'maze',              name: 'Maze',              short: 'Maze',       difficulty: 3 },
];
