// Small pieces of the page.
import { ink } from './ink.js';

export const $ = (s, root = document) => root.querySelector(s);
export const any = (list) => list[Math.floor(Math.random() * list.length)];
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
export const minutes = (s) => (s < 50 ? `${Math.max(1, Math.round(s))} seconds` : s < 90 ? '1 minute' : `${Math.round(s / 60)} minutes`);

/** Builds a piece of the page. Text stays text; `html` is only for our own words. */
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (k.startsWith('aria-') && v != null) { e.setAttribute(k, v); continue; }
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(3).filter((k) => k != null && k !== false && k !== ''));
  return e;
}
export const icon = (name, size = 30) => h('img', { src: `img/ui/${name}.webp`, alt: '', width: size, height: size });
export const button = (text, onclick, more = {}) => h('button', { type: 'button', onclick, 'data-ink': 3, 'data-round': 12, 'data-boil': true, ...more, class: 'button ' + (more.class ?? '') }, text);
export const TAIL = '<svg class="tail" viewBox="0 0 48 44" aria-hidden="true"><path class="in" d="M-5 3L43 13L-5 39Z"/><path class="edge" d="M-1 4C14 5 30 8 44 13C30 20 14 30-1 38"/></svg>';

export function dialog(title, pic, ...body) {
  const d = h('dialog', { class: 'win', 'data-ink': 4.2, 'aria-label': title },
    h('div', { class: 'title', 'data-ink': 3.4, 'data-under': true }, icon(pic), h('h2', {}, title),
      h('span', { class: 'knobs' }, h('button', { type: 'button', 'aria-label': 'Close', onclick: () => d.close() }, '×'))),
    h('div', { class: 'body' }, ...body));
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.append(d);
  d.showModal();
  ink(d);
  return d;
}
export const beside = (pic, alt, ...kids) => h('div', { class: 'with' }, h('img', { src: `img/${pic}.webp`, alt }), h('div', {}, ...kids));

/** Five steps from one end to the other. */
export function pips(value, onchange, { label, left, right, names } = {}) {
  const set = (n, tell) => { [...row.children].forEach((b, i) => { b.setAttribute('aria-checked', i === n); b.tabIndex = i === n ? 0 : -1; b.classList.toggle('on', i <= n); }); if (tell) onchange(n); };
  const row = h('span', { class: 'pips', role: 'radiogroup', 'aria-label': label }, [0, 1, 2, 3, 4].map((i) => h('button', { type: 'button', role: 'radio', 'aria-label': names?.[i] ?? `${i + 1} of 5`, title: names?.[i], onclick: () => set(i, true) })));
  row.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = Math.max(0, Math.min(4, [...row.children].findIndex((b) => b.tabIndex === 0) + d)); set(n, true); row.children[n].focus(); });
  set(value);
  return h('div', { class: 'scale' }, label && h('span', { class: 'name' }, label), h('small', {}, left), row, h('small', {}, right));
}

/** Things to choose from: one, or up to `most`. entries: [key, name, hint] */
export function chips(entries, chosen, onchange, { most = 1, label } = {}) {
  const on = new Set(chosen);
  const box = h('div', { class: 'chips', role: 'group', 'aria-label': label }, entries.map(([k, name, hint]) => h('button', { type: 'button', 'data-k': k, 'data-ink': 2.5, 'data-round': 10, onclick: () => {
    if (most === 1) { on.clear(); on.add(k); } else if (on.has(k)) on.delete(k); else { if (on.size >= most) on.delete([...on][0]); on.add(k); }
    draw(); onchange([...on]);
  } }, h('b', {}, name), hint && h('small', {}, hint))));
  const draw = () => { for (const b of box.children) b.setAttribute('aria-pressed', on.has(b.dataset.k)); };
  draw();
  return box;
}
