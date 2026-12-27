// Writes FLAC: sound without loss, about half the size of a WAV. One channel, 16 bits.
// Simple on purpose: the fixed predictors of the format, and Rice codes for what they miss.

const BLOCK = 4096;

const CRC8 = Uint8Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 128 ? (n << 1) ^ 0x07 : n << 1; return n & 255; });
const CRC16 = Uint16Array.from({ length: 256 }, (_, n) => { n <<= 8; for (let k = 0; k < 8; k++) n = n & 0x8000 ? (n << 1) ^ 0x8005 : n << 1; return n & 65535; });

class Bits {
  constructor(size) { this.bytes = new Uint8Array(size); this.at = 0; this.hold = 0; this.free = 8; }
  need(n) { if (this.at + n >= this.bytes.length) { const b = new Uint8Array(this.bytes.length * 2 + n); b.set(this.bytes); this.bytes = b; } }
  put(value, n) {
    while (n > 0) {
      const k = Math.min(n, this.free);
      this.hold |= ((value >>> (n - k)) & ((1 << k) - 1)) << (this.free - k);
      this.free -= k; n -= k;
      if (!this.free) { this.bytes[this.at++] = this.hold; this.hold = 0; this.free = 8; }
    }
  }
  zeros(n) {
    while (n >= this.free) { n -= this.free; this.bytes[this.at++] = this.hold; this.hold = 0; this.free = 8; }
    this.free -= n;
  }
  align() { if (this.free < 8) { this.bytes[this.at++] = this.hold; this.hold = 0; this.free = 8; } }
}

const fold = (r) => (r >= 0 ? r * 2 : -r * 2 - 1);

// what is left after guessing each sample from the ones before it
function left(x, order) {
  const n = x.length, r = new Int32Array(n);
  for (let i = order; i < n; i++) {
    r[i] = order === 0 ? x[i]
      : order === 1 ? x[i] - x[i - 1]
      : order === 2 ? x[i] - 2 * x[i - 1] + x[i - 2]
      : order === 3 ? x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3]
      : x[i] - 4 * x[i - 1] + 6 * x[i - 2] - 4 * x[i - 3] + x[i - 4];
  }
  return r;
}

function frame(out, x, number, rate) {
  const n = x.length, start = out.at;
  out.need(n * 3 + 64);
  const rates = { 8000: 4, 16000: 5, 22050: 6, 24000: 7, 32000: 8, 44100: 9, 48000: 10, 96000: 11 };
  out.put(0x3ffe, 14); out.put(0, 2);
  out.put(n === BLOCK ? 12 : 7, 4); out.put(rates[rate] || 0, 4);
  out.put(0, 4); out.put(4, 3); out.put(0, 1);
  if (number < 0x80) out.put(number, 8);
  else if (number < 0x800) { out.put(0xc0 | (number >> 6), 8); out.put(0x80 | (number & 63), 8); }
  else { out.put(0xe0 | (number >> 12), 8); out.put(0x80 | ((number >> 6) & 63), 8); out.put(0x80 | (number & 63), 8); }
  if (n !== BLOCK) out.put(n - 1, 16);
  let c = 0;
  for (let i = start; i < out.at; i++) c = CRC8[c ^ out.bytes[i]];
  out.put(c, 8);

  let order = 0, rest = null, best = Infinity;
  for (let o = 0; o <= Math.min(4, n - 1); o++) {
    const r = left(x, o);
    let sum = 0;
    for (let i = Math.max(o, Math.min(4, n - 1)); i < n; i++) sum += Math.abs(r[i]);
    if (sum < best) { best = sum; order = o; rest = r; }
  }
  out.put(0, 1); out.put(8 | order, 6); out.put(0, 1);
  for (let i = 0; i < order; i++) out.put(x[i] & 0xffff, 16);
  let split = 0;
  while (split < 4 && n % (2 << split) === 0 && n >> (split + 1) > 64) split++;
  out.put(0, 2); out.put(split, 4);
  const long = n >> split;
  for (let p = 0; p < 1 << split; p++) {
    const a = p ? p * long : order, b = (p + 1) * long;
    let sum = 0;
    for (let i = a; i < b; i++) sum += fold(rest[i]);
    const guess = Math.max(0, Math.floor(Math.log2(sum / Math.max(1, b - a) + 1e-9)));
    let k = 0, cost = Infinity;
    for (let q = Math.max(0, guess - 1); q <= Math.min(14, guess + 1); q++) {
      let bits = (b - a) * (1 + q);
      for (let i = a; i < b; i++) bits += fold(rest[i]) >>> q;
      if (bits < cost) { cost = bits; k = q; }
    }
    out.put(k, 4);
    out.need(cost / 8 + 64);
    for (let i = a; i < b; i++) {
      const u = fold(rest[i]);
      out.zeros(u >>> k);
      out.put(1, 1);
      if (k) out.put(u & ((1 << k) - 1), k);
    }
  }
  out.align();
  let s = 0;
  for (let i = start; i < out.at; i++) s = ((s << 8) ^ CRC16[(s >> 8) ^ out.bytes[i]]) & 65535;
  out.put(s, 16);
}

/** pcm: Int16Array; tags: { TITLE: '...' } */
export function flac(pcm, rate, tags = {}) {
  const out = new Bits(pcm.length + 4096);
  const text = new TextEncoder();
  for (const c of 'fLaC') out.put(c.charCodeAt(0), 8);
  out.put(0, 8); out.put(34, 24);
  out.put(BLOCK, 16); out.put(BLOCK, 16); out.put(0, 24); out.put(0, 24);
  out.put(rate, 20); out.put(0, 3); out.put(15, 5); out.put(0, 4); out.put(pcm.length, 32);
  for (let i = 0; i < 16; i++) out.put(0, 8);
  const words = [text.encode('ROS 98 Voices'), ...Object.entries(tags).map(([k, v]) => text.encode(`${k}=${v}`))];
  const size = 8 + words.reduce((s, w) => s + 4 + w.length, 0) - 4;
  const low = (v) => { for (let i = 0; i < 4; i++) out.put((v >>> (i * 8)) & 255, 8); };
  out.need(size + 64);
  out.put(0x84, 8); out.put(size, 24);
  low(words[0].length); for (const b of words[0]) out.put(b, 8);
  low(words.length - 1);
  for (const w of words.slice(1)) { low(w.length); for (const b of w) out.put(b, 8); }
  for (let i = 0, n = 0; i < pcm.length; i += BLOCK, n++) frame(out, pcm.subarray(i, i + BLOCK), n, rate);
  return out.bytes.slice(0, out.at);
}

/** The same as a plain WAV, should anything need it. */
export function wav(pcm, rate) {
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const word = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  word(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, pcm[i], true);
  return new Uint8Array(v.buffer);
}
