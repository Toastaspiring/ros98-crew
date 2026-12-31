// ROS 98 Crew: the office with its 16 desks, the post, and the way from there to the wizard and the recording booth.
import { air, drawAir, leaveSay, openSay, point, tune } from './air.js';
import { DESKS, REPO } from './board.js';
import { leaveBooth, openBooth } from './booth.js';
import { board, data, inbox, mineHere, news, outbox, refresh, seats } from './crew.js';
import { his, knock, leaveDesk, openDesk } from './desk.js';
import { portrait, prepare } from './faces.js';
import { ink } from './ink.js';
import { mine as ours } from './key.js';
import { overtime, part as script } from './lines.js';
import { arrive, openPost, start as writeTo } from './mail.js';
import { boardChanged, closeMaker, openMaker } from './maker.js';
import { blank, clean, describe, lines, missing } from './npc.js';
import { ACTS, SCENES, SHIFTS, TRAITS, WALKS } from './office.js';
import { COLORS, badge, behind, npcBadge, paint } from './people.js';
import { plain } from './script.js';
import { recorded } from './send.js';
import { drafts, memo, takes } from './shelf.js';
import { fetchHome, showPass } from './staff.js';
import { $, any, beside, button, dialog, h, icon, many, wait } from './ui.js';

// ------------------------------------------------------------------ somebody new
/** seat: whose desk; like: whom to borrow everything from */
function hire({ seat = '', like = null } = {}) {
  const npc = Object.assign(blank(), { seat, by: memo.get('name', '') });
  if (like) {
    Object.assign(npc, structuredClone(like.settings));
    for (const s of like.scenes) if (SCENES[s.id]) npc.says[s.id] = s.lines.slice(0, SCENES[s.id][1]).map((l, i) => ({ id: `${s.id}${i}`, text: plain(l.say), say: l.say, how: l.how, from: like.name }));
  }
  drafts.save(npc);
  location.hash = `me-${npc.id}`;
}

// ------------------------------------------------------------------ the office
let shown = 'all';

function drawOffice() {
  const all = seats(), real = all.filter((d) => d.person), free = all.filter((d) => d.temp), list = shown === 'real' ? real : shown === 'free' ? free : all;
  prepare(real.map((d) => d.person.npc.look));
  $('#cards').replaceChildren(...list.map((d) => {
    if (d.temp) {
      const c = data.cast.find((x) => x.name === d.temp);
      return badge({ id: c.id, name: c.name, job: c.job, text: c.tag, color: c.colour, pattern: c.id, picture: `img/${c.id}.webp`, temp: true, foot: [h('span', { class: 'dot' }), 'placeholder: this desk is free'], onclick: () => showTemp(c) });
    }
    const p = d.person;
    const me = ours([p.pub, ...p.was]);
    return npcBadge(p.npc, { id: 'p' + p.issue, name: p.name, job: p.job, state: p.state, mine: me, foot: [h('span', { class: 'dot' }), h('span', {}, 'made by ', h('b', {}, me ? 'you' : p.by))], onclick: () => showPerson(p, d.instead) });
  }));
  const n = { all: all.length, real: real.length, free: free.length };
  for (const b of document.querySelectorAll('.filter button')) { b.setAttribute('aria-pressed', b.dataset.show === shown); $('b', b).textContent = n[b.dataset.show]; }
  $('#tally').textContent = !n.real ? `${DESKS} desks, and not a single real person` : n.free ? `${DESKS} desks, ${n.free} still free` : 'full house!';
  $('#nobody').hidden = list.length > 0;
  $('#nobody').textContent = shown === 'real' ? 'Nobody real works here yet. You could be the first. No pressure.' : 'Every desk is taken! You can still make somebody, there is a waiting list. It is in the kitchen.';
  ink($('#cards'));
}

function showTemp(c) {
  const d = dialog(c.name, 'user', h('div', { class: 'with' }, h('img', { class: 'temp-pic', src: `img/${c.id}.webp`, alt: `${c.name}, ${c.job}` }), h('div', {},
    h('p', {}, h('b', {}, `${c.name}, ${c.job}. `), c.tag),
    h('p', {}, `${c.name} is a placeholder, and only keeps this chair warm until somebody real comes along. ${c.name} does not know. Please be gentle.`),
    h('div', { class: 'does' }, button('Take this desk', () => { d.close(); hire({ seat: c.name }); }, { class: 'big' }), button(`Take it, and borrow everything from ${c.name}`, () => { d.close(); hire({ seat: c.name, like: c }); })),
    h('p', { class: 'fine or' }, 'Or stay who you are, and ', h('button', { type: 'button', class: 'as-link', onclick: () => { d.close(); writeTo(c.id); } }, `write something for ${c.name}`), ': a line, or a whole conversation.'))));
}

function showPerson(p, instead) {
  const n = p.npc, me = ours([p.pub, ...p.was]), pic = h('img', { src: 'img/ui/nobody.webp', alt: p.name }), top = Object.entries(n.likes).filter(([, v]) => v > 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => ACTS[k].toLowerCase());
  portrait(n.look).then((src) => { pic.src = src; });
  const say = lines(n).filter((l) => l.scene === 'chat' || l.scene === 'hello');
  /** Brings somebody from the board into this browser. */
  const bring = () => { if (!drafts.get(n.id)) fetchHome([p]); d.close(); location.hash = `me-${n.id}`; };
  const d = dialog(p.name, 'user', h('div', { class: 'with' }, pic, h('div', {},
    h('p', {}, h('b', {}, p.name), `, ${p.job}. Made by `, h('b', {}, me ? 'you' : p.by), '.'), h('p', {}, n.about || describe(n)),
    say.length > 0 && h('p', { class: 'quote' }, `"${any(say).text}"`),
    h('p', { class: 'fine' }, [`Hours: ${SHIFTS[n.shift][0].toLowerCase()} (${SHIFTS[n.shift][2]}).`, top.length && ` Likes: ${top.join(', ')}.`, instead && ` Sits where ${instead} used to sit. ${instead} took it well.`]),
    h('p', {}, { new: 'Has signed. The voice is still on its way.', recorded: 'The voice is here. Moving in soon.', 'in the game': 'Works in the game. Go and say hello!' }[p.state]),
    h('div', { class: 'does' }, me ? button('Change something', bring, { class: 'big' }) : button(`Write to ${p.name}`, () => { d.close(); writeTo(n.id); }, { class: 'big' })),
    h('p', { class: 'fine' }, h('a', { href: p.url, target: '_blank', rel: 'noopener' }, `Number ${p.issue} on GitHub`), !me && [' · ', h('button', { type: 'button', class: 'as-link', onclick: () => { d.close(); claim(p, bring); } }, 'This is mine!')]))));
}
/** Somebody says that this is their person, but this browser has another pass. */
function claim(p, bring) {
  const d = dialog('Is this you?', 'key', beside('me-point', 'Tooooste points at you', h('p', {}, `${p.name} was signed with a staff pass that is not in this browser. Where is it?`),
    h('div', { class: 'does stack' }, button('I have my pass with me', () => { d.close(); showPass(); }), button('I lost it, but I signed with my own GitHub account', () => { d.close(); bring(); })),
    h('p', { class: 'fine' }, 'With the same account you can still change everything: send it from there, and the new pass counts from then on. Neither of both? Ask me on Discord.')));
}

/** The board has news. */
function drawBoard() {
  $('#news').textContent = board.live === null ? 'I could not reach GitHub, so I do not know who is here. Ask me on Discord.' : (board.live ? 'This list is fresh from GitHub.' : 'GitHub is a bit slow today, so this list may be a few minutes old.') + (board.waiting.length ? ` ${many(board.waiting.length, 'person is', 'people are')} waiting in the kitchen.` : '');
  drawOffice();
  drawMine();
  boardChanged();
}
/** What is waiting for this browser: post, and things that nobody has seen yet. */
let told = 0;
function drawPost() {
  const asks = inbox().length, out = outbox().length + mineHere().filter((n) => news(n)?.changed).length, b = $('#post');
  b.dataset.n = asks || '';
  b.classList.toggle('new', asks > 0);
  b.classList.toggle('out', !asks && out > 0);
  b.setAttribute('aria-label', asks ? `Post: ${many(asks, 'letter')} for you` : out ? 'Post: something is waiting to be sent' : 'Post');
  $('#letters').hidden = !asks;
  $('#letters').lastChild.data = ` You have post${asks > 1 ? ` (${asks})` : ''}`;
  if (asks > told && !$('dialog[open]')) {
    const l = inbox()[0], from = l.names[l.letter.by], p = h('button', { type: 'button', class: 'balloon', 'data-ink': 3, 'data-round': 14, onclick: () => { p.remove(); openPost(); } }, h('b', {}, 'You have post!'), h('span', {}, asks > 1 ? `${asks} letters. ${from} is one of them.` : l.letter.rev > 1 ? `${from} says: yes, but...` : `${from} wrote to you.`));
    $('.balloon')?.remove();
    document.body.append(p);
    ink(p);
    setTimeout(() => p.remove(), 14000);
  }
  told = asks;
}
/** For Tooooste: what waits on his desk. */
let rang = 0;
function drawDesk() {
  const n = his() ? air.ask.length : 0;
  $('#my-desk').hidden = !his();
  $('#my-desk span').textContent = n ? `My desk (${n})` : 'My desk';
  if (n > rang && !$('dialog[open]') && !location.hash.startsWith('#desk')) {
    const p = h('button', { type: 'button', class: 'balloon', 'data-ink': 3, 'data-round': 14, onclick: () => { p.remove(); location.hash = 'desk'; } }, h('b', {}, 'Ding dong!'), h('span', {}, `${many(n, 'announcement')} on your desk.`));
    $('.balloon')?.remove();
    document.body.append(p);
    ink(p);
    setTimeout(() => p.remove(), 14000);
  }
  rang = n;
}
$('#post').addEventListener('click', () => openPost());
$('#letters').addEventListener('click', () => openPost());
addEventListener('board', () => { drawBoard(); drawPost(); drawDesk(); });
addEventListener('air', drawDesk);
addEventListener('person', () => { drawMine(); drawPost(); route(); });
addEventListener('list', refresh);
for (const b of document.querySelectorAll('.filter button')) b.addEventListener('click', () => { shown = b.dataset.show; drawOffice(); });
for (const b of document.querySelectorAll('[data-new]')) b.addEventListener('click', () => hire());

/** Those who are not finished yet. */
function drawMine() {
  const mine = drafts.all().filter((n) => n.name || n.look.user || n.look.items.length || lines(clean(n)).length);
  $('#mine').hidden = !mine.length;
  if (mine[0]) { const a = $('#mine a'); a.href = `#me-${mine[0].id}`; a.firstChild.data = `Go on with ${mine[0].name || 'the one without a name'}`; }
}

async function bossPicks() {
  const free = seats().filter((d) => d.temp).map((d) => data.cast.find((c) => c.name === d.temp));
  const text = h('p', { role: 'status' }, 'The boss is looking at the list.'), pic = h('img', { src: 'img/boss-back.webp', alt: 'The boss, from behind' }), does = h('div', { class: 'does' });
  const d = dialog('The boss decides', 'find', h('div', { class: 'with' }, pic, h('div', {}, text, does)));
  if (!free.length) { text.textContent = 'Every desk is taken. The boss purrs. That is as good as it gets.'; pic.src = 'img/boss.webp'; return; }
  const think = async () => {
    does.replaceChildren();
    pic.src = 'img/boss-back.webp';
    for (const s of ['The boss is looking at the list.', 'The boss is looking at the wall.', any(['The boss is washing a paw.', 'The boss has knocked over a mug.', 'The boss forgot what this was about.'])]) { text.textContent = s; await wait(850); if (!d.open) return; }
    const c = any(free);
    pic.src = 'img/boss.webp';
    text.replaceChildren('He looked at the desk of ', h('b', {}, c.name), ' and blinked slowly. ', any(['That is a contract.', 'You are hired.', 'It does not get more official than that.']));
    does.replaceChildren(button('I take it', () => { d.close(); hire({ seat: c.name }); }, { class: 'big' }), button('Ask him again', think));
    ink(does);
  };
  think();
}
$('#pick').addEventListener('click', bossPicks);

// ------------------------------------------------------------------ the booth, for one of them
const WARM = data.cast.filter((c) => c.name !== 'Rob').map((c) => c.warm);
/** what: 'overtime', the id of a scene to begin with, or nothing */
function talk(npc, what) {
  const extra = what === 'overtime', scenes = extra ? overtime() : script(npc, () => drafts.save(npc)), list = scenes.flatMap((s) => s.lines.map((l) => ({ ...l, scene: s })));
  if (!list.length) { location.hash = `me-${npc.id}-words`; return; }
  const pic = h('img', { class: 'who', src: 'img/ui/nobody.webp', alt: npc.name });
  portrait(npc.look).then((src) => { pic.src = src; });
  const gauge = (k) => { const [name, left, right, names] = TRAITS[k], v = npc.traits[k]; return h('div', {}, h('dt', {}, name), h('dd', { role: 'img', 'aria-label': names[v] || 'normal', title: `${left} ... ${right}` }, [0, 1, 2, 3, 4].map((i) => h('i', { class: i <= v ? 'on' : null })))); };
  const sheet = h('aside', { class: 'sheet', style: paint(COLORS[npc.tint], behind(npc)) },
    h('div', { class: 'poster', 'data-ink': 3.4 }, pic, h('img', { class: 'strip', src: 'img/ui/strip.webp', alt: '' })),
    h('h2', {}, npc.name || 'No name yet'), h('p', { class: 'job' }, npc.job), h('p', {}, npc.about || describe(npc)),
    h('dl', { class: 'gauges long' }, Object.keys(TRAITS).map(gauge)),
    h('h3', {}, 'Good to know'),
    h('ul', { class: 'dos' }, h('li', {}, 'Smile while you talk. People can hear it.'), h('li', {}, 'Move, too. Hands, eyebrows, everything.'), h('li', {}, 'You made this person. You cannot do it wrong.'), h('li', { class: 'no' }, 'No voice changer. Your own voice is the whole point.')),
    h('div', { class: 'warm' }, h('h3', {}, 'Warm-up'), h('p', {}, WARM[[...npc.id].reduce((s, c) => s + c.charCodeAt(0), 0) % WARM.length])));
  openBooth($('#booth'), { id: npc.id, name: npc.name || 'No name yet', extra, lines: list, sheet, robot: [1 + npc.robot[1] / 8, npc.robot[2]], slow: npc.traits.lazy > 3 || WALKS[npc.walk][2] < 4.5, back: `#me-${npc.id}-voice`, at: what, done: () => { location.hash = `me-${npc.id}-${extra ? 'voice' : 'sign'}`; }, onmark: (l) => l.mark?.(l.say) });
}

// ------------------------------------------------------------------ the bar, the menu, and silly things
const menu = $('#menu'), start = $('#start');
function toggle(on = menu.hidden) { menu.hidden = !on; start.setAttribute('aria-expanded', on); if (on) { ink(menu); $('[role=menuitem]', menu).focus({ focusVisible: false }); } }
start.addEventListener('click', () => toggle());
document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !e.target.closest('#menu, #start')) toggle(false); });
menu.addEventListener('keydown', (e) => {
  const items = [...menu.querySelectorAll('[role=menuitem]')], i = items.indexOf(document.activeElement);
  if (e.key === 'Escape') { toggle(false); start.focus(); } else if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); items.at(i - 1).focus(); }
});
menu.addEventListener('click', (e) => { const x = e.target.closest('[role=menuitem]'); if (!x) return; toggle(false); ({ mine, boss: findBoss, off, new: () => hire(), post: () => openPost(), pass: () => showPass() })[x.dataset.do]?.(); });

async function mine() {
  const list = h('ul', { class: 'list' }), bad = memo.get('binned', 0), d = dialog('My people', 'cd', list, h('div', { class: 'does' }, button('Make somebody new', () => { d.close(); hire(); }, { class: 'big' })),
    h('p', { class: 'fine', style: 'margin-top:16px' }, `They are only in this browser, on this device. In the bin: ${many(bad, 'bad take')}. ${bad ? 'Nobody will ever know.' : 'Very modest.'}`));
  const all = drafts.all().map((n) => clean(n));
  if (!all.length) list.append(h('li', {}, 'Nobody yet. It is very quiet in here.'));
  for (const n of all) {
    const pic = h('img', { src: 'img/ui/nobody.webp', alt: '' }), state = h('small', {}, '');
    portrait(n.look).then((src) => { pic.src = src; });
    recorded(n).then(({ own }) => { const a = own.filter((l) => l.take).length, gaps = missing(n).length, x = news(n); state.textContent = `${n.job || 'no job yet'}, ${x ? (x.changed ? 'changed, not sent yet' : 'on the board') : gaps ? 'not finished' : 'finished, not signed yet'}, ${a} of ${own.length} lines recorded`; });
    const out = h('button', { type: 'button', class: 'bin', title: 'Fire', 'aria-label': `Remove ${n.name}`, onclick: async (e) => { if (!out.classList.contains('sure')) { out.classList.add('sure'); state.textContent = news(n) ? 'Really? Click again, and this person and all recordings are gone from this browser. (Not from the board: that is in the contract.)' : 'Really? Click again, and this person and all recordings are gone.'; return; } drafts.drop(n.id); await takes.clear(n.id).catch(() => {}); out.closest('li').remove(); drawMine(); } }, icon('bin', 30));
    list.append(h('li', {}, h('a', { href: `#me-${n.id}`, style: paint(COLORS[n.tint], behind(n)), 'data-ink': 2.8, 'data-round': 12, onclick: () => d.close() }, h('span', {}, pic), h('span', {}, h('b', {}, n.name || 'No name yet'), state)), out));
  }
  ink(d);
}

function findBoss() {
  const d = dialog('Find the boss', 'find', h('div', { class: 'with' }, h('img', { src: 'img/boss-back.webp', alt: 'The boss, from behind' }), h('div', {}, h('p', {}, 'Found 1 boss. He has received your application.'), h('p', {}, 'He is not interested in applications. You got the job.'), h('div', { class: 'does' }, button('Thank you, boss', () => d.close(), { class: 'big' })))));
}
function off() {
  const s = h('button', { type: 'button', class: 'off', onclick: () => s.remove() }, 'It is now safe to start talking into your computer.', h('small', {}, '(Click anywhere. Nothing was shut down. Kevin tried, though.)'));
  document.body.append(s);
  s.focus();
}
$('#mute').addEventListener('click', (e) => { const n = (+e.currentTarget.dataset.n || 0) + 1; e.currentTarget.dataset.n = n; if (n === 5) dialog('Warning', 'warning', h('p', {}, 'This button does nothing. You have pressed it five times. Olga would be proud of you.')); });

// the buttons of the windows do what they can
document.addEventListener('click', (e) => {
  const knob = e.target.closest?.('[data-knob]'), win = knob?.closest('.win');
  if (!win) return;
  if (knob.dataset.knob === 'fold') win.classList.toggle('folded');
  else if (knob.dataset.knob === 'big') dialog('Too big', 'info', h('p', {}, 'This window is already as big as it gets. It is very happy with its size, and so should you.'));
  else { win.classList.remove('dropped'); void win.offsetWidth; win.classList.add('dropped'); setTimeout(() => win.classList.remove('dropped'), 2600); }
});

function clock() {
  const now = new Date(), then = new Date(1998, now.getMonth(), now.getDate());
  $('#clock').textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  $('#clock').title = then.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  setTimeout(clock, 60500 - (Date.now() % 60000));
}

function route() {
  const id = decodeURIComponent(location.hash.slice(1)), [what, who, ...rest] = id.split('-'), part = rest.join('-');
  $('dialog[open]')?.close();
  leaveBooth();
  closeMaker();
  leaveSay();
  leaveDesk();
  const old = (what === 'me' || what === 'talk') && drafts.get(who), npc = old && clean(old), alone = id === 'say' || what === 'desk' ? what : '';
  for (const k of ['home', 'maker', 'booth', 'say', 'desk']) $('#' + k).hidden = k !== (npc ? (what === 'me' ? 'maker' : 'booth') : alone || 'home');
  const task = $('#task-npc');
  if (npc) {
    task.hidden = false;
    task.href = '#' + id;
    $('span', task).textContent = npc.name || 'New person';
    ink(task);
    document.title = `${npc.name || 'New person'} - ROS 98 Crew`;
    task.setAttribute('aria-current', 'page');
    $('#task-office').removeAttribute('aria-current');
    scrollTo({ top: 0, behavior: 'instant' });
    return what === 'me' ? openMaker($('#maker'), npc, part) : talk(npc, part);
  }
  task.removeAttribute('aria-current');
  if (alone) {
    $('#task-office').removeAttribute('aria-current');
    document.title = `${what === 'say' ? 'An announcement' : "Tooooste's desk"} - ROS 98 Crew`;
    scrollTo({ top: 0, behavior: 'instant' });
    return what === 'say' ? openSay($('#say')) : desk(id.slice(5));
  }
  $('#task-office').setAttribute('aria-current', 'page');
  document.title = 'ROS 98 Crew';
  drawMine();
  drawAir();
  if (what === 'air' && who) return tuned.then(() => point(who));
  if (id === 'new') return hire();
  if (what === 'post') return post(id.slice(5));
  if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
}

/** #desk, or #desk-<word>: his own link, which opens the door in this browser. */
async function desk(word) {
  if (word) { await knock(word); history.replaceState(null, '', '#desk'); }
  await first;
  if (location.hash.startsWith('#desk')) openDesk($('#desk'));
  drawDesk();
}

/** A link to the post: #post, or #post-T98... with a letter in it. */
async function post(code) {
  history.replaceState(null, '', location.pathname + location.search);
  await first;
  if (code) arrive(code); else openPost();
}

addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - board.at > 25000) refresh(); });
addEventListener('beforeunload', (e) => { if (!takes.lasting) e.preventDefault(); });

for (const a of document.querySelectorAll('[data-repo]')) a.href = `https://github.com/${REPO}${a.dataset.repo}`;
drawOffice();
ink();
clock();
const first = refresh(), tuned = tune();
route();
