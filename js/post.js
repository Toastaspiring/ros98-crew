// The post between colleagues. Somebody suggests a conversation, or a line for somebody else; the other one says "Deal!",
// "No, thanks", or changes it and sends it back, until both like it. Every letter has everything in it and is signed
// (js/sign.js), so the newest one that counts is all there is to know. They travel through GitHub, or as a link.
import { close, open as read } from './code.js';
import { mate, one, situated, situation, small, title, whole, words } from './npc.js';
import { SCENES, TALK } from './office.js';

/** who: { id, name }; id is empty for somebody who has nobody in the office yet. */
export const newLetter = (a, b, more = {}) => ({ id: 't' + small() + small().slice(0, 2), kind: 'talk', a, b, rev: 0, by: 0, word: 'ask', scene: '', ...situation({}), odds: 'often', lines: [[0, ''], [1, '']], note: '', when: 0, of: '', ...more });

/** A letter that makes sense, or null. */
export function clean(l) {
  if (!l || typeof l !== 'object' || !/^t[a-z0-9]{4,11}$/.test(l.id ?? '')) return null;
  const kind = l.kind === 'line' ? 'line' : 'talk', who = (w) => ({ id: mate(w?.id), name: title(w?.name, w?.id ? 16 : 24) }), a = who(l.a), b = who(l.b);
  const lines = (Array.isArray(l.lines) ? l.lines : []).slice(0, kind === 'line' ? 3 : TALK).map((x) => [kind === 'line' || +x?.[0] === 1 ? 1 : 0, words(x?.[1], 120)]);
  if (!b.id || (kind === 'talk' && !a.id) || a.id === b.id) return null;
  return {
    id: l.id, kind, a, b, rev: whole(l.rev, 0, 999, 1), by: +l.by === 1 ? 1 : 0, word: ['ask', 'yes', 'no'].includes(l.word) ? l.word : 'ask',
    scene: kind === 'line' ? one(l.scene, SCENES, 'chat') : '', ...situation(l), lines, note: words(l.note, 140), when: whole(l.when, 0, 1e11, 0), of: typeof l.of === 'string' && l.of.startsWith('T98.') ? l.of : '',
  };
}
/** Fit to be sent: something to say, and in a conversation both say something. */
export const ready = (l) => { const said = l.lines.filter(([, t]) => t); return said.length > 0 && (l.kind === 'line' || (said.some(([w]) => !w) && said.some(([w]) => w))); };

/** What it says, without who said when: two letters with the same words are the same offer. */
const words_ = (l) => JSON.stringify([l.id, l.kind, l.a.id, l.b.id, l.scene, l.at, l.time, l.day, l.date, l.odds, l.lines.filter(([, t]) => t)]);
export const same = (a, b) => words_(a) === words_(b);

export function pack(l, pass) {
  const c = clean(l);
  return close('T98', [1, c.id, c.kind === 'line' ? 1 : 0, [c.a.id, c.a.name], [c.b.id, c.b.name], c.rev, c.by, c.word, c.scene, c.at, c.time, c.day, c.date, c.odds, c.lines.filter(([, t]) => t), c.note, c.when, c.of], pass);
}

/** Reads one: { letter, pub, code, of: the offer it says yes to }, or null. Without a good signature it is nothing. */
export async function open(code, deep = true) {
  const c = await read('T98', code, 20000);
  if (c?.data[0] !== 1 || !c.pub) return null;
  const [, id, kind, a, b, rev, by, word, scene, at, time, day, date, odds, lines, note, when, of] = c.data;
  const letter = clean({ id, kind: kind ? 'line' : 'talk', a: { id: a?.[0], name: a?.[1] }, b: { id: b?.[0], name: b?.[1] }, rev, by, word, scene, at, time, day, date, odds, lines, note, when, of });
  return letter && (letter.word === 'no' || ready(letter)) ? { letter, pub: c.pub, code: c.code, of: deep && letter.of ? await open(letter.of, false) : null } : null;
}

const other = (l) => (l.by ? l.a : l.b), author = (l) => (l.by ? l.b : l.a);

/**
 * What has become of all the letters.
 * list: opened letters, with whatever else belongs to them. people: id -> { name, pubs } of everybody who is really here.
 * temps: id -> name of the placeholders, who like everything they are told.
 * Gives the threads: { id, letter (the newest that counts), state: ask, yes or no, turn: whose turn it is (0, 1, or null), from: the entry }
 * and those which do not count, with the reason.
 */
export function threads(list, people, temps = new Map()) {
  const all = new Map(), odd = [];
  // (an answer can only be read after its question)
  for (const e of [...list].sort((x, y) => x.letter.rev - y.letter.rev || (x.order ?? 0) - (y.order ?? 0))) {
    const l = e.letter, t = all.get(l.id), p = t?.letter, me = author(l), you = other(l), no = (why) => odd.push({ ...e, why });
    if (t && (p.a.id !== l.a.id || p.b.id !== l.b.id || p.kind !== l.kind)) { no('mixed'); continue; }
    if (temps.has(me.id)) { no('key'); continue; } // nobody can write for a placeholder
    // is it really them? Whoever is not here yet, or nobody at all, has at least to be the same as last time
    const known = people.get(me.id), before = t?.keys[l.by];
    if (known ? !known.pubs.includes(e.pub) : before && before !== e.pub) { no('key'); continue; }
    if (t && l.rev <= p.rev) { if (e.code !== t.code) no('late'); continue; }
    if (l.word === 'yes') {
      // yes to what? To the letter before, or (when that is not here any more) to the one this answer carries along
      const q = e.of, asked = q && (people.get(you.id)?.pubs.includes(q.pub) ?? true) && q.letter.id === l.id && q.letter.word === 'ask' && q.letter.by !== l.by && q.letter.rev < l.rev && q.letter.rev >= (p?.rev ?? 0) && same(q.letter, l);
      if (!asked && !(p && p.word === 'ask' && p.by !== l.by && same(l, p))) { no('late'); continue; }
    }
    const keys = [...(t?.keys ?? [])];
    keys[l.by] = e.pub;
    all.set(l.id, { id: l.id, letter: l, code: e.code, keys, from: e, known: !!known, first: t?.first ?? e });
  }
  const out = [...all.values()].map((t) => {
    const l = t.letter, a = people.get(l.a.id), b = people.get(l.b.id), alone = a && b && a.pubs.some((k) => b.pubs.includes(k));
    const state = l.word === 'ask' && (temps.has(l.b.id) || alone) ? 'yes' : l.word;
    const name = (w) => people.get(w.id)?.name ?? temps.get(w.id) ?? w.name;
    return { ...t, state, turn: state === 'ask' ? 1 - l.by : null, names: [name(l.a), name(l.b)] };
  });
  return { threads: out, odd };
}

/** The next letter in a thread. side: 0 or 1, who writes it. */
export const reply = (t, side, word, changes = {}) => ({ ...t.letter, note: '', ...changes, rev: t.letter.rev + 1, by: side, word, when: Math.floor(Date.now() / 1000), of: word === 'yes' ? t.code : '' });

/** "at the donuts, in the evening" */
export const where = (l) => (l.kind === 'line' ? '' : situated(l).join(', '));
export { author, other };
