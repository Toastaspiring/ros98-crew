// The robot at the loudspeaker. It opens every announcement that comes in, puts it on Tooooste's desk, and does what he says:
// a yes brings the sound into data/air/ and the words onto the site, a no takes everything away again. It works with the same rules
// as the site (js/onair.js). Yes and no only count when they come from the owner of the project.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { REPO, labels } from '../js/board.js';
import { bad, long } from '../js/call.js';
import { CALL, DECISION, FIX, GAME, OWNER, STATE, answer, callText, decisions, print, read } from '../js/onair.js';

const repo = process.env.GITHUB_REPOSITORY ?? REPO, dry = process.argv.includes('--dry'), SITE = 'https://toastaspiring.github.io/ros98-crew', LIST = 'data/air.json', MANY = 5;
async function api(path, method = 'GET', body) {
  if (dry && method !== 'GET') { console.log(method, path, JSON.stringify(body)); return { number: 0 }; }
  const r = await fetch(`https://api.github.com/repos/${repo}${path}`, { method, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) });
  if (!r.ok && r.status !== 404) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
  return r.status === 204 || r.status === 404 ? null : r.json();
}
async function all(label, state) {
  const out = [];
  for (let page = 1; page < 11; page++) { const some = await api(`/issues?labels=${label}&state=${state}&per_page=100&page=${page}`); out.push(...some.filter((i) => !i.pull_request)); if (some.length < 100) break; }
  return out.sort((a, b) => a.number - b.number);
}
const md = (s) => String(s).replace(/([\\`*_{}[\]()#+\-.!|<>~@])/g, '\\$1');
const say = (n, text) => api(`/issues/${n}/comments`, 'POST', { body: text }), change = (n, what) => api(`/issues/${n}`, 'PATCH', what);
const file = (id) => `data/air/${id}.txt`, drop = (id) => rmSync(file(id), { force: true });
/** One of our labels, and none of the others. */
async function mark(issue, want) {
  const has = labels(issue);
  if (want && !has.includes(want.toLowerCase())) await api(`/issues/${issue.number}/labels`, 'POST', { labels: [want] });
  for (const l of [...Object.values(STATE), FIX]) if (l !== want && has.includes(l.toLowerCase())) await api(`/issues/${issue.number}/labels/${encodeURIComponent(l)}`, 'DELETE');
}

const issues = await all(CALL, 'all'), forms = await all(DECISION, 'open'), old = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : {};
const given = (old.on ?? []).filter((x) => !x.issue), was = new Map([...(old.no ?? []), ...(old.ask ?? []), ...(old.on ?? [])].filter((x) => x.issue).map((x) => [x.issue, x]));

// ------------------------------------------------------------------ what Tooooste has said
const said = new Map();
for (const f of forms) {
  const his = f.user?.login === OWNER;
  if (his) for (const d of decisions(f.body)) said.set(d.issue, d);
  await say(f.number, his ? '**Pat, front desk:** Filed!' : '**Olga, testing:** A very nice form. But only Tooooste decides what goes over the loudspeakers. I put this one into my collection.');
  await change(f.number, { state: 'closed' });
}

// ------------------------------------------------------------------ one after the other
const on = [], ask = [], no = [], seen = new Set(), waits = new Map();
for (const issue of issues) {
  const x = await read(issue), n = issue.number, before = was.get(n), own = x.login === OWNER, hello = x.login && !own && !x.robot ? `@${x.login} ` : '';
  const call = x.call ?? (before?.words ? { id: before.id, words: before.words, by: before.by, seconds: before.seconds } : null), id = call?.id ?? before?.id;
  let state = x.state;
  // whoever closes their own takes it back (what is in the game already stays until Tooooste takes it out)
  if (x.shut && !x.game && state !== 'no') { if (id) drop(id); if (labels(issue).some((l) => l === STATE.ask.toLowerCase() || l === STATE.yes)) await mark(issue, ''); continue; }
  if (state === 'no' && (x.shut || (old.no ?? []).some((e) => e.issue === n))) { if (id) { drop(id); no.push({ id, issue: n, why: before?.why ?? '' }); } continue; }
  if (state === 'no') state = 'no!'; // (he put the label there himself)

  // is it one at all?
  if ((state === 'new' || state === 'fix') && !x.shut) {
    const why = !call ? 'code' : !x.pub && !own ? 'key' : !x.trusted && bad(call) ? 'rude' : seen.has(id) ? 'twice' : !own && (waits.get(x.login) ?? 0) >= MANY ? 'many' : '';
    if (why && state === 'new') {
      if (why === 'rude') await change(n, { title: 'Olga is reading this one', body: `### Code\n\n\`\`\`text\n${x.code}\n\`\`\`\n` });
      await say(n, { code: `**Olga, testing:** I hear nothing. The code is missing, or it is broken. The site copies it for you: ${SITE}/#air, last step. Then paste it into the last field, all of it.`,
        key: `**Olga, testing:** Somebody has opened this envelope on the way: the signature does not fit. Please send it again from the site.`,
        rude: `**Olga, testing:** I read everything before anybody else does. Something in here would turn into ##### in Roblox, so I took the words away. Please say it differently. (I am wrong sometimes. Rarely. Then Tooooste can put the label \`let them in\` here.)`,
        twice: `**Pat, front desk:** I have this one already, love. Twice is not louder. I close this one.`,
        many: `**Pat, front desk:** One at a time, love! ${MANY} of yours are on his desk already. Send this one again when he has listened to them.` }[why]);
      if (why === 'twice' || why === 'many') { await change(n, { state: 'closed' }); continue; }
      await mark(issue, FIX);
    }
    if (why) continue;
    state = own ? 'yes!' : 'ask!'; // (what he sends himself, he has heard)
  }
  if (id) seen.add(id);
  // once it is on his desk, nobody changes it any more
  const mark_ = x.code ? await print(x.code) : before?.print ?? '';
  if (state !== 'no!' && !before?.words && before?.print && mark_ !== before.print) {
    await change(n, { state: 'closed' });
    await mark(issue, FIX);
    await say(n, `**Olga, testing:** Somebody has opened this envelope again after it was on his desk. I saw it. I see everything. Please send a new one: ${SITE}/#air`);
    continue;
  }

  const d = said.get(n) ?? (state === 'ask' && issue.comments > 1 ? ((await api(`/issues/${n}/comments?per_page=100`)) ?? []).filter((c) => c.user?.login === OWNER).map((c) => answer(c.body)).filter(Boolean).at(-1) : null);
  if (d && d.print && mark_ && !before?.words && d.print !== mark_) { ask.push({ id, issue: n, print: mark_ }); continue; } // (that was about another sound)
  if (d) state = d.yes ? (state === 'yes' ? 'yes' : 'yes!') : 'no!';
  // (a label that he put there himself, or somebody who sounds different now)
  if (state === 'yes' && !before?.words) state = 'yes!';

  if (state === 'yes!' && !x.code && !existsSync(file(id))) { await say(n, '**Pat, front desk:** He said yes, but the sound is gone. Please send it once more.'); await mark(issue, FIX); continue; }
  if (state === 'yes!') {
    if (x.code) { mkdirSync('data/air', { recursive: true }); writeFileSync(file(id), x.code + '\n'); }
    await change(n, { state: 'open', title: `Announcement by ${call.by}`, body: callText(call, `[Listen to it](${SITE}/#air-${id})`) });
    await mark(issue, STATE.yes);
    await say(n, `${hello}**Pat, front desk:** Ding dong! Tooooste said yes: **${md(call.by)}** is on the air. You can listen to it [on the site](${SITE}/#air-${id}), and the office hears it as soon as he has put it into the game. Then this gets the label \`${GAME}\`.`);
  } else if (state === 'no!') {
    await change(n, { state: 'closed', title: call ? `Announcement by ${call.by}` : issue.title, ...(call ? { body: callText(call, 'Not on the air. Pat has taken the recording out.') } : {}) });
    await mark(issue, STATE.no);
    if (x.game) await api(`/issues/${n}/labels/${encodeURIComponent(GAME)}`, 'DELETE');
    await say(n, `${hello}**Pat, front desk:** ${before?.words ? 'Tooooste has taken this one off the air.' : 'Tooooste has listened to it, and said no, thanks.'} ${d?.why ? `He says: "${md(d.why)}"` : 'No hard feelings.'} You can make another one whenever you like: ${SITE}/#air`);
    if (id) { drop(id); no.push({ id, issue: n, why: d?.why ?? '' }); }
    continue;
  } else if (state === 'ask!') {
    await mark(issue, STATE.ask);
    await say(n, `**Pat, front desk:** Testing, testing... **${md(call.by)}** has something to say! @${OWNER} listens to it first: [to his desk](${SITE}/#desk). Nobody else hears it before he says yes.`);
  } else if (labels(issue).includes(FIX)) await mark(issue, state === 'yes' ? STATE.yes : STATE.ask);

  if (state.startsWith('yes')) on.push({ id, by: call.by, words: call.words, seconds: call.seconds ?? Math.round(long(call.sound) * 10) / 10, issue: n, url: issue.html_url, since: before?.since ?? new Date().toISOString().slice(0, 10), ...(x.game ? { game: true } : {}) });
  else { ask.push({ id, issue: n, print: mark_ }); waits.set(x.login, (waits.get(x.login) ?? 0) + 1); }
}

// ------------------------------------------------------------------ the list
const list = { on: [...given, ...on], ask, no: no.slice(-40) };
writeFileSync(LIST, JSON.stringify(list, null, 1) + '\n');
// (sounds that nobody needs any more, when somebody has deleted a whole issue for example)
if (existsSync('data/air')) for (const f of readdirSync('data/air')) if (!list.on.some((x) => `${x.id}.txt` === f)) rmSync(`data/air/${f}`);
const rows = list.on.map((x) => `| ${md(x.words)} | ${x.url ? `[${md(x.by)}](${x.url})` : md(x.by)} | ${x.game || !x.issue ? '**in the game**' : 'on its way into the game'} |`);
const readme = readFileSync('README.md', 'utf8'), next = readme.replace(/(<!-- air -->)[\s\S]*(<!-- \/air -->)/, (_, a, b) => `${a}\n${[`**${list.on.length} on the air**${ask.length ? `, and ${ask.length} on Tooooste's desk` : ''}.`, '', '| Ding dong... | Said by | |', '| --- | --- | --- |', ...rows].join('\n')}\n${b}`);
if (next !== readme) writeFileSync('README.md', next);
console.log(`${on.length} on the air, ${ask.length} on the desk, ${no.length} with a no, ${said.size} decisions`);
