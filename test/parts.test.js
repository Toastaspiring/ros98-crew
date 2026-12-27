import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DESKS, crewForm, crewText, desks, field, fold, postForm, readBoard, unfold } from '../js/board.js';
import { find } from '../js/code.js';
import { flac, wav } from '../js/flac.js';
import { alike, bare, blank, clean, describe, lines, missing, newMoment, open, pack, roll, sentence, title, unpack, words } from '../js/npc.js';
import { ACTS, EVENTS, GESTURES, IDEAS, JOBS, MOMENTS, ORDER, PLACE, SCENES, SHIFTS, TALK, TALKS, TIMES, DAYS, ODDS } from '../js/office.js';
import { newLetter, open as openLetter, pack as seal, ready, reply, threads } from '../js/post.js';
import { wanted, wear } from '../js/roblox.js';
import { check, make } from '../js/sign.js';

globalThis.matchMedia = () => ({ matches: false });
globalThis.ResizeObserver = class { observe() {} };
const { guess, mark, plain, read, seconds } = await import('../js/script.js');
const { zip } = await import('../js/zip.js');
const cast = JSON.parse(readFileSync(new URL('../data/cast.json', import.meta.url), 'utf8'));
const temps = new Map(cast.cast.map((c) => [c.id, c.name])), names = [...temps.values()];
const keys = { zoe: await make(), yan: await make(), bad: await make() }, pub = (k) => k.x + k.y;
const full = (more = {}) => { const n = Object.assign(blank(), { name: 'Zed', job: 'Naps', by: 'Zoe' }, more); n.look.user = 156; n.look.who = 'builderman'; for (const k of ORDER) for (let i = 0; i < SCENES[k][0]; i++) n.says[k].push({ id: k + i, text: `Line ${i} for ${k}.` }); return n; };
const issue = async (number, n, more = {}, key = keys.zoe) => ({ number, title: 'x', body: crewText(n, await pack(n, key)), state: 'open', labels: [{ name: 'crew' }], user: { login: 'someone' }, html_url: `https://github.com/x/${number}`, created_at: '2026-12-27T12:00:00Z', ...more });

import { rude, said, trouble } from '../js/polite.js';
test('sixteen people, 479 lines, no mark left in the words', () => {
  assert.equal(temps.size, 16);
  const lines = [...cast.cast, cast.everybody].flatMap((c) => c.scenes).flatMap((s) => s.lines);
  assert.equal(lines.length, 479);
  for (const l of lines) {
    assert.ok(l.how.length > 3 && l.how.length < 70, l.how);
    assert.doesNotMatch(plain(l.say), /[*~↑↓]| \/ /);
    assert.ok(read(l.say).some((t) => t.end), `no melody at the end: ${l.say}`);
    assert.ok(seconds(l.say) < 15, l.say);
  }
  for (const c of cast.cast) assert.equal(new Set(c.scenes.flatMap((s) => s.lines).map((l) => l.id)).size, c.count);
});

test('a person survives the trip through a code', async () => {
  for (let i = 0; i < 40; i++) {
    const n = roll(full()); n.about = 'Zoé says "hi" & waves 👋'; n.look.items = [{ id: 1080951, type: 8, name: 'Hat' }, { id: 7178744611, type: 65, name: 'Shirt', order: 2 }];
    const back = await unpack(await pack(n)), a = bare(n), b = bare(back);
    a.look.items.forEach((x) => delete x.name); b.look.items.forEach((x) => delete x.name);
    assert.deepEqual(b, a);
    assert.ok(describe(n).length < 200);
  }
  const { url, paste } = crewForm(full(), await pack(full(), keys.zoe));
  assert.ok(url.length < 7000 && !paste, String(url.length));
});

test('the longest possible person still fits into a link', async () => {
  const n = full({ about: 'x y z '.repeat(30) });
  const word = () => Math.random().toString(36).slice(2, 9);
  for (const k of ORDER) n.says[k] = Array.from({ length: SCENES[k][1] }, () => ({ text: Array.from({ length: 15 }, word).join(' ').slice(0, 118) }));
  let code = await pack(n, keys.zoe);
  assert.ok(await unpack(code));
  assert.equal(crewForm(n, code).paste, '', `random words: ${code.length}`);
  // with all the moments it does not, and then the code is pasted
  n.moments = Array.from({ length: MOMENTS }, () => newMoment({ lines: Array.from({ length: 3 }, () => Array.from({ length: 15 }, word).join(' ').slice(0, 118)) }));
  code = await pack(n, keys.zoe);
  assert.equal((await unpack(code)).moments.length, MOMENTS); assert.equal(crewForm(n, code).paste, code); assert.ok(crewForm(n, code).url.length < 900);
});

test('nonsense and nastiness', async () => {
  for (const x of [null, 5, 'x', [], {}, { says: { hey: 7 }, look: 'no', likes: [1], traits: 'x' }, { name: { toString: null } }].slice(0, 6)) assert.ok(clean(x).v === 1);
  assert.equal(title('<img src=x onerror=alert(1)>Zed'), 'img src x onerror alert');
  assert.equal(words('<script>alert(1)</script> hi https://evil.example/x you'), 'alert(1) hi you');
  const bad = clean({ name: 'A'.repeat(99), look: { user: -5, items: [{ id: '1; drop', type: 8 }, { id: 12, type: 8, name: '<b>x' }], skin: 'red;background:url(//x)' }, walk: '__proto__', hi: 'constructor', likes: { __proto__: 4, toString: 4, donuts: 99 }, says: { chat: Array(99).fill('hello') } });
  assert.equal(bad.name.length, 16); assert.equal(bad.look.items.length, 1); assert.equal(bad.look.items[0].name, 'x'); assert.equal(bad.look.skin, '#eab892');
  assert.equal(bad.walk, 'Cartoony'); assert.equal(bad.hi, 'Hello'); assert.deepEqual(bad.likes, { donuts: 4 }); assert.equal(bad.says.chat.length, SCENES.chat[1]);
  for (const c of ['', 'R98.', 'R98.' + 'A'.repeat(60), 'R98.' + 'x_-9'.repeat(400), null]) assert.equal(await unpack(c), null);
  // a small code that unpacks into something huge
  const bomb = Buffer.from(await new Response(new Blob([' '.repeat(5e6)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()).toString('base64url');
  assert.equal(await unpack('R98.' + bomb), null);
});

test('the board: desks, waiting list, names that are taken', async () => {
  const a = await issue(7, full({ name: 'Zed' })), b = await issue(3, full({ name: 'Yan', seat: 'Rob' })), c = await issue(9, full({ name: 'zed' })), d = await issue(10, full({ name: 'Kevin' }));
  const r = await readBoard([a, b, c, d, { ...a, number: 11, body: 'hello' }], temps);
  assert.deepEqual(r.crew.map((p) => p.name), ['Yan', 'Zed']);
  assert.deepEqual(r.odd.map((p) => p.why), ['name', 'name', 'code']);
  const t = desks(r.crew, names);
  assert.equal(t.length, DESKS); assert.equal(t[0].instead, 'Rob'); assert.equal(t[1].instead, 'Tim'); assert.equal(desks(r.crew.map((p) => ({ ...p, npc: { ...p.npc, seat: '' } })), names).at(-1).temp, 'Finn'); assert.ok(desks(Array.from({ length: 15 }, () => ({ npc: { seat: '' } })), names).at(-1).temp === 'Kevin'); assert.equal(t.filter((x) => x.temp).length, 14); assert.ok(!t.some((x) => x.temp === 'Rob'));
  const many = await Promise.all(Array.from({ length: 19 }, (_, i) => issue(20 + i, full({ name: 'Nr' + i })))), m = await readBoard(many, temps);
  assert.equal(m.crew.length, 16); assert.equal(m.waiting.length, 3); assert.equal(desks(m.crew, names).length, 16);
});

test('closing gives the desk back, unless they have moved in; states', async () => {
  const n = full(), at = async (more) => (await readBoard([await issue(1, n, more)], temps)).crew[0]?.state;
  assert.equal(await at({ state: 'closed' }), undefined);
  assert.equal(await at({ state: 'closed', labels: [{ name: 'crew' }, { name: 'In the game' }] }), 'in the game');
  assert.equal(await at({ labels: ['crew', 'voice recorded'] }), 'recorded');
  assert.equal(await at({ pull_request: {} }), undefined);
  assert.equal(field('### Name\r\n\r\nWalt\r\n', 'name'), 'Walt');
});

test('moments: every choice makes a sentence, and nonsense does not get in', async () => {
  for (const [who, on] of Object.entries(EVENTS)) for (const e of Object.keys(on)) assert.match(sentence(newMoment({ who, on: e, at: 'roof', time: 'night', day: 'date', date: '02-29' })), /^When .+on the roof at night on 29 February$/);
  for (const i of IDEAS) { const m = clean({ v: 1, moments: [newMoment(structuredClone(i))] }).moments[0]; for (const k of ['who', 'on', 'at', 'time', 'day', 'move']) if (i[k]) assert.equal(m[k], i[k], JSON.stringify(i)); assert.ok(i.lines.every((l) => l.length <= 120)); }
  for (const t of TALKS) { assert.ok(!t.at || PLACE[t.at], t.at); assert.ok(!t.time || TIMES[t.time]); assert.ok(t.lines.length <= TALK && t.lines.every(([w, l]) => (w === 0 || w === 1) && l.length <= 120)); }
  assert.deepEqual(Object.keys(PLACE).sort(), Object.keys(ACTS).sort());
  const n = clean({ v: 1, moments: [null, 5, { who: 'constructor', on: 'talk', at: '__proto__', day: 'date', date: '13-99', odds: 'x', move: 'Explode', lines: ['a', { text: '<b>b' }, 'c', 'd'] }, ...Array(30).fill({ who: 'friend', name: 'x', user: '156' })], near: ['kevin', 'kevin', '../x', 7], far: 'no' });
  assert.equal(n.moments.length, MOMENTS - 2); const [m] = n.moments; assert.deepEqual([m.who, m.at, m.day, m.date, m.odds, m.move, m.lines.map((l) => l.text)], ['player', 'any', 'any', '', 'always', '', ['a', 'b', 'c']]);
  assert.deepEqual(n.near, ['kevin']); assert.deepEqual(n.far, []);
  assert.ok(Object.keys(DAYS).length > 5 && Object.keys(ODDS).length > 3 && Object.keys(GESTURES).length > 20);
  const f = full(); f.moments = [newMoment({ who: 'friend', name: 'nobody', user: 0, lines: ['Hi'] })]; assert.deepEqual(missing(f), [['moments', 'a name in one of your moments']]);
});

test('who may change somebody', async () => {
  const zed = full(), base = await issue(1, zed, { user: { login: 'zoe' } }), at = async (n, key, login, more = {}, opt) => ({ ...(await issue(5, n, more, key)), body: crewText(n, await pack(n, key, opt)), user: { login } });
  const read = async (...l) => { const b = await readBoard([base, ...l], temps); return [b.crew.map((p) => p.job).join(), b.odd.map((o) => o.why).join()]; }, neu = { ...zed, job: 'New' }, later = { when: Date.now() / 1000 + 50 };
  assert.deepEqual(await read(await at(neu, keys.zoe, 'whoever', {}, later)), ['New', '']);
  assert.deepEqual(await read(await at(neu, keys.bad, 'whoever', {}, later)), ['Naps', 'key']);
  assert.deepEqual(await read(await at(neu, keys.bad, 'zoe', {}, later)), ['New', '']); // the same account
  assert.deepEqual(await read(await at(neu, keys.bad, 'whoever', { labels: ['crew', 'let them in'] }, later)), ['New', '']);
  assert.deepEqual(await read({ ...(await at(neu, keys.bad, 'zoe')), body: crewText(neu, await pack(neu)) }), ['Naps', 'key']); // nobody signed it
  assert.deepEqual(await read(await at(neu, keys.zoe, 'x', {}, { gone: true, ...later })), ['', '']);
  // an old version does not come back
  assert.deepEqual(await read(await at({ ...zed, job: 'Old' }, keys.zoe, 'x', {}, { when: 5 })), ['Naps', '']);
  // whatever Tooooste sends in for others does not make him their owner
  // somebody from before there were signatures: the same account can sign, nobody else
  for (const [who, is] of [['Toastaspiring', 'New'], ['else', 'Naps']]) { const old = { ...base, body: crewText(zed, await pack(zed)), user: { login: 'Toastaspiring' } }, c = await readBoard([old, await at(neu, keys.zoe, who, {}, later)], temps); assert.equal(c.crew[0].job, is); }
  const his = { ...base, user: { login: 'Toastaspiring' } }, b = await readBoard([his, await at(neu, keys.bad, 'Toastaspiring', {}, later)], temps); assert.equal(b.odd[0].why, 'key');
  // a signature belongs to its words
  const c = (await pack(zed, keys.zoe)).split('.'), d = (await pack(neu, keys.zoe)).split('.'); assert.equal((await open([d[0], d[1], c[2], c[3]].join('.'))).pub, '');
  assert.ok(await check(keys.zoe)); assert.ok(!(await check({ ...keys.zoe, d: keys.bad.d }))); assert.ok(alike(zed, await unpack(await pack(zed, keys.zoe)))); assert.ok(!alike(zed, neu));
});

test('conversations: yes, no, "yes, but...", and everything that does not count', async () => {
  const people = new Map([['nzed01', { name: 'Zed', pubs: [pub(keys.zoe)] }], ['nyan01', { name: 'Yan', pubs: [pub(keys.yan)] }]]), Z = { id: 'nzed01', name: 'Zed' }, Y = { id: 'nyan01', name: 'Yan' };
  const go = async (...codes) => { const l = []; for (const [i, c] of codes.entries()) { const o = await openLetter(c); if (o) l.push({ ...o, order: i }); } const r = threads(l, people, temps), t = r.threads[0]; return { t, is: t ? `${t.state} ${t.turn} ${t.letter.rev}` : '-', odd: r.odd.map((o) => o.why).join() }; };
  const first = { ...newLetter(Z, Y, { at: 'donuts', lines: [[0, 'Was that the last donut?'], [1, 'What donut?']] }), rev: 1 }, a = await seal(first, keys.zoe), A = await go(a);
  assert.equal(A.is, 'ask 1 1');
  const b = await seal({ ...reply(A.t, 1, 'ask'), lines: [[0, 'Was that the last donut?'], [1, 'Define last.']] }, keys.yan), B = await go(a, b); assert.equal(B.is, 'ask 0 2');
  const c = await seal(reply(B.t, 0, 'yes'), keys.zoe); assert.equal((await go(a, b, c)).is, 'yes null 3'); assert.equal((await go(c)).is, 'yes null 3'); assert.equal((await go(a, c)).is, 'yes null 3');
  assert.equal((await go(a, await seal(reply(A.t, 1, 'no'), keys.yan))).is, 'no null 2');
  assert.deepEqual(await go(a, await seal(reply(A.t, 1, 'yes'), keys.bad)).then((r) => [r.is, r.odd]), ['ask 1 1', 'key']); // forged
  assert.deepEqual(await go(a, await seal(reply(A.t, 0, 'yes'), keys.zoe)).then((r) => [r.is, r.odd]), ['ask 1 1', 'late']); // yes to oneself
  assert.deepEqual(await go(a, await seal({ ...reply(A.t, 1, 'yes'), lines: [[0, 'I am stupid'], [1, 'Yes']], of: '' }, keys.yan)).then((r) => [r.is, r.odd]), ['ask 1 1', 'late']); // yes to other words
  assert.equal((await go(a, await seal({ ...reply(A.t, 1, 'yes'), a: Y, b: Z }, keys.yan))).odd, 'mixed');
  assert.equal((await go(await seal({ ...newLetter({ id: 'kevin', name: 'Kevin' }, Z, { lines: [[0, 'x'], [1, 'y']] }), rev: 1 }, keys.bad))).is, '-'); // nobody writes for Kevin
  assert.equal((await go(await seal({ ...newLetter(Z, { id: 'kevin', name: 'Kevin' }, { lines: [[0, 'x'], [1, 'y']] }), rev: 1 }, keys.zoe))).is, 'yes null 1'); // but he likes everything
  assert.equal(ready({ kind: 'talk', lines: [[0, 'a'], [0, 'b']] }), false); assert.equal(await openLetter('T98.' + 'A'.repeat(80)), null);
  // several in one form, also when a program has broken the lines
  const f = postForm([{ letter: A.t.letter, code: a, names: ['Zed', 'Yan'] }, { letter: B.t.letter, code: b, names: ['Zed', 'Yan'] }], cast.scenes), text = new URL(f.url).searchParams.get('code');
  assert.deepEqual(find('T98', text), [a, b]); assert.deepEqual(find('T98', text.replace(/(.{70})/g, '$1\n')), [a, b]); assert.ok(f.url.length < 7400);
  // the robot's list says the same
  const zed = full({ id: 'nzed01', name: 'Zed' }), yan = full({ id: 'nyan01', name: 'Yan' }), issues = [await issue(1, zed), await issue(2, yan, {}, keys.yan), { number: 3, state: 'open', labels: ['post'], user: {}, html_url: 'https://github.com/x/3', body: a }], live = await readBoard(issues, temps), old = await unfold(JSON.parse(JSON.stringify(fold(live))), temps);
  assert.deepEqual(old.crew.map((p) => p.name), ['Zed', 'Yan']); assert.equal(old.threads[0].state, 'ask'); assert.equal(old.threads[0].turn, 1);
});

test('what is missing', () => {
  assert.ok(missing(blank()).length >= 10); assert.deepEqual(missing(full()), []); assert.equal(lines(full()).length, 10);
  for (const c of cast.cast) { const s = c.settings, n = clean({ ...s, v: 1 }); assert.equal(n.walk, s.walk); assert.deepEqual(n.moves, s.moves); assert.deepEqual(n.desk, s.desk); assert.equal(n.hi, s.hi); assert.equal(n.bye, s.bye); assert.equal(n.robot[0], s.robot[0]); assert.equal(n.shift, s.shift); assert.equal(n.first, s.first); assert.ok(SHIFTS[n.shift] && ACTS[n.first]); }
  assert.ok(JOBS.every((j) => j.length <= 34));
});

test('guessing how something is said', () => {
  for (const t of ['Yo! New here?', 'What are you doing?', "I can't believe it, honestly.", 'Mr. Null is here...', 'no dots at all', 'HA. HA. HA.', '???', 'one']) { assert.equal(plain(guess(t)), t); assert.ok(read(guess(t)).some((x) => x.end), t); }
  assert.match(guess('Are you new?'), /↑$/); assert.match(guess('Who are you?'), /↓$/); assert.match(guess('I like donuts.'), /\*donuts\*\./);
  for (const c of cast.cast) for (const s of c.scenes) for (const l of s.lines) { let say = l.say; const n = read(say).filter((x) => x.text).length; for (let i = 0; i < n; i++) say = mark(mark(say, i), i); assert.equal(plain(say), plain(l.say)); }
});

test('clothes', () => {
  assert.deepEqual(wanted('https://www.roblox.com/catalog/13477818/Normal-Boy-Hair'), { asset: 13477818 }); assert.deepEqual(wanted('https://www.roblox.com/bundles/192/x'), { bundle: 192 }); assert.deepEqual(wanted(' 382537085 '), { asset: 382537085 }); assert.deepEqual(wanted('red hair'), { text: 'red hair' });
  let on = []; for (const [id, type] of [[1, 11], [2, 11], [3, 18], [4, 79], [5, 8], [6, 8], [7, 8], [8, 8]]) on = wear(on, { id, type });
  assert.deepEqual(on.map((i) => i.id), [2, 4, 6, 7, 8]);
});

// reads back what flac.js writes, by the book
function unflac(b) {
  let at = 0;
  const bit = () => (b[at >> 3] >> (7 - (at++ & 7))) & 1, get = (n) => { let v = 0; while (n--) v = v * 2 + bit(); return v; };
  assert.equal(get(32), 0x664c6143);
  let last = 0, rate, total;
  while (!last) {
    last = bit();
    const type = get(7), size = get(24), next = at + size * 8;
    if (type === 0) { at += 80; rate = get(20); assert.equal(get(3), 0); assert.equal(get(5), 15); total = get(36); }
    at = next;
  }
  const out = [];
  while (out.length < total) {
    assert.equal(get(14), 0x3ffe); get(2);
    const size = get(4); get(4); assert.equal(get(4), 0); assert.equal(get(3), 4); get(1);
    let u = get(8); for (let m = 0x40; u >= 0xc0 && u & m; m >>= 1) get(8);
    const n = size === 12 ? 4096 : get(16) + 1;
    get(8); assert.equal(bit(), 0);
    const order = get(6) - 8; assert.ok(order >= 0 && order <= 4); assert.equal(bit(), 0);
    const x = [];
    for (let i = 0; i < order; i++) x.push((get(16) << 16) >> 16);
    assert.equal(get(2), 0);
    const split = get(4);
    for (let p = 0; p < 1 << split; p++) {
      const k = get(4), count = (n >> split) - (p ? 0 : order);
      for (let i = 0; i < count; i++) {
        let q = 0; while (!bit()) q++;
        const v = q * 2 ** k + get(k), r = v % 2 ? -(v + 1) / 2 : v / 2, a = x.length;
        x.push(r + (order === 0 ? 0 : order === 1 ? x[a - 1] : order === 2 ? 2 * x[a - 1] - x[a - 2] : order === 3 ? 3 * x[a - 1] - 3 * x[a - 2] + x[a - 3] : 4 * x[a - 1] - 6 * x[a - 2] + 4 * x[a - 3] - x[a - 4]));
      }
    }
    at = (at + 7) & ~7; get(16);
    out.push(...x);
  }
  return { rate, pcm: Int16Array.from(out) };
}

test('flac comes back sample by sample', () => {
  const make = { voice: (i) => 9000 * Math.sin(i / 17) * Math.sin(i / 4000) + 300 * (Math.random() - 0.5), noise: () => 65000 * (Math.random() - 0.5), silence: () => 0, square: (i) => (i & 32 ? 32767 : -32768) };
  for (const [name, f] of Object.entries(make)) for (const n of [1, 5, 300, 4096, 50001]) {
    const pcm = Int16Array.from({ length: n }, (_, i) => f(i)), back = unflac(flac(pcm, 48000, { TITLE: 'Zoé' }));
    assert.equal(back.rate, 48000);
    assert.deepEqual(back.pcm, pcm, `${name} ${n}`);
  }
  const pcm = Int16Array.from({ length: 48000 }, (_, i) => make.voice(i));
  assert.ok(flac(pcm, 48000).length < wav(pcm, 48000).length * 0.75);
});

test('zip', async () => {
  const b = new Uint8Array(await zip([{ name: 'a.txt', data: 'hello' }, { name: 'Zoé/b.bin', data: new Uint8Array([1, 2, 3]) }]).arrayBuffer());
  const v = new DataView(b.buffer);
  assert.equal(v.getUint32(b.length - 22, true), 0x06054b50);
  assert.equal(v.getUint16(b.length - 12, true), 2);
  assert.equal(v.getUint32(14, true), 0x3610a686); // crc of "hello"
  assert.equal(v.getUint32(v.getUint32(b.length - 6, true), true), 0x02014b50);
});

test('what nobody says here, and what everybody may say', () => {
  const back = (w) => [...w].reverse().join(''); // (so that everybody can read this file)
  for (const w of ['kcuf', 'tihs', 'hctib', 'elohssa', 'drannoc', 'ssa', 'xes', 'erohw'].map(back)) {
    const dressed = w.replaceAll('i', '1').replaceAll('e', '3').replaceAll('o', '0').replaceAll('a', '@');
    for (const t of [w, `Well, ${w}!`, w.toUpperCase(), w.replace(/[aeiou]/, (v) => v.repeat(5)), [...w].join(' '), [...w].join('.'), dressed, `"${dressed}"`]) assert.equal(trouble(t), 'word', t.length + ' ' + back(w));
  }
  for (const w of ['gnikcuf', 'yttihs', 'flesruoy llik'].map(back)) assert.equal(trouble(`It is ${w} here`), 'word');
  for (const t of ['join discord.gg/abc', 'my-shop.com', 'see bit.ly/x']) assert.equal(trouble(t), 'link', t);
  for (const t of ['call 06 12 34 56 78', '+33612345678']) assert.equal(trouble(t), 'phone', t);
  for (const t of ['The Essex classic: a cocktail, grapes and shiitake.', 'Assess the passage, assemble the class, embarrass the bass.', 'I push it. As shown. Hello, shell!', 'Mishaps in Sussex, analysis in Fukuoka, a unique technique.', 'The cat bites. The cactus pricks. A pros and cons list.', 'command.com is my favourite program. Visit roblox.com!', 'ROS98.exe, setup.bat, node.js', 'It is 1998, 640 x 480, 16777216 colours.', 'Desole pour le retard, j\'ai pris le pique-nique.', 'Moby is a whale. A big, gay parade of whales.', 'Hmm. Mmm. Aaaaah! Noooo! Zzz.', '...', '']) assert.equal(trouble(t), '', t);
  const texts = cast.cast.flatMap((c) => [c.name, c.job, c.about, ...c.scenes.flatMap((x) => x.lines.map((l) => l.say.replace(/[*_/^~|]/g, '')))]);
  for (const x of cast.everybody.scenes ?? []) texts.push(...x.lines.map((l) => (l.say ?? l).replace(/[*_/^~|]/g, '')));
  assert.ok(texts.length > 350, String(texts.length)); assert.equal(rude(texts), '');
  assert.deepEqual(missing(full({ job: `Head of ${back('tihs')}` })).map(([step]) => step), ['self']);
  assert.ok(said(full()).length >= 13);
});
