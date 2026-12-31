// Makes a voice so small that it fits into a form on GitHub: about 3 kB for a second. It keeps what a loudspeaker in an office
// can play (up to 5.4 kHz) and leaves the rest out. Every browser does it the same way, and so does the robot at the reception.
//
// How: the sound is cut into overlapping pieces, each piece into its tones (MDCT). For every group of tones it writes down how loud
// the group is, then the tones themselves in steps: coarse where it is loud (nobody hears that), fine where it is quiet. What
// comes often gets few bits (an arithmetic coder that learns while it goes).

export const RATE = 12000;
const N = 256, TOP = 230; // tones in a piece, and how many of them are kept
const EDGES = [0, 4, 8, 12, 16, 20, 24, 28, 33, 38, 44, 51, 59, 68, 78, 89, 101, 115, 131, 149, 172, 200, TOP], BANDS = EDGES.length - 1;
const SOFT = 0.62; // how much of the loudness of a group its steps follow
const MOST = 14; // bigger numbers than that are written in another way

// ------------------------------------------------------------------ from sound to tones, and back
const WINDOW = Float64Array.from({ length: 2 * N }, (_, i) => Math.sin((Math.PI / 2) * Math.sin((Math.PI * (i + 0.5)) / (2 * N)) ** 2));
const COS = Float64Array.from({ length: 8 * N }, (_, i) => Math.cos((Math.PI * i) / (4 * N))); // the phases repeat, so a table will do
const phase = (n, k) => ((2 * n + 1 + N) * (2 * k + 1)) % (8 * N);

function tones(x, at) {
  const out = new Float64Array(TOP), y = new Float64Array(2 * N);
  for (let n = 0; n < 2 * N; n++) y[n] = (x[at + n] ?? 0) * WINDOW[n];
  for (let k = 0; k < TOP; k++) { let s = 0; for (let n = 0; n < 2 * N; n++) s += y[n] * COS[phase(n, k)]; out[k] = s * Math.sqrt(2 / N); }
  return out;
}
function sound(X, y, at) {
  for (let n = 0; n < 2 * N; n++) { let s = 0; for (let k = 0; k < TOP; k++) if (X[k]) s += X[k] * COS[phase(n, k)]; if (at + n < y.length) y[at + n] += s * WINDOW[n] * Math.sqrt(2 / N); }
}

// ------------------------------------------------------------------ the coder: one yes or no at a time, and how likely it was
const ONE = 4096;
const odds = (n) => new Uint16Array(n).fill(ONE / 2);
class Writer {
  constructor() { this.out = []; this.low = 0; this.range = 0xffffffff; this.hold = 0; this.run = 1; this.first = true; }
  bit(p, i, b) {
    const mid = Math.floor(this.range / ONE) * p[i];
    if (b) { this.low += mid; this.range -= mid; p[i] -= p[i] >> 5; } else { this.range = mid; p[i] += (ONE - p[i]) >> 5; }
    while (this.range < 0x1000000) { this.range = (this.range * 256) >>> 0; this.shift(); }
  }
  even(b) { this.range = Math.floor(this.range / 2); if (b) this.low += this.range; while (this.range < 0x1000000) { this.range = (this.range * 256) >>> 0; this.shift(); } }
  shift() {
    if (this.low < 0xff000000 || this.low > 0xffffffff) {
      const carry = this.low > 0xffffffff ? 1 : 0;
      if (!this.first) this.out.push((this.hold + carry) & 255);
      for (this.first = false; this.run > 1; this.run--) this.out.push((255 + carry) & 255);
      this.hold = Math.floor(this.low / 0x1000000) & 255;
      this.run = 0;
    }
    this.run++;
    this.low = (this.low % 0x1000000) * 256;
  }
  end() { for (let i = 0; i < 5; i++) this.shift(); let n = this.out.length; while (n && !this.out[n - 1]) n--; return Uint8Array.from(this.out.slice(0, n)); }
}
class Reader {
  constructor(b) { this.b = b; this.at = 0; this.range = 0xffffffff; this.code = 0; for (let i = 0; i < 4; i++) this.code = this.code * 256 + this.next(); }
  next() { return this.b[this.at++] ?? 0; }
  pull() { while (this.range < 0x1000000) { this.range = (this.range * 256) >>> 0; this.code = (this.code % 0x1000000) * 256 + this.next(); } }
  bit(p, i) {
    const mid = Math.floor(this.range / ONE) * p[i];
    let b = 0;
    if (this.code >= mid) { this.code -= mid; this.range -= mid; p[i] -= p[i] >> 5; b = 1; } else { this.range = mid; p[i] += (ONE - p[i]) >> 5; }
    this.pull();
    return b;
  }
  even() { this.range = Math.floor(this.range / 2); let b = 0; if (this.code >= this.range) { this.code -= this.range; b = 1; } this.pull(); return b; }
}
/** The same words for writing and reading. io.bit(p, i, b) writes b, or reads it and gives it back. */
const writer = (w) => ({ bit: (p, i, b) => { w.bit(p, i, b); return b; }, even: (b) => { w.even(b); return b; } });
const reader = (r) => ({ bit: (p, i) => r.bit(p, i), even: () => r.even() });

/** A whole number from 0 up: one step after the other, and what is far away in bits. */
function count(io, p, at, v) {
  let n = 0;
  while (n < MOST && io.bit(p, at + n, v > n ? 1 : 0)) n++;
  if (n < MOST) return n;
  let more = v - MOST + 1, bits = 0;
  while (io.even(more >> (bits + 1) ? 1 : 0)) bits++;
  let out = 1;
  for (let i = bits - 1; i >= 0; i--) out = out * 2 + io.even((more >> i) & 1);
  return out - 1 + MOST;
}
const signed = (io, p, at, v) => { const n = count(io, p, at, v > 0 ? v * 2 - 1 : -v * 2); return n & 1 ? (n + 1) / 2 : -n / 2; };

const fresh = () => ({ loud: odds(3 * BANDS * (MOST + 1)), tone: odds(3 * 16 * (MOST + 1)), old: new Int16Array(BANDS), before: new Uint8Array(TOP + 2), started: false });
const step = (loud, g) => 2 ** (SOFT * loud / 2 + g);
/** What the neighbours say about how big the next number will be. */
const around = (q, p, k) => { const s = 2 * (q[k - 1] ?? 0) + (q[k - 2] ?? 0) + (p[k - 1] ?? 0) + 2 * p[k] + p[k + 1]; return s < 9 ? s : s < 12 ? 9 : s < 16 ? 10 : s < 22 ? 11 : s < 30 ? 12 : s < 42 ? 13 : s < 60 ? 14 : 15; };

/** One piece, written or read. loud and q: what is written; when reading they are filled in. */
function piece(io, m, loud, q) {
  const size = new Uint8Array(TOP + 2);
  let last = 0;
  for (let b = 0; b < BANDS; b++) {
    // (a guess: as loud as before, and a bit like the neighbour)
    const guess = m.started ? Math.round(0.7 * m.old[b] + 0.3 * (b ? last + (m.old[b] - m.old[b - 1]) : m.old[b])) : last;
    loud[b] = guess + signed(io, m.loud, (m.started ? (b ? 1 : 0) : 2) * BANDS * (MOST + 1) + b * (MOST + 1), loud[b] - guess);
    last = loud[b];
  }
  for (let b = 0; b < BANDS; b++) {
    if (loud[b] <= SILENT) continue;
    const part = b < 8 ? 0 : b < 15 ? 1 : 2;
    for (let k = EDGES[b]; k < EDGES[b + 1]; k++) {
      const n = count(io, m.tone, (part * 16 + around(size, m.before, k)) * (MOST + 1), Math.abs(q[k]));
      q[k] = n && io.even(q[k] < 0 ? 1 : 0) ? -n : n;
      size[k] = Math.min(255, n);
    }
  }
  m.old.set(loud);
  m.before = size;
  m.started = true;
}
const SILENT = -24; // half a step of 3 dB each: below that there is nothing to hear

/** voice: numbers between -1 and 1, 12000 a second. most: how many bytes it may take. */
export function squeeze(voice, most = 44000) {
  const pieces = Math.ceil(voice.length / N) + 1, x = new Float64Array((pieces + 1) * N);
  let top = 0;
  for (const v of voice) top = Math.max(top, Math.abs(v));
  const up = 1024 / (top || 1); // (how loud it was does not matter: the loudspeaker makes everybody equally loud)
  for (let i = 0; i < voice.length; i++) x[i + N] = voice[i] * up;
  const all = Array.from({ length: pieces }, (_, i) => tones(x, i * N));
  const louds = all.map((X) => Int16Array.from({ length: BANDS }, (_, b) => { let s = 0; for (let k = EDGES[b]; k < EDGES[b + 1]; k++) s += X[k] * X[k]; return Math.max(SILENT, Math.round(Math.log2(s / (EDGES[b + 1] - EDGES[b]) + 1e-9))); }));
  const at = (g) => {
    const w = new Writer(), io = writer(w), m = fresh();
    for (const [i, X] of all.entries()) {
      const q = new Int16Array(TOP);
      for (let b = 0; b < BANDS; b++) { const d = step(louds[i][b], g / 8); for (let k = EDGES[b]; k < EDGES[b + 1]; k++) q[k] = Math.sign(X[k]) * Math.floor(Math.abs(X[k]) / d + 0.36); }
      piece(io, m, Int16Array.from(louds[i]), q);
    }
    return w.end();
  };
  // as fine as there is room for
  let a = -16, b = 63, best = null;
  while (a <= b) { const g = (a + b) >> 1, out = at(g); if (out.length + 5 <= most) { best = [g, out]; b = g - 1; } else a = g + 1; }
  if (!best) throw new Error('too long');
  const [g, out] = best, n = voice.length, data = new Uint8Array(out.length + 5);
  data.set([1, g + 16, n & 255, (n >> 8) & 255, n >> 16]);
  data.set(out, 5);
  return data;
}

/** And back again. */
export function unsqueeze(data) {
  if (data?.[0] !== 1 || data.length < 6) return null;
  const g = (data[1] - 16) / 8, n = data[2] | (data[3] << 8) | (data[4] << 16);
  if (n > RATE * 40) return null;
  const pieces = Math.ceil(n / N) + 1, y = new Float64Array((pieces + 1) * N), io = reader(new Reader(data.subarray(5))), m = fresh();
  let seed = 98;
  const noise = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
  for (let i = 0; i < pieces; i++) {
    const loud = new Int16Array(BANDS), q = new Int16Array(TOP), X = new Float64Array(TOP);
    piece(io, m, loud, q);
    for (let b = 0; b < BANDS; b++) {
      if (loud[b] <= SILENT) continue;
      const d = step(loud[b], g);
      // where only zeros are left there was something, too: a breath of it, so that the sound has no holes
      const hush = Math.min(0.3 * d, 0.7 * 2 ** (loud[b] / 2));
      for (let k = EDGES[b]; k < EDGES[b + 1]; k++) X[k] = q[k] ? Math.sign(q[k]) * (Math.abs(q[k]) - 0.04) * d : noise() * hush;
    }
    sound(X, y, i * N);
  }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = y[i + N] / 1200;
  return out;
}
