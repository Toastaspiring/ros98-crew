// The loudspeakers of the office: what is on the air, and the page where somebody makes an announcement. They write a sentence, say
// it, and hear at once how it sounds in there. Then it goes to Tooooste (js/desk.js), and nobody else hears it before he says yes.
import { needleLoop, soundCheck, studio } from './booth.js';
import { AGREE, LONG, ROOM, WORDS, newCall, pack } from './call.js';
import { PARTS, loudspeaker, office, shrink } from './ear.js';
import { ink } from './ink.js';
import { pass } from './key.js';
import { title, words } from './npc.js';
import { callForm, fetchAir, fetchSound } from './onair.js';
import { trouble } from './polite.js';
import { memo, takes } from './shelf.js';
import { canRecord } from './studio.js';
import { $, TAIL, any, button, copy, field, h, icon, wait } from './ui.js';

// ------------------------------------------------------------------ what is on the air
export const air = { on: [], ask: [], no: [], ok: null };
export async function tune() {
  try { Object.assign(air, await fetchAir(), { ok: true }); } catch { air.ok = false; }
  drawAir();
  dispatchEvent(new Event('air'));
}

/** A button that plays something through the loudspeaker. get(): the squeezed sound; horn: what shakes while it plays */
export function player(id, label, get, { horn = null, on, key } = {}) {
  const b = h('button', { type: 'button', class: 'play', 'aria-label': `Listen: ${label}`, 'data-ink': 3, 'data-round': 40 }, h('i', {}));
  const is = (s) => { b.dataset.is = s; b.setAttribute('aria-pressed', s === 'on'); };
  b.addEventListener('click', async () => {
    if (b.dataset.is) { const was = b.dataset.is; loudspeaker.stop(); is(''); if (was === 'on') return; }
    is('wait');
    await studio.wake(); // (a phone only lets us make a sound when somebody has just touched it)
    try {
      const r = await office(await get(), id, key);
      if (b.dataset.is !== 'wait') return;
      is('on');
      loudspeaker.play(r, { on: (loud, part, t) => { horn?.style.setProperty('--loud', loud.toFixed(2)); on?.(loud, part, t); }, end: () => { is(''); horn?.style.removeProperty('--loud'); on?.(0, -1, 0); } });
    } catch { is('no'); setTimeout(() => is(''), 1600); }
  });
  is('');
  return b;
}

/** What has become of those from this browser. */
function mine() {
  const list = memo.get('calls', []), say = (c) => {
    const no = air.no.find((x) => x.id === c.id);
    return air.on.some((x) => x.id === c.id) ? ['yes', 'It is on the air! You can hear it below.'] : no ? ['no', no.why ? `Not this one. Tooooste says: "${no.why}"` : 'Not this one, sorry. Make another!'] : air.ask.some((x) => x.id === c.id) ? ['ask', 'Tooooste has it on his desk. He listens to it soon.'] : Date.now() - c.sent < 6e5 ? ['ask', 'On its way to Tooooste.'] : ['lost', 'It has not arrived. Did you press the green button on GitHub, or send me the file?'];
  };
  return list.slice(-4).reverse().map((c) => { const [k, text] = say(c); return h('li', { class: `mine ${k}` }, h('b', {}, `"${c.words}"`), h('span', {}, text)); });
}
export function drawAir() {
  const horn = $('#air .horn'), rows = [...air.on].reverse().map((x) => h('li', { class: 'call', 'data-id': x.id, 'data-ink': 2.8, 'data-round': 15 },
    player(x.id, x.words, async () => { const o = await fetchSound(x.id); if (!o) throw new Error('no sound'); return o.call.sound; }, { horn }),
    h('div', {}, h('p', { class: 'quoted' }, `"${x.words}"`), h('p', { class: 'fine' }, 'by ', x.link ? h('a', { href: x.link, target: '_blank', rel: 'noopener' }, x.by) : h('b', {}, x.by), x.given ? ` (${x.given})` : '', x.game ? '' : '. Soon in the game'))));
  $('#calls').replaceChildren(...(rows.length ? rows : [h('li', { class: 'fine' }, air.ok === false ? 'I could not reach GitHub, so the loudspeaker is silent today.' : 'Nothing but hiss so far.')]));
  $('#my-calls').replaceChildren(...mine());
  $('#my-calls').hidden = !memo.get('calls', []).length;
  $('#air-tally').textContent = air.on.length ? `${air.on.length} on the air` : '';
  ink($('#air'));
}
/** #air-<id>: that one, please. */
export function point(id) {
  const li = [...document.querySelectorAll('.call')].find((x) => x.dataset.id === id);
  (li ?? $('#air')).scrollIntoView({ block: 'center' });
  li?.classList.add('look');
}

// ------------------------------------------------------------------ making one
const IDEAS = ['Attention, please. Somebody has parked a swivel chair in front of the lift.', 'Kevin, your mug is ready for collection. It has been ready since March.', 'The meeting about shorter meetings has been moved to a longer meeting.', 'There is cake in the kitchen. Correction. There was cake in the kitchen.', 'Would the owner of the beige computer please come to the beige computer.',
  'Please do not feed the printer. It knows what it did.', 'This is a reminder to be reminded. Thank you.', 'The boss is asleep. Please type quietly.', 'Lost: one left shoe. Found: one right shoe. You do the maths.', 'The coffee machine is working again. This is not a drill.', 'To whoever keeps winning at the arcade: we have seen your timesheet.',
  'Today is dress like a printer day. Nobody told Ben.', 'The lift is going up. If you wanted to go down, that is on you.', 'Somebody is stuck in the washroom. We think it is Tim. He says he is fine.', 'Free donuts at the reception. Please walk. I said walk.'];
const role = (id) => `air-${id}`;
let S = null; // what is open
const take = () => S.takes.find((t) => t.n === S.at) ?? null;
const say = (...text) => S?.ui.comment.replaceChildren(...text);

export async function openSay(root) {
  leaveSay();
  const draft = memo.get('say', null), me = (S = { id: draft?.id ?? newCall().id, words: draft?.words ?? '', takes: [], at: null, mode: 'idle', turn: 0, ui: {}, booth: [studio.ontake, studio.onlost], form: null, sent: false }), ui = me.ui;
  studio.ontake = took;
  studio.onlost = () => { say('Your microphone just disappeared. Plug it in again, then press the red button.'); };
  const needle = '<svg viewBox="0 0 260 150" aria-hidden="true"><line class="needle" x1="130" y1="178" x2="130" y2="44"/></svg>', step = (n, text, more) => h('div', { class: 'scene' }, h('span', { class: 'clap' }, n), h('p', {}, text, more));
  ui.text = h('textarea', { class: 'line', maxlength: WORDS, rows: 1, lang: 'en', spellcheck: 'true', placeholder: 'Attention, please...', 'aria-label': 'What do you want to say?', oninput: () => { S.words = ui.text.value.replace(/\s+/g, ' ').trimStart(); wrote(); } });
  ui.text.value = me.words;
  ui.text.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ui.text.blur(); } });
  const by = (ui.by = h('input', { id: 'air-by', maxlength: 24, value: memo.get('name', ''), placeholder: 'Your nickname is fine', autocomplete: 'nickname', oninput: () => { memo.set('name', title(by.value)); link(); } }));
  const yes = (ui.yes = h('input', { type: 'checkbox', checked: memo.get('agreed.air', false), onchange: () => { memo.set('agreed.air', yes.checked); yes.closest('.agree').classList.remove('look'); } }));
  root.replaceChildren(h('section', { class: 'win', 'data-ink': 4.2, 'aria-label': 'Make an announcement' },
    h('div', { class: 'title', 'data-ink': 3.4, 'data-under': true }, icon('speaker'), h('h1', {}, 'An announcement'), h('span', { class: 'extra' }, 'for the loudspeakers in the office'), h('span', { class: 'knobs' }, h('a', { href: '#air', 'aria-label': 'Back', title: 'Back' }, '×'))),
    h('div', { class: 'booth' },
      h('aside', { class: 'sheet' },
        h('h2', {}, 'Ding dong!'), h('p', {}, 'Everybody stops and listens. Even Kevin.'),
        h('h3', {}, 'Good ones are'),
        h('ul', { class: 'dos' }, h('li', {}, 'Short. One or two sentences.'), h('li', {}, 'Something that could really happen in an office. Nearly.'), h('li', {}, 'Said by somebody who does this every day, and is a bit tired of it.'), h('li', { class: 'no' }, 'No swearing, no adverts, no real names.'), h('li', { class: 'no' }, 'No voice changer. The loudspeaker does enough to you.')),
        h('div', { class: 'warm' }, h('h3', {}, 'Who hears it?'), h('p', {}, 'First only me. When I say yes, everybody in the game. It comes when nobody expects it, maybe once in half an hour. So make it count!'))),
      h('div', { class: 'room' },
        step('1', 'Write what you want to say. Or take one of mine.'),
        (ui.page = h('div', { class: 'page', 'data-ink': 3.2, onclick: (e) => { if (e.target === ui.page) ui.text.focus(); } }, ui.text)),
        h('div', { class: 'under' }, button('Give me an idea', () => { S.words = ui.text.value = any(IDEAS.filter((x) => x !== S.words)); wrote(); }), (ui.count = h('span', { class: 'fine' }, '')), (ui.bad = h('span', { class: 'fine red', role: 'status' }))),
        step('2', 'Say it. It stops when you stop.'),
        h('div', { class: 'director' }, h('img', { src: 'img/me-listen.webp', alt: 'Tooooste, listening', width: 517, height: 507 }), h('div', { class: 'say', 'data-ink': 3, 'data-round': 19 }, (ui.comment = h('p', { role: 'status' })), h('span', { html: TAIL, style: 'display:contents' }))),
        (ui.deck = h('div', { class: 'deck air-deck', 'data-ink': 3.6, 'data-round': 15 },
          h('div', { class: 'vu', 'data-ink': 3.4, 'data-round': 9 }, h('img', { src: 'img/ui/vu.webp', alt: '', width: 676, height: 390 }), h('span', { html: needle, style: 'display:contents' })),
          (ui.rec = h('button', { type: 'button', class: 'rec', onclick: press, 'data-ink': 4, 'data-round': 60 }, (ui.recText = h('span', {}, 'Record')))),
          (ui.shots = h('div', { class: 'shots' })))),
        (ui.result = h('div', { class: 'result', hidden: true, 'data-ink': 3.4, 'data-round': 17 },
          h('span', { class: 'lamp', 'data-ink': 3, 'data-round': 7 }, 'On air'), (ui.horn = h('img', { class: 'horn', src: 'img/ui/horn.webp', alt: 'An old loudspeaker', width: 768, height: 614 })),
          h('div', {}, h('h3', {}, 'This is you in the office'), (ui.parts = h('ol', { class: 'parts', 'aria-hidden': 'true' }, PARTS.map(([, name]) => h('li', {}, name === 'voice' ? 'you' : name)))), (ui.does = h('div', { class: 'does' }))))),
        step('3', 'Send it to me.'),
        h('div', { class: 'way send' }, h('div', { class: 'two' }, field('Name for the credits', by), h('div', {})), h('label', { class: 'agree' }, yes, AGREE),
          h('div', { class: 'does' },
            (ui.go = h('a', { class: 'button big', href: '#', target: '_blank', rel: 'noopener', 'data-ink': 3.4, 'data-round': 12, 'data-boil': true, onclick: send }, 'Send it to Tooooste')), button('No GitHub? Save it as a file', save)),
          h('p', { class: 'fine' }, 'GitHub is a public place. Your voice travels through it as a very long code that looks like Kevin fell asleep on the keyboard. If you do not like that, save the file and send it to me on Discord.'),
          (ui.after = h('div', { role: 'status' }))),
        h('div', { class: 'wishes' }, h('label', {}, h('input', { type: 'checkbox', checked: memo.get('count', true), onchange: (e) => memo.set('count', e.target.checked) }), 'Count me in (3, 2, 1)'), h('button', { type: 'button', class: 'button quiet', onclick: () => soundCheck(true) }, 'Sound check'))))));
  ink(root);
  needleLoop();
  wrote(true);
  draw();
  say(canRecord() ? 'Whenever you are ready. Mistakes are free, and only you can hear them.' : 'Your browser cannot record. If you came here from inside another app, open this page in your real browser.');
  const found = (await takes.of(role(me.id)).catch(() => [])).sort((a, b) => a.n - b.n);
  if (S !== me || !found.length || me.takes.length) return;
  me.takes = found;
  me.at = found.at(-1).n;
  draw();
  link();
  say('Welcome back! Your recording is still here.');
}

export function leaveSay() {
  if (!S) return;
  S.turn++;
  loudspeaker.stop();
  studio.cancel();
  studio.hushed();
  studio.close();
  [studio.ontake, studio.onlost] = S.booth;
  if (S.sent) { takes.clear(role(S.id)).catch(() => {}); memo.set('say', null); }
  S = null;
}

/** The words have changed. */
function wrote(first) {
  const { ui } = S, n = S.words.trim().length;
  ui.page.dataset.size = n < 17 ? 'large' : n < 92 ? 'normal' : 'long';
  ui.text.style.height = 'auto';
  ui.text.style.height = `${ui.text.scrollHeight}px`;
  ui.count.textContent = n > WORDS - 50 ? `${WORDS - n} letters left` : '';
  ui.bad.textContent = trouble(S.words) ? 'Roblox would turn something in here into #####. Other words, please.' : '';
  if (first) return;
  memo.set('say', { id: S.id, words: S.words });
  if (take() && take().say !== words(S.words, WORDS)) say('New words? Then say them, too. What counts is what I hear.');
  link();
}

/** Everything that changes with the recordings. */
function draw() {
  const { ui } = S, rec = S.mode === 'rec', count = S.mode === 'count', t = take();
  ui.deck.classList.toggle('on', rec);
  ui.recText.textContent = rec ? 'Stop' : count ? 'Wait' : t ? 'Again' : 'Record';
  ui.rec.setAttribute('aria-pressed', rec);
  ui.text.readOnly = rec || count;
  ui.shots.replaceChildren(...(S.takes.length ? [h('span', {}, 'Takes:'), ...S.takes.map((x) => h('button', { type: 'button', 'aria-pressed': x === t, title: x === t ? 'This one goes to Tooooste' : 'Listen, and use this one', 'data-ink': 2.4, 'data-round': 9, onclick: () => { S.at = x.n; draw(); link(); ui.does.querySelector('.play')?.click(); } }, String(x.n))), t && h('button', { type: 'button', class: 'bin', title: 'Throw this take away', 'aria-label': `Throw take ${t.n} away`, onclick: () => bin(t) }, icon('bin', 30)), t && h('span', {}, `${t.seconds.toFixed(1)} s`)].filter(Boolean) : [h('span', {}, `No take yet. You have ${LONG} seconds.`)]));
  ink(ui.shots);
  ui.result.hidden = !t;
  if (!t) return;
  const parts = [...ui.parts.children], on = (_, part) => { parts.forEach((p, i) => { p.className = i === part ? 'now' : part >= 0 && i < part ? 'was' : ''; }); ui.result.classList.toggle('live', part >= 0); };
  const dry = button('Without the loudspeaker', () => { loudspeaker.stop(); if (studio.playing) return studio.hushed(); dry.firstChild.data = 'Stop'; studio.play(t, () => { dry.firstChild.data = 'Without the loudspeaker'; }); });
  ui.does.replaceChildren(player(S.id, S.words, () => small(t), { horn: ui.horn, on, key: `${S.id}/${t.n}/${t.at}` }), h('span', { class: 'fine' }, 'Listen'), dry);
  ink(ui.result);
}
const small = async (t) => (t.sound ??= await shrink(t, ROOM(t.seconds)));

async function bin(t) {
  loudspeaker.stop();
  S.takes = S.takes.filter((x) => x !== t);
  S.at = S.takes.at(-1)?.n ?? null;
  await takes.drop(t.id).catch(() => {});
  if (!S) return;
  draw();
  link();
  say(any(['Gone. We never speak of it again.', 'Into the bin. The bin has heard worse.', 'What announcement? I did not hear any announcement.']));
}

/** The red button. */
async function press() {
  if (S.mode === 'rec') return studio.stop();
  if (S.mode === 'count') { S.turn++; S.mode = 'idle'; $('.count', S.ui.page)?.remove(); return draw(); }
  if (S.mode === 'wait') return;
  const me = S, turn = ++S.turn, still = () => S === me && S.turn === turn;
  if (!words(S.words, WORDS)) { say('First write down what you want to say. Then you do not have to think while you talk.'); return S.ui.text.focus(); }
  loudspeaker.stop();
  studio.hushed();
  S.mode = 'wait';
  const ok = studio.ready || (await soundCheck());
  if (!still()) return;
  if (!ok) { S.mode = 'idle'; return draw(); }
  await studio.wake();
  if (memo.get('count', true)) {
    S.mode = 'count';
    draw();
    const box = h('div', { class: 'count', 'aria-hidden': 'true' });
    S.ui.page.append(box);
    for (const n of [3, 2, 1]) { box.replaceChildren(h('span', {}, n)); await wait(620); if (!still()) return; }
    box.remove();
  }
  S.mode = 'rec';
  studio.record(2, LONG);
  say(any(['Shh, everybody. Somebody is talking.', 'The whole office is listening...', 'I am listening...']));
  draw();
}

async function took(t, why) {
  if (!S) return;
  const me = S, text = words(S.words, WORDS);
  S.mode = 'idle';
  if (!t.found) { draw(); return say(why === 'gone' ? 'Your microphone just disappeared. Plug it in again, then press the red button.' : 'I heard nothing. Very brave, but not much of an announcement. Is the microphone switched on?'); }
  const a = Math.max(0, t.from - t.rate / 4), to = Math.min(t.to, t.from + LONG * t.rate), b = Math.min(t.pcm.length, to + t.rate / 4), n = S.takes.reduce((m, x) => Math.max(m, x.n), 0) + 1;
  const x = { role: role(S.id), line: 'air', n, rate: t.rate, pcm: t.pcm.slice(a, b), from: t.from - a, to: to - a, peak: t.peak, flat: t.flat, loud: t.loud, room: t.room, seconds: (to - t.from) / t.rate, say: text, at: new Date().toISOString() };
  S.takes.push(x);
  S.at = n;
  if (S.takes.length > 5) takes.drop(S.takes.shift().id).catch(() => {});
  draw();
  takes.add({ ...x }).then((y) => { x.id = y.id; }).catch(() => {});
  const quick = x.seconds < text.length / 14 * 0.4;
  say(t.flat > 24 ? 'Ouch, it is snowing in here! That was too loud, it crackles. One step back, please.' : t.loud < -40 ? 'I live in a snow globe. I need it a bit louder than that. Or closer.' : quick ? 'That was fast! Did the end get lost? Listen to it once.' : why === 'long' ? `${LONG} seconds, that is all there is. If the end is missing, say it a bit quicker.` : t.loud - t.room < 16 ? 'Nice, but there is a lot of noise behind you. Is that a fan?' : any(['Wait for it...', 'And now, the way the office hears it...', 'Listen to that! You could work at an airport.', 'Now through the loudspeaker...']));
  link();
  // and now the way it sounds in there
  await small(x).catch(() => {});
  if (S !== me || S.mode !== 'idle' || take() !== x || loudspeaker.now) return;
  S.ui.result.scrollIntoView({ block: 'center' });
  S.ui.does.querySelector('.play')?.click();
}

// ------------------------------------------------------------------ sending it
/** Gets the form ready, so that one click is enough. */
async function link() {
  const me = S, turn = (S.linking = (S.linking ?? 0) + 1), t = take(), call = { id: S.id, words: S.words, by: S.ui.by.value };
  S.form = null;
  S.ui.go.href = '#say';
  if (!t || !words(S.words, WORDS) || !title(call.by) || trouble(S.words) || trouble(call.by)) return;
  const code = await pack({ ...call, sound: await small(t), when: 0 }, await pass()).catch(() => '');
  if (S !== me || S.linking !== turn || !code) return;
  S.form = { ...callForm({ by: title(call.by), words: words(S.words, WORDS) }, code), code };
  S.ui.go.href = S.form.url;
}
/** Whether everything is there; if not, it goes there. */
function sure() {
  const { ui } = S, go = (e, text) => { e.scrollIntoView({ block: 'center' }); if (text) say(text); if (e.focus) e.focus({ preventScroll: true }); return false; };
  if (!words(S.words, WORDS)) return go(ui.text, 'First write down what you want to say.');
  if (trouble(S.words)) return go(ui.text);
  if (!take()) { say('Now say it! Press the red button.'); return go(ui.rec); }
  if (!title(ui.by.value) || trouble(ui.by.value)) return go(ui.by);
  if (!ui.yes.checked) { ui.yes.closest('.agree').classList.add('look'); return go(ui.yes); }
  return true;
}
function went() {
  S.sent = true;
  memo.set('calls', [...memo.get('calls', []).filter((c) => c.id !== S.id), { id: S.id, words: words(S.words, WORDS), by: title(S.ui.by.value), sent: Date.now() }].slice(-12));
}
async function send(e) {
  if (!sure()) return e.preventDefault();
  if (!S.form) { e.preventDefault(); return S.ui.after.replaceChildren(h('p', {}, 'One moment, your voice is still in the machine. Try again in a second.')); }
  const { code } = S.form, ok = copy(code), after = S.ui.after;
  went();
  const again = button('Copy it again', async () => { again.firstChild.data = (await copy(code)) ? 'Copied!' : 'Your browser does not let me'; });
  after.replaceChildren(h('h3', {}, 'Nearly there!'), h('ol', { class: 'todo' }, h('li', {}, 'GitHub has opened in another tab. (It wants you to log in. An account is free.)'), h('li', {}, 'Click into the last field, "Code", and paste. ', h('b', {}, 'Your voice is in there'), ', that is why it is so long.'), h('li', {}, 'Press the green button. Then it is on my desk.')), h('div', { class: 'does' }, again));
  ink(after);
  if (!(await ok)) { const t = h('textarea', { readonly: true, 'aria-label': 'Your announcement as a code' }); t.value = code; after.append(h('div', { class: 'field' }, 'Your browser does not let me copy it. Please do it yourself, all of it:', t)); t.select(); }
}
async function save() {
  if (!sure()) return;
  if (!S.form) await link();
  if (!S?.form) return;
  const name = title(S.ui.by.value), f = new File([`An announcement for ROS 98, by ${name}:\n"${words(S.words, WORDS)}"\n\n(Tooooste, put this file on your desk: ${location.origin}${location.pathname}#desk)\n\n${S.form.code}\n`], `ROS98_announcement_${name.replace(/[^\p{L}\p{N}_-]+/gu, '_')}.txt`, { type: 'text/plain' }), a = h('a', { href: URL.createObjectURL(f), download: f.name });
  a.click();
  went();
  const share = navigator.canShare?.({ files: [f] });
  S.ui.after.replaceChildren(h('p', {}, h('b', {}, f.name), ' is in your downloads. Send it to me on Discord, and it is on my desk. Thank you!'), h('div', { class: 'does' }, share && button('Share it', () => navigator.share({ files: [f], title: 'An announcement for ROS 98' }).catch(() => {})), button('Save it again', () => a.click())));
  ink(S.ui.after);
}

