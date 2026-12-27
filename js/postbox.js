// The letters of this browser: drafts, what was signed here and is not on GitHub yet, and what came as a link.
import { open, pack } from './post.js';
import { memo } from './shelf.js';

// thread id -> { draft: a letter in the making, mine: a signed code, came: somebody else's code, went: when it was taken to GitHub }
const all = () => memo.get('post', {});
function change(id, more) {
  const p = all(), x = { ...p[id], ...more };
  for (const k in x) if (x[k] == null) delete x[k];
  if (Object.keys(x).some((k) => k !== 'went')) p[id] = x; else delete p[id];
  memo.set('post', p);
}

export const box = {
  all,
  drafts: () => Object.values(all()).map((x) => x.draft).filter(Boolean),
  keep: (letter) => change(letter.id, { draft: letter }),
  forget: (id) => change(id, { draft: null }),
  drop: (id) => change(id, { draft: null, mine: null, came: null, went: null }),
  went: (ids) => { for (const id of ids) change(id, { went: Date.now() }); },
  /** Signs a letter; it waits here until GitHub has it. */
  async sign(letter, pass) {
    const l = { ...letter, rev: letter.rev || 1, when: Math.floor(Date.now() / 1000) }, code = await pack(l, pass);
    change(l.id, { draft: null, mine: code, went: null });
    return code;
  },
  /** A letter that came as a link. Gives it back opened, or null. */
  async take(code) {
    const o = await open(code);
    if (o) change(o.letter.id, { came: o.code });
    return o;
  },
  /** Everything in here that is signed, opened, for the threads. */
  async letters() {
    const out = [];
    for (const x of Object.values(all())) for (const how of ['came', 'mine']) { const o = x[how] && (await open(x[how])); if (o) out.push({ ...o, local: how, went: x.went, order: how === 'mine' ? 2e9 : 1e9 }); }
    return out;
  },
  /** What has arrived (or is too late) does not have to wait here any longer. */
  tidy(threads, returned) {
    for (const t of threads) { const x = all()[t.id]; if (x && !t.from.local) change(t.id, { mine: null, came: null, went: null }); else if (x?.came && t.from.local === 'mine' && t.first?.issue) change(t.id, { came: null }); }
    const late = returned.filter((r) => r.local === 'mine');
    for (const r of late) change(r.letter.id, { mine: null, went: null });
    return late;
  },
};
