// Two steps of the wizard: special moments, and the colleagues.
import { agreed, board, inbox, side, who } from './crew.js';
import { choose, faces, openPost, others, read, whenBits } from './mail.js';
import { newLine, newMoment } from './npc.js';
import { EVENTS, IDEAS, MOMENTS, MOVES, ODDS, WHO } from './office.js';
import { face } from './people.js';
import { where } from './post.js';
import { box } from './postbox.js';
import { findUser, pictures } from './roblox.js';
import { any, button, h, head, icon, many, select, writing } from './ui.js';
import { ink } from './ink.js';

// ------------------------------------------------------------------ moments
/** npc: whose; save: keeps it */
export function moments(npc, save) {
  const list = h('div', { class: 'moments' }), sum = h('p', { role: 'status' });
  const used = () => new Set(npc.moments.map((m) => m.lines[0]?.text));
  const draw = (last) => {
    list.replaceChildren(...npc.moments.map((m, i) => card(m, i)));
    sum.textContent = npc.moments.length ? `${many(npc.moments.length, 'moment')}. ${npc.moments.length >= MOMENTS ? 'That is enough for a whole film.' : ''}` : '';
    more.disabled = idea.disabled = npc.moments.length >= MOMENTS;
    ink(list);
    if (last) list.lastElementChild?.scrollIntoView({ block: 'center' });
  };
  const add = (m) => { npc.moments.push(newMoment(m)); save(); draw(true); };
  const more = button('A new moment', () => add());
  const idea = button('Give me an idea', () => { const u = used(), left = IDEAS.filter((x) => !u.has(x.lines[0])); add(structuredClone(any(left.length ? left : IDEAS))); });

  function card(m, i) {
    const redraw = () => { const c = card(m, i); el.replaceWith(c); ink(c); }, set = (k, again) => (v) => { m[k] = v; save(); if (again) redraw(); };
    const lines = h('div', { class: 'lines' }, h('ol', {}, m.lines.map((l, n) => h('li', {}, writing(l.text, (v) => { l.text = v; delete l.say; save(); }, { placeholder: n ? '...' : 'What do you say? (Or say nothing, and only move.)', 'aria-label': `Line ${n + 1}` }), m.lines.length > 1 ? h('button', { type: 'button', class: 'bin', title: 'Remove', 'aria-label': 'Remove this line', onclick: () => { m.lines.splice(n, 1); save(); redraw(); } }, icon('bin', 26)) : null))));
    const whom = m.who === 'friend' ? player(m, save) : m.who === 'crew' ? select([['', 'choose...'], ...others(npc.id).map((id) => [id, who(id).name]), ...(m.mate && !others(npc.id).includes(m.mate) ? [[m.mate, who(m.mate, m.name).name]] : [])], m.mate, (v) => { m.mate = v; m.name = v ? who(v).name : ''; save(); }, { 'aria-label': 'Which colleague' }) : null;
    const el = h('section', { class: 'moment', 'data-ink': 2.8, 'data-round': 14 },
      h('button', { type: 'button', class: 'bin', title: 'Forget this moment', 'aria-label': 'Forget this moment', onclick: () => { npc.moments.splice(i, 1); save(); draw(); } }, icon('bin', 28)),
      h('p', { class: 'gapped' }, 'When ', select(Object.entries(WHO), m.who, (v) => { Object.assign(m, { who: v, on: Object.keys(EVENTS[v])[0], name: '', user: 0, mate: '' }); save(); redraw(); }, { 'aria-label': 'Who' }), ' ', whom, whom && ' ',
        m.who !== 'me' && [select(Object.entries(EVENTS[m.who]), m.on, set('on'), { 'aria-label': 'What happens' }), ' '], whenBits(m, save, redraw),
        ', my body ', select([['', 'does nothing special'], ...Object.entries(MOVES)], m.move, set('move'), { 'aria-label': 'What my body does' }), ' and I say:'),
      lines,
      h('p', { class: 'gapped small' }, m.lines.length < 3 && button('Or something else', () => { m.lines.push(newLine()); redraw(); el.isConnected || list.children[i]?.querySelector('li:last-child textarea')?.focus(); }, { class: 'quiet', title: 'Another line, for a change' }), ' This happens ', select(Object.entries(ODDS), m.odds, set('odds'), { 'aria-label': 'How often' }), '.'));
    return el;
  }
  draw();
  return [head('Special moments', 'When something certain happens, you do something certain. A player on the roof at night. The cat on your keyboard. Your best friend walking in, and only your best friend. The more exact, the better the surprise.'),
    h('div', { class: 'does top' }, more, idea, sum), list,
    h('p', { class: 'fine' }, 'You do not need any of this. But people talk about the ones who have it.')];
}

/** Finds a certain player on Roblox. */
function player(m, save) {
  const input = h('input', { value: m.name, placeholder: 'Roblox name', maxlength: 60, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'The Roblox name of this player' }), pic = h('span', { class: 'face tiny', hidden: true }), note = h('small', { role: 'status' });
  const show = async () => { if (!m.user) { pic.hidden = true; return; } const src = (await pictures('user', [m.user]).catch(() => new Map())).get(m.user); if (src) { pic.replaceChildren(h('img', { src, alt: '' })); pic.hidden = false; } };
  const look = async () => {
    const text = input.value.trim();
    if (!text || (m.user && text === m.name)) return;
    note.textContent = '...';
    try {
      const u = await findUser(text);
      if (u) { m.name = u.name; m.user = u.id; input.value = u.name; note.textContent = ''; } else { m.user = 0; m.name = text.slice(0, 20); note.textContent = 'Nobody has that name.'; }
    } catch { note.textContent = 'Roblox does not answer. Try again.'; }
    save();
    show();
  };
  input.addEventListener('change', look);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') look(); });
  show();
  return h('span', { class: 'player' }, input, pic, note);
}

// ------------------------------------------------------------------ colleagues
export function mates(npc, save) {
  const ids = [...new Set([...others(npc.id), ...npc.near, ...npc.far])], marks = { near: 'likes', far: 'avoids' };
  const grid = h('div');
  const drawFaces = () => {
    grid.replaceChildren(faces(ids, (id) => {
      const now = npc.near.includes(id) ? 'near' : npc.far.includes(id) ? 'far' : '', next = now === '' ? 'near' : now === 'near' ? 'far' : '';
      npc.near = npc.near.filter((x) => x !== id); npc.far = npc.far.filter((x) => x !== id);
      if (next) npc[next] = [...npc[next].slice(-2), id];
      save(); drawFaces();
    }, (id) => (npc.near.includes(id) ? marks.near : npc.far.includes(id) ? marks.far : null)));
    ink(grid);
  };
  drawFaces();
  const asks = inbox().filter((t) => [t.letter.a.id, t.letter.b.id].includes(npc.id)), deals = agreed(npc.id), wait = board.threads.filter((t) => t.state === 'ask' && side(t) >= 0 && !asks.includes(t) && [t.letter.a.id, t.letter.b.id].includes(npc.id)), making = box.drafts().filter((l) => [l.a.id, l.b.id].includes(npc.id));
  const row = (t, text) => { const l = t.letter, you = l.a.id === npc.id ? 1 : 0, w = who(you ? l.b.id : l.a.id, (you ? l.b : l.a).name), first = l.lines.find(([, x]) => x); return h('button', { type: 'button', class: 'row', onclick: () => read(t), 'data-ink': 2.6, 'data-round': 12 }, face(w), h('span', {}, h('b', {}, text(w)), h('small', {}, [where(l), first && `"${first[1]}"`].filter(Boolean).join('. ')))); };
  return [head('And the others?', 'You all share one kitchen.'),
    asks.length > 0 && h('div', { class: 'way post-way' }, h('h3', {}, 'You have post'), asks.map((t) => row(t, (w) => (t.letter.rev > 1 ? `${w.name} says: yes, but...` : t.letter.kind === 'line' ? `${w.name} wrote a line for you` : `${w.name} suggests a conversation`)))),
    h('h3', {}, 'Conversations'), h('p', { class: 'fine' }, 'Write a little back and forth: where, when, and who says what. Real people can say yes, no, or "yes, but...". The placeholders say yes to everything.'),
    deals.map((t) => row(t, (w) => `With ${w.name}`)), wait.map((t) => row(t, (w) => `${w.name} has not answered yet`)),
    making.length > 0 && h('button', { type: 'button', class: 'row', onclick: () => openPost(), 'data-ink': 2.6, 'data-round': 12 }, icon('letter', 44), h('span', {}, h('b', {}, `${many(making.length, 'letter')} not finished`), h('small', {}, 'in the post'))),
    h('div', { class: 'does' }, button('Start a conversation', () => choose({ from: npc.id, kind: 'talk' }), { class: 'big' }), button('Give somebody a line', () => choose({ from: npc.id, kind: 'line' }))),
    h('h3', {}, 'Who do you like?'), h('p', { class: 'fine' }, 'Click a face once if you like to be around them, twice if you take another way when they come. Up to three of each. Be nice. (Or do not.)'), grid];
}
