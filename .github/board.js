// The robot at the reception. Whenever something happens to an issue it reads all of them with the same rules as the site
// (js/board.js). Then it tidies up: new versions of a person go into the form of that person, every conversation gets one
// issue of its own with the newest letter in it, and the forms that brought them are closed. It keeps the list in the
// README and in data/board.json, and has a word for everybody who is new or has post.
import { readFileSync, writeFileSync } from 'node:fs';
import { DESKS, LABEL, POST, REPO, crewText, desks, fold, labels, postText, readBoard } from '../js/board.js';
import { find } from '../js/code.js';
import { open as openLetter } from '../js/post.js';

const repo = process.env.GITHUB_REPOSITORY ?? REPO, owner = REPO.split('/')[0], dry = process.argv.includes('--dry'), SITE = 'https://toastaspiring.github.io/ros98-crew';
async function api(path, method = 'GET', body) {
  if (dry && method !== 'GET') { console.log(method, path, JSON.stringify(body)); return { number: 0 }; }
  const r = await fetch(`https://api.github.com/repos/${repo}${path}`, { method, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) });
  if (!r.ok && r.status !== 404) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
  return r.status === 204 || r.status === 404 ? null : r.json();
}
async function all(label) {
  const out = [];
  for (let page = 1; page < 11; page++) { const some = await api(`/issues?labels=${label}&state=all&per_page=100&page=${page}`); out.push(...some); if (some.length < 100) break; }
  return out;
}

const data = JSON.parse(readFileSync('data/cast.json', 'utf8')), temps = new Map(data.cast.map((c) => [c.id, c.name]));
const issues = [...new Map([...(await all(LABEL)), ...(await all(POST))].filter((i) => !i.pull_request).map((i) => [i.number, i])).values()], issue = (n) => issues.find((i) => i.number === n);
const board = await readBoard(issues, temps), people = [...board.crew, ...board.waiting], seats = desks(board.crew, [...temps.values()]);

// what people wrote must not turn into links or markup
const md = (s) => String(s).replace(/([\\`*_{}[\]()#+\-.!|<>~@])/g, '\\$1');
const say = (n, text) => api(`/issues/${n}/comments`, 'POST', { body: text }), silent = (n) => issue(n)?.state === 'open' && issue(n).comments === 0;
const close = (n) => api(`/issues/${n}`, 'PATCH', { state: 'closed' }), done = new Set();
/** A form that has been dealt with. */
async function file(n, text) { if (done.has(n) || issue(n)?.state !== 'open') return; done.add(n); await say(n, text); await close(n); }
async function mark(n, want, others) {
  const has = labels(issue(n) ?? { labels: [] });
  if (want && !has.includes(want)) await api(`/issues/${n}/labels`, 'POST', { labels: [want] });
  for (const l of others) if (l !== want && has.includes(l)) await api(`/issues/${n}/labels/${encodeURIComponent(l)}`, 'DELETE');
}
/** Calls somebody, when they came with an account of their own. */
const HIDDEN = 'Olga is reading this one', hide = (n, code) => (issue(n).title === HIDDEN ? null : api(`/issues/${n}`, 'PATCH', { title: HIDDEN, body: `### Code\n\n\`\`\`text\n${code}\n\`\`\`\n` }));
const call = (login, robot) => (login && login !== owner && !robot ? `@${login} ` : '');
const callFor = (id, first) => { const p = people.find((x) => x.npc.id === id); return p ? call(p.login, p.robot) : id ? '' : call(first?.login); };

// ------------------------------------------------------------------ people
for (const c of board.changes) {
  const p = c.of;
  if (find('R98', issue(p.issue).body)[0] !== p.code) { await api(`/issues/${p.issue}`, 'PATCH', { title: p.name, body: crewText(p.npc, p.code) }); issue(p.issue).body = crewText(p.npc, p.code); }
  await file(c.issue, p.gone ? `**Pat, front desk:** Oh no! We will miss **${md(p.name)}**. The desk is free again. The boss did not look up, but I think he knows.` : `**Pat, front desk:** Noted! **${md(p.name)}** has changed, and everybody can see it. (It is all in number ${p.issue} now, so I close this one.)`);
}
for (const p of board.left) if (issue(p.issue).state === 'open') await close(p.issue);
// (Tooooste has let them in after all)
for (const p of people) if (issue(p.issue).title === HIDDEN) await api(`/issues/${p.issue}`, 'PATCH', { title: p.name, body: crewText(p.npc, p.code) });
for (const { person: p, instead } of seats) if (p && silent(p.issue)) await say(p.issue, `**Pat, front desk:** Welcome to Beige Systems, love! Coats on the left, cat on the right, mind the bell. **${md(p.name)}** gets the desk of ${instead}. (${instead} took it well.)\n\nWhat happens now? Send Tooooste your file on Discord, if you have not done that yet. When the voice is here, this gets the label \`voice recorded\`, and when ${md(p.name)} has moved in, \`in the game\`.\n\nYou can change everything whenever you like: open [the site](${SITE}) in the same browser. Changed your mind? Close this issue, and the desk is free again. No hard feelings.`);
for (const p of board.waiting) if (silent(p.issue)) await say(p.issue, `**Pat, front desk:** Oh dear, every desk is taken! ${md(p.name)} is on the waiting list now. It is in the kitchen, next to the donuts. There are worse places.`);
for (const p of board.crew) if (labels(issue(p.issue)).includes('waiting list')) await say(p.issue, `**Pat, front desk:** Good news! Somebody left, and **${md(p.name)}** has a desk now. Bring your mug.`);
for (const p of board.odd) {
  if (p.why === 'rude') await hide(p.issue, p.code);
  if (silent(p.issue)) await say(p.issue, p.why === 'name' ? `**Olga, testing:** There is a **${md(p.name)}** here already. Suspicious. Please choose another name in the wizard and send the form again. I keep my eyes on both of you.`
    : p.why === 'rude' ? `**Olga, testing:** I read everything before it goes on the board. One thing in here would turn into ##### in Roblox, so I took the words away and kept the code. Please say it differently and send the form again. (I am wrong sometimes. Rarely. Then Tooooste can put the label \`let them in\` here.)`
    : p.why === 'key' ? `**Olga, testing:** This wants to change **${md(p.of.name)}**, but it was signed with a different staff pass. So nothing happens. Is it you, on another device? Then bring your pass along (Start menu, "My staff pass"), or send it from the GitHub account that signed the contract. If Tooooste knows you, he can put the label \`let them in\` here.`
    : `**Olga, testing:** This form has no code, or a broken one. The wizard on ${SITE} makes one for you: last step, "Put me on the list".`);
  await mark(p.issue, 'needs a fix', ['waiting list']);
}
for (const p of board.waiting) await mark(p.issue, 'waiting list', ['needs a fix']);
for (const p of board.crew) await mark(p.issue, '', ['needs a fix', 'waiting list']);

// ------------------------------------------------------------------ the post: one issue for each conversation
const homes = new Map(), inside = new Map(), alive = new Set(board.threads.map((t) => t.id));
for (const i of issues.sort((a, b) => a.number - b.number)) {
  const ids = [...new Set((await Promise.all(find('T98', i.body).map((c) => openLetter(c)))).filter(Boolean).map((o) => o.letter.id))];
  inside.set(i.number, ids);
  if (labels(i).includes(POST) && ids.length === 1 && alive.has(ids[0]) && !homes.has(ids[0])) homes.set(ids[0], i);
}
const STATE = { ask: 'waiting for an answer', yes: 'deal', no: 'no thanks' };
for (const t of board.threads) {
  const l = t.letter, home = homes.get(t.id), text = postText({ letter: l, code: t.code, names: t.names }, data.scenes), names = t.names.map(md), me = names[l.by], you = names[1 - l.by], temp = temps.has(l.b.id);
  const what = l.kind === 'line' ? `a line for **${names[1]}**` : 'a conversation', moved = home && find('T98', home.body)[0] !== t.code;
  let n = home?.number;
  if (!home) n = (await api('/issues', 'POST', { title: text.title, body: text.body, labels: [POST, STATE[t.state]] })).number;
  else {
    if (moved) await api(`/issues/${n}`, 'PATCH', { title: text.title, body: text.body, ...(t.state === 'no' ? {} : { state: 'open' }) });
    // whoever is in the game says the old words until somebody has moved the new ones in, too
    await mark(n, STATE[t.state], [...Object.values(STATE), ...(moved ? ['in the game'] : [])]);
  }
  t.from = { ...t.from, issue: n, url: `https://github.com/${repo}/issues/${n}`, done: t.from.done && !moved };
  if (home && !moved && !silent(n)) continue;
  const id = l.by ? l.a.id : l.b.id, open = `[Open the post](${SITE}/#post)`;
  await say(n, t.state === 'yes' ? (temp ? `**Pat, front desk:** ${names[1]} says yes to everything, bless. ${l.kind === 'line' ? 'Tooooste reads it before it goes into the game.' : `You can record your half now. Tooooste reads it before it goes into the game.`}` : `${callFor(id, t.first)}**Pat, front desk:** It is a deal! ${l.kind === 'line' ? `**${names[1]}** says that now.` : `**${names[0]}** and **${names[1]}** can record their halves. ${open}`}`)
    : t.state === 'no' ? `${callFor(id, t.first)}**Pat, front desk:** **${me}** said no, thanks. Politely. No hard feelings, I file it under "maybe in spring".`
    : `${callFor(id, t.first)}**Pat, front desk:** Post for **${you}**! ${l.rev > 1 ? `**${me}** says: yes, but... and changed something.` : `**${me}** suggests ${what}.`} ${open} to say "Deal!", "No, thanks", or "Yes, but...".`);
  if (t.state === 'no') await close(n);
}
// the forms that brought them, and letters that do not count
const whose = (n) => [...homes.values()].some((h) => h.number === n);
for (const r of board.returned) {
  if (whose(r.issue) || people.some((p) => p.issue === r.issue)) continue; // (a person who brought a strange letter stays a person)
  if (r.why === 'rude' && issue(r.issue)?.state === 'open') await hide(r.issue, r.code);
  await file(r.issue, r.why === 'rude' ? '**Olga, testing:** I opened this letter, and closed it again quickly. Something in it would turn into ##### in Roblox. Please say it differently.' : r.why === 'late' ? '**Pat, front desk:** This came too late, the letter has changed in the meantime. Open the post on the site to see the newest one.' : `**Olga, testing:** This letter says it is from **${md(r.letter.by ? r.letter.b.name : r.letter.a.name)}**, but it was signed by somebody else. Nice try. I kept the envelope.`);
}
for (const i of issues) if (labels(i).includes(POST) && !labels(i).includes(LABEL) && i.state === 'open' && !whose(i.number)) await file(i.number, inside.get(i.number).length ? '**Pat, front desk:** Sorted! Every letter is in its own pigeonhole now.' : `**Olga, testing:** There is no letter in this envelope. The site writes them for you: ${SITE}/#post`);

// ------------------------------------------------------------------ the list
const WORD = { new: 'signed, voice on its way', recorded: 'voice is here', 'in the game': '**in the game**' }, free = seats.filter((d) => d.temp).length, talks = board.threads.filter((t) => t.letter.kind === 'talk'), deals = talks.filter((t) => t.state === 'yes').length, open = talks.filter((t) => t.state === 'ask').length;
const rows = seats.map((d, i) => (d.person ? `| ${i + 1} | **[${md(d.person.name)}](${d.person.url})** | ${md(d.person.job)} | ${md(d.person.by)} | ${WORD[d.person.state]} |` : `| ${i + 1} | *${d.temp}* | *placeholder* | | free |`));
const table = [`${free ? `**${free} of ${DESKS} desks are free.**` : `**All ${DESKS} desks are taken.**`}${board.waiting.length ? ` ${board.waiting.length} waiting in the kitchen: ${board.waiting.map((p) => md(p.name)).join(', ')}.` : ''}`, '', '| Desk | Name | Job | Made by | |', '| --: | --- | --- | --- | --- |', ...rows, ...(deals || open ? ['', `[Conversations](https://github.com/${REPO}/issues?q=label%3Apost): ${deals} agreed${open ? `, ${open} still being argued about` : ''}.`] : [])].join('\n');
const readme = readFileSync('README.md', 'utf8'), next = readme.replace(/(<!-- board -->)[\s\S]*(<!-- \/board -->)/, (_, a, b) => `${a}\n${table}\n${b}`);
if (next !== readme) writeFileSync('README.md', next);
writeFileSync('data/board.json', JSON.stringify(fold(board), null, 1) + '\n');
console.log(`${board.crew.length} at a desk, ${board.waiting.length} waiting, ${board.odd.length} odd, ${board.threads.length} letters, ${board.returned.length} returned`);
