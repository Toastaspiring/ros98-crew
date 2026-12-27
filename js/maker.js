// The Employee Setup Wizard: six steps from a Roblox name to a colleague.
import { form } from './board.js';
import { speak } from './booth.js';
import { portrait } from './faces.js';
import { ink } from './ink.js';
import { clean, describe, lines, missing, newLine, pack, roll, title } from './npc.js';
import { ACTS, APPS, GESTURES, GREETINGS, HOW_OFTEN, JOBS, ORDER, PLACES, ROBOTS, SCENES, SHIFTS, TRAITS, WALKS } from './office.js';
import { COLORS, npcBadge } from './people.js';
import { KINDS, avatar, bundle, findUser, item, outfit, outfits, pictures, search, wanted, wear, wearable } from './roblox.js';
import { plain } from './script.js';
import { AGREE, parcel, recorded } from './send.js';
import { drafts, memo } from './shelf.js';
import { $, any, beside, button, chips, dialog, h, icon, many, minutes, pips } from './ui.js';

export const STEPS = [['looks', 'Looks'], ['self', 'Personality'], ['day', 'Routine'], ['words', 'Words'], ['voice', 'Voice'], ['sign', 'Contract']];
const SKINS = ['#ffe0c4', '#f8ceb0', '#eab892', '#cc8e69', '#a06842', '#7c5438', '#5a3b28', '#a3a2a5', '#8fd0f5', '#9be07c', '#d3a5f5', '#ff9b9b'];
let M = null; // what is open: { npc, step, data, root }

export const closeMaker = () => { M = null; };

/** data: the placeholders (cast), what everybody says (everybody), the scenes; taken: names that are not free */
export function openMaker(root, npc, step, data) {
  M = { npc, step: STEPS.some(([k]) => k === step) ? step : 'looks', data, root };
  const at = STEPS.findIndex(([k]) => k === M.step), link = (i) => `#me-${npc.id}-${STEPS[i][0]}`;
  const pane = h('div', { class: 'step', id: 'step' }), side = h('aside', { class: 'side-card' });
  M.side = side;
  root.replaceChildren(h('section', { class: 'win maker', 'data-ink': 4.2, 'aria-label': 'Employee Setup Wizard' },
    h('div', { class: 'title', 'data-ink': 3.4, 'data-under': true }, icon('computer'), h('h1', {}, 'Employee Setup'), h('span', { class: 'extra' }, 'This wizard installs you in the office'), h('span', { class: 'knobs' }, h('a', { href: '#office', 'aria-label': 'Back to the office', title: 'Everything is saved' }, '×'))),
    h('nav', { class: 'tabs', 'aria-label': 'Steps' }, STEPS.map(([k, name], i) => h('a', { href: link(i), 'aria-current': k === M.step ? 'step' : null, 'data-ink': 2.8, 'data-round': 10 }, h('span', {}, `${i + 1}`), name))),
    h('div', { class: 'bench' }, side, pane),
    h('div', { class: 'foot' }, at ? h('a', { class: 'button', href: link(at - 1), 'data-ink': 3, 'data-round': 12, 'data-boil': true }, '< Back') : h('span', { class: 'fine' }, 'Everything is saved in this browser while you go.'), at < 5 && h('a', { class: 'button next', href: link(at + 1), 'data-ink': 3, 'data-round': 12, 'data-boil': true }, 'Next >'))));
  drawSide();
  pane.append(...[{ looks, self, day, words, voice, sign }[M.step]()].flat(4).filter(Boolean));
  ink(root);
  $('.tabs [aria-current]', root)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
}

function save() { drafts.save(M.npc); drawSide(); }
let last = '';
function drawSide() {
  const { npc, side } = M, now = JSON.stringify([npc.look, npc.name, npc.job, npc.about, npc.tint, npc.likes, npc.traits, npc.walk, npc.shift]);
  if (side.firstChild && now === last) return;
  last = now;
  side.replaceChildren(h('ul', { class: 'cards one' }, npcBadge(npc)), h('p', { class: 'fine' }, npc.about ? describe(npc) : 'This is how your card will look on the board.'));
  ink(side);
}
const head = (text, ...more) => h('div', { class: 'head' }, h('h2', {}, text), ...more.map((m) => h('p', {}, m)));
const field = (label, input, note) => h('label', { class: 'field' }, label, input, note && h('small', {}, note));

// ------------------------------------------------------------------ 1. looks
function looks() {
  const { npc } = M, say = h('p', { class: 'fine', role: 'status' }), saved = h('div'), rack = h('div'), found = h('div');
  const who = h('input', { id: 'rbx', placeholder: 'Your Roblox name, or a link to your profile', value: npc.look.who, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: 120 });
  const put = (look, own) => { Object.assign(npc.look, { outfit: 0, own }, look); save(); drawRack(); };
  const get = button('Get my avatar', async () => {
    if (!who.value.trim()) return who.focus();
    get.disabled = true;
    say.textContent = 'Looking into the wardrobe...';
    try {
      const u = await findUser(who.value);
      if (!u) { say.textContent = 'Nobody on Roblox has that name. A typo, maybe? The link to your profile works, too.'; return; }
      const a = await avatar(u.id);
      if (!M || M.npc !== npc) return;
      if (!npc.name) { const n = title(u.shown || u.name, 16); if (!M.data.taken.includes(n.toLowerCase())) npc.name = n; }
      put({ user: u.id, who: u.name, ...a }, false);
      say.textContent = `There you are, ${u.shown}! ${many(a.items.length, 'thing')} from your wardrobe.`;
      drawSaved();
    } catch (e) { say.textContent = e.status === 404 ? 'I cannot find that one.' : 'Roblox does not answer right now. Wait a moment and try again. (Mo is on it.)'; } finally { get.disabled = false; }
  }, { class: 'big' });
  who.addEventListener('keydown', (e) => { if (e.key === 'Enter') get.click(); });

  async function drawSaved() {
    if (!npc.look.user) return saved.replaceChildren();
    const list = await outfits(npc.look.user).catch(() => []);
    if (!list.length || M?.npc !== npc) return;
    const row = h('div', { class: 'tiles' }, tile('What I wear now', null, () => get.click()), list.map((o) => tile(o.name, 'outfit-' + o.id, async () => { say.textContent = `Changing into "${o.name}"...`; try { put({ ...(await outfit(o.id)), outfit: o.id }, false); say.textContent = 'Looks good!'; } catch { say.textContent = 'That one is stuck on the hanger. Try again.'; } })));
    saved.replaceChildren(h('h3', {}, 'Or something else you saved on Roblox'), row);
    ink(saved);
    const p = await pictures('outfit', list.map((o) => o.id)).catch(() => new Map());
    for (const [id, src] of p) { const i = $(`[data-pic="outfit-${id}"]`, row); if (i) i.src = src; }
  }
  async function drawRack() {
    const { items } = npc.look;
    const skin = h('div', { class: 'swatches', role: 'group', 'aria-label': 'Skin' }, SKINS.map((c) => h('button', { type: 'button', style: `background:${c}`, 'aria-label': `Skin ${c}`, 'aria-pressed': npc.look.skin === c && !npc.look.colors, onclick: () => put({ skin: c, colors: null }, true) })));
    const row = h('div', { class: 'tiles' }, items.map((i) => { const t = tile(i.name || KINDS[i.type]?.[0] || 'Thing', 'item-' + i.id, () => put({ items: items.filter((x) => x !== i) }, true), KINDS[i.type]?.[0]); t.title = 'Take it off'; t.append(h('i', { class: 'off-it', 'aria-hidden': 'true' }, '×')); return t; }));
    rack.replaceChildren(h('h3', {}, items.length ? 'On the rack' : 'The rack is empty'), items.length ? h('p', { class: 'fine' }, 'Click something to take it off.') : h('p', { class: 'fine' }, 'Bold. But the office has a dress code: something.'), row, h('h3', {}, 'Skin'), skin);
    ink(rack);
    const p = await pictures('item', items.map((i) => i.id)).catch(() => new Map());
    for (const [id, src] of p) { const i = $(`[data-pic="item-${id}"]`, row); if (i) i.src = src; }
  }
  const what = h('input', { id: 'thing', placeholder: 'red hair, 13477818, or a link from the catalogue', autocomplete: 'off', maxlength: 160 });
  const note = h('p', { class: 'fine', role: 'status' });
  const add = button('Look it up', async () => {
    if (!what.value.trim()) return what.focus();
    add.disabled = true;
    note.textContent = 'Rummaging through the catalogue...';
    found.replaceChildren();
    const on = (list) => { let { items } = npc.look; for (const i of list) items = wear(items, i); put({ items }, true); };
    try {
      const w = wanted(what.value);
      if (w.asset) {
        const i = await item(w.asset);
        if (!wearable(i.type)) note.textContent = `"${i.name}" is nothing to wear. I checked. Twice.`;
        else { on([i]); note.textContent = `"${i.name}" is on. It suits you.`; what.value = ''; }
      } else if (w.bundle) { const l = await bundle(w.bundle); if (l.length) { on(l); note.textContent = `The whole set is on: ${many(l.length, 'piece')}.`; what.value = ''; } else note.textContent = 'There is nothing to wear in that bundle.'; }
      else {
        const list = await search(w.text);
        note.textContent = list.length ? 'Click what you like.' : 'Nothing. Try another word, or the number of the item.';
        const row = h('div', { class: 'tiles' }, list.map((i) => tile(i.name, 'item-' + i.id, () => { on([i]); note.textContent = `"${i.name}" is on.`; }, KINDS[i.type][0])));
        found.replaceChildren(row);
        ink(found);
        const p = await pictures('item', list.map((i) => i.id)).catch(() => new Map());
        for (const [id, src] of p) { const i = $(`[data-pic="item-${id}"]`, row); if (i) i.src = src; }
      }
    } catch (e) { note.textContent = e.status === 404 || e.status === 400 ? 'There is no such item.' : 'The catalogue does not answer right now. Try again in a moment.'; } finally { add.disabled = false; }
  });
  what.addEventListener('keydown', (e) => { if (e.key === 'Enter') add.click(); });
  const paints = h('div', { class: 'swatches', role: 'group', 'aria-label': 'Colour of the card' }, COLORS.map((c, i) => h('button', { type: 'button', style: `background:${c}`, 'aria-label': `Colour ${i + 1}`, 'aria-pressed': npc.tint === i, onclick: (e) => { npc.tint = i; for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', b === e.currentTarget); save(); } })));
  drawRack();
  drawSaved();
  return [head('Who are you on Roblox?', 'Your avatar walks in exactly as it is: clothes, hair, everything. You can change it afterwards, or dress somebody from zero.'),
    h('div', { class: 'ask' }, who, get), say, saved, rack,
    h('h3', {}, 'Put something on'), h('p', { class: 'fine' }, 'Search for it, or type the number of an item. It does not have to be yours. In here, everything is free.'), h('div', { class: 'ask' }, what, add), note, found,
    h('h3', {}, 'Colour of your card'), paints];
}
const tile = (name, pic, onclick, kind) => h('button', { type: 'button', class: 'tile', onclick, 'data-ink': 2.4, 'data-round': 10, title: name }, h('span', { class: 'pic' }, pic ? h('img', { 'data-pic': pic, src: 'img/ui/wait.webp', alt: '' }) : icon('user', 56)), kind && h('small', {}, kind), h('b', {}, name));

// ------------------------------------------------------------------ 2. personality
function self() {
  const { npc, data } = M, again = () => openMaker(M.root, npc, 'self', data);
  const warn = h('small', { role: 'status' });
  const name = h('input', { id: 'name', maxlength: 16, value: npc.name, placeholder: 'What everybody calls you', autocomplete: 'off', oninput: () => { npc.name = title(name.value, 16); const t = data.taken.includes(npc.name.toLowerCase()); warn.textContent = t ? `There is a ${npc.name} already, and ${npc.name} is sensitive about it. Another name, please.` : ''; save(); } });
  const job = h('input', { id: 'job', maxlength: 34, value: npc.job, placeholder: any(JOBS), autocomplete: 'off', oninput: () => { npc.job = job.value.trim(); save(); } });
  const about = h('textarea', { id: 'about', maxlength: 160, rows: 2, placeholder: describe(npc), oninput: () => { npc.about = about.value.trim(); save(); } });
  about.value = npc.about;
  const entries = (o) => Object.entries(o).map(([k, v]) => (Array.isArray(v) ? [k, v[0], v[1]] : [k, v]));
  return [head('What are you like?', 'Nobody is watching. Be honest, or be somebody better.'),
    h('div', { class: 'does top' }, button('Roll the dice for me', () => { roll(npc); save(); again(); }),
      h('label', { class: 'field inline' }, 'or start as', h('select', { id: 'copy', onchange: (e) => { const c = data.cast.find((x) => x.name === e.target.value); if (c) { Object.assign(npc, structuredClone(c.settings)); save(); again(); } } }, h('option', { value: '' }, 'somebody who is here'), data.cast.map((c) => h('option', { value: c.name }, `${c.name}, ${c.job}`))))),
    h('div', { class: 'two' }, h('label', { class: 'field' }, 'Name', name, warn), h('label', { class: 'field' }, 'Job', h('span', { class: 'with-dice' }, job, h('button', { type: 'button', class: 'dice', title: 'Give me one', 'aria-label': 'Give me a job', onclick: () => { job.value = npc.job = any(JOBS); save(); } }, icon('dice', 34))))),
    field('About you, in a sentence (or leave it to me)', about),
    h('div', { class: 'scales' }, Object.entries(TRAITS).map(([k, [label, left, right, names]]) => pips(npc.traits[k], (v) => { npc.traits[k] = v; save(); about.placeholder = describe(npc); }, { label, left, right, names: names.map((n) => n || 'normal') }))),
    h('h3', {}, 'You walk like'), chips(entries(WALKS), [npc.walk], ([k]) => { npc.walk = k; save(); about.placeholder = describe(npc); }, { label: 'Walk' }),
    h('div', { class: 'scales' }, pips(npc.pace - 1, (v) => { npc.pace = v + 1; save(); }, { label: 'How fast', left: 'strolling', right: 'late' })),
    h('h3', {}, 'While you talk, your body'), h('p', { class: 'fine' }, 'Up to three.'), chips(entries(GESTURES), npc.moves, (l) => { npc.moves = l.length ? l : ['Shrug']; save(); }, { most: 3, label: 'Gestures' }),
    h('div', { class: 'two' }, h('div', {}, h('h3', {}, 'Hello is'), chips(entries(GREETINGS), [npc.hi], ([k]) => { npc.hi = k; save(); }, { label: 'Hello' })), h('div', {}, h('h3', {}, 'Goodbye is'), chips(entries(GREETINGS), [npc.bye], ([k]) => { npc.bye = k; save(); }, { label: 'Goodbye' })))];
}

// ------------------------------------------------------------------ 3. routine
function day() {
  const { npc, data } = M;
  const list = (id, value, none, set) => h('select', { id, onchange: (e) => { set(e.target.value); save(); } }, h('option', { value: '' }, none), PLACES.map(([group, acts]) => h('optgroup', { label: group }, Object.entries(acts).map(([k, n]) => h('option', { value: k, selected: k === value }, n)))));
  const act = (k, name) => {
    const b = h('button', { type: 'button', class: 'act', 'data-ink': 2.3, 'data-round': 9, onclick: () => turn(1), oncontextmenu: (e) => { e.preventDefault(); turn(-1); } }, h('span', {}, name), h('small', {}));
    const draw = () => { const n = npc.likes[k] ?? 2; b.dataset.n = n; $('small', b).textContent = HOW_OFTEN[n]; };
    const turn = (d) => { const n = ((npc.likes[k] ?? 2) + d + 5) % 5; if (n === 2) delete npc.likes[k]; else npc.likes[k] = n; draw(); save(); };
    draw();
    return b;
  };
  return [head('What does your day look like?', 'You do not have to fill in anything here. But then you will be very, very normal.'),
    h('h3', {}, 'When are you here?'), h('p', { class: 'fine' }, 'The office has day and night. In the evening most people clock out, and it gets quiet and cosy.'),
    chips(Object.entries(SHIFTS).map(([k, [n, t, w]]) => [k, n, `${w}. ${t}`]), [npc.shift], ([k]) => { npc.shift = k; save(); }, { label: 'Hours' }),
    h('div', { class: 'two' }, field('First thing when you arrive', list('first', npc.first, 'nothing special', (v) => { npc.first = v; })), field('Last thing before you go', list('last', npc.last, 'nothing special', (v) => { npc.last = v; }))),
    h('h3', {}, 'And in between?'), h('p', { class: 'fine' }, 'Click until it fits: sometimes, often, all the time, never, rarely.'),
    h('div', { class: 'does top' }, button('Roll the dice for my day', () => { const c = roll(structuredClone(npc)); Object.assign(npc, { likes: c.likes, first: c.first, last: c.last }); save(); openMaker(M.root, npc, 'day', data); })),
    h('div', { class: 'acts' }, PLACES.map(([group, acts]) => h('section', {}, h('h4', {}, group), Object.entries(acts).map(([k, n]) => act(k, n))))),
    h('h3', {}, 'What is on your screen?'), h('p', { class: 'fine' }, 'Up to four. Nobody will judge you. (Olga will.)'), chips(Object.entries(APPS), npc.desk, (l) => { npc.desk = l.length ? l : ['luau']; save(); }, { most: 4, label: 'Screen' })];
}

// ------------------------------------------------------------------ 4. words
const pool = (scene) => M.data.cast.flatMap((c) => c.scenes.filter((s) => s.id === scene).flatMap((s) => s.lines.map((l) => ({ ...l, from: c.name, text: plain(l.say) }))));
function steal(scene) {
  const have = new Set(M.npc.says[scene].map((l) => l.text)), left = pool(scene).filter((l) => !have.has(l.text) && !/\b(Kevin|Gerald|Rob|Mo|Ana)\b/.test(l.text));
  const l = any(left.length ? left : pool(scene));
  return newLine(l.text, { say: l.say, how: l.how, from: l.from });
}
function words() {
  const { npc, data } = M, sum = h('p', { role: 'status' });
  const count = () => { const n = lines(npc).length, gaps = missing(npc).filter(([s]) => s === 'words').length; sum.textContent = gaps ? `${many(n, 'line')} so far. ${gaps === 1 ? 'One part is' : gaps + ' parts are'} still empty.` : n < 18 ? `${n} lines. That is enough for a person. More make you interesting.` : `${n} lines! You are the most talkative person in the building.`; };
  const part = (k) => {
    const [least, most, tip] = SCENES[k], { title: name, cue } = data.scenes[k], box = h('div', { class: 'lines' });
    const more = button('One more', () => { npc.says[k].push(newLine()); draw(); box.querySelector('li:last-child textarea')?.focus(); });
    const take = button('Steal one', () => { const gap = npc.says[k].findIndex((l) => !l.text), l = steal(k); if (gap >= 0) npc.says[k][gap] = l; else npc.says[k].push(l); save(); draw(); }, { title: 'Take a line from somebody who is here' });
    const draw = () => {
      if (!npc.says[k].length) npc.says[k].push(newLine());
      box.replaceChildren(h('ol', {}, npc.says[k].map((l, i) => {
        const from = h('small', {}, l.from ? `stolen from ${l.from}` : '');
        const t = h('textarea', { rows: 1, maxlength: 120, 'aria-label': `${name}, line ${i + 1}`, placeholder: i ? '...' : tip, oninput: () => { l.text = t.value.replace(/\s+/g, ' ').trimStart(); if (l.say && plain(l.say) !== l.text.trim()) { delete l.say; delete l.how; delete l.from; from.textContent = ''; } save(); count(); } });
        t.value = l.text;
        return h('li', {}, t, from, npc.says[k].length > 1 || l.text ? h('button', { type: 'button', class: 'bin', 'aria-label': 'Remove this line', title: 'Remove', onclick: () => { npc.says[k].splice(i, 1); save(); draw(); } }, icon('bin', 26)) : null);
      })));
      more.hidden = npc.says[k].length >= most;
      take.hidden = npc.says[k].length >= most && npc.says[k].every((l) => l.text);
      count();
      ink(box);
    };
    draw();
    return h('section', { class: 'part' }, h('h3', {}, name, h('small', {}, least > 1 ? `at least ${least}` : '')), h('p', { class: 'fine' }, cue), box, h('div', { class: 'does' }, more, take));
  };
  return [head('What do you say?', 'Short and spoken, the way you really talk. These lines appear in speech bubbles, and in the next step you say them out loud.'),
    h('div', { class: 'does top' }, button('Fill the gaps for me', () => { for (const k of ORDER) { npc.says[k] = npc.says[k].filter((l) => l.text); while (npc.says[k].length < SCENES[k][0]) npc.says[k].push(steal(k)); } save(); openMaker(M.root, npc, 'words', data); }), sum),
    h('p', { class: 'fine rule' }, 'Roblox reads along: no swearing, no links, no phone numbers, no real names. Spell it out if you want it said, "ha ha" works better than "lol".'),
    ORDER.map(part)];
}

// ------------------------------------------------------------------ 5. voice
function voice() {
  const { npc, data } = M, n = lines(npc).length, state = h('p', {}, '...'), extra = h('p', { class: 'fine' }, ''), go = h('div', { class: 'does' });
  recorded(npc, data.everybody).then(({ own, all }) => {
    if (M?.npc !== npc) return;
    const a = own.filter((l) => l.take).length, b = all.filter((l) => l.take).length;
    state.textContent = !n ? 'You have not written anything yet. Go back one step, then come and say it.' : !a ? `${many(n, 'line')}, about ${minutes(own.reduce((s, l) => s + l.text.length / 13 + 1, 0))}. In your pyjamas, if you like.` : a < n ? `${a} of ${n} lines are recorded.` : `All ${n} lines are recorded. Listen to yourself! You are great!`;
    extra.textContent = b ? `${b} of ${all.length} done.` : `${all.length} short lines: hello, sorry, "is there coffee?". With them you never fall silent. About ${minutes(data.everybody.seconds)}.`;
    go.replaceChildren(n > 0 && h('a', { class: 'button big', href: `#talk-${npc.id}`, 'data-ink': 3.4, 'data-round': 12, 'data-boil': true }, a ? (a < n ? 'Go on recording' : 'Listen, or do it again') : 'Open the recorder'));
    ink(go);
  });
  const pick = h('select', { id: 'robot', onchange: () => { npc.robot[0] = pick.value; save(); } }, Object.entries(ROBOTS).map(([k, t]) => h('option', { value: k, selected: k === npc.robot[0] }, t)));
  const say = () => speak(any(lines(npc))?.text ?? 'Hello. I am the replacement.', [1 + npc.robot[1] / 8, npc.robot[2]]);
  return [head('Now say it!', 'This is the best part. You get every line on paper, with the words to lean on and a melody. Record it as often as you like.'),
    beside('me-listen', 'Tooooste at the microphone', state, go),
    h('div', { class: 'way' }, h('h3', {}, 'Overtime'), h('p', {}, 'There are lines that everybody in the office says.'), extra, h('div', { class: 'does' }, h('a', { class: 'button', href: `#talk-${npc.id}-overtime`, 'data-ink': 3, 'data-round': 12, 'data-boil': true }, 'Do some overtime'))),
    h('div', { class: 'way' }, h('h3', {}, 'No voice today?'), h('p', {}, 'Then a robot speaks for you. He is very proud of it. He also does everything you have not recorded.'),
      h('div', { class: 'two' }, field('Which robot', pick), h('div', { class: 'scales' }, pips(Math.round((npc.robot[1] + 6) / 3), (v) => { npc.robot[1] = v * 3 - 6; save(); }, { label: 'Pitch', left: 'low', right: 'high' }), pips(Math.round((npc.robot[2] - 0.8) / 0.1), (v) => { npc.robot[2] = Math.round((0.8 + v * 0.1) * 100) / 100; save(); }, { label: 'Speed', left: 'slow', right: 'fast' }))),
      h('div', { class: 'does' }, button('Something like this', say), h('small', { class: 'fine' }, '(The one in the game is a bit better.)')))];
}

// ------------------------------------------------------------------ 6. contract
function sign() {
  const { npc, data } = M, gaps = missing(npc), out = h('div'), list = h('div');
  const by = h('input', { id: 'by', maxlength: 24, value: npc.by || memo.get('name', ''), placeholder: 'Your nickname is fine', autocomplete: 'nickname', oninput: () => { npc.by = title(by.value); memo.set('name', npc.by); save(); } });
  if (!npc.by && by.value) { npc.by = title(by.value); drafts.save(npc); }
  const yes = h('input', { type: 'checkbox', id: 'yes', checked: memo.get('agreed.' + npc.id, false), onchange: () => memo.set('agreed.' + npc.id, yes.checked) });
  const sure = (then) => async (e) => {
    const b = e.currentTarget;
    if (missing(npc).length) return $('.gaps', M.root)?.scrollIntoView({ block: 'center' });
    if (!npc.by) return by.focus();
    if (!yes.checked) { yes.focus(); return yes.closest('.agree').classList.add('look'); }
    b.disabled = true;
    try { await then(); } finally { b.disabled = false; }
  };
  const bar = h('i'), loading = h('div', { class: 'loading', hidden: true }, bar);
  const file = button('Save my file', sure(async () => {
    loading.hidden = false;
    const files = await parcel(npc, data.everybody, await pack(npc), (k) => { bar.style.width = `${Math.round(k * 100)}%`; });
    const links = files.map((f) => h('a', { href: URL.createObjectURL(f), download: f.name }));
    for (const a of links) a.click();
    const share = navigator.canShare?.({ files });
    out.replaceChildren(h('p', {}, h('b', {}, files.map((f) => `${f.name} (${(f.size / 1e6).toFixed(1)} MB)`).join(' and ')), files.length > 1 ? ' are in your downloads.' : ' is in your downloads.', ' Drop it into our Discord chat, and you are hired. Thank you!'),
      h('div', { class: 'does' }, share && button('Share it', () => navigator.share({ files, title: `${npc.name} for ROS 98` }).catch(() => {})), button('Save it again', () => links.forEach((a) => a.click()))));
    ink(out);
  }), { class: 'big' });
  const listed = button('Put me on the list', sure(async () => {
    const url = form(npc, await pack(npc));
    open(url, '_blank', 'noopener');
    list.replaceChildren(h('p', {}, 'A form opened, already filled in. Send it there, and your card is on the board in a minute.'));
    setTimeout(() => dispatchEvent(new Event('list')), 40000);
  }));
  const copy = button('Copy a message for Tooooste', sure(async () => {
    const text = `Hi! I made somebody for your office: ${npc.name}, ${npc.job}. Made by ${npc.by}.\nOne click for you, then we are on the list: ${form(npc, await pack(npc))}`;
    try { await navigator.clipboard.writeText(text); list.replaceChildren(h('p', {}, 'Copied! Now paste it into our chat.')); } catch { const t = h('textarea', { readonly: true, 'aria-label': 'The message' }); t.value = text; list.replaceChildren(h('div', { class: 'field' }, t)); t.select(); }
  }));
  return [head('Sign here', gaps.length ? 'Nearly! Something is still missing.' : `Everything is there. ${npc.name} can start on Monday.`),
    gaps.length > 0 && h('div', { class: 'way gaps' }, h('h3', {}, 'Still missing'), h('ul', {}, gaps.map(([step, text]) => h('li', {}, h('a', { href: `#me-${npc.id}-${step}` }, text))))),
    h('div', { class: 'two' }, field('Name for the credits', by), h('div', {})),
    h('label', { class: 'agree' }, yes, AGREE),
    h('div', { class: 'way' }, h('h3', {}, '1. The file'), h('p', {}, 'Who you are, and everything you recorded, in one file. It goes to me, not to the internet.'), h('div', { class: 'does' }, file), loading, out),
    h('div', { class: 'way' }, h('h3', {}, '2. The list'), h('p', {}, 'So that everybody can see who has a desk already. The list is on GitHub, without your voice. No GitHub account? Then send me the message, and I do it.'), h('div', { class: 'does' }, listed, copy), list)];
}

export { clean };
