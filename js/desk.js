// Tooooste's desk: every announcement that waits, to listen to, and his yes or no. The door is only politeness, so that nobody
// hears them too early: what counts in the end is that the answer comes from his GitHub account (.github/air.js).
import { air, player, tune } from './air.js';
import { open } from './call.js';
import { people } from './crew.js';
import { loudspeaker, office } from './ear.js';
import { ink } from './ink.js';
import { mine } from './key.js';
import { callForm, decisionForm, fetchDesk, print } from './onair.js';
import { memo } from './shelf.js';
import { showPass } from './staff.js';
import { $, any, beside, button, copy, h, icon, many } from './ui.js';

const BOSS = 2; // the number of his own person on the board
const DOOR = 'bfa289939ae8e0d30fcdb705f50a77fb92c12dfd153084b9f87cf42d5698588e'; // the fingerprint of the word in his own link
const finger = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

let key = memo.get('desk', '') && (await finger(memo.get('desk', ''))) === DOOR;
/** Whether this is his browser: it has his staff pass, or came through his link once. */
export const his = () => { const p = people().find((x) => x.issue === BOSS); return key || (!!p && mine([p.pub, ...p.was].filter(Boolean))); };
export async function knock(word) {
  if (!word || (await finger(word)) !== DOOR) return false;
  memo.set('desk', word);
  key = true;
  return true;
}

let D = null;
const said = () => memo.get('desk.said', {}); // number -> { yes, why, print, went }
const keep = (n, d) => { const x = said(); if (d) x[n] = d; else delete x[n]; memo.set('desk.said', x); };
export function leaveDesk() { if (D) { loudspeaker.stop(); D = null; } }

export async function openDesk(root) {
  leaveDesk();
  const me = (D = { root, list: null, files: [] });
  const list = h('ol', { class: 'desk' }), extra = h('span', { class: 'extra' }), foot = h('div', { class: 'foot decide' }), more = h('div', {});
  Object.assign(me, { list_: list, extra, foot, more });
  root.replaceChildren(h('section', { class: 'win', 'data-ink': 4.2, 'aria-label': "Tooooste's desk" },
    h('div', { class: 'title', 'data-ink': 3.4, 'data-under': true }, icon('speaker'), h('h1', {}, "Tooooste's desk"), extra, h('span', { class: 'knobs' }, h('a', { href: '#air', 'aria-label': 'Back', title: 'Back' }, '×'))),
    h('div', { class: 'on-desk' }, list, more, foot)));
  ink(root);
  if (!his()) {
    foot.hidden = true;
    list.replaceWith(beside('me-point', 'Tooooste points at you', h('p', { class: 'lead' }, 'Stop! This is my desk.'), h('p', {}, 'Here I listen to the announcements before anybody else does. If you have made one, it is in this pile, and I promise that I am nice.'), h('p', { class: 'fine' }, 'You are me? Then bring your staff pass, or come in through your own link.'), h('div', { class: 'does' }, h('a', { class: 'button big', href: '#air', 'data-ink': 3.4, 'data-round': 12, 'data-boil': true }, 'Sorry! Going back'), button('My staff pass', () => showPass()))));
    ink(root);
    return;
  }
  list.replaceChildren(h('li', { class: 'fine' }, 'Asking GitHub what is on the pile...'));
  try { me.list = await fetchDesk(); } catch { me.list = null; }
  if (D !== me) return;
  // (what the robot has filed does not need an answer any more)
  if (me.list) for (const n of Object.keys(said())) if (!me.list.some((x) => x.issue === +n) && !air.on.some((x) => x.issue === +n)) keep(n);
  for (const x of me.list ?? []) x.print = await print(x.code);
  draw();
}

/** One announcement on the pile. x: { issue, call, login, code, print } or, from a file, without a number */
function paper(x) {
  const c = x.call, d = x.issue ? said()[x.issue] : x.said, now = d && (!d.print || d.print === x.print) ? d : null, horn = h('img', { class: 'horn', src: 'img/ui/horn.webp', alt: '' });
  const set = (v) => { if (x.issue) keep(x.issue, v && { ...v, print: x.print }); else x.said = v; draw(); };
  const why = h('input', { maxlength: 160, value: now?.why ?? '', placeholder: 'Why? They read this. (You can leave it empty)', 'aria-label': 'Why not', oninput: () => { const v = { yes: false, why: why.value }; if (x.issue) keep(x.issue, { ...v, print: x.print }); else x.said = v; foot(); } });
  office(c.sound, c.id).catch(() => {}); // (so that it is ready when he presses the button)
  return h('li', { class: `paper ${now ? (now.yes ? 'yes' : 'no') : ''} ${now?.went ? 'went' : ''}`, 'data-ink': 3, 'data-round': 15 },
    h('div', { class: 'top' }, player(c.id, c.words, async () => c.sound, { horn }), h('div', {}, h('p', { class: 'quoted' }, `"${c.words}"`), h('p', { class: 'fine' }, 'by ', h('b', {}, c.by), `, ${c.seconds.toFixed(1)} seconds. `, x.issue ? h('a', { href: x.url, target: '_blank', rel: 'noopener' }, `Number ${x.issue}`) : 'From a file', x.login ? `, sent by ${x.login}` : '')), horn),
    h('div', { class: 'does' }, button('Yes, on the air', () => set(now?.yes ? null : { yes: true, why: '' }), { class: 'say-yes', 'aria-pressed': !!now?.yes }), x.issue ? button('No, thanks', () => set(now && !now.yes ? null : { yes: false, why: '' }), { class: 'say-no', 'aria-pressed': !!now && !now.yes }) : button('Throw it away', () => { D.files = D.files.filter((f) => f !== x); draw(); }), now?.went && h('span', { class: 'fine' }, 'Sent. Pat is filing it.')),
    now && !now.yes && h('div', { class: 'field' }, why),
    !x.issue && now?.yes && h('div', { class: 'does' }, h('a', { class: 'button big', href: callForm(c, x.code).url, target: '_blank', rel: 'noopener', 'data-ink': 3.4, 'data-round': 12, 'data-boil': true, onclick: () => { copy(x.code); x.said = { yes: true, went: true }; setTimeout(draw, 60); } }, 'Take it to GitHub'), h('span', { class: 'fine' }, 'The sound is copied when you click. There: into the last field, paste, green button. From your account it goes on the air at once.')));
}

/** The decisions that still have to go to GitHub, and the button for it. */
function foot() {
  const all = Object.entries(said()).filter(([, d]) => !d.went).map(([n, d]) => ({ issue: +n, ...d })), go = h('a', { class: 'button big', href: decisionForm(all), target: '_blank', rel: 'noopener', 'data-ink': 3.4, 'data-round': 12, 'data-boil': true, onclick: () => { for (const d of all) keep(d.issue, { yes: d.yes, why: d.why, print: d.print, went: Date.now() }); setTimeout(() => { if (D) draw('GitHub has opened, with everything filled in. Press the green button there, and Pat does the rest. In a minute it is done.'); }, 60); setTimeout(async () => { await tune(); if (D) openDesk(D.root); }, 60000); } }, all.length > 1 ? `Send my ${all.length} decisions` : 'Send my decision');
  D.foot.replaceChildren(...(all.length ? [h('p', {}, `${many(all.filter((d) => d.yes).length, 'yes', 'yes')}, ${many(all.filter((d) => !d.yes).length, 'no', 'no')}. They count as soon as they are on GitHub.`), go] : D.note ? [h('p', {}, D.note)] : []));
  D.foot.hidden = !D.foot.childNodes.length;
  ink(D.foot);
}

function draw(note) {
  if (!D) return;
  loudspeaker.stop();
  D.note = note ?? D.note;
  const { list, files } = D, n = (list?.length ?? 0) + files.length;
  D.extra.textContent = list ? (n ? `${n} to listen to` : 'all done') : '';
  D.list_.replaceChildren(...files.map(paper), ...(list ?? []).map(paper), ...(!list ? [h('li', { class: 'fine' }, 'GitHub does not answer. It lets me ask 60 times an hour, and then it is offended. Try again a bit later.')] : !n ? [h('li', { class: 'empty' }, any(['The pile is empty. Have a donut.', 'Nothing to listen to. The boss is lying on the desk anyway.', 'All done! You can go home. (You are home.)']))] : []));
  // files that came over Discord, and what is on the air already
  const pick = h('input', { type: 'file', accept: '.txt,text/plain', multiple: true, hidden: true, onchange: () => take([...pick.files]) }), off = air.on.filter((x) => x.issue);
  D.more.replaceChildren(...[
    h('div', { class: 'way drop', ondragover: (e) => e.preventDefault(), ondrop: (e) => { e.preventDefault(); take([...e.dataTransfer.files]); } }, h('h3', {}, 'Somebody sent you a file?'), h('p', {}, 'Drop it here, or pick it. Then it lies on the pile, like the others.'), h('div', { class: 'does' }, button('Pick a file', () => pick.click()), pick)),
    off.length > 0 && h('details', { class: 'way' }, h('summary', {}, `On the air (${off.length})`), h('ul', { class: 'offs' }, off.map((x) => { const d = said()[x.issue]; return h('li', {}, h('span', {}, `"${x.words}" `, h('small', {}, `by ${x.by}${x.game ? ', in the game' : ''}`)), button(d ? (d.went ? 'Sent' : 'Leave it') : 'Take it off', () => { keep(x.issue, d ? null : { yes: false, why: '' }); draw(); })); })))].filter(Boolean));
  foot();
  ink(D.root);
}
async function take(files) {
  for (const f of files) {
    const o = f.size < 2e5 ? await open(await f.text()) : null;
    if (!D) return;
    if (o && !D.files.some((x) => x.call.id === o.call.id)) D.files.unshift({ ...o, print: await print(o.code) });
    D.note = o ? '' : `"${f.name}" is not an announcement, or it is broken. Ask for it again.`;
  }
  draw();
}
