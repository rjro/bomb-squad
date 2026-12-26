import { INDICATOR_LABELS, PORT_TYPES } from './rulesData.js';

const SERIAL_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXZ'; // Exclude O/Y/I ambiguity slightly, still includes A,E,U vowels
const SERIAL_DIGITS = '0123456789';
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export function generateEdgework(rng) {
  // Serial number: 6 chars, guaranteed at least 1 letter and ends with a digit (like KTANE)
  const chars = [];
  for (let i = 0; i < 5; i++) {
    if (i === 0 || i === 3) {
      chars.push(rng.pick(SERIAL_LETTERS));
    } else if (i === 2) {
      chars.push(rng.pick(SERIAL_DIGITS));
    } else {
      chars.push(rng.chance(0.55) ? rng.pick(SERIAL_LETTERS) : rng.pick(SERIAL_DIGITS));
    }
  }
  const lastDigit = rng.int(0, 9);
  chars.push(String(lastDigit));
  const serial = chars.join('');
  const hasVowel = chars.some((ch) => VOWELS.has(ch));
  const lastDigitOdd = lastDigit % 2 === 1;

  // Battery holders (1 to 3 holders; each is either 1x D-cell or 2x AA-cells)
  const holderCount = rng.int(1, 3);
  const batteryHolders = [];
  let batteries = 0;
  for (let i = 0; i < holderCount; i++) {
    const type = rng.chance(0.5) ? 'AA' : 'D';
    const count = type === 'AA' ? 2 : 1;
    batteryHolders.push({ type, count });
    batteries += count;
  }

  // Indicators (1 to 3 unique labels, each lit or unlit)
  const indCount = rng.int(1, 3);
  const pickedInds = rng.shuffle(INDICATOR_LABELS).slice(0, indCount);
  const indicators = pickedInds.map((label) => ({
    label,
    lit: rng.chance(0.55),
  }));

  // Port plates (1 to 2 plates, each with 1-3 unique ports)
  const plateCount = rng.int(1, 2);
  const portPlates = [];
  const allPorts = new Set();
  for (let i = 0; i < plateCount; i++) {
    const pCount = rng.int(1, 3);
    const ports = rng.shuffle(PORT_TYPES).slice(0, pCount);
    portPlates.push(ports);
    ports.forEach((p) => allPorts.add(p));
  }

  return {
    serial,
    lastDigit,
    lastDigitOdd,
    hasVowel,
    batteries,
    batteryHolders,
    indicators,
    portPlates,
    ports: Array.from(allPorts),
    hasPort(portName) {
      return allPorts.has(portName);
    },
    hasLitIndicator(label) {
      return indicators.some((ind) => ind.label === label && ind.lit);
    },
    hasIndicator(label) {
      return indicators.some((ind) => ind.label === label);
    },
  };
}
