// The staff pass: two halves of a key. The secret half stays in the browser of whoever made somebody. It signs every
// version of that person, and the public half, which travels with the person, shows that it was really them.
import { memo } from './shelf.js';
import { check, make } from './sign.js';

const pub = (p) => p.x + p.y;
/** All passes of this browser, the newest first. */
const all = () => { const l = memo.get('passes'); return Array.isArray(l) ? l.filter((p) => p?.d && p.x && p.y) : []; };

/** The pass that belongs to somebody with these public keys, or simply the pass of this browser. It is made when it is needed for the first time. */
export async function pass(pubs = []) {
  const l = all(), p = pubs.map((k) => l.find((x) => pub(x) === k)).find(Boolean) ?? l[0];
  if (p) return p;
  const fresh = await make();
  memo.set('passes', [fresh, ...all()]);
  return fresh;
}
/** Whether one of these public keys is ours. */
export const mine = (pubs) => { const l = all().map(pub); return pubs.some((k) => l.includes(k)); };

/** As letters, to take it to another device. */
export const written = async () => { const p = await pass(); return `PASS98.${p.d}.${p.x}.${p.y}`; };
export async function take(text) {
  const m = /PASS98\.([\w-]{43})\.([\w-]{43})\.([\w-]{43})/.exec(String(text).replace(/\s+/g, ''));
  if (!m) return false;
  const p = { d: m[1], x: m[2], y: m[3] };
  if (!(await check(p))) return false;
  memo.set('passes', [p, ...all().filter((x) => pub(x) !== pub(p))]);
  return true;
}
