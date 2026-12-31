import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { LONG, ROOM, clean, long, newCall, open, pack } from '../js/call.js';
import { find } from '../js/code.js';
import { RATE as HORN, announce, loudness, seedOf } from '../js/horn.js';
import { answer, callForm, decisionForm, decisions, print, state } from '../js/onair.js';
import { make } from '../js/sign.js';
import { RATE, squeeze, unsqueeze } from '../js/squeeze.js';

const root = new URL('..', import.meta.url), run = promisify(execFile), key = await make(), other = await make();
/** Something like a voice: a hum with changing tones that comes and goes. */
const voice = (s, f = 140) => Float32Array.from({ length: Math.round(s * RATE) }, (_, i) => { const t = i / RATE, on = Math.max(0, Math.sin(2 * Math.PI * 2.3 * t)); let v = 0; for (let k = 1; k < 24; k++) v += Math.sin(2 * Math.PI * f * k * (t + 0.004 * Math.sin(5 * t))) / k * (k % 5 === 2 ? 2 : 0.6); return v * on * 0.2; });
const sound = squeeze(voice(2), ROOM(2)), call = (by, words, more = {}) => newCall({ by, words, sound, when: 1000, ...more });
const box = (t) => '```text\n' + t + '\n```';
const form = async (c, k = key) => `### By\n\n${c.by}\n\n### What it says\n\n${c.words}\n\n### Code\n\n${box(await pack(c, k))}\n`;
const issue = (number, body, more = {}) => ({ number, title: 'x', state: 'open', comments: 0, labels: [{ name: 'announcement' }], user: { login: 'someone' + number, type: 'User' }, html_url: `https://github.com/x/y/issues/${number}`, created_at: '2026-12-31T12:00:00Z', body, ...more });
const as = (...names) => ({ labels: ['announcement', ...names].map((name) => ({ name })) }), boss = { user: { login: 'Toastaspiring', type: 'User' } };
const verdict = (number, says, more = boss) => ({ ...issue(number, `### What Tooooste says\n\n${box(says)}\n`), labels: [{ name: 'decision' }], ...more });

/** The real robot, with GitHub played by this file. before: what was in the list. */
async function work(list, { before, files = {}, comments = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'air-'));
  try {
    for (const f of ['js', '.github', 'README.md', 'package.json']) cpSync(new URL(f, root), join(dir, f), { recursive: true });
    mkdirSync(join(dir, 'data/air'), { recursive: true });
    writeFileSync(join(dir, 'data/air.json'), JSON.stringify(before ?? { on: [], ask: [], no: [] }));
    for (const k in files) writeFileSync(join(dir, `data/air/${k}.txt`), files[k]);
    writeFileSync(join(dir, 'github.mjs'), `const list = ${JSON.stringify(list)}, comments = ${JSON.stringify(comments)}; globalThis.fetch = async (u) => { const c = /issues\\/(\\d+)\\/comments/.exec(u); if (c) return new Response(JSON.stringify(comments[c[1]] ?? [])); const l = /labels=(\\w+)&state=(\\w+)/.exec(u); return new Response(JSON.stringify(/page=1$/.test(u) ? list.filter((i) => i.labels.some((x) => x.name === l[1]) && (l[2] === 'all' || i.state === l[2])) : [])); };`);
    const { stdout } = await run(process.execPath, ['--import', './github.mjs', '.github/air.js', '--dry'], { cwd: dir, encoding: 'utf8', env: { ...process.env, GITHUB_REPOSITORY: 'x/y' } });
    const did = stdout.trim().split('\n').slice(0, -1).map((l) => { const [, method, path, body] = /^(\w+) (\S+) ?(.*)$/.exec(l); return { method, path, body: body && body !== 'undefined' ? JSON.parse(body) : null }; });
    const saved = JSON.parse(readFileSync(join(dir, 'data/air.json'), 'utf8')), there = (id) => existsSync(join(dir, `data/air/${id}.txt`)) && readFileSync(join(dir, `data/air/${id}.txt`), 'utf8');
    return { did, saved, left: readdirSync(join(dir, 'data/air')), readme: readFileSync(join(dir, 'README.md'), 'utf8').split('<!-- air -->')[1].split('<!-- /air -->')[0], files: Object.fromEntries([...saved.on, ...saved.ask, ...saved.no].map((x) => [x.id, there(x.id)])), said: (n) => did.filter((d) => d.path === `/issues/${n}/comments`).map((d) => d.body.body).join('\n'), labels: (n) => did.filter((d) => d.path === `/issues/${n}/labels`).flatMap((d) => d.body.labels), shut: (n) => did.some((d) => d.path === `/issues/${n}` && d.body?.state === 'closed') };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('a voice gets small and comes back', () => {
  const x = voice(3), d = squeeze(x, ROOM(3)), y = unsqueeze(d);
  assert.ok(d.length <= ROOM(3)); assert.equal(y.length, x.length); assert.equal(long(d), 3);
  let g = 0, yy = 0, s = 0, e = 0;
  for (let i = 0; i < x.length; i++) { g += x[i] * y[i]; yy += y[i] ** 2; }
  for (let i = 0; i < x.length; i++) { s += x[i] ** 2; e += (x[i] - (g / yy) * y[i]) ** 2; }
  assert.ok(10 * Math.log10(s / e) > 14, 'too rough');
  assert.equal(unsqueeze(new Uint8Array([1, 2])), null); assert.equal(unsqueeze(null), null); assert.equal(squeeze(new Float32Array(500), 2000)[0], 1); // silence is fine, too
});

test('the loudspeaker: chime, click, voice, click, chime, always as loud, and the same every time', () => {
  const a = announce(voice(2), RATE, { seed: seedOf('a1') }), b = announce(voice(2), RATE, { seed: seedOf('a1') }), c = announce(voice(2, 220).map((v) => v * 0.02), RATE);
  assert.equal(a.rate, HORN); assert.deepEqual(a.pcm, b.pcm);
  for (const r of [a, c]) { assert.ok(Math.abs(loudness(r.pcm) + 17) < 0.5); assert.ok(r.pcm.every((v) => Number.isFinite(v) && Math.abs(v) < 0.9)); }
  const m = a.marks; assert.ok(m.up < m.on && m.on < m.voice && m.voice < m.off && m.off < m.down && m.down < m.end && Math.abs(a.pcm.length / a.rate - m.end - 0.55) < 0.01);
});

test('an announcement fits into a form, and nobody can touch it', async () => {
  const c = call('Zoe', 'The lift is *not* a <b>toy</b>.', { sound: squeeze(voice(LONG), ROOM(LONG)) }), code = await pack(c, key), f = callForm(c, code);
  assert.ok(code.length < 60000); assert.ok(f.url.length < 1000); assert.equal(f.paste, code);
  const o = await open(`### Code\n\n${box(code)}`);
  assert.equal(o.call.words, 'The lift is not a btoy/b.'.replace(/b(?=toy)|\/b/g, '')); assert.equal(o.call.seconds, LONG); assert.equal(o.pub, key.x + key.y); assert.deepEqual(o.call.sound, c.sound);
  assert.equal((await open(code.replace(/(.{70})/g, '$1\n'))).pub, o.pub); assert.ok(!(await open(code.slice(0, 900) + (code[900] === 'A' ? 'B' : 'A') + code.slice(901)))?.pub);
  assert.equal(find('A98', `R98.abcdefghijkl ${code}`).length, 1);
  assert.equal(clean({ ...c, sound: squeeze(voice(18), 31000) }), null); assert.equal(clean({ ...c, by: '' }), null); assert.equal(clean({ ...c, words: ' ' }), null); assert.equal(clean({ ...c, id: '../../x' }), null);
});

test('yes, no, and what is only talk', () => {
  for (const s of ['yes', 'Yes!', ' OK ', '\u{1F44D}', 'approved']) assert.deepEqual(answer(s), { yes: true, why: '' });
  assert.deepEqual(answer('No: too quiet'), { yes: false, why: 'too quiet' }); assert.deepEqual(answer('no'), { yes: false, why: '' });
  for (const s of ['no idea what this is', 'yesterday was better', 'maybe', '']) assert.equal(answer(s), null);
  const list = [{ issue: 14, yes: true, print: 'aabbccddeeff' }, { issue: 15, yes: false, print: '001122334455', why: 'too\nquiet' }], q = new URL(decisionForm(list)).searchParams;
  assert.equal(q.get('template'), 'decision.yml'); assert.deepEqual(decisions(q.get('says')), [{ issue: 14, yes: true, print: 'aabbccddeeff', why: '' }, { issue: 15, yes: false, print: '001122334455', why: 'too quiet' }]);
  assert.equal(state(issue(1, '', as('in the game'))), 'yes'); assert.equal(state(issue(1, '')), 'new');
});

test('a new one goes to his desk, and nowhere else', async () => {
  const c = call('Zoe', 'Free donuts in the lift.'), body = await form(c), r = await work([issue(5, body)]);
  assert.deepEqual(r.labels(5), ['waiting for Tooooste']); assert.match(r.said(5), /@Toastaspiring listens to it first/);
  assert.deepEqual(r.saved.on, []); assert.equal(r.saved.ask[0].id, c.id); assert.equal(r.files[c.id], false);
  assert.ok(!JSON.stringify([r.saved, r.readme]).includes('donuts')); assert.match(r.readme, /0 on the air\*\*, and 1 on Tooooste's desk/);
  const again = await work([issue(5, body, { ...as('waiting for Tooooste'), comments: 1 })], { before: r.saved });
  assert.deepEqual(again.did, []); assert.deepEqual(again.saved, r.saved);
});

test('his yes puts it on the air, everybody else can say what they want', async () => {
  const c = call('Zoe', 'Free donuts in the | lift.'), body = await form(c), p = await print((await open(body)).code), mine = issue(5, body, { ...as('waiting for Tooooste'), comments: 1 }), before = { on: [], ask: [{ id: c.id, issue: 5, print: p }], no: [] };
  const nice = await work([mine, verdict(6, `yes 5 ${p}`, { user: { login: 'zoe', type: 'User' } })], { before });
  assert.deepEqual(nice.saved, before); assert.match(nice.said(6), /only Tooooste decides/); assert.ok(nice.shut(6));
  const r = await work([mine, verdict(6, `yes 5 ${p}`)], { before });
  assert.deepEqual(r.saved.on.map((x) => [x.id, x.by, x.words, x.seconds, x.issue]), [[c.id, 'Zoe', 'Free donuts in the lift.', 2, 5]]); assert.deepEqual(r.saved.ask, []);
  assert.equal((await open(r.files[c.id])).call.id, c.id); assert.deepEqual(r.labels(5), ['on the air']); assert.match(r.said(5), /^@someone5 .*Ding dong!/); assert.ok(r.shut(6)); assert.ok(!r.shut(5));
  const tidy = r.did.find((d) => d.path === '/issues/5' && d.body.body); assert.ok(!tidy.body.body.includes('A98.')); assert.match(r.readme, /\| Free donuts in the lift\\\. \| \[Zoe\]/);
  // the next time nothing happens, and when it is in the game, the list says so
  const next = issue(5, tidy.body.body, { ...as('on the air'), comments: 2 }), again = await work([next], { before: r.saved, files: { [c.id]: r.files[c.id] } });
  assert.deepEqual(again.did, []); assert.deepEqual(again.saved, r.saved);
  const game = await work([{ ...next, ...as('on the air', 'in the game') }], { before: r.saved, files: { [c.id]: r.files[c.id] } });
  assert.equal(game.saved.on[0].game, true); assert.match(game.readme, /\*\*in the game\*\*/);
  // and he can take it off again
  const off = await work([{ ...next, ...as('on the air', 'in the game') }, verdict(7, 'no 5 enough donuts')], { before: r.saved, files: { [c.id]: r.files[c.id] } });
  assert.deepEqual(off.saved.on, []); assert.equal(off.files[c.id], false); assert.match(off.said(5), /off the air.*enough donuts/s); assert.ok(off.shut(5)); assert.ok(off.did.some((d) => d.method === 'DELETE' && d.path.endsWith('in%20the%20game')));
});

test('an answer under the issue counts, too, but only his', async () => {
  const c = call('Zoe', 'Hello.'), body = await form(c), p = await print((await open(body)).code), mine = issue(5, body, { ...as('waiting for Tooooste'), comments: 3 }), before = { on: [], ask: [{ id: c.id, issue: 5, print: p }], no: [] };
  const talk = (login, body) => ({ user: { login }, body }), robot = talk('github-actions[bot]', 'Testing, testing...');
  assert.deepEqual((await work([mine], { before, comments: { 5: [robot, talk('zoe', 'yes'), talk('Toastaspiring', 'no idea, I listen tonight')] } })).did, []);
  assert.equal((await work([mine], { before, comments: { 5: [robot, talk('zoe', 'no'), talk('Toastaspiring', 'Yes!')] } })).saved.on.length, 1);
  const r = await work([mine], { before, comments: { 5: [robot, talk('Toastaspiring', 'no: I hear only the fan')] } });
  assert.deepEqual(r.saved, { on: [], ask: [], no: [{ id: c.id, issue: 5, why: 'I hear only the fan' }] }); assert.match(r.said(5), /no, thanks.*only the fan/s); assert.ok(r.shut(5)); assert.deepEqual(r.labels(5), ['not on the air']);
  assert.ok(!r.did.find((d) => d.path === '/issues/5' && d.body.body).body.body.includes('A98.')); // the recording is gone
  assert.deepEqual((await work([{ ...mine, ...as('not on the air'), state: 'closed' }], { before: r.saved })).did, []);
});

test('nobody swaps the sound after he has listened', async () => {
  const c = call('Zoe', 'Hello.'), p = await print((await open(await form(c))).code), evil = await form({ ...c, sound: squeeze(voice(2, 300), ROOM(2)) }), before = { on: [], ask: [{ id: c.id, issue: 5, print: p }], no: [] }, mine = issue(5, evil, { ...as('waiting for Tooooste'), comments: 1 });
  for (const list of [[mine, verdict(6, `yes 5 ${p}`)], [{ ...mine, ...as('on the air') }], [mine]]) { const r = await work(list, { before }); assert.deepEqual(r.saved.on, []); assert.match(r.said(5), /opened this envelope again/); assert.ok(r.shut(5)); }
  // (and when it is so quick that the robot has not even seen the first one)
  const r = await work([issue(5, evil), verdict(6, `yes 5 ${p}`)]); assert.deepEqual(r.saved.on, []); assert.equal(r.saved.ask.length, 1);
});

test('what does not count: no code, no signature, bad words, twice, too many', async () => {
  const w = [...'tihs'].reverse().join(''), c = call('Zoe', 'Hello.'), loose = `### Code\n\n${await pack(c, null)}`, same = { user: { login: 'zoe', type: 'User' } };
  const r = await work([issue(1, 'hello?'), issue(2, loose), issue(3, await form(call('Zoe', `Oh ${w}.`))), issue(4, await form(c)), issue(5, await form(c, other))]);
  assert.match(r.said(1), /I hear nothing/); assert.match(r.said(2), /signature does not fit/); assert.match(r.said(3), /#####/); assert.match(r.said(5), /Twice is not louder/); assert.ok(r.shut(5));
  assert.deepEqual(r.saved.ask.map((x) => x.issue), [4]); assert.ok(!JSON.stringify([r.did, r.saved, r.readme]).includes(w));
  assert.deepEqual((await work([issue(1, 'hello?', { ...as('needs a fix'), comments: 1 })])).did, []);
  const lots = await work(await Promise.all(Array.from({ length: 7 }, async (_, i) => issue(i + 1, await form(call('Zoe', `Number ${i}.`)), same)))); assert.equal(lots.saved.ask.length, 5); assert.match(lots.said(7), /One at a time/);
});

test('his own go on the air at once, a closed one is taken back, and the first ones stay', async () => {
  const given = { id: 'afridge1', by: 'someone', words: 'We have a code red.', seconds: 13, given: 'CC BY 3.0' }, before = { on: [given], ask: [], no: [] }, c = call('Izzy', 'The boss is adorable.');
  const r = await work([issue(5, await form(c), boss)], { before }); assert.deepEqual(r.saved.on.map((x) => x.id), ['afridge1', c.id]); assert.ok(!/^@/.test(r.said(5)));
  const back = await work([issue(5, '', { ...as('on the air'), state: 'closed', comments: 1 })], { before: r.saved, files: { [c.id]: 'x' } }); assert.deepEqual(back.saved.on, [given]); assert.deepEqual(back.saved.no, []);
  const lost = await work([], { before: r.saved, files: { afridge1: 'y', [c.id]: 'x' } }); assert.deepEqual(lost.left, ['afridge1.txt']); // somebody has deleted the whole issue
});
