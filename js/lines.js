// Everything somebody has to say, in scenes: for the recording booth, and for the file.
import { agreed, data } from './crew.js';
import { sentence } from './npc.js';
import { MOVES, ORDER } from './office.js';
import { where } from './post.js';
import { guess, plain } from './script.js';
import { memo } from './shelf.js';

const up = (s) => s && s[0].toUpperCase() + s.slice(1);

/** [{ id, title, cue, lines: [{ key, text, say, how, before, first, mark(say) }] }] */
export function part(npc, save) {
  const out = [], own = (l) => ({ key: l.id, text: l.text.trim(), say: l.say && plain(l.say) === l.text.trim() ? l.say : guess(l.text), how: l.how ?? '', mark(say) { l.say = say; save?.(); } });
  for (const k of ORDER) out.push({ id: k, ...data.scenes[k], lines: npc.says[k].filter((l) => l.text).map(own) });
  npc.moments.forEach((m, i) => out.push({ id: `moment${i + 1}`, moment: m.id, title: 'Special moment', cue: `${sentence(m)}.${m.move ? ` Your body ${MOVES[m.move]}.` : ''}`, lines: m.lines.filter((l) => l.text).map(own) }));
  const marks = memo.get('marks', {});
  for (const t of agreed(npc.id)) {
    const l = t.letter, me = l.a.id === npc.id ? 0 : 1, said = l.lines.filter(([, x]) => x), at = where(l);
    out.push({ id: t.id, talk: t, me, title: `With ${t.names[1 - me]}`, cue: `${at ? up(at) : 'Somewhere in the office'}. You two talk.`, lines: said.map(([w, text], i) => {
      const key = `${t.id}-${i}`, say = marks[key] && plain(marks[key]) === text ? marks[key] : guess(text), b = said[i - 1];
      return { key, nr: i, me: w === me, text, say, how: '', before: b && b[0] !== me ? { say: b[1], from: t.names[1 - me] } : null, first: !i, mark(s) { memo.set('marks', { ...memo.get('marks', {}), [key]: s }); } };
    }).filter((x) => x.me) });
  }
  return out.filter((s) => s.lines.length);
}
export const all = (npc) => part(npc).flatMap((s) => s.lines.map((l) => ({ ...l, scene: s })));
/** What everybody in the office says. */
export const overtime = () => data.everybody.scenes.map((s) => ({ ...s, lines: s.lines.map((l, i) => ({ key: 'all-' + l.id, text: plain(l.say), say: l.say, how: l.how, before: s.talk && i ? s.lines[i - 1] : null, first: s.talk && !i })) }));
