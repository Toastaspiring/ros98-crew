// Everybody one can meet: the placeholders, whoever is on the board, and the people of this browser.
import { crewForm, desks, fetchBoard, keys, postForm } from './board.js';
import { portrait } from './faces.js';
import { mine, pass } from './key.js';
import { alike, clean, pack } from './npc.js';
import { COLORS } from './people.js';
import { threads } from './post.js';
import { box } from './postbox.js';
import { drafts } from './shelf.js';

export const data = await fetch('data/cast.json').then((r) => r.json());
export const temps = new Map(data.cast.map((c) => [c.id, c.name]));
export const board = { crew: [], waiting: [], mail: [], threads: [], returned: [], late: [], live: null, at: 0 };

export const people = () => [...board.crew, ...board.waiting];
export const seats = () => desks(board.crew, [...temps.values()]);
export const onBoard = (id) => people().find((p) => p.npc.id === id) ?? null;
const pubs = (id) => { const p = onBoard(id); return p ? [p.pub, ...p.was].filter(Boolean) : []; };
/** The right pass for somebody. */
export const passOf = (id) => pass(pubs(id));
/** Signs a letter with the pass of whoever writes it. */
export const sign = async (letter) => box.sign(letter, await passOf((letter.by ? letter.b : letter.a).id));
/** Names somebody new (or `but`) cannot have. */
export const taken = (but) => [...temps.values(), ...people().filter((p) => p.npc.id !== but).map((p) => p.name)].map((n) => n.toLowerCase());

/** Anybody by their id: { id, name, job, by, color, picture, temp, mine, person } */
export function who(id, name = '') {
  const c = data.cast.find((x) => x.id === id);
  if (c) return { id, name: c.name, job: c.job, by: '', color: c.colour, picture: `img/${id}.webp`, face: `img/face/${id}.webp`, temp: true };
  const d = drafts.get(id), p = onBoard(id), n = d ? clean(d) : p?.npc;
  if (!n) return { id, name: name || 'Somebody', job: '', by: '', color: '#d9d3c4', picture: 'img/ui/nobody.webp' };
  return { id, name: n.name || name || 'No name yet', job: n.job, by: p?.by ?? n.by, color: COLORS[n.tint], picture: portrait(n.look), mine: !!d, person: p };
}
/** The people of this browser who have a name. */
export const mineHere = () => drafts.all().map(clean).filter((n) => n.name);

/** Somebody of this browser compared with the board: null when nobody knows them yet, else { person, ours, changed, newer } */
export function news(npc) {
  const person = onBoard(npc.id);
  if (!person) return null;
  // (the very first ones came without a signature: they are sent once more, then they are really theirs)
  const same = alike(npc, person.npc), touched = (drafts.get(npc.id)?.touched ?? 0) / 1000, bare = !person.pub && !!drafts.get(npc.id);
  return { person, bare, ours: bare || mine(pubs(npc.id)), changed: bare || (!same && person.when <= touched), newer: !bare && !same && person.when > touched };
}

let asking = null;
export function refresh() {
  return (asking ??= (async () => {
    board.at = Date.now();
    try {
      Object.assign(board, await fetchBoard(temps, await box.letters()));
      if (board.live) board.late = box.tidy(board.threads, board.returned);
      return true;
    } catch { board.live = null; return false; } finally { asking = null; dispatchEvent(new Event('board')); }
  })());
}
/** After something was signed here: the threads again, without asking GitHub. */
export async function recount() {
  const r = threads([...board.mail, ...(await box.letters())], keys(people()), temps);
  Object.assign(board, { threads: r.threads, returned: r.odd });
  dispatchEvent(new Event('board'));
}

// ------------------------------------------------------------------ the post, seen from here
const here = (id) => !!id && !!drafts.get(id);
/** Which side of a thread is ours: 0, 1, both (2), or none (-1). */
export function side(t) {
  const { a, b } = t.letter, x = here(a.id) || (!a.id && mine([t.keys[0]])), y = here(b.id);
  return x && y ? 2 : x ? 0 : y ? 1 : -1;
}
export const inbox = () => board.threads.filter((t) => t.state === 'ask' && (side(t) === t.turn || side(t) === 2));
export const waitingFor = () => board.threads.filter((t) => t.state === 'ask' && side(t) === 1 - t.turn);
export const outbox = () => board.threads.filter((t) => t.from.local === 'mine');
export const agreed = (id) => board.threads.filter((t) => t.state === 'yes' && t.letter.kind === 'talk' && (id ? [t.letter.a.id, t.letter.b.id].includes(id) : side(t) >= 0));

/**
 * What has to get to GitHub, as forms that are filled in already: [{ url, paste, what, ids, npc }]
 * People who are not on the board yet are not in it: they sign the contract first.
 */
export async function forms() {
  const letters = outbox().map((t) => ({ letter: t.letter, code: t.code, names: t.names })), out = [];
  for (const n of mineHere()) {
    const x = news(n);
    if (!x?.changed) continue;
    const p = await passOf(n.id), code = await pack(n, p, { was: [...new Set([x.person.pub, ...x.person.was])].filter((k) => k && k !== p.x + p.y) });
    const both = letters.length ? crewForm(n, [code, ...letters.map((l) => l.code)].join('\n'), 'News from') : null;
    if (both && !both.paste) out.push({ ...both, what: `the new ${n.name}, and ${letters.length} ${letters.length > 1 ? 'letters' : 'letter'}`, ids: letters.splice(0).map((l) => l.letter.id), npc: n.id });
    else out.push({ ...crewForm(n, code, 'News from'), what: `the new ${n.name}`, ids: [], npc: n.id });
  }
  while (letters.length) {
    let some = letters.splice(0), f = postForm(some, data.scenes);
    while (f.paste && some.length > 1) { letters.unshift(some.pop()); f = postForm(some, data.scenes); }
    out.push({ ...f, what: some.length > 1 ? `${some.length} letters` : `the letter to ${some[0].names[1 - some[0].letter.by]}`, ids: some.map((l) => l.letter.id) });
  }
  return out;
}
export const link = (code) => `${location.origin}${location.pathname}#post-${code}`;
