// Fills the board with invented people, to see what it looks like: (await import('/test/crowd.js')).crowd()
import { LABEL } from '../js/board.js';
import { blank, pack, roll } from '../js/npc.js';
import { JOBS, ORDER, SCENES } from '../js/office.js';
export async function crowd(people = [['Builder', 156, 'x1'], ['Robby', 1, 'x2'], ['Shed', 261, 'x3']], labels = [['crew', 'in the game'], ['crew', 'voice recorded'], ['crew']]) {
  const list = await Promise.all(people.map(async ([name, user, by], i) => {
    const n = roll(Object.assign(blank(), { name, job: JOBS[i * 7], by, seat: i === 1 ? 'Mo' : '' })); n.look.user = user;
    for (const k of ORDER) for (let j = 0; j < SCENES[k][0]; j++) n.says[k].push({ text: `I am ${name}, and this is what I say (${k}).` });
    const code = await pack(n);
    return { number: i + 1, title: name, state: 'open', labels: labels[i % 3], user: { login: by }, html_url: 'https://github.com/x', created_at: '2026-12-27T12:00:00Z', body: `### Name\n\n${name}\n\n### Job\n\n${n.job}\n\n### Made by\n\n${by}\n\n### Roblox avatar\n\n${user}\n\n### Code\n\n${code}\n` };
  }));
  const real = window.fetch;
  window.fetch = (u, o) => (String(u).includes(`issues?labels=${LABEL}`) ? Promise.resolve(new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json' } })) : real(u, o));
  dispatchEvent(new Event('list'));
}
