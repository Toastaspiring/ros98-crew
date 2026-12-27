// A paper doll: how somebody looks who was dressed piece by piece. Block body, real shirts and trousers,
// and everything else cut out of its picture and glued on. The game does it properly.
import { outline, pictures } from './roblox.js';

const S = 112, MID = 360, FLOOR = 800, INK = '#282432'; // a stud, the middle, the floor
const file = (id) => `https://assetdelivery.roproxy.com/v1/asset/?id=${id}`;
const quiet = { credentials: 'omit', referrerPolicy: 'no-referrer' };
async function grab(url) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, quiet).catch(() => null);
    if (r?.ok) return r;
    if (i > 2) throw new Error('no picture');
    await new Promise((y) => setTimeout(y, 600 * 2 ** i));
  }
}
const bitmap = async (url) => createImageBitmap(await (await grab(url)).blob());

/** The picture a shirt, trousers, T-shirt or face is made of. */
async function print(id) {
  const text = await (await grab(file(id))).text();
  const inside = /<url>[^<]*?(\d{4,})\s*<\/url>/i.exec(text)?.[1] ?? /(?:[?&;]id=|rbxassetid:\/\/)(\d+)/i.exec(text)?.[1];
  return inside ? bitmap(file(inside)) : null;
}

/** Without the empty part around it. */
function trim(im) {
  const c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  let l = c.width, t = c.height, r = 0, b = 0;
  for (let y = 0; y < c.height; y++) for (let q = 0; q < c.width; q++) if (d[(y * c.width + q) * 4 + 3] > 30) { l = Math.min(l, q); r = Math.max(r, q); t = Math.min(t, y); b = Math.max(b, y); }
  return r > l ? { im, l, t, w: r - l + 1, h: b - t + 1 } : null;
}

/** The grey of a head from the catalogue becomes skin. */
function tint(p, skin) {
  const c = new OffscreenCanvas(p.w, p.h), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(p.im, p.l, p.t, p.w, p.h, 0, 0, p.w, p.h);
  const d = x.getImageData(0, 0, p.w, p.h).data, all = [];
  for (let i = 0; i < d.length; i += 40) if (d[i + 3] > 200) all.push(d[i + 1]);
  all.sort((a, b) => a - b);
  x.clearRect(0, 0, p.w, p.h);
  x.filter = `brightness(${Math.min(2.6, 250 / Math.max(60, all[Math.floor(all.length * 0.62)] ?? 160))})`;
  x.drawImage(p.im, p.l, p.t, p.w, p.h, 0, 0, p.w, p.h);
  x.filter = 'none';
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = skin;
  x.fillRect(0, 0, p.w, p.h);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(p.im, p.l, p.t, p.w, p.h, 0, 0, p.w, p.h);
  return { im: c, l: 0, t: 0, w: p.w, h: p.h };
}

/** The colour of a part of a cut-out. */
function mean(p, fx, fy, fw, fh) {
  const c = new OffscreenCanvas(12, 12), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(p.im, p.l + p.w * fx, p.t + p.h * fy, p.w * fw, p.h * fh, 0, 0, 12, 12);
  const d = x.getImageData(0, 0, 12, 12).data;
  let n = 0, r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 150) { n++; r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  return n ? `rgb(${Math.round(r / n)} ${Math.round(g / n)} ${Math.round(b / n)})` : null;
}

export async function doll(look) {
  const c = new OffscreenCanvas(MID * 2, FLOOR + 30), x = c.getContext('2d');
  const of = (...types) => look.items.filter((i) => types.includes(i.type));
  const glued = look.items.filter((i) => ![2, 11, 12, 18, 27, 28, 29, 30, 31, 76, 77].includes(i.type));
  const safe = (p) => p.catch(() => null);
  const urls = glued.length ? await safe(pictures('item', glued.map((i) => i.id))) : new Map();
  const cut = new Map(await Promise.all(glued.map(async (i) => { const u = urls?.get(i.id); const im = u && (await safe(bitmap(u))); return [i.id, im && trim(im)]; })));
  const [shirt, pants, tee, face] = await Promise.all([11, 12, 2, 18].map((t) => (of(t)[0] ? safe(print(of(t)[0].id)) : null)));
  const skin = look.colors ?? Array(6).fill(look.skin ?? '#eab892');

  // one block of the body: its middle, its size, how it leans, its colour, and which part of which print is on it
  const block = (cx, cy, w, h, lean, color, im, sx, sy, sw, sh, round = 9) => {
    x.save();
    x.translate(cx, cy); x.rotate((lean * Math.PI) / 180);
    x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, round);
    x.fillStyle = color; x.fill();
    x.save(); x.clip();
    if (im) x.drawImage(im, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
    const g = x.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, 'rgb(255 255 255 / .16)'); g.addColorStop(0.45, 'rgb(255 255 255 / 0)'); g.addColorStop(1, 'rgb(20 10 50 / .2)');
    x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h);
    x.restore();
    x.lineWidth = 4.5; x.strokeStyle = INK; x.stroke();
    x.restore();
  };
  // something cut out: as wide as w, its top (or middle) at y
  const glue = (item, w, y, { middle = false, dx = 0, tall = Infinity, lean = 0 } = {}) => {
    const p = cut.get(item.id);
    if (!p) return;
    const k = Math.min(w / p.w, tall / p.h), pw = p.w * k, ph = p.h * k;
    x.save();
    x.translate(MID + dx, middle ? y : y + ph / 2); x.rotate((lean * Math.PI) / 180);
    x.drawImage(p.im, p.l, p.t, p.w, p.h, -pw / 2, -ph / 2, pw, ph);
    x.restore();
  };

  const hip = FLOOR - 2 * S, neck = FLOOR - 4 * S, head = 1.3 * S, top = neck - head;
  // hair is behind the body and on top of the head, but never in front of the face
  const hair = (i) => glue(i, 1.86 * S, top - 0.34 * S, { tall: 3 * S });
  for (const i of of(46)) glue(i, 3.3 * S, neck + 0.9 * S, { middle: true });
  of(41).forEach(hair);
  block(MID - S / 2, hip + S, S - 3, 2 * S, 1.5, skin[4], pants, 217, 355, 64, 128);
  block(MID + S / 2, hip + S, S - 3, 2 * S, -1.5, skin[5], pants, 308, 355, 64, 128);
  for (const i of of(70)) glue(i, 1.1 * S, FLOOR - 0.72 * S, { dx: S * 0.5 });
  for (const i of of(71)) glue(i, 1.1 * S, FLOOR - 0.72 * S, { dx: -S * 0.5 });
  // (clothes that have a shape: their picture is cut up and put on the blocks)
  const patch = (item, fx, fy, fw, fh, cx, cy, w, h, lean, under) => {
    const p = cut.get(item.id);
    if (!p) return;
    const color = under && mean(p, fx, fy, fw, fh);
    x.save();
    x.translate(cx, cy); x.rotate((lean * Math.PI) / 180);
    x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 9); x.clip();
    if (color) { x.fillStyle = color; x.fillRect(-w / 2, -h / 2, w, h); }
    x.drawImage(p.im, p.l + p.w * fx, p.t + p.h * fy, p.w * fw, p.h * fh, -w / 2, -h / 2, w, h);
    x.lineWidth = 9; x.strokeStyle = INK; x.stroke();
    x.restore();
  };
  for (const i of of(66)) { patch(i, 0.1, 0.05, 0.38, 0.93, MID - S / 2, hip + 0.96 * S, S + 8, 1.95 * S, 1.5); patch(i, 0.52, 0.05, 0.38, 0.93, MID + S / 2, hip + 0.96 * S, S + 8, 1.95 * S, -1.5); }
  for (const i of of(69)) { patch(i, 0.1, 0.05, 0.38, 0.93, MID - S / 2, hip + 0.55 * S, S + 8, 1.15 * S, 1.5); patch(i, 0.52, 0.05, 0.38, 0.93, MID + S / 2, hip + 0.55 * S, S + 8, 1.15 * S, -1.5); }
  const arm = (side, n, sx) => block(MID + side * 1.56 * S, neck + 1.02 * S, S - 6, 2 * S, side * -7, skin[n], shirt, sx, 355, 64, 128);
  arm(-1, 2, 217); arm(1, 3, 308);
  block(MID, neck + S, 2 * S, 2 * S, 0, skin[1], pants, 231, 74, 128, 128, 7);
  if (shirt) x.drawImage(shirt, 231, 74, 128, 128, MID - S, neck, 2 * S, 2 * S);
  if (tee) x.drawImage(tee, MID - S, neck, 2 * S, 2 * S);
  x.lineWidth = 4.5; x.strokeStyle = INK; x.beginPath(); x.roundRect(MID - S, neck, 2 * S, 2 * S, 7); x.stroke();
  for (const i of [...of(64), ...of(65), ...of(68), ...of(67), ...of(72)]) {
    const long = i.type !== 64 && i.type !== 72, tall = long ? 1.72 * S : 1.05 * S;
    if (i.type !== 72) for (const side of [-1, 1]) patch(i, side < 0 ? 0.03 : 0.8, long ? 0.34 : 0.2, 0.17, long ? 0.46 : 0.3, MID + side * 1.56 * S, neck + 0.04 * S + tall / 2, S + 4, tall, side * -7, true);
    patch(i, 0.27, 0.03, 0.46, 0.94, MID, neck + (i.type === 72 ? 1.5 : 1.02) * S, 2 * S + 8, (i.type === 72 ? 3 : 2.06) * S, 0);
  }
  for (const i of of(47)) glue(i, 2.3 * S, hip - 0.25 * S);
  for (const i of of(43)) glue(i, 1.15 * S, neck - 0.08 * S, { tall: 1.5 * S });
  for (const i of of(45)) glue(i, 1.5 * S, neck + 0.95 * S, { middle: true, tall: 1.8 * S });
  for (const i of of(44)) glue(i, 1.05 * S, neck - 0.75 * S, { dx: 1.35 * S, tall: 1.2 * S });
  const heads = of(79, 17).filter((i) => cut.get(i.id));
  if (heads.length) { cut.set(heads[0].id, tint(cut.get(heads[0].id), skin[0])); glue(heads[0], 1.4 * S, top - 0.02 * S, { tall: 1.42 * S }); }
  else {
    block(MID, top + head / 2, head, head, 0, skin[0], null, 0, 0, 0, 0, 26);
    if (face) x.drawImage(face, MID - head / 2, top, head, head);
    else { x.fillStyle = INK; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(MID + s * head * 0.17, top + head * 0.42, 6, 10, 0, 0, 7); x.fill(); } x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.arc(MID, top + head * 0.5, head * 0.23, 0.5, 2.64); x.stroke(); }
  }
  x.save();
  x.beginPath();
  x.rect(0, 0, c.width, neck + 0.12 * S);
  x.roundRect(MID - head * 0.4, top + head * 0.27, head * 0.8, head * 0.9, 22);
  x.clip('evenodd');
  of(41).forEach(hair);
  x.restore();
  for (const i of of(42)) glue(i, 1.32 * S, top + head * 0.47, { middle: true, tall: 1.5 * S });
  x.save();
  x.beginPath();
  x.rect(0, 0, c.width, c.height);
  x.roundRect(MID - head * 0.38, top + head * 0.36, head * 0.76, head * 0.8, 22);
  x.clip('evenodd');
  of(8).forEach((i, n) => glue(i, 1.9 * S, top - 0.44 * S - n * 0.3 * S, { tall: 1.7 * S }));
  x.restore();
  return outline(await createImageBitmap(c), 5, 660);
}
