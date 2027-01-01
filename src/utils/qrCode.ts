/**
 * Zero-dependency, ISO/IEC 18004 compliant QR Code matrix generator (Byte Mode, Versions 1–40).
 * Supports Error Correction Levels L (7%), M (15%), and Q (25%).
 */

export type EccLevel = 'L' | 'M' | 'Q';

export interface QrMatrix {
  version: number;
  size: number;
  ecc: EccLevel;
  modules: boolean[]; // row-major size x size, true = dark
}

// Total codewords per version (index 1..40)
const TOTAL_CODEWORDS = [
  0,
  26, 44, 70, 100, 134, 172, 196, 242, 292, 346,
  404, 466, 532, 581, 655, 733, 815, 901, 991, 1085,
  1156, 1258, 1364, 1474, 1588, 1706, 1828, 1921, 2051, 2185,
  2323, 2465, 2611, 2761, 2876, 3034, 3196, 3362, 3532, 3706,
];

// ECC codewords per block for L, M, Q (index 1..40)
const ECC_CODEWORDS_PER_BLOCK: Record<EccLevel, number[]> = {
  L: [
    0,
    7, 10, 15, 20, 26, 18, 20, 24, 30, 18,
    20, 24, 26, 30, 22, 24, 28, 30, 28, 28,
    28, 28, 30, 30, 26, 28, 30, 30, 30, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  M: [
    0,
    10, 16, 26, 18, 24, 16, 18, 22, 22, 26,
    30, 22, 22, 24, 24, 28, 28, 26, 26, 26,
    26, 28, 28, 28, 28, 28, 28, 28, 28, 28,
    28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  ],
  Q: [
    0,
    13, 22, 18, 26, 18, 24, 18, 22, 20, 24,
    28, 26, 24, 20, 30, 24, 28, 28, 26, 30,
    28, 30, 30, 30, 30, 28, 30, 30, 30, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
};

// Number of error correction blocks for L, M, Q (index 1..40)
const NUM_EC_BLOCKS: Record<EccLevel, number[]> = {
  L: [
    0,
    1, 1, 1, 1, 1, 2, 2, 2, 2, 4,
    4, 4, 4, 4, 6, 6, 6, 6, 7, 8,
    8, 9, 9, 10, 12, 12, 12, 13, 14, 15,
    16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
  ],
  M: [
    0,
    1, 1, 1, 2, 2, 4, 4, 4, 5, 5,
    5, 8, 9, 9, 10, 10, 11, 13, 14, 16,
    17, 17, 18, 20, 21, 23, 25, 26, 28, 29,
    31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
  ],
  Q: [
    0,
    1, 1, 2, 2, 4, 4, 6, 6, 8, 8,
    8, 10, 12, 16, 12, 17, 16, 18, 21, 20,
    23, 23, 25, 27, 29, 34, 34, 35, 38, 40,
    43, 45, 48, 51, 53, 56, 59, 62, 65, 68,
  ],
};

// Format bits (5-bit ECC + mask index 0..7)
const ECC_FORMAT_BITS: Record<EccLevel, number> = {
  L: 1, // 01
  M: 0, // 00
  Q: 3, // 11
};

// Alignment pattern coordinates per version
function getAlignmentPatternPositions(version: number): number[] {
  if (version === 1) return [];
  const numAlign = Math.floor(version / 7) + 2;
  const step =
    version === 32
      ? 26
      : Math.ceil((version * 4 + 4) / (numAlign * 2 - 2)) * 2;
  const result = [6];
  const last = version * 4 + 10;
  for (let pos = last; result.length < numAlign; pos -= step) {
    result.splice(1, 0, pos);
  }
  return result;
}

// GF(256) with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

const RS_GEN_CACHE = new Map<number, Uint8Array>();

function rsGeneratorPoly(degree: number): Uint8Array {
  const cached = RS_GEN_CACHE.get(degree);
  if (cached) return cached;

  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  RS_GEN_CACHE.set(degree, poly);
  return poly;
}

function rsComputeRemainder(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

function getDataCodewordCapacity(version: number, ecc: EccLevel): number {
  return (
    TOTAL_CODEWORDS[version] -
    ECC_CODEWORDS_PER_BLOCK[ecc][version] * NUM_EC_BLOCKS[ecc][version]
  );
}

function pickVersion(byteLength: number, ecc: EccLevel): number | null {
  for (let v = 1; v <= 40; v++) {
    const countBits = v <= 9 ? 8 : 16;
    const headerBits = 4 + countBits;
    const capacityBits = getDataCodewordCapacity(v, ecc) * 8;
    if (headerBits + byteLength * 8 <= capacityBits) {
      return v;
    }
  }
  return null;
}

function buildCodewords(bytes: Uint8Array, version: number, ecc: EccLevel): Uint8Array {
  const dataCapacity = getDataCodewordCapacity(version, ecc);
  const bits: number[] = [];

  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Byte mode indicator: 0100
  pushBits(0b0100, 4);
  // Character count
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  // Payload bytes
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }

  // Terminator (up to 4 zero bits)
  const capBits = dataCapacity * 8;
  const termLen = Math.min(4, capBits - bits.length);
  pushBits(0, termLen);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  // Convert bits to data bytes
  const dataBytes = new Uint8Array(dataCapacity);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataBytes[byteIdx++] = b;
  }

  // Pad bytes alternating 0xEC, 0x11
  let padToggle = true;
  while (byteIdx < dataCapacity) {
    dataBytes[byteIdx++] = padToggle ? 0xec : 0x11;
    padToggle = !padToggle;
  }

  // Split into RS blocks
  const numBlocks = NUM_EC_BLOCKS[ecc][version];
  const ecPerBlock = ECC_CODEWORDS_PER_BLOCK[ecc][version];
  const totalCw = TOTAL_CODEWORDS[version];
  const numShortBlocks = numBlocks - (totalCw % numBlocks);
  const shortBlockTotalLen = Math.floor(totalCw / numBlocks);
  const shortDataLen = shortBlockTotalLen - ecPerBlock;

  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (let i = 0; i < numBlocks; i++) {
    const len = shortDataLen + (i < numShortBlocks ? 0 : 1);
    const block = dataBytes.subarray(offset, offset + len);
    offset += len;
    dataBlocks.push(block);
    ecBlocks.push(rsComputeRemainder(block, ecPerBlock));
  }

  // Interleave data codewords, then EC codewords
  const out = new Uint8Array(totalCw);
  let outIdx = 0;
  const maxDataLen = shortDataLen + (numShortBlocks < numBlocks ? 1 : 0);
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < numBlocks; b++) {
      if (i < dataBlocks[b].length) {
        out[outIdx++] = dataBlocks[b][i];
      }
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < numBlocks; b++) {
      out[outIdx++] = ecBlocks[b][i];
    }
  }
  return out;
}

function getBchFormatBits(ecc: EccLevel, mask: number): number {
  const data = (ECC_FORMAT_BITS[ecc] << 3) | mask;
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if ((rem >>> (i + 10)) & 1) {
      rem ^= 0x537 << i;
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function getBchVersionBits(version: number): number {
  let rem = version << 12;
  for (let i = 5; i >= 0; i--) {
    if ((rem >>> (i + 12)) & 1) {
      rem ^= 0x1f25 << i;
    }
  }
  return (version << 12) | rem;
}

function drawFunctionPatterns(version: number, size: number) {
  const modules = new Array<boolean>(size * size).fill(false);
  const isFunc = new Array<boolean>(size * size).fill(false);

  const setFunc = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    modules[y * size + x] = dark;
    isFunc[y * size + x] = true;
  };

  // Timing patterns
  for (let i = 0; i < size; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Finder patterns + separators
  const drawFinder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        const dark = dist !== 2 && dist !== 4;
        setFunc(cx + dx, cy + dy, dark);
      }
    }
  };
  drawFinder(3, 3);
  drawFinder(size - 4, 3);
  drawFinder(3, size - 4);

  // Alignment patterns
  const align = getAlignmentPatternPositions(version);
  for (let i = 0; i < align.length; i++) {
    for (let j = 0; j < align.length; j++) {
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === align.length - 1) ||
        (i === align.length - 1 && j === 0)
      ) {
        continue;
      }
      const cx = align[i];
      const cy = align[j];
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          setFunc(cx + dx, cy + dy, dist !== 1);
        }
      }
    }
  }

  // Reserve format info bits (drawn later per mask)
  for (let i = 0; i <= 5; i++) setFunc(8, i, false);
  setFunc(8, 7, false);
  setFunc(8, 8, false);
  setFunc(7, 8, false);
  for (let i = 9; i < 15; i++) setFunc(14 - i, 8, false);
  for (let i = 0; i < 8; i++) setFunc(size - 1 - i, 8, false);
  for (let i = 8; i < 15; i++) setFunc(8, size - 15 + i, false);
  setFunc(8, size - 8, true); // Dark module

  // Version info bits (V7+)
  if (version >= 7) {
    const bits = getBchVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunc(a, b, dark);
      setFunc(b, a, dark);
    }
  }

  return { modules, isFunc };
}

function drawFormatBits(modules: boolean[], size: number, ecc: EccLevel, mask: number) {
  const bits = getBchFormatBits(ecc, mask);
  const set = (x: number, y: number, dark: boolean) => {
    modules[y * size + x] = dark;
  };
  for (let i = 0; i <= 5; i++) set(8, i, ((bits >>> i) & 1) !== 0);
  set(8, 7, ((bits >>> 6) & 1) !== 0);
  set(8, 8, ((bits >>> 7) & 1) !== 0);
  set(7, 8, ((bits >>> 8) & 1) !== 0);
  for (let i = 9; i < 15; i++) set(14 - i, 8, ((bits >>> i) & 1) !== 0);

  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, ((bits >>> i) & 1) !== 0);
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, ((bits >>> i) & 1) !== 0);
  set(8, size - 8, true);
}

function maskBit(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
    default: return false;
  }
}

function computePenalty(modules: boolean[], size: number): number {
  let penalty = 0;

  // Rule 1: adjacent modules in row/col of same color
  for (let y = 0; y < size; y++) {
    let runColor = modules[y * size];
    let runLen = 1;
    for (let x = 1; x < size; x++) {
      const c = modules[y * size + x];
      if (c === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = c;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let x = 0; x < size; x++) {
    let runColor = modules[x];
    let runLen = 1;
    for (let y = 1; y < size; y++) {
      const c = modules[y * size + x];
      if (c === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = c;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks of same color
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = modules[y * size + x];
      if (
        c === modules[y * size + x + 1] &&
        c === modules[(y + 1) * size + x] &&
        c === modules[(y + 1) * size + x + 1]
      ) {
        penalty += 3;
      }
    }
  }

  // Rule 3: finder-like 1:1:3:1:1 patterns bordered by 4 light modules (bounds-safe)
  const checkRule3Line = (start: number, step: number) => {
    for (let i = 0; i <= size - 7; i++) {
      const idx = start + i * step;
      if (
        !modules[idx] ||
        modules[idx + step] ||
        !modules[idx + 2 * step] ||
        !modules[idx + 3 * step] ||
        !modules[idx + 4 * step] ||
        modules[idx + 5 * step] ||
        !modules[idx + 6 * step]
      ) {
        continue;
      }
      const hasBefore =
        i >= 4 &&
        !modules[idx - step] &&
        !modules[idx - 2 * step] &&
        !modules[idx - 3 * step] &&
        !modules[idx - 4 * step];
      const hasAfter =
        i + 10 < size &&
        !modules[idx + 7 * step] &&
        !modules[idx + 8 * step] &&
        !modules[idx + 9 * step] &&
        !modules[idx + 10 * step];
      if (hasBefore || hasAfter) {
        penalty += 40;
      }
    }
  };
  for (let y = 0; y < size; y++) checkRule3Line(y * size, 1);
  for (let x = 0; x < size; x++) checkRule3Line(x, size);

  // Rule 4: dark module balance
  let darkCount = 0;
  for (let i = 0; i < modules.length; i++) if (modules[i]) darkCount++;
  const pct = (darkCount * 100) / modules.length;
  const k = Math.floor(Math.abs(pct - 50) / 5);
  penalty += k * 10;

  return penalty;
}

/**
 * Encodes a UTF-8 string into a QR Code matrix.
 * Chooses ECC optimized for real-world mobile camera scanning:
 * - Short URLs (<= 200 bytes): prefer Q (allows small center badge on V1–V10), then M, then L.
 * - Medium inline payloads (201–450 bytes): prefer M, then L (no center badge).
 * - Larger inline payloads (> 450 bytes): prefer L first to minimize module density.
 * Returns null if the string exceeds QR Version 40 capacity.
 */
export function encodeQrCode(text: string): QrMatrix | null {
  const bytes = new TextEncoder().encode(text);

  let chosenVersion: number | null = null;
  let chosenEcc: EccLevel = 'M';

  const candidates: EccLevel[] =
    bytes.length <= 200
      ? ['Q', 'M', 'L']
      : bytes.length <= 450
        ? ['M', 'L']
        : ['L'];

  for (const ecc of candidates) {
    const v = pickVersion(bytes.length, ecc);
    if (v !== null) {
      chosenVersion = v;
      chosenEcc = ecc;
      break;
    }
  }
  if (chosenVersion === null) return null;

  const size = chosenVersion * 4 + 17;
  const codewords = buildCodewords(bytes, chosenVersion, chosenEcc);
  const { modules: base, isFunc } = drawFunctionPatterns(chosenVersion, size);

  // Place data bits in zig-zag order
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFunc[y * size + x] && bitIdx < totalBits) {
          const dark = ((codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0;
          base[y * size + x] = dark;
          bitIdx++;
        }
      }
    }
  }

  // Pick optimal mask minimizing penalty
  let bestModules = base;
  let bestPenalty = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.slice();
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        if (!isFunc[idx] && maskBit(mask, x, y)) {
          candidate[idx] = !candidate[idx];
        }
      }
    }
    drawFormatBits(candidate, size, chosenEcc, mask);
    const p = computePenalty(candidate, size);
    if (p < bestPenalty) {
      bestPenalty = p;
      bestModules = candidate;
    }
  }

  return {
    version: chosenVersion,
    size,
    ecc: chosenEcc,
    modules: bestModules,
  };
}
