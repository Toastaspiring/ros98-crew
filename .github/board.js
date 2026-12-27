// The robot at the reception. Whenever something happens to an issue it reads all of them, works out who has a desk
// (with the same rules as the site, js/board.js), keeps the list in the README and in data/board.json,
// and says hello to whoever is new.
import { readFileSync, writeFileSync } from 'node:fs';
import { DESKS, LABEL, desks, readBoard } from '../js/board.js';
import { pack } from '../js/npc.js';

const repo = process.env.GITHUB_REPOSITORY, dry = process.argv.includes('--dry');
async function api(path, method = 'GET', body) {
  if (dry && method !== 'GET') return console.log(method, path, JSON.stringify(body));
  const r = await fetch(`https://api.github.com/repos/${repo}${path}`, { method, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) });
  if (!r.ok && r.status !== 404) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
  return r.status === 204 || r.status === 404 ? null : r.json();
}

const cast = JSON.parse(readFileSync('data/cast.json', 'utf8')).cast, temps = cast.map((c) => c.name);
const issues = [];
for (let page = 1; page < 6; page++) { const some = await api(`/issues?labels=${LABEL}&state=all&per_page=100&page=${page}`); issues.push(...some); if (some.length < 100) break; }

const board = await readBoard(issues, temps), seats = desks(board.crew, temps);
// (what people wrote must not turn into links or markup)
const md = (s) => String(s).replace(/([\\`*_{}[\]()#+\-.!|<>~])/g, '\\$1');
const STATE = { new: 'signed, voice on its way', recorded: 'voice is here', 'in the game': '**in the game**' };

const rows = seats.map((d, i) => (d.person ? `| ${i + 1} | **[${md(d.person.name)}](${d.person.url})** | ${md(d.person.job)} | ${md(d.person.by)} | ${STATE[d.person.state]} |` : `| ${i + 1} | *${d.temp}* | *placeholder* | | free |`));
const free = seats.filter((d) => d.temp).length;
const table = [`${free ? `**${free} of ${DESKS} desks are free.**` : `**All ${DESKS} desks are taken.**`}${board.waiting.length ? ` ${board.waiting.length} waiting in the kitchen: ${board.waiting.map((p) => md(p.name)).join(', ')}.` : ''}`, '', '| Desk | Name | Job | Made by | |', '| --: | --- | --- | --- | --- |', ...rows].join('\n');
const readme = readFileSync('README.md', 'utf8'), next = readme.replace(/(<!-- board -->)[\s\S]*(<!-- \/board -->)/, `$1\n${table}\n$2`);
if (next !== readme) writeFileSync('README.md', next);
const list = await Promise.all(board.crew.map(async (p) => ({ name: p.name, job: p.job, by: p.by, state: p.state, issue: p.issue, url: p.url, since: p.since, code: await pack(p.npc) })));
writeFileSync('data/board.json', JSON.stringify({ crew: list }, null, 1) + '\n');
console.log(`${board.crew.length} at a desk, ${board.waiting.length} waiting, ${board.odd.length} odd`);

// labels say what the list says
for (const [list, label, on] of [[board.odd, 'needs a fix', true], [board.waiting, 'waiting list', true], [board.crew, 'needs a fix', false], [board.crew, 'waiting list', false]]) for (const p of list) {
  const has = issues.find((i) => i.number === p.issue).labels.some((l) => l.name === label);
  if (on && !has) await api(`/issues/${p.issue}/labels`, 'POST', { labels: [label] });
  if (!on && has) await api(`/issues/${p.issue}/labels/${encodeURIComponent(label)}`, 'DELETE');
}

// a word for everybody nobody has talked to yet, and for those who got a desk because somebody left
const say = (issue, text) => api(`/issues/${issue}/comments`, 'POST', { body: text });
const silent = (p) => { const i = issues.find((x) => x.number === p.issue); return i.state === 'open' && i.comments === 0; };
for (const { person: p, instead } of seats) if (p && silent(p)) await say(p.issue, `**Pat, front desk:** Welcome to Beige Systems, love! Coats on the left, cat on the right, mind the bell. **${md(p.name)}** gets the desk of ${instead}. (${instead} took it well.)\n\nWhat happens now? Send Tooooste your file on Discord, if you have not done that yet. When the voice is here, this gets the label \`voice recorded\`, and when ${md(p.name)} has moved in, \`in the game\`.\n\nChanged your mind? Close this issue, and the desk is free again. No hard feelings.`);
for (const p of board.waiting) if (silent(p)) await say(p.issue, `**Pat, front desk:** Oh dear, every desk is taken! ${md(p.name)} is on the waiting list now. It is in the kitchen, next to the donuts. There are worse places.`);
for (const p of board.odd) if (silent(p)) await say(p.issue, p.why === 'name' ? `**Olga, testing:** There is a **${md(p.name)}** here already. Suspicious. Please choose another name in the wizard and send the form again. I keep my eyes on both of you.` : '**Olga, testing:** This form has no code, or a broken one. The wizard on https://toastaspiring.github.io/ros98-crew makes one for you: last step, "Put me on the list".');
for (const p of board.crew) if (issues.find((i) => i.number === p.issue).labels.some((l) => l.name === 'waiting list')) await say(p.issue, `**Pat, front desk:** Good news! Somebody left, and **${md(p.name)}** has a desk now. Bring your mug.`);
