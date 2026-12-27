// The pen: draws a wobbly line of ink around everything that has data-ink.
//   data-ink="3"  how thick      data-round="14"  round corners      data-under  only a line below it
//   data-boil     the line is alive under the mouse

const NS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function chance(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n1 = (v) => v.toFixed(1);
const loop = (points) => 'M' + points.map(([x, y]) => n1(x) + ' ' + n1(y)).join('L') + 'Z';

// one stroke along some points, as the shape of its ink
function stroke(points, width, random, { amp = 1.1, closed = false } = {}) {
  const corners = closed ? [...points, points[0]] : points;
  const way = [];
  let total = 0;
  for (let i = 0; i < corners.length - 1; i++) {
    const [x0, y0] = corners[i], [x1, y1] = corners[i + 1];
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (d < 0.01) continue;
    const n = Math.max(1, Math.round(d / 6));
    const nx = -(y1 - y0) / d, ny = (x1 - x0) / d;
    for (let k = 0; k < n; k++) way.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, nx, ny, total + (d * k) / n]);
    total += d;
    if (i === corners.length - 2 && !closed) way.push([x1, y1, nx, ny, total]);
  }
  const reach = Math.min(amp, 0.012 * total + 0.1);
  const waves = [[72, 0.55], [32, 0.33], [13, 0.12]].map(([long, share]) => ({
    k: closed ? Math.max(1, Math.round(total / long)) : total / long,
    share, x: random() * 6.283, y: random() * 6.283,
  }));
  const a = random() * 6.283, b = random() * 6.283;
  const left = [], right = [];
  for (const [x, y, nx, ny, s] of way) {
    const u = (s / total) * 6.283;
    let dx = 0, dy = 0;
    for (const w of waves) { dx += w.share * Math.sin(w.k * u + w.x); dy += w.share * Math.sin(w.k * u + w.y); }
    let half = (width / 2) * (0.94 + 0.17 * Math.sin(s / 23 + a) + 0.09 * Math.sin(s / 8 + b));
    if (!closed) half *= Math.min(1, 0.6 + Math.min(s, total - s) / 9);
    left.push([x + reach * dx + nx * half, y + reach * dy + ny * half]);
    right.push([x + reach * dx - nx * half, y + reach * dy - ny * half]);
  }
  return closed ? loop(left) + loop(right) : loop(left.concat(right.reverse()));
}

function box(w, h, width, round, random) {
  const i = width / 2;
  if (round) {
    const r = Math.min(round, w / 2 - i, h / 2 - i), p = [];
    for (const [cx, cy, from] of [[w - i - r, i + r, -90], [w - i - r, h - i - r, 0], [i + r, h - i - r, 90], [i + r, i + r, 180]]) {
      const n = Math.max(3, Math.round(r / 5));
      for (let k = 0; k <= n; k++) {
        const t = ((from + (90 * k) / n) * Math.PI) / 180;
        p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
      }
    }
    return stroke(p, width, random, { closed: true });
  }
  const o = () => 1.5 + random() * 3, j = () => (random() - 0.5) * 1.4;
  return stroke([[i - o(), i + j()], [w - i + o(), i + j()]], width, random)
    + stroke([[w - i + j(), i - o()], [w - i + j(), h - i + o()]], width * 1.12, random)
    + stroke([[w - i + o(), h - i + j()], [i - o(), h - i + j()]], width * 1.12, random)
    + stroke([[i + j(), h - i + o()], [i + j(), i - o()]], width, random);
}

let seeds = 98;
const known = new WeakMap();

function draw(el) {
  const k = known.get(el);
  const w = el.offsetWidth, h = el.offsetHeight;
  if (!k || !w || !h) return;
  const width = +el.dataset.ink || 3, random = chance(k.seed);
  k.path.setAttribute('d', 'under' in el.dataset
    ? stroke([[-1, h - width / 2], [w + 1, h - width / 2]], width, random)
    : box(w, h, width, +el.dataset.round || 0, random));
}

const sizes = new ResizeObserver((all) => { for (const e of all) draw(e.target); });

/** Outlines everything in a part of the page that wants it. */
export function ink(root = document) {
  const all = [...root.querySelectorAll('[data-ink]')];
  if (root.dataset?.ink) all.push(root);
  for (const el of all) {
    const old = known.get(el);
    if (old) { if (old.svg.parentNode !== el) el.append(old.svg); continue; } // (somebody changed the text)
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ink-line');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('fill-rule', 'evenodd');
    svg.append(path);
    el.append(svg);
    known.set(el, { svg, path, seed: seeds++ * 7919 });
    sizes.observe(el);
    if ('boil' in el.dataset) {
      let timer;
      const first = known.get(el).seed;
      const stop = () => { clearInterval(timer); timer = 0; known.get(el).seed = first; draw(el); };
      el.addEventListener('pointerenter', (e) => {
        if (timer || calm.matches || e.pointerType === 'touch') return;
        let n = 0;
        timer = setInterval(() => { known.get(el).seed = first + 1 + (n++ % 3); draw(el); }, 130);
      });
      el.addEventListener('pointerleave', stop);
    }
  }
}

/** A free line, for the melody. */
export const pen = (points, width, seed, options) => stroke(points, width, chance(seed), options);
