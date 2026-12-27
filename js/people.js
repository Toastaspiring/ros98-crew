// The card of a person, on the board and in the maker.
import { NOBODY, portrait } from './faces.js';
import { describe } from './npc.js';
import { h } from './ui.js';

export const COLORS = ['#ffd04a', '#ff8a66', '#8fd0f5', '#8c93d8', '#ffa3c7', '#e3cfa4', '#b99af5', '#ffb455', '#8ea2f5', '#9fe0b8', '#dbe56b', '#7fd6de', '#d3c1fb', '#5ecfbf', '#ffc2a8', '#ff9b9b'];
// what floats behind them comes from what they like most
const BEHIND = { donuts: 'kevin', fridge: 'kevin', coffee: 'ana', meeting: 'ana', copy: 'ben', water: 'ben', servers: 'mo', sofa: 'dana', whiteboard: 'priya', faces: 'priya', book: 'walt', armchair: 'walt', board: 'walt', arcade: 'zoe', beans: 'zoe', roof: 'luis', walk: 'luis', window: 'mina', stool: 'ana', front: 'pat', shredder: 'olga', vending: 'olga', microwave: 'rob', toaster: 'rob', work: 'rob', fish: 'dana', phone: 'tim', plants: 'ivy', radio: 'finn', cat: 'everybody' };
export const behind = (npc) => { const top = Object.entries(npc.likes ?? {}).filter(([k, v]) => v > 2 && BEHIND[k]).sort((a, b) => b[1] - a[1])[0]; return top ? BEHIND[top[0]] : 'everybody'; };
export const paint = (color, pattern) => `--c:${color};--behind:url("${new URL(`img/ui/behind-${pattern}.webp`, document.baseURI)}")`;
const STAMP = { recorded: 'recorded', 'in the game': 'game' };

/** Only the face of somebody (crew.js: who). */
export function face(w, more = {}) {
  const i = h('img', { src: w.face ?? (typeof w.picture === 'string' ? w.picture : NOBODY), alt: '' });
  if (typeof w.picture !== 'string') w.picture.then((src) => { i.src = src; });
  return h('span', { ...more, class: `face ${w.face ? 'cut ' : ''}${more.class ?? ''}`, style: `--c:${w.color}` }, i);
}

/** picture: an address, or a promise of one */
export function badge({ id, name, job, text, color, pattern, picture, state, foot, href, onclick, temp, mine }) {
  const who = h('img', { class: 'who' + (typeof picture === 'string' ? '' : ' waits'), src: typeof picture === 'string' ? picture : NOBODY, alt: '' });
  if (typeof picture !== 'string') picture.then((src) => { who.src = src; who.classList.remove('waits'); });
  const inside = [
    h('div', { class: 'photo' }, who, STAMP[state] && h('img', { class: 'stamp', src: `img/ui/stamp-${STAMP[state]}.webp`, alt: state })),
    h('div', { class: 'about' }, h('h3', {}, name), h('p', { class: 'job' }, job), h('p', { class: 'tag' }, text), foot && h('p', { class: 'size' }, foot))];
  return h('li', { class: 'card' + (temp ? ' temp' : ' real') + (mine ? ' mine' : ''), 'data-id': id, style: paint(color, pattern), 'data-ink': 3.6, 'data-round': 17, 'data-boil': true },
    href ? h('a', { href }, inside) : onclick ? h('button', { type: 'button', onclick }, inside) : h('div', {}, inside));
}

export const npcBadge = (npc, more = {}) => badge({ id: npc.id, name: npc.name || 'No name yet', job: npc.job || 'no job yet', text: npc.about || describe(npc), color: COLORS[npc.tint], pattern: behind(npc), picture: portrait(npc.look), ...more });
