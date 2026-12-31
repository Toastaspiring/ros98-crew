// The recording booth: one line after the other, with its scene, its melody, retakes, and Tooooste at the microphone.
import { ink } from './ink.js';
import { mark, melody, plain, seconds, show } from './script.js';
import { memo, takes } from './shelf.js';
import { canRecord, Studio } from './studio.js';
import { $, TAIL, any, beside, button, dialog, h, icon, many, minutes, wait } from './ui.js';

export const studio = new Studio();
let B = null; // what is open in it: the person, the lines, the takes
export const busy = () => !!B;

const PRAISE = ['Good one. Keep it, or do it once more for fun.', 'Yes! That is exactly it.', 'The cat looked up. That never happens.', 'Lovely. I would clap, but there is glass around my head.', 'So much better than the robot. Do not tell him.', 'I laughed. You just cannot see it from there.', 'Ship it! And it is not even Friday.', 'That is going to sound great in the office.', 'Oh, that was nice. Next!'];
const line = () => B.lines[B.at];
/** The take that counts. A take of other words does not. */
export const chosen = (list, kept, text) => { const good = (list ?? []).filter((t) => t.say === text); return good.find((t) => t.n === kept) ?? good.at(-1); };
const keptOf = (l) => chosen(B.takes[l.key], B.kept[l.key], plain(l.say));
const ready = () => B.lines.filter(keptOf);

function comment(...text) { if (B) B.ui.comment.replaceChildren(...text); }

/**
 * p: { id, name, look, extra, lines: [{ key, say, how, scene: { title, cue }, before, first }], sheet: an element, robot: [pitch, rate],
 *      slow, back: where the cross leads, done(), onmark(line) }
 */
export async function openBooth(root, p) {
  leaveBooth();
  const me = (B = { p, lines: p.lines, at: 0, takes: {}, kept: memo.get('kept.' + p.id, {}), mode: 'idle', turn: 0, ui: {} });
  const found = await takes.of(p.id).catch(() => []);
  if (B !== me) return;
  for (const t of found) (B.takes[t.line] ??= []).push(t);
  for (const k in B.takes) B.takes[k].sort((a, b) => a.n - b.n);

  const ui = B.ui, scenes = [];
  for (const [i, l] of p.lines.entries()) { if (scenes.at(-1)?.scene !== l.scene) scenes.push({ scene: l.scene, lines: [] }); scenes.at(-1).lines.push(i); }
  const needle = '<svg viewBox="0 0 260 150" aria-hidden="true"><line class="needle" x1="130" y1="178" x2="130" y2="44"/></svg>';
  root.replaceChildren(
    h('section', { class: 'win', 'data-ink': 4.2, 'aria-label': `The recording booth of ${p.name}` },
      h('div', { class: 'title', 'data-ink': 3.4, 'data-under': true }, icon('mic'), h('h1', {}, p.name), h('span', { class: 'extra' }, p.extra ? 'Overtime: what everybody in the office says' : 'Voice Recorder 98'),
        h('span', { class: 'knobs' }, h('a', { href: p.back, 'aria-label': 'Back', title: 'Back' }, '×'))),
      h('div', { class: 'booth' },
        p.sheet,
        h('div', { class: 'room' },
          h('div', { class: 'scene' }, (ui.clap = h('span', { class: 'clap' })), (ui.cue = h('p', {}))),
          (ui.page = h('div', { class: 'page', 'data-ink': 3.2 }, (ui.tune = document.createElementNS('http://www.w3.org/2000/svg', 'svg')), (ui.line = h('p', { class: 'line', lang: 'en', onclick: lean })))),
          (ui.how = h('p', { class: 'how', 'data-ink': 2.6 })),
          h('div', { class: 'director' }, h('img', { src: 'img/me-listen.webp', alt: 'Tooooste, listening', width: 517, height: 507 }), h('div', { class: 'say', 'data-ink': 3, 'data-round': 19 }, (ui.comment = h('p', { role: 'status' })), h('span', { html: TAIL, style: 'display:contents' }))),
          (ui.deck = h('div', { class: 'deck', 'data-ink': 3.6, 'data-round': 15 },
            h('div', { class: 'tape', 'aria-hidden': 'true' }, h('img', { src: 'img/ui/tape.webp', alt: '', width: 780, height: 494 }), (ui.label = h('div', { class: 'label' })), h('img', { class: 'reel', src: 'img/ui/reel.webp', alt: '' }), h('img', { class: 'reel', src: 'img/ui/reel.webp', alt: '' })),
            (ui.vu = h('div', { class: 'vu', 'data-ink': 3.4, 'data-round': 9 }, h('img', { src: 'img/ui/vu.webp', alt: '', width: 676, height: 390 }), h('span', { html: needle, style: 'display:contents' }))),
            h('div', { class: 'buttons' },
              (ui.rec = h('button', { type: 'button', class: 'rec', onclick: press, 'data-ink': 4, 'data-round': 60 }, (ui.recText = h('span', {}, 'Record')))),
              (ui.listen = button('Listen', listen)), (ui.next = button('Next line', next, { class: 'next' }))),
            (ui.shots = h('div', { class: 'shots' })))),
          h('div', { class: 'walk' }, button('Back', () => go(B.at - 1), { 'aria-label': 'The line before' }), (ui.steps = h('div', { class: 'steps-row' })), (ui.done = button('I am done', () => p.done(), { class: 'done-button' }))),
          h('p', { class: 'legend' },
            h('span', {}, h('span', { class: 'line', html: '<b>word</b>' }), ' lean on it'), h('span', {}, h('span', { class: 'line', html: '<u>word</u>' }), ' stretch it'),
            h('span', {}, h('span', { class: 'line', html: '<i class="rest">/</i>' }), ' short pause'), h('span', {}, h('span', { class: 'line', html: '<i class="rest">//</i>' }), ' breathe'),
            h('span', {}, h('span', { class: 'wavy', 'aria-hidden': 'true' }), ' the melody: when the blue line goes up, so do you'),
            h('span', {}, 'Click a word to change how it is said.')),
          h('div', { class: 'wishes' },
            wish('count', 'Count me in (3, 2, 1)', true), wish('auto', 'Stop when I stop', true), wish('echo', 'Play it back to me', true),
            h('button', { type: 'button', class: 'button quiet', onclick: robot }, 'How would the robot say it?'),
            h('button', { type: 'button', class: 'button quiet', onclick: () => soundCheck(true) }, 'Sound check')))),
      h('div', { class: 'all' }, h('h2', {}, p.extra ? 'All the overtime' : `Everything ${p.name} says`), h('p', {}, p.extra ? `Stay in character: how would ${p.name} say it? Skip what you do not like.` : 'Click a line to go there. Read it all once before you start, it helps.'), (ui.scenes = h('div', { class: 'scenes' })))));

  ui.tune.setAttribute('class', 'tune');
  ui.scenes.append(...scenes.map((s) => h('section', {}, h('h3', {}, s.scene.title), s.lines.map((i) => h('button', { type: 'button', 'data-i': i, onclick: () => { go(i); ui.page.scrollIntoView({ block: 'center' }); } }, h('i', {}), h('span', {}, plain(p.lines[i].say)))))));
  ui.steps.append(...p.lines.map((l, i) => h('button', { type: 'button', 'aria-label': `Line ${i + 1}`, title: plain(l.say), onclick: () => go(i) }, h('i', {}))));
  ink(root);
  B.watch = new ResizeObserver(drawTune);
  B.watch.observe(ui.page);
  document.fonts.ready.then(drawTune);
  // where to begin: with what was asked for, or with the first line that is still missing
  const at = p.at ? B.lines.findIndex((l) => l.scene.id === p.at && !keptOf(l)) : -1, there = at < 0 && p.at ? B.lines.findIndex((l) => l.scene.id === p.at) : at, empty = B.lines.findIndex((l) => !keptOf(l));
  go(there >= 0 ? there : empty < 0 ? 0 : empty, true);
  needleLoop();
}

const wish = (key, text, first) => h('label', {}, h('input', { type: 'checkbox', checked: memo.get(key, first), onchange: (e) => memo.set(key, e.target.checked) }), text);

export function leaveBooth() {
  if (!B) return;
  B.turn++;
  B.watch?.disconnect();
  studio.cancel();
  studio.hushed();
  studio.close();
  globalThis.speechSynthesis?.cancel();
  B = null;
}

function drawTune() { if (B) melody(B.ui.line, B.ui.tune, line().say); }

/** A click on a word: lean on it, stretch it, leave it. */
function lean(e) {
  const w = e.target.closest('.w');
  if (!w || B.mode !== 'idle') return;
  const l = line();
  l.say = mark(l.say, +w.dataset.n);
  B.ui.line.innerHTML = show(l.say);
  drawTune();
  B.p.onmark?.(l);
}

function go(i, first = false) {
  if (i < 0 || i >= B.lines.length) return;
  if (B.mode !== 'idle') cancel();
  studio.hushed();
  globalThis.speechSynthesis?.cancel();
  B.at = i;
  const { ui, p } = B, l = line(), have = ready().length, old = !keptOf(l) && B.takes[l.key]?.length;
  ui.clap.textContent = l.scene.title;
  ui.cue.textContent = l.before ? `${l.before.from ?? 'A colleague'} just said: "${plain(l.before.say)}" You answer.` : l.first ? (l.scene.talk?.letter ? `${l.scene.cue} You start.` : 'Two colleagues meet. You start.') : l.scene.cue;
  ui.how.hidden = !l.how;
  ui.how.replaceChildren(h('b', {}, 'How: '), l.how || '');
  ink(ui.how);
  ui.line.innerHTML = show(l.say);
  const long = plain(l.say).length;
  ui.page.dataset.size = long < 17 ? 'huge' : long < 48 ? 'large' : long < 92 ? 'normal' : 'long';
  drawTune();
  draw();
  if (keptOf(l)) comment(first ? 'Welcome back! All your takes are still here.' : 'You already have this one. Listen to it, or do it again.');
  else if (old) comment('You changed the words of this one, so it needs a new take.');
  else if (first && have) comment(`Welcome back! ${many(have, 'line')} done, ${B.lines.length - have} to go.`);
  else if (first && p.extra) comment('Overtime! Short lines that everybody in the office says. I am impressed that you are still here.');
  else if (first) comment(canRecord() ? 'Lean on the yellow words and let your voice follow the blue line. Try it out loud once, then press the red button. Only you can hear it, and mistakes are free.' : 'Your browser cannot record. If you came here from inside another app, open this page in your real browser.');
  else if (i === B.lines.length - 1) comment('The last line. Give it everything you have left.');
  else if (i === Math.floor(B.lines.length / 2) && have) comment(`Half of it done! ${p.name} can already say half a`);
  else comment(any(['Whenever you are ready.', 'Next one. I am listening.', 'Take a breath. Then the red button.', 'This is one of my favourites. I say that about all of them.', 'Imagine the scene first. Then talk.', 'Nobody knows better than you how this one goes.']));
}

const here = (e, yes) => (yes ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current'));

/** Everything that changes with the takes. */
function draw() {
  const { ui } = B, l = line(), text = plain(l.say), all = B.takes[l.key] ?? [], mine = all.filter((t) => t.say === text), k = keptOf(l), have = ready().length;
  const rec = B.mode === 'rec', count = B.mode === 'count';
  ui.deck.classList.toggle('on', rec);
  ui.recText.textContent = rec ? 'Stop' : count ? 'Wait' : k ? 'Again' : 'Record';
  ui.rec.setAttribute('aria-pressed', rec);
  ui.listen.disabled = !k || rec || count;
  ui.next.textContent = have === B.lines.length ? 'Finish' : 'Next line';
  ink(ui.next); ink(ui.listen);
  ui.label.textContent = `${B.p.name}, take ${rec || count ? all.reduce((m, t) => Math.max(m, t.n), 0) + 1 : k?.n ?? 1}`;
  ui.shots.replaceChildren(
    ...(mine.length ? [h('span', {}, 'Takes:'), ...mine.map((t) => h('button', { type: 'button', 'aria-pressed': t === k, title: t === k ? 'This one goes into the file' : 'Listen, and use this one', 'data-ink': 2.4, 'data-round': 9, onclick: () => { B.kept[l.key] = t.n; memo.set('kept.' + B.p.id, B.kept); draw(); listen(); } }, String(t.n))),
      h('button', { type: 'button', class: 'bin', title: 'Throw this take away', 'aria-label': `Throw take ${k.n} away`, onclick: () => bin(k) }, icon('bin', 30)), h('span', {}, `${k.seconds.toFixed(1)} s`)] : [h('span', {}, `No take yet. About ${Math.max(1, Math.round(seconds(l.say)))} seconds.`)]),
    h('span', { class: 'keys' }, h('kbd', {}, 'Space'), ' record  ', h('kbd', {}, 'P'), ' play  ', h('kbd', {}, 'Enter'), ' next'));
  ink(ui.shots);
  [...ui.steps.children].forEach((b, i) => { b.className = keptOf(B.lines[i]) ? 'done' : ''; here(b, i === B.at); });
  for (const b of ui.scenes.querySelectorAll('button')) { const i = +b.dataset.i; b.className = keptOf(B.lines[i]) ? 'done' : ''; here(b, i === B.at); }
  ui.done.disabled = !have;
}

function next() {
  if (B.mode === 'rec') return studio.stop();
  if (ready().length === B.lines.length) return B.p.done();
  // the next one without a take, or simply the next one
  const n = B.lines.length;
  for (let i = 1; i <= n; i++) if (!keptOf(B.lines[(B.at + i) % n])) { if (keptOf(line()) || i === 1) return go((B.at + i) % n); break; }
  go((B.at + 1) % n);
}

async function bin(t) {
  B.takes[t.line] = B.takes[t.line].filter((x) => x !== t);
  if (!B.takes[t.line].length) delete B.takes[t.line];
  delete B.kept[t.line];
  memo.set('kept.' + B.p.id, B.kept);
  memo.set('binned', memo.get('binned', 0) + 1);
  await takes.drop(t.id).catch(() => {});
  if (!B) return;
  draw();
  comment(any(['Gone. We never speak of it again.', 'Into the bin. The bin has heard worse.', 'What take? I did not hear any take.']));
}

async function listen() {
  const k = keptOf(line());
  if (!k || B.mode === 'rec' || B.mode === 'count') return;
  if (studio.playing) return studio.hushed();
  globalThis.speechSynthesis?.cancel();
  const deck = B.ui.deck, text = B.ui.listen.firstChild;
  deck.classList.add('back');
  text.data = 'Stop';
  await studio.play(k, () => { deck.classList.remove('back'); text.data = 'Listen'; });
}

function cancel() { B.turn++; studio.cancel(); $('.count', B.ui.page)?.remove(); B.mode = 'idle'; draw(); }

/** The red button. */
async function press() {
  if (B.mode === 'rec') return studio.stop();
  if (B.mode === 'count') return cancel();
  if (B.mode === 'wait') return;
  const me = B, turn = ++B.turn, still = () => B === me && B.turn === turn;
  studio.hushed();
  globalThis.speechSynthesis?.cancel();
  B.mode = 'wait';
  const ok = studio.ready || (await soundCheck());
  if (!still()) return;
  if (!ok) { B.mode = 'idle'; return draw(); }
  await studio.wake();
  if (memo.get('count', true)) {
    B.mode = 'count';
    draw();
    const box = h('div', { class: 'count', 'aria-hidden': 'true' });
    B.ui.page.append(box);
    for (const n of [3, 2, 1]) {
      box.replaceChildren(h('span', {}, n));
      await wait(620);
      if (!still()) return;
    }
    box.remove();
  }
  B.mode = 'rec';
  studio.record(memo.get('auto', true) ? (B.p.slow ? 3 : 2.2) : 0);
  comment(any(['I am listening...', 'Quiet in the studio...', 'Tape is running...', 'Shh, everybody...']));
  draw();
}

studio.ontake = async (t, why) => {
  if (!B) return;
  B.mode = 'idle';
  const me = B, l = line(), n = (B.takes[l.key] ?? []).reduce((m, x) => Math.max(m, x.n), 0) + 1;
  if (!t.found) { draw(); return comment(why === 'gone' ? 'Your microphone just disappeared. Plug it in again, then press the red button.' : 'I heard nothing. Very brave, but it is not in the script. Is the microphone switched on?'); }
  // keep what was said and a little around it
  const a = Math.max(0, t.from - t.rate / 2), b = Math.min(t.pcm.length, t.to + t.rate / 2);
  const take = { role: B.p.id, line: l.key, n, rate: t.rate, pcm: t.pcm.slice(a, b), from: t.from - a, to: t.to - a, peak: t.peak, flat: t.flat, loud: t.loud, room: t.room, seconds: t.seconds, say: plain(l.say), at: new Date().toISOString() };
  const mine = (B.takes[l.key] ??= []);
  mine.push(take);
  B.kept[l.key] = n;
  memo.set('kept.' + B.p.id, B.kept);
  if (mine.length > 6) { const old = mine.shift(); takes.drop(old.id).catch(() => {}); }
  draw();
  await takes.add(take).catch(() => comment('Your browser does not want to keep this take. Finish in one go, please, and do not close the page.'));
  if (B !== me || line() !== l) return;
  const quick = t.seconds < seconds(l.say) * 0.4, room = t.loud - t.room;
  comment(t.flat > 24 ? 'Ouch, it is snowing in here! That was too loud, it crackles. One step back, please.'
    : t.loud < -40 ? 'I live in a snow globe. I need it a bit louder than that. Or closer.'
    : quick ? 'That was fast! Did the end get lost? Listen to it once.'
    : room < 16 ? 'Nice, but there is a lot of noise behind you. Is that a fan? Or are you in the server room?'
    : ready().length === B.lines.length ? 'That was the last one! Press "Finish".'
    : n >= 5 ? any([`Take ${n}. The first one was better. It always is.`, `Take ${n}! Real actors do forty. They also get paid. Sorry about that.`])
    : any(PRAISE));
  if (memo.get('echo', true) && B.mode === 'idle' && !studio.playing) { await wait(250); if (B === me && line() === l && B.mode === 'idle') listen(); }
};
studio.onlost = () => comment('Your microphone just disappeared. Plug it in again, then press the red button.');

// the needle: decibels on the dial and their angle
const DIAL = [[-34, -52], [-20, -44], [-10, -27], [-7, -17], [-5, -8], [-3, 2], [0, 18], [3, 38], [6, 48]];
let level = -60, hot = 0;
studio.onlevel = (loud, peak) => { level = loud + 17; if (peak > 0.985) hot = performance.now(); studio.onhear?.(loud, peak); };

export function needleLoop() {
  if (needleLoop.on) return;
  needleLoop.on = true;
  let angle = -52;
  const step = () => {
    const dials = [...document.querySelectorAll('.vu')].filter((d) => d.offsetParent);
    if (!dials.length) { needleLoop.on = false; return; }
    const v = studio.ready ? Math.max(-34, Math.min(6, level)) : -34;
    let i = 0;
    while (i < DIAL.length - 2 && v > DIAL[i + 1][0]) i++;
    const [[v0, a0], [v1, a1]] = [DIAL[i], DIAL[i + 1]], want = a0 + ((v - v0) / (v1 - v0)) * (a1 - a0);
    angle += (want - angle) * (want > angle ? 0.34 : 0.12);
    for (const d of dials) { $('.needle', d).style.transform = `rotate(${angle.toFixed(1)}deg)`; d.classList.toggle('hot', performance.now() - hot < 700 && hot > 0); }
    requestAnimationFrame(step);
  };
  step();
}

/** The browser's own robot reads something. */
export function speak(text, [pitch, rate] = [1, 1], more = {}) {
  const voices = globalThis.speechSynthesis;
  if (!voices) return false;
  voices.cancel();
  // (what is written in capitals would be spelled out)
  const u = Object.assign(new SpeechSynthesisUtterance(text === text.toUpperCase() ? text.toLowerCase() : text), { lang: 'en-GB', pitch, rate }, more);
  u.voice = voices.getVoices().find((v) => v.lang === 'en-GB') ?? voices.getVoices().find((v) => v.lang.startsWith('en')) ?? null;
  voices.speak(u);
  return true;
}

/** Lets the robot read the line. It helps with the pronunciation, and with your confidence. */
function robot() {
  if (B.mode !== 'idle') return;
  if (globalThis.speechSynthesis?.speaking) return speechSynthesis.cancel();
  studio.hushed();
  const me = B, l = line(), text = plain(l.say), spans = [...B.ui.line.querySelectorAll('.w')], starts = [];
  let at = 0;
  for (const w of text.split(' ')) { starts.push(at); at += w.length + 1; }
  const over = () => { spans.forEach((s) => s.classList.remove('now')); if (B === me && line() === l && B.mode === 'idle') comment(any(['That was the robot. You see the problem.', 'He practised all night. Now you.', 'Every word is right, and still...'])); };
  const ok = speak(text, B.p.robot, { onboundary: (e) => { if (e.name && e.name !== 'word') return; const i = starts.findLastIndex((s) => s <= e.charIndex); spans.forEach((s, k) => s.classList.toggle('now', k === i)); }, onend: over, onerror: over });
  if (!ok) comment('The robot has the day off.');
}

document.addEventListener('keydown', (e) => {
  if (!B || $('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const on = e.target.closest?.('input, textarea, select, a, summary, button');
  if (on && !on.closest('.deck') && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const does = { ' ': press, Enter: next, p: listen, P: listen, ArrowRight: () => go(B.at + 1), ArrowLeft: () => go(B.at - 1) }[e.key];
  if (does) { e.preventDefault(); does(); }
});

// ------------------------------------------------------------------ the microphone
const TROUBLE = {
  NotAllowedError: ['Access denied', 'Your browser did not let me use the microphone. Click the little icon next to the address at the top, allow the microphone for this page, and press the red button again.'],
  NotFoundError: ['No microphone', 'I cannot find a microphone. Have you tried turning it off and on again? (Mo told me to say that. Mostly it is just not plugged in.)'],
  NotReadableError: ['It is busy', 'Another program is holding on to your microphone. It is probably Discord. Leave the call and try again.'],
  cannot: ['Wrong browser', 'This browser cannot record. If you opened this page from inside another app, look for "open in browser" in its menu. Chrome, Firefox, Edge and Safari can do it.'],
};
function trouble(e) {
  const [title, text] = TROUBLE[e?.name] ?? TROUBLE[e] ?? ['Oh no', `The microphone does not want to: ${e?.message ?? e}`];
  const d = dialog(title, 'error', beside('me-shrug', 'Tooooste shrugs', h('p', {}, text), h('div', { class: 'does' }, button('OK', () => d.close(), { class: 'big' }))));
}

/** Opens the microphone; the first time (or when asked) with a look at the needle. */
export async function soundCheck(ask = false) {
  if (!canRecord()) { trouble('cannot'); return false; }
  const wants = () => ({ clean: memo.get('clean', false), device: memo.get('device', '') });
  if (!ask && memo.get('checked', false)) {
    comment('Your browser may ask for the microphone. Say yes.');
    try { await studio.open(wants()); return true; } catch (e) { trouble(e); return false; }
  }
  if (B?.mode === 'rec' || B?.mode === 'count') cancel();
  const me = B;
  const text = h('p', { role: 'status' }, 'Your browser asks whether I may use the microphone. Please say yes.');
  const vu = h('div', { class: 'vu', 'data-ink': 3.4, 'data-round': 9 }, h('img', { src: 'img/ui/vu.webp', alt: 'A needle that shows how loud you are', width: 676, height: 390 }), h('span', { html: '<svg viewBox="0 0 260 150" aria-hidden="true"><line class="needle" x1="130" y1="178" x2="130" y2="44"/></svg>', style: 'display:contents' }));
  const pick = h('label', { class: 'field', hidden: true }, 'Which microphone?', h('select', { id: 'which', onchange: (e) => { memo.set('device', e.target.value); start(); } }));
  const good = button('Sounds good, let us go', () => { yes = true; d.close(); }, { class: 'big', disabled: true });
  let yes = false, heard = 0, sum = 0, top = 0;
  const d = dialog('Sound check', 'speaker', h('div', { class: 'check' }, vu, text,
    h('label', { class: 'agree' }, h('input', { type: 'checkbox', checked: memo.get('clean', false), onchange: (e) => { memo.set('clean', e.target.checked); start(); } }), 'Clean up the noise in my room. (Only if you cannot switch off the fan. It also cleans your voice a bit.)'),
    pick, h('div', { class: 'does' }, good)));
  async function start() {
    heard = sum = top = 0;
    good.disabled = true;
    try { await studio.open(wants()); } catch (e) { d.close(); trouble(e); return; }
    if (!d.open || B !== me) return studio.close();
    text.textContent = 'Now say something. Anything. What did you have for breakfast?';
    good.disabled = false;
    const all = (await navigator.mediaDevices.enumerateDevices()).filter((x) => x.kind === 'audioinput' && x.deviceId);
    pick.hidden = all.length < 2;
    $('select', pick).replaceChildren(...all.map((x, i) => h('option', { value: x.deviceId, selected: x.deviceId === studio.device }, x.label || `Microphone ${i + 1}`)));
  }
  studio.onhear = (loud, peak) => {
    if (loud > Math.max(-48, studio.floor + 10)) { heard++; sum += loud; }
    top = Math.max(top * 0.995, peak);
    if (heard < 34 || heard % 34) return;
    const mean = sum / heard;
    text.textContent = top > 0.985 ? 'Whoa, it is snowing in here! A bit further away from the microphone, please.'
      : mean < -40 ? 'I can hear you, but only just. Come closer, or turn the microphone up.'
      : studio.floor > -46 ? 'I can hear you. I can also hear your room. Is that a fan? If it cannot be switched off, tick the box below.'
      : 'Loud and clear! You sound employed already.';
    sum = heard = 0;
  };
  start();
  await new Promise((r) => d.addEventListener('close', r));
  studio.onhear = null;
  if (yes) memo.set('checked', true);
  else if (!ask) studio.close();
  return yes && studio.ready;
}
export { minutes };
