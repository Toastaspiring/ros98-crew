import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DESKS, desks, field, form, readBoard } from '../js/board.js';
import { flac, wav } from '../js/flac.js';
import { bare, blank, clean, describe, lines, missing, pack, roll, title, unpack, words } from '../js/npc.js';
import { ACTS, JOBS, ORDER, SCENES, SHIFTS } from '../js/office.js';
import { wanted, wear } from '../js/roblox.js';

globalThis.matchMedia = () => ({ matches: false });
globalThis.ResizeObserver = class { observe() {} };
const { guess, mark, plain, read, seconds } = await import('../js/script.js');
const { zip } = await import('../js/zip.js');
const cast = JSON.parse(readFileSync(new URL('../data/cast.json', import.meta.url), 'utf8'));
const temps = cast.cast.map((c) => c.name);
const full = (more = {}) => { const n = Object.assign(blank(), { name: 'Zed', job: 'Naps', by: 'Zoe' }, more); n.look.user = 156; n.look.who = 'builderman'; for (const k of ORDER) for (let i = 0; i < SCENES[k][0]; i++) n.says[k].push({ id: k + i, text: `Line ${i} for ${k}.` }); return n; };
const body = (n, code) => `### Name\n\n${n.name}\n\n### Job\n\n${n.job}\n\n### Made by\n\n${n.by}\n\n### Roblox avatar\n\nx\n\n### Code\n\n${code}\n`;
const issue = async (number, n, more = {}) => ({ number, title: 'x', body: body(n, await pack(n)), state: 'open', labels: [{ name: 'crew' }], user: { login: 'someone' }, html_url: `https://github.com/x/${number}`, created_at: '2026-12-27T12:00:00Z', ...more });

test('sixteen people, 479 lines, no mark left in the words', () => {
  assert.equal(temps.length, 16);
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
  const url = form(full(), await pack(full()));
  assert.ok(url.length < 7000, String(url.length));
});

test('the longest possible person still fits into a link', async () => {
  const n = full({ about: 'x y z '.repeat(30) });
  const word = () => Math.random().toString(36).slice(2, 9);
  for (const k of ORDER) n.says[k] = Array.from({ length: SCENES[k][1] }, () => ({ text: Array.from({ length: 15 }, word).join(' ').slice(0, 118) }));
  const code = await pack(n);
  assert.ok(await unpack(code));
  assert.ok(code.length < 7000, `random words: ${code.length}`);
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
  const t = desks(r.crew, temps);
  assert.equal(t.length, DESKS); assert.equal(t[0].instead, 'Rob'); assert.equal(t.filter((x) => x.temp).length, 14); assert.ok(!t.some((x) => x.temp === 'Rob'));
  const many = await Promise.all(Array.from({ length: 19 }, (_, i) => issue(20 + i, full({ name: 'Nr' + i })))), m = await readBoard(many, temps);
  assert.equal(m.crew.length, 16); assert.equal(m.waiting.length, 3); assert.equal(desks(m.crew, temps).length, 16);
});

test('closing gives the desk back, unless they have moved in; states', async () => {
  const n = full(), at = async (more) => (await readBoard([await issue(1, n, more)], temps)).crew[0]?.state;
  assert.equal(await at({ state: 'closed' }), undefined);
  assert.equal(await at({ state: 'closed', labels: [{ name: 'In the game' }] }), 'in the game');
  assert.equal(await at({ labels: ['crew', 'voice recorded'] }), 'recorded');
  assert.equal(await at({ pull_request: {} }), undefined);
  assert.equal(field('### Name\r\n\r\nWalt\r\n', 'name'), 'Walt');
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
