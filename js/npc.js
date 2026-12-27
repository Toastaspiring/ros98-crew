// One person of the office: what defines them, whether it makes sense, and how it fits into a short code.
import { ACTS, APPS, GESTURES, GREETINGS, HOW_OFTEN, ORDER, ROBOTS, SCENES, SHIFTS, TRAITS, WALKS } from './office.js';

const small = () => Math.random().toString(36).slice(2, 8);
const whole = (v, a, b, other) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, Math.round(+v))) : other);
const part = (v, a, b, other) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, Math.round(+v * 100) / 100)) : other);
const one = (v, list, other) => (Object.hasOwn(list, v) ? v : other);
const color = (v, other = null) => (/^#[0-9a-f]{6}$/i.test(v ?? '') ? v.toLowerCase() : other);

/** Plain words: no markup, no links, no control characters, not too long. */
export function words(v, most) {
  const s = String(v ?? '').replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/<[^>]*>/g, '').replace(/[<>`{}[\]\\|*~]/g, '').replace(/[\p{C}\p{Z}]+/gu, ' ').trim();
  return [...s].slice(0, most).join('').trim();
}
/** A name: words, but only letters, numbers and a few signs. */
export const title = (v, most = 24) => words(String(v ?? '').split('\n')[0].replace(/[^\p{L}\p{N} _.'\-!]/gu, ' '), most);

export const newLine = (text = '', more = {}) => ({ id: small(), text, ...more });

export function blank() {
  return {
    v: 1, id: 'n' + small(), name: '', job: '', by: '', about: '',
    tint: Math.floor(Math.random() * 16),
    look: { user: 0, who: '', outfit: 0, own: false, items: [], skin: '#eab892', colors: null, scale: null },
    walk: 'Cartoony', pace: 3, traits: { chatty: 2, social: 2, lazy: 2, nerve: 2 },
    moves: ['Shrug', 'Point'], hi: 'Hello', bye: 'Hello', robot: ['5', 0, 1],
    shift: 'day', first: 'coffee', last: '', likes: {}, desk: ['luau'], seat: '',
    says: Object.fromEntries(ORDER.map((k) => [k, []])),
  };
}

/** Makes a proper person out of anything: old drafts, codes from GitHub, nonsense. */
export function clean(x) {
  const b = blank(), o = x && typeof x === 'object' ? x : {}, look = o.look && typeof o.look === 'object' ? o.look : {};
  const scale = look.scale && typeof look.scale === 'object' ? Object.fromEntries(['height', 'width', 'head', 'depth', 'proportion', 'bodyType'].map((k) => [k, part(look.scale[k], 0, 1.1, k === 'proportion' || k === 'bodyType' ? 0 : 1)])) : null;
  const colors = Array.isArray(look.colors) && look.colors.length === 6 ? look.colors.map((c) => color(c, '#eab892')) : null;
  const items = (Array.isArray(look.items) ? look.items : []).filter((i) => i && Number.isSafeInteger(+i.id) && +i.id > 0).slice(0, 24)
    .map((i) => ({ id: +i.id, type: whole(i.type, 0, 200, 0), name: words(i.name, 50), ...(i.order ? { order: whole(i.order, -100, 100, 1) } : {}) }));
  const says = {};
  for (const k of ORDER) {
    says[k] = (Array.isArray(o.says?.[k]) ? o.says[k] : []).slice(0, SCENES[k][1])
      .map((l) => (typeof l === 'string' ? { text: l } : l ?? {}))
      .map((l) => ({ id: /^[\w-]{1,12}$/.test(l.id ?? '') ? l.id : small(), text: words(l.text, 120), ...(l.say ? { say: String(l.say).slice(0, 300) } : {}), ...(l.how ? { how: words(l.how, 80) } : {}) }))
      .filter((l) => l.text || o.v);
  }
  const likes = {};
  for (const k in o.likes ?? {}) if (Object.hasOwn(ACTS, k)) { const n = whole(o.likes[k], 0, 4, 2); if (n !== 2) likes[k] = n; }
  const desk = [...new Set((Array.isArray(o.desk) ? o.desk : []).filter((a) => Object.hasOwn(APPS, a)))].slice(0, 4);
  const moves = [...new Set((Array.isArray(o.moves) ? o.moves : []).filter((m) => Object.hasOwn(GESTURES, m)))].slice(0, 3);
  const r = Array.isArray(o.robot) ? o.robot : b.robot;
  return {
    v: 1, id: /^n[a-z0-9]{3,10}$/.test(o.id ?? '') ? o.id : b.id, name: title(o.name, 16), job: words(o.job, 34), by: title(o.by), about: words(o.about, 160),
    tint: whole(o.tint, 0, 15, b.tint),
    look: { user: whole(look.user, 0, 1e12, 0), who: title(look.who, 20), outfit: whole(look.outfit, 0, 1e18, 0), own: !!look.own, items, skin: color(look.skin, b.look.skin), colors, scale },
    walk: one(o.walk, WALKS, b.walk), pace: whole(o.pace, 1, 5, 3),
    traits: Object.fromEntries(Object.keys(TRAITS).map((k) => [k, whole(o.traits?.[k], 0, 4, 2)])),
    moves: moves.length ? moves : b.moves, hi: one(o.hi, GREETINGS, 'Hello'), bye: one(o.bye, GREETINGS, 'Hello'),
    robot: [one(String(r[0]), ROBOTS, '5'), whole(r[1], -6, 6, 0), part(r[2], 0.7, 1.4, 1)],
    shift: one(o.shift, SHIFTS, 'day'), first: one(o.first, ACTS, ''), last: one(o.last, ACTS, ''), likes, desk: desk.length ? desk : b.desk, seat: title(o.seat, 16), says,
  };
}

/** Only what is worth sending: no empty lines, no notes for the recorder. */
export function bare(npc) {
  const n = clean(npc);
  for (const k of ORDER) n.says[k] = n.says[k].filter((l) => l.text).map((l) => l.text);
  n.look.items = n.look.items.map(({ id, type, order, name }) => ({ id, type, name, ...(order ? { order } : {}) }));
  return n;
}

export const lines = (npc) => ORDER.flatMap((k) => npc.says[k].filter((l) => l.text).map((l) => ({ ...l, text: l.text.trim(), scene: k })));

/** What is still missing before they can start: [step, words]. */
export function missing(npc) {
  const out = [];
  if (!npc.name) out.push(['self', 'a name']);
  if (!npc.look.user && !npc.look.items.length) out.push(['looks', 'some clothes']);
  if (!npc.job) out.push(['self', 'a job']);
  for (const k of ORDER) { const n = SCENES[k][0] - npc.says[k].filter((l) => l.text).length; if (n > 0) out.push(['words', { hey: 'something for people who walk by', hello: 'a first hello', again: 'a second hello', chat: n === 1 ? 'one more thing to chat about' : `${n} things to chat about`, work: 'something to mumble at work', cat: 'an opinion about the boss', melt: 'something to shout in a fire', bye: 'a goodbye' }[k]]); }
  return out;
}

const WAYS = { Cartoony: 'bounces', Rthro: 'rushes', Toy: 'marches', Zombie: 'drags both feet', Stylish: 'struts', Elder: 'shuffles', Bubbly: 'skips', Superhero: 'strides', Astronaut: 'hops in slow motion', Oldschool: 'walks', Ninja: 'sneaks', Robot: 'stomps', Levitation: 'floats', Pirate: 'swaggers', Knight: 'clanks', Werewolf: 'prowls' };
const FOUND = { work: 'at the computer', meeting: 'in a meeting', whiteboard: 'at the whiteboard', servers: 'between the servers', phone: 'on the phone', copy: 'at the copier', front: 'at the reception', shredder: 'at the shredder', coffee: 'at the coffee machine', water: 'at the water cooler', donuts: 'near the donuts', fridge: 'inside the fridge', toaster: 'at the toaster', microwave: 'at the microwave', vending: 'at the vending machine', stool: 'at the high table', sofa: 'on the sofa', armchair: 'in the armchair', beans: 'in a bean bag', arcade: 'at the arcade', radio: 'dancing to the radio', book: 'with a book', fish: 'staring at the fish', window: 'at the window', roof: 'on the roof', walk: 'somewhere else', plants: 'talking to the plants', cat: 'next to the boss', board: 'at the pinboard', faces: 'at the wall of faces', wash: 'at the sink', toilet: 'on the toilet' };
const an = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;

/** A sentence or two about them, made of their settings. */
export function describe(npc) {
  const who = npc.name || 'This person';
  const loud = Object.keys(TRAITS).map((k) => [k, npc.traits[k]]).filter(([, v]) => v !== 2).sort((a, b) => Math.abs(b[1] - 2) - Math.abs(a[1] - 2)).slice(0, 2).map(([k, v]) => TRAITS[k][3][v]);
  const top = Object.entries(npc.likes).filter(([, v]) => v > 2).sort((a, b) => b[1] - a[1])[0], not = Object.entries(npc.likes).find(([, v]) => v === 0);
  const kind = loud.length ? an(loud.join(', ') + ' person') : 'a perfectly normal person';
  let s = `${who} is ${kind} who ${WAYS[npc.walk]} through the office.`;
  if (top) s += ` Mostly found ${FOUND[top[0]]}.`;
  else if (not) s += ` Never found ${FOUND[not[0]]}.`;
  if (npc.shift === 'night') s += ' Works at night.';
  if (npc.shift === 'always') s += ' Never goes home.';
  return s;
}

/** Rolls the dice for everything except looks, name and words. */
export function roll(npc) {
  const any = (o) => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };
  const n = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const likes = {};
  for (let i = 0; i < 4; i++) likes[any(ACTS)] = n(3, 4);
  for (let i = 0; i < 3; i++) likes[any(ACTS)] = n(0, 1);
  const moves = new Set();
  while (moves.size < 3) moves.add(any(GESTURES));
  return Object.assign(npc, { walk: any(WALKS), pace: n(2, 4), traits: Object.fromEntries(Object.keys(TRAITS).map((k) => [k, n(0, 4)])), moves: [...moves], hi: any(GREETINGS), bye: any(GREETINGS), shift: any(SHIFTS), first: any(ACTS), last: Math.random() < 0.5 ? any(ACTS) : '', likes, desk: [...new Set([any(APPS), any(APPS)])] });
}

// ------------------------------------------------------------------ the code: json, squeezed, in letters
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

export async function pack(npc) {
  const { v, id, name, job, by, about, tint, look, walk, pace, traits, moves, hi, bye, robot, shift, first, last, likes, desk, seat, says } = bare(npc);
  // the names of the items can be looked up again
  const short = [v, id, name, job, by, about, [look.user, look.who, look.items.map((i) => (i.order ? [i.id, i.type, i.order] : [i.id, i.type])), look.skin, look.colors, look.scale && Object.values(look.scale), look.outfit, look.own ? 1 : 0, tint], walk, pace, Object.values(traits), moves, hi, bye, robot, shift, first, last, likes, desk, seat, ORDER.map((k) => says[k])];
  const b = await through(new TextEncoder().encode(JSON.stringify(short)), new CompressionStream('deflate-raw'));
  let s = '';
  for (const c of b) s += String.fromCharCode(c);
  return 'R98.' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function unpack(code) {
  const m = /R98\.([\w-]{20,9000})/.exec(String(code ?? '').replace(/\s+/g, ''));
  if (!m) return null;
  try {
    const raw = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const out = await through(raw, new DecompressionStream('deflate-raw'));
    if (out.length > 60000) return null;
    const a = JSON.parse(new TextDecoder().decode(out));
    if (!Array.isArray(a) || a[0] !== 1) return null;
    const [v, id, name, job, by, about, l, walk, pace, t, moves, hi, bye, robot, shift, first, last, likes, desk, seat, says] = a;
    const keys = Object.keys(TRAITS), sizes = ['height', 'width', 'head', 'depth', 'proportion', 'bodyType'];
    return clean({ v, id, name, job, by, about, look: { user: l?.[0], who: l?.[1], items: (l?.[2] ?? []).map((i) => ({ id: i?.[0], type: i?.[1], order: i?.[2] })), skin: l?.[3], colors: l?.[4], scale: l?.[5] && Object.fromEntries(sizes.map((k, i) => [k, l[5][i]])), outfit: l?.[6], own: l?.[7] }, tint: l?.[8], walk, pace, traits: Object.fromEntries(keys.map((k, i) => [k, t?.[i]])), moves, hi, bye, robot, shift, first, last, likes, desk, seat, says: Object.fromEntries(ORDER.map((k, i) => [k, says?.[i]])) });
  } catch { return null; }
}

export { HOW_OFTEN };
