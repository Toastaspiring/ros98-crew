// A pretend GitHub, and friends to play with, in one browser tab:
//   const t = await (await import('/play/crowd.js')).crowd();
//   await t.as('zoe')      now this is Zoe's browser
//   await t.press()        presses "Take it to GitHub", and the green button there
// Your own things come back with t.end(), or when the page is loaded again.
import { crewForm } from '../js/board.js';
import { recount, refresh } from '../js/crew.js';
import { blank, clean, pack, roll } from '../js/npc.js';
import { JOBS, ORDER, SCENES } from '../js/office.js';
import { make } from '../js/sign.js';

const LINES = { hey: ['Hey hey!'], hello: ['Hi! I am new. I think.'], again: ['Oh, it is you!'], chat: ['I labelled all the cables. Now nobody can sleep.', 'The lift said hello to me. I said hello back.', 'I am saving my donut for later. Do not tell Kevin.'], work: ['Why does it work? It should not work.'], cat: ['He promoted me by sitting on my keyboard.'], melt: ['Save the donuts!'], bye: ['I am going home. Probably.'] };
const heads = { 'crew.yml': [['name', 'Name'], ['job', 'Job'], ['by', 'Made by'], ['roblox', 'Roblox avatar'], ['code', 'Code']], 'post.yml': [['words', 'The words'], ['code', 'Code']] };

export function hub() {
  const issues = [];
  return {
    issues,
    /** What GitHub makes of a form. */
    submit(url, login, more = {}) {
      const q = new URL(url).searchParams, t = q.get('template'), number = issues.length + 1;
      issues.push({ number, title: q.get('title'), state: 'open', comments: 0, labels: [{ name: t.replace('.yml', '') }, ...(more.labels ?? []).map((name) => ({ name }))], user: { login, type: 'User' }, html_url: `https://github.com/x/y/issues/${number}`, created_at: new Date().toISOString(), body: heads[t].map(([k, v]) => `### ${v}\n\n${q.get(k) || '_No response_'}\n`).join('\n') });
      return number;
    },
  };
}
export async function somebody(name, user, by, more = {}) {
  const n = roll(Object.assign(blank(), { name, job: JOBS[Math.floor(Math.random() * JOBS.length)], by }, more));
  n.look.user = user; n.look.who = by;
  for (const k of ORDER) for (let i = 0; i < SCENES[k][0]; i++) n.says[k].push({ text: LINES[k][i] });
  return clean(n);
}

export async function crowd(people = [['Builder', 156, 'max', ['in the game']], ['Robby', 1, 'zoe', ['voice recorded']], ['Shed', 261, 'sam', []]]) {
  const h = hub(), real = window.fetch, own = { ...localStorage }, shelves = {};
  let now = '';
  for (const [name, user, login, labels] of people) {
    const n = await somebody(name, user, login), pass = await make();
    h.submit(crewForm(n, await pack(n, pass)).url, login, { labels });
    shelves[login] = { 'voices.passes': JSON.stringify([pass]), 'voices.name': JSON.stringify(login), 'voices.people': JSON.stringify({ [n.id]: { ...n, touched: Date.now() - 6e4 } }), 'voices.checked': 'true' };
  }
  shelves.guest = {};
  window.fetch = (u, o) => {
    const s = String(u);
    if (!s.includes('api.github.com/repos/')) return real(u, o);
    const label = /labels=(\w+)/.exec(s)[1], page = +(/page=(\d+)$/.exec(s)?.[1] ?? 1);
    return Promise.resolve(new Response(JSON.stringify(page > 1 ? [] : h.issues.filter((i) => i.labels.some((l) => l.name === label))), { headers: { 'content-type': 'application/json' } }));
  };
  const put = (x) => { localStorage.clear(); for (const k in x) localStorage.setItem(k, x[k]); };
  const t = {
    ...h, shelves,
    async as(login) {
      if (now) shelves[now] = { ...localStorage };
      put(shelves[(now = login)]);
      document.querySelector('dialog')?.close();
      location.hash = '';
      dispatchEvent(new Event('person'));
      await refresh();
    },
    async press(find = 'a.button[href^="https://github.com/"][href*="/issues/new"]') {
      const all = [...document.querySelectorAll(find)].filter((a) => a.offsetParent);
      const stop = (e) => e.preventDefault();
      for (const a of all) { a.addEventListener('click', stop); a.click(); a.removeEventListener('click', stop); if (a.href.includes('code=')) h.submit(a.href, now); else throw new Error('too long: ' + a.href.length); }
      await refresh();
      return all.length;
    },
    recount, end() { window.fetch = real; put(own); return refresh(); },
  };
  addEventListener('pagehide', () => put(own));
  return t;
}
