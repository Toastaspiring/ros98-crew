// How a line is written down, and its melody.
//   *word* lean on it   ~word~ stretch it   / short pause   // long pause   ↑ up   ↓ down
import { pen } from './ink.js';

const safe = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The words and marks of a line. */
export function read(say) {
  const out = [];
  let lean = false, long = false;
  for (const bit of say.split(/\s+/)) {
    if (bit === '/' || bit === '//') out.push({ rest: bit.length });
    else if (bit === '↑' || bit === '↓') out.push({ end: bit === '↑' ? 1 : -1 });
    else {
      const parts = [];
      let text = '';
      const flush = () => { if (text) parts.push({ text, lean, long }); text = ''; };
      for (const c of bit) {
        if (c === '*') { flush(); lean = !lean; } else if (c === '~') { flush(); long = !long; } else text += c;
      }
      flush();
      out.push({ parts, text: parts.map((p) => p.text).join(''), lean: parts.some((p) => p.lean), long: parts.some((p) => p.long) });
    }
  }
  return out;
}

const SMALL = new Set('a an the is are was were be been am i you he she it we they me him her us them my your his its our their to of in on at for with and or but so if that this there here do does did have has had will would can could as by from up out then too very just i\'m it\'s don\'t not'.split(' '));
const core = (w) => /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/su.exec(w);

/** A first idea how to say something: where to lean, where to breathe, where the voice goes. */
export function guess(text) {
  const words = text.split(/\s+/).filter(Boolean), out = [];
  let from = 0;
  const close = (to, last) => {
    const part = words.slice(from, to);
    if (!part.length) return;
    const big = part.map((w, i) => [i, core(w)[2]]).filter(([, w]) => w.length > 1 && !SMALL.has(w.toLowerCase()));
    const lean = new Set(big.length ? [big.at(-1)[0], ...(part.length > 6 && big.length > 2 ? [big[0][0]] : [])] : [part.length - 1]);
    part.forEach((w, i) => { const [, a, b, c] = core(w); out.push(lean.has(i) && b ? `${a}*${b}*${c}` : w); if (/[,;:]["']?$/.test(w) && i < part.length - 1) out.push('/'); });
    const end = part.at(-1), asks = /\?["'!]*$/.test(end), which = /^(who|what|where|when|why|how|which|whose)\b/i.test(core(part[0])[2]);
    out.push(asks && !which ? '↑' : /\.\.\.$/.test(end) || (/!["']?$/.test(end) && part.length < 4) ? '↑' : '↓');
    if (!last) out.push('//');
    from = to;
  };
  words.forEach((w, i) => { if (/[.!?]["']?$/.test(w) && !/^\p{Lu}\.$/u.test(w)) close(i + 1, i === words.length - 1); });
  close(words.length, true);
  return out.join(' ');
}

/** Lean on a word, stretch it, or neither: what a click on it does. */
export function mark(say, n) {
  const t = read(say);
  let i = -1;
  return t.map((x) => {
    if (x.rest) return '/'.repeat(x.rest);
    if (x.end) return x.end > 0 ? '↑' : '↓';
    if (++i !== n) return x.parts.map((p) => (p.lean ? `*${p.text}*` : p.long ? `~${p.text}~` : p.text)).join('');
    const [, a, b, c] = core(x.text), m = x.lean ? '~' : x.long ? '' : '*';
    return b ? a + m + b + m + c : x.text;
  }).join(' ');
}

/** Only the words. */
export const plain = (say) => read(say).filter((t) => t.text).map((t) => t.text).join(' ');

/** About how many seconds it takes to say it. */
export const seconds = (say) => plain(say).length / 14 + read(say).reduce((s, t) => s + (t.rest === 1 ? 0.35 : t.rest === 2 ? 0.7 : 0), 0);

const ARROW = (up) => `<svg class="turn" viewBox="0 0 24 24" aria-hidden="true"><path d="${up ? 'M4 19C10 18 15 13 19 5M11 6l8-2 2 8' : 'M4 5c6 1 11 6 15 14M11 18l8 2 2-8'}"/></svg>`;

/** The line with its marks, as HTML. */
export function show(say) {
  let html = '', n = 0;
  for (const t of read(say)) {
    if (t.rest) html += `<i class="rest" title="${t.rest === 2 ? 'a long pause' : 'a short pause'}">${t.rest === 2 ? '//' : '/'}</i> `;
    else if (t.end) html = html.trimEnd() + ARROW(t.end > 0) + ' ';
    else html += `<span class="w" data-n="${n++}">` + t.parts.map((p) => (p.lean ? `<b>${safe(p.text)}</b>` : p.long ? `<u>${safe(p.text)}</u>` : safe(p.text))).join('') + '</span> ';
  }
  return html;
}

// how high the voice is on every word: 0 low, 1 high
function heights(tokens) {
  const phrases = [[]];
  for (const t of tokens) {
    if (t.text) phrases.at(-1).push({ t });
    if (t.end && phrases.at(-1).length) phrases.at(-1).end = t.end;
    if (t.rest === 2 || t.end) phrases.push([]);
    else if (t.rest && phrases.at(-1).length) phrases.at(-1).at(-1).dip = true;
  }
  const out = [];
  for (const phrase of phrases) {
    const n = phrase.length;
    phrase.forEach(({ t, dip }, i) => {
      const along = n > 1 ? i / (n - 1) : 0.5;
      let y = 0.46 - 0.2 * along + (t.lean ? 0.34 : 0) + (t.long ? 0.2 : 0);
      if (/!["']?$/.test(t.text)) y += 0.08;
      const last = i === n - 1;
      out.push({ y, first: i === 0, last, dip, end: last ? phrase.end || 0 : 0, long: t.long });
    });
  }
  return out;
}

function smooth(p) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    const n = Math.max(3, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  out.push(p.at(-1));
  return out;
}

/** Draws the melody above the words. */
export function melody(line, svg, say) {
  const words = [...line.querySelectorAll('.w')], high = heights(read(say));
  const from = svg.getBoundingClientRect();
  const size = parseFloat(getComputedStyle(line).fontSize);
  const room = size * 0.86;
  let d = '', bows = [], bow = [], row = null;
  const flush = () => { if (bow.length > 1) bows.push(bow); bow = []; };
  words.forEach((w, i) => {
    const r = w.getClientRects()[0], h = high[i];
    if (!r || !h) return;
    const x0 = r.left - from.left, x1 = r.right - from.left, floor = r.top - from.top + size * 0.1;
    const at = (v) => floor - Math.max(0, Math.min(1.04, v)) * room;
    if (row !== null && Math.abs(row - r.top) > size * 0.5) flush();
    row = r.top;
    const wide = x1 - x0;
    if (h.first) bow.push([x0 + 1, at(h.y - 0.1)]);
    if (h.long) bow.push([x0 + wide * 0.24, at(h.y)], [x0 + wide * 0.5, at(h.y + 0.05)], [x0 + wide * 0.76, at(h.y - 0.02)]);
    else bow.push([x0 + wide / 2, at(h.y)]);
    if (h.dip && !h.last) bow.push([x1 + 1, at(h.y - 0.24)]);
    if (h.last) {
      const e = h.end > 0 ? 1.02 : h.end < 0 ? 0.02 : h.y - 0.16;
      bow.push([x1 + (h.end ? size * 0.12 : -1), at(e)]);
      flush();
    }
  });
  flush();
  bows.forEach((b, i) => { d += pen(smooth(b), Math.max(2.6, size * 0.085), 31 + i * 17, { amp: 0.7 }); });
  svg.innerHTML = `<path d="${d}"/>`;
}
