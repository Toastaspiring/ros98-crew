import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { crewText, postText } from '../js/board.js';
import { blank, pack } from '../js/npc.js';
import { ORDER, SCENES } from '../js/office.js';
import { newLetter, open, pack as seal, reply } from '../js/post.js';
import { make } from '../js/sign.js';

const root = new URL('..', import.meta.url), run = promisify(execFile), scenes = JSON.parse(readFileSync(new URL('data/cast.json', root), 'utf8')).scenes;
const keys = { zed: await make(), yan: await make(), bad: await make() };
const person = (name, more = {}) => { const n = Object.assign(blank(), { name, job: 'Nap | manager', by: '[x](http://evil)' }, more); n.look.user = 156; for (const k of ORDER) for (let i = 0; i < SCENES[k][0]; i++) n.says[k].push({ text: 'Hello.' }); return n; };
const issue = (number, body, more = {}) => ({ number, title: 'x', state: 'open', comments: 0, labels: [{ name: 'crew' }], user: { login: 'someone' + number, type: 'User' }, html_url: `https://github.com/x/y/issues/${number}`, created_at: '2026-12-27T12:00:00Z', body, ...more });
const post = (number, text, more = {}) => issue(number, text, { labels: [{ name: 'post' }], ...more });
const letter = async (l, key, names) => postText({ letter: l, code: await seal(l, key), names }, scenes).body;

/** Lets the real script work on a list of issues, with GitHub played by this file. Gives what it did. */
async function work(list) {
  const dir = mkdtempSync(join(tmpdir(), 'crew-'));
  try {
    for (const f of ['js', 'data', '.github', 'README.md', 'package.json']) cpSync(new URL(f, root), join(dir, f), { recursive: true });
    writeFileSync(join(dir, 'github.mjs'), `const list = ${JSON.stringify(list)}; globalThis.fetch = async (u) => { const l = /labels=(\\w+)/.exec(u)[1]; return new Response(JSON.stringify(/page=1$/.test(u) ? list.filter((i) => i.labels.some((x) => x.name === l)) : []), { status: 200 }); };`);
    const { stdout } = await run(process.execPath, ['--import', './github.mjs', '.github/board.js', '--dry'], { cwd: dir, encoding: 'utf8', env: { ...process.env, GITHUB_REPOSITORY: 'x/y' } });
    return { out: stdout, did: stdout.trim().split('\n').slice(0, -1).map((l) => { const [, method, path, body] = /^(\w+) (\S+) ?(.*)$/.exec(l); return { method, path, body: body && body !== 'undefined' ? JSON.parse(body) : null }; }), readme: readFileSync(join(dir, 'README.md'), 'utf8'), saved: JSON.parse(readFileSync(join(dir, 'data/board.json'), 'utf8')) };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const said = (r, n) => r.did.filter((d) => d.path === `/issues/${n}/comments`).map((d) => d.body.body).join('\n');

test('counts, greets and writes the list', async () => {
  const form = async (n, key) => crewText(n, await pack(n, key));
  const r = await work([issue(1, await form(person('Zed', { seat: 'Olga' }), keys.zed), { labels: [{ name: 'crew' }, { name: 'in the game' }], comments: 2 }), issue(2, await form(person('Yan'), keys.yan)), issue(3, await form(person('Kevin'), keys.bad)), issue(4, '### Name\n\nBroken\n\n### Code\n\nR98.nothing')]);
  assert.match(r.out, /2 at a desk, 0 waiting, 2 odd/);
  assert.deepEqual(r.saved.crew.map((p) => [p.name, p.state]), [['Zed', 'in the game'], ['Yan', 'new']]);
  assert.match(r.readme, /14 of 16 desks are free/); assert.match(r.readme, /\*\*in the game\*\*/);
  assert.doesNotMatch(r.readme.split('<!-- board -->')[1], /\]\(http:\/\/evil|Nap \| manager/);
  assert.equal(r.did.filter((d) => d.path.endsWith('/comments')).length, 3); // nobody has to greet Zed again
  assert.match(said(r, 3), /There is a \*\*Kevin\*\* here already/); assert.match(said(r, 4), /no code/); assert.match(said(r, 2), /gets the desk of/);
});

test('changes: with the right pass, with a wrong one, and goodbye', async () => {
  const zed = person('Zed'), yan = person('Yan'), at = (when, more) => ({ when, ...more });
  const r = await work([
    issue(1, crewText(zed, await pack(zed, keys.zed, at(100))), { comments: 1 }), issue(2, crewText(yan, await pack(yan, keys.yan, at(100))), { comments: 1 }),
    issue(3, crewText(zed, await pack({ ...zed, name: 'Zedd', job: 'Boss' }, keys.zed, at(200)))), issue(4, crewText(zed, await pack({ ...zed, name: 'Loser' }, keys.bad, at(300)))), issue(5, crewText(yan, await pack(yan, keys.yan, at(400, { gone: true })))),
  ]);
  assert.deepEqual(r.saved.crew.map((p) => [p.name, p.job, p.issue]), [['Zedd', 'Boss', 1]]);
  const patch = r.did.find((d) => d.path === '/issues/1' && d.method === 'PATCH');
  assert.equal(patch.body.title, 'Zedd'); assert.ok(patch.body.body.includes(r.saved.crew[0].code));
  const closed = r.did.filter((d) => d.body?.state === 'closed').map((d) => d.path).sort();
  assert.deepEqual(closed, ['/issues/2', '/issues/3', '/issues/5']);
  assert.match(said(r, 4), /different staff pass/); assert.match(said(r, 5), /We will miss/);
});

test('a letter goes back and forth, and in the end there is one issue with a deal', async () => {
  const zed = person('Zed'), yan = person('Yan'), names = ['Zed', 'Yan'], crew = [issue(1, crewText(zed, await pack(zed, keys.zed)), { comments: 1 }), issue(2, crewText(yan, await pack(yan, keys.yan)), { comments: 1 })];
  const l1 = { ...newLetter({ id: zed.id, name: 'Zed' }, { id: yan.id, name: 'Yan' }, { at: 'donuts', lines: [[0, 'Hi @everyone #1 ```'], [1, 'What?']] }), rev: 1 }, b1 = await letter(l1, keys.zed, names), o1 = await open(b1);
  let r = await work([...crew, post(3, b1)]);
  assert.match(said(r, 3), /^@someone2 .*Post for \*\*Yan\*\*/); assert.equal(r.saved.post[0].state, 'ask');
  assert.match(b1, /```text\nAt the donuts\nZed: Hi @everyone #1\nYan: What\?\n```/); // text stays text
  const l2 = { ...reply({ letter: o1.letter, code: o1.code }, 1, 'ask'), lines: [[0, 'Hi'], [1, 'Better.']] }, b2 = await letter(l2, keys.yan, names), o2 = await open(b2);
  r = await work([...crew, post(3, b1, { comments: 1 }), post(4, b2)]);
  assert.ok(r.did.find((d) => d.path === '/issues/3' && d.body?.body?.includes(o2.code))); assert.match(said(r, 3), /^@someone1 .*yes, but/); assert.match(said(r, 4), /Sorted/); assert.ok(r.did.find((d) => d.path === '/issues/4' && d.body?.state === 'closed'));
  const b3 = await letter(reply({ letter: o2.letter, code: o2.code }, 0, 'yes'), keys.zed, names);
  r = await work([...crew, post(3, b2, { comments: 2 }), post(4, b2, { state: 'closed', comments: 1 }), post(5, b3)]);
  assert.equal(r.saved.post[0].state, 'yes'); assert.match(said(r, 3), /It is a deal!/); assert.match(r.readme, /Conversations.*1 agreed\./);
  // and when it runs again nothing is said twice
  const again = await work([...crew, post(3, b3, { comments: 3, labels: [{ name: 'post' }, { name: 'deal' }] }), post(4, b2, { state: 'closed', comments: 1 }), post(5, b3, { state: 'closed', comments: 1 })]);
  assert.deepEqual(again.did, []);
});

test('letters inside other forms, forged ones, and a guest with a line for Kevin', async () => {
  const zed = person('Zed'), yan = person('Yan'), names = ['Zed', 'Yan'], l = { ...newLetter({ id: zed.id, name: 'Zed' }, { id: yan.id, name: 'Yan' }, { lines: [[0, 'One'], [1, 'Two']] }), rev: 1 }, code = await seal(l, keys.zed);
  const fake = await letter({ ...l, id: 'tforged1' }, keys.bad, names), guest = await letter({ ...newLetter({ id: '', name: 'Nina' }, { id: 'kevin', name: 'Kevin' }, { kind: 'line', scene: 'chat', lines: [[1, 'I did not eat it.']] }), rev: 1 }, keys.bad, ['Nina', 'Kevin']);
  const r = await work([issue(1, crewText(zed, `${await pack(zed, keys.zed)}\n${code}`)), issue(2, crewText(yan, await pack(yan, keys.yan)), { comments: 1 }), post(3, fake), post(4, guest), post(5, 'hello?')]);
  const made = r.did.filter((d) => d.path === '/issues' && d.method === 'POST');
  assert.equal(made.length, 1); assert.ok(made[0].body.body.includes(code)); assert.deepEqual(made[0].body.labels, ['post', 'waiting for an answer']);
  assert.match(said(r, 3), /signed by somebody else/); assert.match(said(r, 4), /says yes to everything/); assert.match(said(r, 5), /no letter in this envelope/);
  assert.ok(!r.did.some((d) => d.path === '/issues/1' && d.body?.state === 'closed'));
});

test('bad words stay outside, unless Tooooste says that they are fine', async () => {
  const w = [...'tihs'].reverse().join(''), zed = person('Zed'), foul = person('Yan', { job: `Head of ${w}` }), form = crewText(foul, await pack(foul, keys.yan)), names = ['Zed', 'Kevin'];
  const l = await letter({ ...newLetter({ id: zed.id, name: 'Zed' }, { id: 'kevin', name: 'Kevin' }, { lines: [[0, `Oh ${w}.`], [1, 'What?']] }), rev: 1 }, keys.zed, names);
  const crew = issue(1, crewText(zed, await pack(zed, keys.zed)), { comments: 1 }), r = await work([crew, issue(2, form), post(3, l)]);
  assert.match(r.out, /1 at a desk, 0 waiting, 1 odd, 0 letters, 1 returned/);
  assert.ok(!JSON.stringify([r.saved, r.readme, r.did]).includes(w)); // nobody repeats it
  for (const n of [2, 3]) { const d = r.did.find((x) => x.path === `/issues/${n}` && x.body?.title); assert.equal(d.body.title, 'Olga is reading this one'); assert.match(d.body.body, /[RT]98\./); assert.match(said(r, n), /#####/); }
  assert.deepEqual(r.did.find((x) => x.path === '/issues/2/labels').body.labels, ['needs a fix']); assert.ok(r.did.some((x) => x.path === '/issues/3' && x.body?.state === 'closed')); assert.ok(!r.did.some((x) => x.path === '/issues/2' && x.body?.state === 'closed'));
  const hidden = r.did.find((x) => x.path === '/issues/2' && x.body?.title).body;
  const again = await work([crew, issue(2, hidden.body, { title: hidden.title, comments: 1, labels: [{ name: 'crew' }, { name: 'needs a fix' }] })]);
  assert.deepEqual(again.did, []); // and nothing is said twice
  const ok = await work([crew, issue(2, hidden.body, { title: hidden.title, comments: 1, labels: [{ name: 'crew' }, { name: 'needs a fix' }, { name: 'let them in' }] })]);
  assert.deepEqual(ok.saved.crew.map((p) => p.name), ['Zed', 'Yan']); assert.equal(ok.did.find((x) => x.path === '/issues/2' && x.method === 'PATCH').body.title, 'Yan');
});
