// The staff pass on the table: copy it, bring another one, and find one's people with it.
import { people, recount, refresh } from './crew.js';
import { mine, take, written } from './key.js';
import { clean } from './npc.js';
import { drafts } from './shelf.js';
import { button, copy, dialog, h, icon } from './ui.js';

/** Those on the board who belong to the pass of this browser, but are not in it. */
export const lost = () => people().filter((p) => mine([p.pub, ...p.was]) && !drafts.get(p.npc.id));
export function fetchHome(list = lost()) {
  for (const p of list) drafts.save(clean(p.npc));
  if (list.length) dispatchEvent(new Event('person'));
  return list;
}

export async function showPass(note = '') {
  const code = await written(), say = h('p', { role: 'status', class: 'fine' }, note), input = h('input', { placeholder: 'PASS98...', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Another staff pass' });
  const d = dialog('Staff pass', 'key', h('div', { class: 'with small-pic' }, icon('key', 84), h('div', {},
    h('p', {}, 'This is the key to your people. It was made in this browser, and nobody else has it. Whoever has it can change them, so do not give it to anybody. Especially not to Kevin.'),
    h('div', { class: 'does' }, button('Copy it', async (e) => { const b = e.currentTarget; b.firstChild.data = (await copy(code)) ? 'Copied! Put it somewhere safe' : 'Your browser does not let me'; }, { class: 'big' })))),
  h('div', { class: 'way' }, h('h3', {}, 'You have one already?'), h('p', {}, 'From your other device, for example. Paste it here, and your people come along.'),
    h('div', { class: 'ask' }, input, button('Use this one', async () => {
      if (!(await take(input.value))) { say.textContent = 'That is not a staff pass. It looks more like a library card.'; return; }
      await refresh();
      const home = fetchHome();
      await recount();
      say.textContent = home.length ? `Welcome back! ${home.map((p) => p.name).join(' and ')} moved into this browser. (The recordings did not: they stay where you made them.)` : 'That is your pass now. Nobody on the board belongs to it yet.';
      input.value = '';
    })), say));
  return d;
}
