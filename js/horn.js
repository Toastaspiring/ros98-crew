// The loudspeakers in the ceiling of the office: what they do to a voice. The page plays announcements through this, and the
// game gets them from the very same lines of code, so what you hear here is what the office hears.
//
// Measured on real ones (a jail, a truck stop, two shops): nothing below 350 Hz, a honk around 1.5 kHz, and above 4 kHz a cliff.
// The line hisses and hums, a machine turns the voice up when it gets quiet, the line crushes it to few steps, the amplifier is too
// weak for it, and it comes from several places at once.
import { CHIMES } from './chimes.js';
import { bytes } from './sign.js';
import { RATE as SMALL, unsqueeze } from './squeeze.js';

export const RATE = 24000;
const LOUD = -17, PEAK = -1.5; // LUFS, and dB
/** How worn the system is: 1 new, 2 a normal office, 3 old. (What each number does stands next to where it is used.) */
export const SYSTEMS = {
  1: { clear: 7, line: 12000, bits: 8, drive: 5, hiss: -44, hum: -54, top: 5000, honk: 4, others: -13, room: -21, crackle: 0, click: 0.35 },
  2: { clear: 9, line: 12000, bits: 7, drive: 10, hiss: -37, hum: -46, top: 4500, honk: 5, others: -14, room: -21, crackle: 0.7, click: 0.6 },
  3: { clear: 11, line: 8000, bits: 6, drive: 15, hiss: -31, hum: -39, top: 4000, honk: 7, others: -12, room: -19, crackle: 4, click: 0.8 },
};

const gain = (db) => 10 ** (db / 20), quick = (db) => Math.exp(db * 0.11512925464970229), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sec = (s) => Math.round(s * RATE);

// ------------------------------------------------------------------ filters
function filter(x, [b0, b1, b2, a1, a2]) {
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
/** Butterworth, of any order. */
function pass(kind, x, f, order = 2) {
  const K = Math.tan((Math.PI * f) / RATE), high = kind === 'high';
  for (let i = 0; i < Math.floor(order / 2); i++) {
    const q = 1 / (2 * Math.cos((Math.PI * (order % 2 ? i + 1 : i + 0.5)) / order)), n = 1 / (1 + K / q + K * K), b = high ? n : K * K * n;
    x = filter(x, [b, high ? -2 * b : 2 * b, b, 2 * (K * K - 1) * n, (1 - K / q + K * K) * n]);
  }
  if (order % 2) { const b = high ? 1 / (1 + K) : K / (1 + K); x = filter(x, [b, high ? -b : b, 0, (K - 1) / (K + 1), 0]); }
  return x;
}
const high = (x, f, order) => pass('high', x, f, order), low = (x, f, order) => pass('low', x, f, order);
function bell(x, f, db, q) {
  const w = (2 * Math.PI * f) / RATE, a = 10 ** (db / 40), k = Math.sin(w) / 2 / q, c = -2 * Math.cos(w), n = 1 + k / a;
  return filter(x, [(1 + k * a) / n, c / n, (1 - k * a) / n, c / n, (1 - k / a) / n]);
}
function shelf(x, f, db) {
  const w = (2 * Math.PI * f) / RATE, c = Math.cos(w), A = 10 ** (db / 40), r = Math.sqrt(2 * A) * Math.sin(w), n = A + 1 - (A - 1) * c + r;
  return filter(x, [(A * (A + 1 + (A - 1) * c + r)) / n, (-2 * A * (A - 1 + (A + 1) * c)) / n, (A * (A + 1 + (A - 1) * c - r)) / n, (2 * (A - 1 - (A + 1) * c)) / n, (A + 1 - (A - 1) * c - r) / n]);
}

/** To another number of samples a second. */
export function resample(x, from, to) {
  if (from === to) return Float64Array.from(x);
  let a = from, b = to;
  while (b) [a, b] = [b, a % b];
  const up = to / a, down = from / a, cut = Math.min(1, to / from) * 0.94, half = Math.ceil(14 / cut), wide = 2 * half, phases = new Float64Array(up * wide);
  for (let p = 0; p < up; p++) {
    let sum = 0;
    for (let j = 0; j < wide; j++) { const t = j - half + 1 - p / up, s = Math.PI * t * cut; sum += phases[p * wide + j] = (Math.abs(t) < 1e-9 ? 1 : Math.sin(s) / s) * (0.5 + 0.5 * Math.cos(Math.PI * clamp(t / half, -1, 1))); }
    for (let j = 0; j < wide; j++) phases[p * wide + j] /= sum;
  }
  const y = new Float64Array(x.length + 2 * wide), out = new Float64Array(Math.floor((x.length * up) / down));
  y.set(x, half - 1);
  for (let i = 0, n = 0, p = 0; i < out.length; i++) {
    let s = 0;
    for (let j = 0, h = p * wide; j < wide; j++) s += y[n + j] * phases[h + j];
    out[i] = s;
    for (p += down; p >= up; p -= up) n++;
  }
  return out;
}

// ------------------------------------------------------------------ how loud
/** How loud people hear it (ITU BS.1770, without the pauses). */
export function loudness(x) {
  const y = high(shelf(x, 1682, 4), 38), n = Math.min(y.length, sec(0.4)), parts = [], db = (v) => -0.691 + 10 * Math.log10(v + 1e-12), mean = (l) => l.reduce((s, v) => s + v, 0) / (l.length || 1);
  for (let i = 0; i + n <= y.length; i += sec(0.1)) { let s = 0; for (let k = i; k < i + n; k++) s += y[k] * y[k]; parts.push(s / n); }
  const some = parts.filter((v) => db(v) > -70), top = db(mean(some)) - 10;
  return db(mean(some.filter((v) => db(v) > top)));
}
/** Follows how loud it is, a millisecond at a time: quick when it gets louder, slow when it gets quieter. In dB, for every sample. */
function level(x, up, down) {
  const n = RATE / 1000, a = Math.exp(-1 / up), b = Math.exp(-1 / down), e = [];
  let v = 0;
  for (let i = 0; i < x.length; i += n) { let s = 0; for (let k = i; k < Math.min(x.length, i + n); k++) s += x[k] * x[k]; s /= n; const k = s > v ? a : b; v = k * v + (1 - k) * s; e.push(v); }
  return along(e, x.length).map((p) => 10 * Math.log10(p + 1e-12));
}
/** Values for every millisecond, spread over all the samples. */
function along(e, length) {
  const n = RATE / 1000, out = new Float64Array(length);
  for (let i = 0; i < length; i++) { const t = clamp(i / n - 0.5, 0, e.length - 1), j = Math.floor(t), f = t - j; out[i] = e[j] * (1 - f) + (e[j + 1] ?? e[j]) * f; }
  return out;
}
const louder = (x, k) => x.map((v) => v * k);
function fade(x, a, b) {
  const y = Float64Array.from(x), n = sec(a), m = sec(b);
  for (let i = 0; i < n; i++) y[i] *= (i / n) ** 2;
  for (let i = 0; i < m; i++) y[y.length - 1 - i] *= (i / m) ** 2;
  return y;
}

/** A voice as it comes from the microphone: without rumble, evenly loud, and no peak too high. */
function even(x) {
  x = high(x, 110, 4);
  x = louder(x, gain(-20 - loudness(x)));
  const e = level(x, 4, 130);
  x = x.map((v, i) => { const over = e[i] + 27; return v * quick(over <= -4 ? 0 : over < 4 ? (-0.67 * (over + 4) ** 2) / 16 : -0.67 * over); }); // what is too loud is pressed 3 to 1, softly
  const n = RATE / 1000;
  for (let round = 0; round < 3; round++) {
    x = louder(x, gain(LOUD - loudness(x)));
    const want = [];
    for (let i = 0; i < x.length; i += n) { let top = 0; for (let k = i; k < Math.min(x.length, i + n); k++) top = Math.max(top, Math.abs(x[k])); want.push(Math.min(1, gain(PEAK) / (top + 1e-9))); }
    let v = 1;
    const g = want.map((_, i) => { let w = 1; for (let k = -3; k <= 4; k++) w = Math.min(w, want[i + k] ?? 1); v = w < v ? w : v + (w - v) * 0.02; return v; }); // (turned down shortly before the peak comes)
    const all = along(g, x.length);
    x = x.map((s, i) => s * all[i]);
  }
  return x.map((v) => clamp(v, -0.97, 0.97));
}

// ------------------------------------------------------------------ dice that always fall the same way for the same announcement
function dice(seed) {
  let a = seed >>> 0;
  const one = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const bell_ = () => Math.sqrt(-2 * Math.log(one() + 1e-12)) * Math.cos(2 * Math.PI * one());
  return { one, bell: bell_, noise: (n) => Float64Array.from({ length: n }, bell_) };
}
/** A number out of a name. */
export const seedOf = (id) => { let h = 98; for (const c of String(id)) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h >>> 0; };
const spread = (x) => { let s = 0, m = 0; for (const v of x) m += v; m /= x.length; for (const v of x) s += (v - m) ** 2; return Math.sqrt(s / x.length); };

// ------------------------------------------------------------------ an echo as long as you like (with a Fourier transform)
function fft(re, im, back) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let l = 2; l <= n; l <<= 1) {
    const a = ((back ? 2 : -2) * Math.PI) / l, h = l >> 1, wr = new Float64Array(h), wi = new Float64Array(h);
    for (let k = 0; k < h; k++) { wr[k] = Math.cos(a * k); wi[k] = Math.sin(a * k); }
    for (let i = 0; i < n; i += l) for (let k = 0; k < h; k++) { const p = i + k, q = p + h, r = re[q] * wr[k] - im[q] * wi[k], s = re[q] * wi[k] + im[q] * wr[k]; re[q] = re[p] - r; im[q] = im[p] - s; re[p] += r; im[p] += s; }
  }
  if (back) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
function echo(x, h) {
  let n = 1;
  while (n < h.length * 2.5) n *= 2;
  const step = n - h.length, hr = new Float64Array(n), hi = new Float64Array(n), out = new Float64Array(x.length + n);
  hr.set(h);
  fft(hr, hi);
  for (let i = 0; i < x.length; i += step) {
    const re = new Float64Array(n), im = new Float64Array(n);
    re.set(x.subarray(i, i + step));
    fft(re, im);
    for (let k = 0; k < n; k++) { const r = re[k] * hr[k] - im[k] * hi[k]; im[k] = re[k] * hi[k] + im[k] * hr[k]; re[k] = r; }
    fft(re, im, true);
    for (let k = 0; k < n && i + k < out.length; k++) out[i + k] += re[k];
  }
  return out;
}

// ------------------------------------------------------------------ the way from the microphone to the ceiling
/** The switch of the microphone: a knock and two contacts. */
function click(d, tone, loud) {
  const y = new Float64Array(sec(0.06));
  for (let i = 0; i < y.length; i++) { const t = i / RATE, u = t - 0.0065; y[i] = (Math.sin(2 * Math.PI * tone * t) * Math.exp(-t / 0.011) * 0.8 + d.bell() * Math.exp(-t / 0.0016) + (u > 0 ? d.bell() * Math.exp(-u / 0.0016) * 0.55 : 0)) * loud; }
  return y;
}
/** Over a cheap digital line: few samples, few steps (the quiet ones finer than the loud ones, like on a telephone). */
function crushed(x, line, bits) {
  let top = 1e-9;
  for (const v of x) top = Math.max(top, Math.abs(v));
  const some = resample(low(louder(x, 1 / top), line * 0.44, 4), RATE, line), steps = 2 ** (bits - 1);
  const y = some.map((v) => { const s = Math.round((Math.log1p(255 * Math.abs(v)) / Math.log(256)) * steps) / steps; return (Math.sign(v) * Math.expm1(s * Math.log(256))) / 255; });
  // (and put together again in a simple way)
  return x.map((_, i) => { const t = (i * line) / RATE, j = Math.floor(t), f = t - j; return ((y[j] ?? 0) * (1 - f) + (y[j + 1] ?? y[j] ?? 0) * f) * top; });
}
/** An amplifier that is too small: the tops are pressed flat, one side more than the other. */
const PRESSED = Float64Array.from({ length: 4098 }, (_, i) => Math.tanh((i - 2048) / 256)); // (from -8 to 8)
function weak(x, drive) {
  const y = resample(x, RATE, RATE * 2);
  let s = 0, n = 0;
  for (const v of y) if (Math.abs(v) > 0.02) { s += v * v; n++; }
  const k = (0.35 * gain(drive)) / (Math.sqrt(s / (n || 1)) + 1e-9), rest = Math.tanh(0.12);
  for (let i = 0; i < y.length; i++) { const t = clamp((y[i] * k + 0.12) * 256 + 2048, 0, 4096), j = Math.floor(t), f = t - j; y[i] = PRESSED[j] * (1 - f) + PRESSED[j + 1] * f - rest; }
  return resample(y, RATE * 2, RATE);
}

let bells;
/** The three notes before an announcement, going up, and after it, going down: from a real shop. */
function chimes() {
  if (!bells) {
    const x = resample(unsqueeze(bytes(CHIMES)), SMALL, RATE), cut = sec(1.95);
    bells = [fade(x.subarray(0, cut), 0.004, 0.5), fade(x.subarray(cut), 0.004, 0.45)].map((c) => louder(c, gain(LOUD - 2 - loudness(c))));
  }
  return bells;
}

/**
 * A whole announcement, from the moment the line opens until it is closed again.
 * voice: numbers between -1 and 1, `rate` a second. seed: the same number gives the same crackles.
 * Gives { pcm, rate, marks: when what begins, in seconds }
 */
export function announce(voice, rate = SMALL, { how = 2, seed = 98 } = {}) {
  const o = SYSTEMS[how], d = dice(seed), [up, down] = chimes(), gap = (s) => new Float64Array(sec(s));
  const said = fade(even(fade(resample(voice, rate, RATE), 0.02, 0.05)), 0.01, 0.05), at = {}, parts = [];
  let n = 0;
  const lay = (name, p) => { if (name) at[name] = n / RATE; parts.push(p); n += p.length; };
  lay('open', gap(0.18)); lay('up', up); lay('', gap(0.12));
  const live = n;
  lay('on', click(d, 190, o.click)); lay('', gap(0.16)); lay('voice', said); lay('', gap(0.12)); lay('off', click(d, 150, o.click * 0.8));
  const dead = n;
  lay('', gap(0.22)); lay('down', down); lay('', gap(0.45)); at.end = n / RATE;
  let x = new Float64Array(n), k = 0;
  for (const p of parts) { x.set(p, k); k += p.length; }

  // while the microphone is on, one hears the room around it
  const room = low(high(d.noise(n), 150, 1), 2500, 1), much = gain(LOUD + o.hiss - 6) / spread(room);
  for (let i = live; i < dead; i++) x[i] += room[i] * much;
  // turned up when it gets quiet, down when it gets loud (so the hiss breathes)
  const e = level(x, 5, 240);
  x = x.map((v, i) => v * quick(clamp((-19 - e[i]) * 0.55, -9, 9)));
  // the line: hiss, hum, and now and then a crackle
  const hiss = high(d.noise(n), 700, 1), hum = new Float64Array(n), h1 = gain(LOUD + o.hiss) / spread(hiss);
  for (const [f, p, a] of [[100, 0, 1], [200, 1, 0.7], [300, 2, 0.8], [400, 0.5, 0.45], [500, 3, 0.5], [700, 1.7, 0.35], [900, 0.3, 0.2]]) for (let i = 0; i < RATE / 100; i++) hum[i] += a * Math.sin((2 * Math.PI * f * i) / RATE + p);
  const h2 = gain(LOUD + o.hum) / spread(hum.subarray(0, RATE / 100)); // (it says the same thing a hundred times a second)
  for (let i = 0; i < n; i++) x[i] += hiss[i] * h1 + hum[i % (RATE / 100)] * h2;
  for (let t = 0; o.crackle; ) { t += (-Math.log(d.one() + 1e-12) / o.crackle) * RATE; if (t > n - 120) break; const long = 2 + d.one() * 13, loud = 0.02 + d.one() * 0.14; for (let i = 0; i < 100; i++) x[Math.floor(t) + i] += d.bell() * Math.exp(-i / long) * loud; }
  // such a microphone has no warmth: little below 700 Hz, and much of what makes an S an S. Without that the rest eats the words.
  x = bell(bell(high(x, 380, 3), 520, -7, 0.9), 2600, o.clear, 0.7);
  x = weak(crushed(x, o.line, o.bits), o.drive);
  // what a small loudspeaker leaves of it
  x = high(low(x, o.top, 5), 350, 5);
  for (const [f, db, q] of [[1450, o.honk, 1.1], [2900, o.honk * 0.6, 1.8], [620, o.honk * 0.35, 4], [980, -2.5, 3], [2050, -2, 4]]) x = bell(x, f, db, q);
  // the others in the building come a little later, and then the room answers
  const dry = new Float64Array(n + sec(0.55));
  dry.set(x);
  const y = Float64Array.from(dry), far = low(dry, 2800);
  for (const [late, less] of [[0.013, 0], [0.029, -2], [0.047, -4.5], [0.078, -8]]) { const j = sec(late), g = gain(o.others + less); for (let i = j; i < y.length; i++) y[i] += far[i - j] * g; }
  const walls = low(high(d.noise(sec(0.8)), 300, 1), 3000, 1).map((v, i) => v * 10 ** ((-3 * i) / RATE / 0.8));
  let s = 0;
  for (const v of walls) s += v * v;
  const answer = echo(dry, walls), g = gain(o.room) / Math.sqrt(s), j = sec(0.02);
  for (let i = j; i < y.length; i++) y[i] += answer[i - j] * g;

  const out = fade(y, 0.012, 0.5), up_ = gain(LOUD - loudness(out));
  let top = 0;
  for (const v of out) top = Math.max(top, Math.abs(v) * up_);
  const hot = top > gain(PEAK);
  return { pcm: Float32Array.from(out, (v) => (hot ? (Math.tanh(((v * up_) / top) * 1.6) / Math.tanh(1.6)) * gain(PEAK) : v * up_)), rate: RATE, marks: at };
}
