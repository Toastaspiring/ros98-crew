// The post, as people see it: what others suggest, their answers, the desk where conversations are written, and the way to GitHub.
import { agreed, board, data, forms, inbox, link, mineHere, onBoard, outbox, people, recount, refresh, seats, side, sign, temps, waitingFor, who } from './crew.js';
import { clean, newLine } from './npc.js';
import { DAYS, ODDS, PLACE, SCENES, TALK, TALKS, TIMES } from './office.js';
import { face } from './people.js';
import { rude, written } from './polite.js';
import { newLetter, ready, reply, where } from './post.js';
import { box } from './postbox.js';
import { drafts, memo } from './shelf.js';
import { $, any, beside, button, copy, h, icon, many, pane, select, writing } from './ui.js';

let P = null;
const win = () => (P?.d.open ? P : (P = pane('Post', 'mail')));
const quote = (l) => { const x = l.lines.find(([, t]) => t); return x ? `"${x[1]}"` : ''; };
const sides = (t) => { const s = side(t), me = s === 1 ? 1 : 0; return { me, you: 1 - me, both: s === 2, ours: s >= 0 }; };
const them = (l, i) => { const w = i ? l.b : l.a; return who(w.id, w.name); };
const credit = (w) => (w.by && !w.mine ? `${w.name} (by ${w.by})` : w.name);

// ------------------------------------------------------------------ everything
export function openPost(note) {
  const w = win(), asks = inbox(), out = outbox(), wait = waitingFor().filter((t) => t.from.local !== 'mine'), deals = agreed().filter((t) => t.from.local !== 'mine'), making = box.drafts();
  const no = board.threads.filter((t) => t.state === 'no' && side(t) >= 0 && t.from.local !== 'mine' && t.letter.when > Date.now() / 1000 - 20 * 86400);
  const lines = board.threads.filter((t) => t.state === 'yes' && t.letter.kind === 'line' && side(t) === 0 && t.from.local !== 'mine');
  const row = (t, text, small, click = () => read(t)) => { const l = t.letter ?? t, i = t.letter ? sides(t).you : 1; return h('button', { type: 'button', class: 'row', onclick: click, 'data-ink': 2.6, 'data-round': 12 }, face(them(l, i)), h('span', {}, h('b', {}, text), h('small', {}, small))); };
  const list = (title, rows, fine) => rows.length > 0 && h('section', { class: 'pile' }, h('h3', {}, title), fine && h('p', { class: 'fine' }, fine), rows);
  const about = (l) => [where(l), quote(l)].filter(Boolean).join('. ');
  const says = (t) => { const a = credit(them(t.letter, t.letter.by)), you = t.names[1 - t.letter.by]; return t.letter.rev > 1 ? `${a} says: yes, but...` : t.letter.kind === 'line' ? `${a} wrote a line for ${you}` : `${a} suggests a conversation with ${you}`; };
  w.show('Post',
    note && h('p', { class: 'rule' }, note),
    board.late?.length > 0 && h('p', { class: 'rule' }, `While you were writing, ${board.late[0].letter.by ? board.late[0].letter.a.name : board.late[0].letter.b.name} changed the same letter. Please look at it again.`),
    list('For you', asks.map((t) => row(t, says(t), about(t.letter)))),
    out.length > 0 && h('section', { class: 'pile' }, h('h3', {}, 'Outbox'), h('p', {}, `${many(out.length, 'letter is', 'letters are')} signed, but nobody can see ${out.length > 1 ? 'them' : 'it'} yet.`), h('div', { class: 'does' }, button('Send', () => send(), { class: 'big' }))),
    list('Not finished', making.map((l) => row(l, l.kind === 'line' ? `A line for ${them(l, 1).name}` : `A conversation with ${them(l, l.side ? 0 : 1).name}`, about(l) || 'still empty', () => write(l, l.side ?? 0)))),
    list('They are thinking about it', wait.map((t) => row(t, `${t.names[t.turn]} has not answered yet`, about(t.letter)))),
    list('Deals', deals.map((t) => row(t, `${t.names[0]} and ${t.names[1]}`, about(t.letter))), 'Both said yes. Now each of you records their half.'),
    list('Lines you gave away', lines.map((t) => row(t, `For ${t.names[1]}`, quote(t.letter)))),
    list('No, thanks', no.map((t) => row(t, `${t.names[t.letter.by]} said no`, about(t.letter)))),
    !asks.length && !out.length && !wait.length && !deals.length && !making.length && beside('me-shrug', 'Tooooste shrugs', h('p', {}, 'No post. Not even an advert.'), h('p', {}, 'You could write to somebody. Suggest a conversation, or give somebody a line you would love to hear.')),
    h('div', { class: 'does' }, button('Write to somebody', () => choose())),
    h('p', { class: 'fine' }, 'The post goes through GitHub, where everybody can read it. No secrets, please. (Olga reads all of it. She likes the commas.)'));
}

// ------------------------------------------------------------------ one letter
const bubbles = (l, me) => h('div', { class: 'talk' }, l.lines.filter(([, t]) => t).map(([s, t]) => h('div', { class: s === me ? 'me' : 'them' }, face(them(l, s)), h('p', { 'data-ink': 2.6, 'data-round': 14 }, t))));

export function read(t) {
  const l = t.letter, { me, you, both, ours } = sides(t), w = win(), a = them(l, l.by), my = t.names[me], other = t.names[you], at = where(l), temp = temps.has(l.b.id);
  const home = me ? l.b.id : l.a.id, deal = t.state === 'yes', asks = t.state === 'ask' && (both || t.turn === me) && ours;
  const say = !ours ? `This is for ${t.names[t.turn ?? 1]}, and ${t.names[t.turn ?? 1]} does not live in this browser. Open it where you made ${t.names[t.turn ?? 1]}, or bring your staff pass here (it is in the Start menu).`
    : asks ? (l.kind === 'line' ? `${credit(a)} has an idea what ${my} could say.` : l.rev > 1 ? `${credit(a)} would rather have it like this.` : `${credit(a)} would like to have this conversation with ${my}.`)
    : deal ? (l.kind === 'line' ? `${t.names[1]} says that now.` : temp ? `${t.names[1]} said yes. ${t.names[1]} says yes to everything.` : 'Both said yes. It is a deal.')
    : t.state === 'no' ? `${t.names[l.by]} said no, thanks. No hard feelings.` : `${other} has not answered yet.`;
  const answer = (word) => async () => {
    if (word === 'yes' && l.kind === 'line' && !adopt(l, a)) return;
    await sign(reply(t, both ? 1 - l.by : me, word));
    await recount();
    send(word === 'yes' ? any(['Deal!', 'It is a deal. Olga has filed it.', 'Deal! You two are going to be terrible together.']) : 'You said no. Politely. I saw it.');
  };
  const change = () => write({ ...reply(t, both ? 1 - l.by : me, 'ask'), lines: l.lines.map((x) => [...x]), note: '' }, both ? 1 - l.by : me);
  w.show(l.kind === 'line' ? `A line for ${t.names[1]}` : `${t.names[0]} and ${t.names[1]}`,
    h('p', { class: 'lead' }, say), l.note && h('p', { class: 'quote' }, `"${l.note}"`),
    h('p', { class: 'when' }, icon('clock', 26), l.kind === 'line' ? `When: ${data.scenes[l.scene].title.toLowerCase()}` : `${at ? at[0].toUpperCase() + at.slice(1) : 'Anywhere, any time'}. ${ODDS[l.odds][0].toUpperCase() + ODDS[l.odds].slice(1)}.`),
    bubbles(l, me),
    h('div', { class: 'does' },
      asks && [button('Deal!', answer('yes'), { class: 'big' }), button('Yes, but...', change), button('No, thanks', answer('no'))],
      ours && deal && l.kind === 'talk' && [h('a', { class: 'button big', href: `#talk-${home}-${t.id}`, 'data-ink': 3.4, 'data-round': 12, 'data-boil': true, onclick: () => P.d.close() }, 'Record my half'), button('Change it', change), button('End it', answer('no'))],
      ours && !asks && t.state === 'ask' && [button('Change it', change), button('Take it back', answer('no'))],
      ours && t.state === 'no' && l.kind === 'talk' && button('Try again', change),
      ours && button('All the post', () => openPost(), { class: 'quiet' })));
}
/** Somebody else's line becomes one of ours. */
function adopt(l, from) {
  const n = clean(drafts.get(l.b.id)), list = n.says[l.scene].filter((x) => x.text), room = SCENES[l.scene][1] - list.length, new_ = l.lines.map(([, t]) => t).filter((t) => t && !list.some((x) => x.text === t));
  if (new_.length > room) { win().show('No room', beside('me-shrug', 'Tooooste shrugs', h('p', {}, `${n.name} has too much to say already: "${data.scenes[l.scene].title}" is full. Throw a line out, then say yes.`), h('div', { class: 'does' }, h('a', { class: 'button', href: `#me-${n.id}-words`, 'data-ink': 3, 'data-round': 12, onclick: () => P.d.close() }, 'Go there')))); return false; }
  n.says[l.scene] = [...list, ...new_.map((t) => newLine(t, { from: from.name }))];
  drafts.save(n);
  dispatchEvent(new Event('person'));
  return true;
}

// ------------------------------------------------------------------ to whom
/** Faces to choose from. mark: what is written on somebody */
export function faces(ids, onpick, mark = () => null) {
  return h('div', { class: 'faces' }, ids.map((id) => { const w = who(id), m = mark(id); return h('button', { type: 'button', onclick: (e) => onpick(id, e.currentTarget), 'aria-label': w.name, 'data-ink': 2.4, 'data-round': 11, ...(m ? { 'data-mark': m } : {}) }, face(w), h('small', {}, w.name)); }));
}
export const others = (but) => [...people().map((p) => p.npc.id), ...seats().filter((d) => d.temp).map((d) => data.cast.find((c) => c.name === d.temp).id)].filter((id) => id !== but);

export function choose({ from = '', kind = '' } = {}) {
  win().show(kind === 'line' ? 'A line for somebody' : 'Write to somebody', h('p', { class: 'lead' }, 'To whom?'), faces(others(from), (id) => start(id, { from, kind })), h('div', { class: 'does' }, button('All the post', () => openPost(), { class: 'quiet' })));
}
/** A new letter to somebody. */
export function start(to, { from = '', kind = '' } = {}) {
  const w = who(to), us = mineHere().filter((n) => n.id !== to), me = us.find((n) => n.id === from) ?? us[0];
  if (!kind && me) {
    let a = me.id;
    return win().show(`To ${w.name}`, h('div', { class: 'with small-pic' }, face(w, { class: 'huge' }), h('div', {}, h('p', { class: 'lead' }, w.temp ? `${w.name} is a placeholder and says yes to everything.` : `${credit(w)} can say yes, no, or "yes, but...".`), us.length > 1 && h('label', { class: 'field' }, 'Who writes?', select(us.map((n) => [n.id, n.name]), a, (v) => { a = v; })))),
      h('div', { class: 'does' }, button('Suggest a conversation', () => start(to, { from: a, kind: 'talk' }), { class: 'big' }), button(`Give ${w.name} a line`, () => start(to, { from: a, kind: 'line' }))));
  }
  const a = kind === 'talk' && me ? { id: me.id, name: me.name } : me ? { id: me.id, name: me.name } : { id: '', name: memo.get('name', '') };
  if (kind === 'talk' && !me) return win().show('Alone', beside('me-shrug', 'Tooooste shrugs', h('p', {}, 'A conversation needs two. Make yourself first, then come back.')));
  write(newLetter(a, { id: to, name: w.name }, me && kind !== 'line' ? {} : { kind: 'line', scene: 'chat', lines: [[1, '']] }), 0);
}

// ------------------------------------------------------------------ writing
export const whenBits = (m, changed, redraw) => [
  select([['any', 'anywhere'], ...Object.entries(PLACE)], m.at, (v) => { m.at = v; changed(); }, { 'aria-label': 'Where' }), ' ',
  select(Object.entries(TIMES), m.time, (v) => { m.time = v; changed(); }, { 'aria-label': 'What time' }), ' ',
  select(Object.entries(DAYS), m.day, (v) => { m.day = v; if (v === 'date' && !m.date) m.date = new Date().toISOString().slice(5, 10); changed(); redraw(); }, { 'aria-label': 'What day' }),
  m.day === 'date' && ' ', m.day === 'date' && h('input', { type: 'date', value: `2028-${m.date || '01-01'}`, min: '2028-01-01', max: '2028-12-31', 'aria-label': 'The date (the year does not matter)', onchange: (e) => { if (e.target.value) { m.date = e.target.value.slice(5); changed(); } } }),
];

/** me: which side of it is ours */
export function write(l, me) {
  const w = win(), to = them(l, 1 - me), line = l.kind === 'line', guest = line && !l.a.id, old = l.rev > 1, box_ = h('div', { class: 'talk edit' }), bad = h('p', { class: 'fine red', role: 'status' });
  const keep = () => { if (l.lines.some(([, t]) => t)) box.keep({ ...l, side: me }); };
  const idea = () => TALKS.find((x) => JSON.stringify(x.lines.map(([s, t]) => [s ? 1 - me : me, t])) === JSON.stringify(l.lines));
  const fresh = () => !line && (l.lines.every(([, t]) => !t) || !!idea());
  const more = button('One more line', () => { l.lines.push([line ? 1 : 1 - (l.lines.at(-1)?.[0] ?? 1), '']); draw(); box_.querySelector('div:last-of-type textarea')?.focus(); });
  const dice = button('Give me an idea', () => { const now = idea(), x = any(TALKS.filter((t) => t !== now)); Object.assign(l, { at: x.at ?? 'any', time: x.time ?? 'any', lines: x.lines.map(([s, t]) => [s ? 1 - me : me, t]) }); keep(); view(); });
  const draw = () => {
    box_.replaceChildren(...l.lines.map((x, i) => {
      const s = them(l, x[0]);
      return h('div', { class: x[0] === me && !line ? 'me' : 'them' },
        line ? face(s) : h('button', { type: 'button', class: 'swap', title: 'Let the other one say it', 'aria-label': `${s.name} says this. Click to change who does.`, onclick: () => { x[0] = 1 - x[0]; keep(); draw(); } }, face(s)),
        writing(x[1], (v) => { x[1] = v; keep(); dice.hidden = !fresh(); bad.textContent = ''; }, { placeholder: i ? '...' : `What does ${s.name} say?`, 'aria-label': `${s.name}, line ${i + 1}` }),
        l.lines.length > 1 && h('button', { type: 'button', class: 'bin', title: 'Remove', 'aria-label': 'Remove this line', onclick: () => { l.lines.splice(i, 1); keep(); draw(); } }, icon('bin', 26)));
    }));
    more.hidden = l.lines.length >= (line ? 3 : TALK);
    dice.hidden = !fresh();
  };
  const go = async () => {
    if (guest && !l.a.name) { bad.textContent = 'Who are you? A nickname is fine.'; return $('.guest', w.d)?.focus(); }
    if (rude(written(l))) { bad.textContent = 'Roblox would turn something in here into #####. Try other words, please.'; return; }
    if (!ready(l)) { bad.textContent = line ? 'There is nothing in it yet.' : `Both of you have to say something. Otherwise it is a speech.`; return; }
    await sign({ ...l, rev: l.rev || 1, by: me, word: 'ask' });
    await recount();
    send(any(['Signed!', 'Signed. That looks good.', 'Signed, and licked the envelope.']));
  };
  const view = () => {
    draw();
    w.show(line ? `A line for ${to.name}` : old ? 'Yes, but...' : `With ${to.name}`,
      h('p', { class: 'lead' }, line ? `What should ${to.name} say?` : old ? `Change what you like. Then ${to.name} has to say yes again.` : 'Write what both of you say. Click a face to let the other one say it.'),
      guest && h('label', { class: 'field' }, 'Your name', h('input', { class: 'guest', maxlength: 24, value: l.a.name, placeholder: 'A nickname is fine', oninput: (e) => { l.a.name = e.target.value.trim(); memo.set('name', l.a.name); keep(); } })),
      line ? h('p', { class: 'gapped' }, 'When: ', select(Object.keys(SCENES).map((k) => [k, data.scenes[k].title.toLowerCase()]), l.scene, (v) => { l.scene = v; keep(); view(); }, { 'aria-label': 'When' }), h('small', {}, ` ${data.scenes[l.scene].cue}`))
        : h('p', { class: 'gapped' }, 'It happens ', whenBits(l, keep, view), ', ', select(Object.entries(ODDS), l.odds, (v) => { l.odds = v; keep(); }, { 'aria-label': 'How often' }), '.'),
      box_, h('div', { class: 'does' }, more, !line && dice),
      !to.temp && h('label', { class: 'field' }, `A word to ${to.by || to.name}, if you like`, h('input', { maxlength: 140, value: l.note, placeholder: old ? 'I made it funnier' : 'I had an idea in the shower', oninput: (e) => { l.note = e.target.value; keep(); } })),
      bad, h('div', { class: 'does' }, button(old ? 'Send it back' : 'Sign and send', go, { class: 'big' }), button('Later', () => { keep(); openPost(l.lines.some(([, t]) => t) ? 'Kept. It is under "Not finished".' : null); }), (l.rev > 1 || box.all()[l.id]) && button('Forget it', async () => { box.forget(l.id); openPost(); }, { class: 'quiet' })));
  };
  view();
}

// ------------------------------------------------------------------ to GitHub
export async function send(note = '') {
  const w = win(), list = await forms(), more = inbox(), homeless = [...new Set(outbox().filter((t) => { const s = sides(t), id = s.me ? t.letter.b.id : t.letter.a.id; return id && !onBoard(id); }).map((t) => t.names[sides(t).me]))];
  if (!list.length) return openPost(note);
  const out = outbox(), after = h('p', { role: 'status' });
  const went = (f) => (e) => {
    if (f.paste) copy(f.paste);
    box.went(f.ids);
    e.currentTarget.classList.add('gone');
    after.textContent = f.paste ? 'It was too long for a link, so I copied the last part: click into the last field on GitHub, paste, and press the green button.' : 'GitHub opened, with everything filled in. Press the green button there, and it is done. Then come back.';
    setTimeout(refresh, 45000);
  };
  const to = [...new Set(out.filter((t) => !temps.has(t.letter.b.id) || t.letter.by).map((t) => { const x = them(t.letter, 1 - t.letter.by); return x.by || x.name; }))];
  w.show('Send', h('p', { class: 'lead' }, note, note && ' ', list.length === 1 ? `Now ${list[0].what} has to get out of this browser.` : 'Now all of this has to get out of this browser.'),
    homeless.length > 0 && h('p', { class: 'rule' }, `Nobody knows ${homeless.join(' and ')} yet. Sign the contract first (last step), then the letters count.`),
    h('div', { class: 'does stack' }, list.map((f) => h('a', { class: 'button big', href: f.url, target: '_blank', rel: 'noopener', onclick: went(f), 'data-ink': 3.4, 'data-round': 12, 'data-boil': true }, list.length === 1 ? 'Take it to GitHub' : `Take ${f.what} to GitHub`))), after,
    out.length > 0 && h('div', { class: 'way' }, h('h3', {}, 'No GitHub account?'), h('p', {}, `Then copy ${out.length > 1 ? 'the links' : 'a link'} and paste ${out.length > 1 ? 'them' : 'it'} into your chat with ${to.length ? to.join(' and ') : 'Tooooste'}. The letter is inside the link.`),
      h('div', { class: 'does' }, button(out.length > 1 ? 'Copy the links' : 'Copy the link', async (e) => { const b = e.currentTarget, ok = await copy(out.map((t) => `${t.names[t.letter.by]} to ${t.names[1 - t.letter.by]}: ${link(t.code)}`).join('\n\n')); b.firstChild.data = ok ? 'Copied!' : 'Your browser does not let me'; }))),
    h('div', { class: 'does' }, more.length > 0 && button(`Read the next letter (${more.length})`, () => read(more[0])), button('All the post', () => openPost(), { class: 'quiet' })));
}

/** A letter that came as a link. */
export async function arrive(code) {
  const o = await box.take(code);
  if (!o) return win().show('Oh no', beside('me-shrug', 'Tooooste shrugs', h('p', {}, 'This letter got wet in the rain, I cannot read it. Ask for the link again. The whole link, please.')));
  await recount();
  const t = board.threads.find((x) => x.id === o.letter.id);
  if (t) read(t); else openPost('This letter does not count: whoever sent it is not who they say they are. How exciting!');
}
