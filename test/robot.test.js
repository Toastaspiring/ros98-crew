import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { blank, pack } from '../js/npc.js';
import { ORDER, SCENES } from '../js/office.js';

const somebody = async (name, more = {}) => { const n = Object.assign(blank(), { name, job: 'Nap | manager', by: '[x](http://evil)' }, more); n.look.user = 156; for (const k of ORDER) for (let i = 0; i < SCENES[k][0]; i++) n.says[k].push({ text: 'Hello.' }); return pack(n); };
const issue = (number, name, code, more = {}) => ({ number, title: name, state: 'open', comments: 0, labels: [{ name: 'crew' }], user: { login: 'someone' }, html_url: `https://github.com/x/y/issues/${number}`, created_at: '2026-12-27T12:00:00Z', body: `### Name\n\n${name}\n\n### Job\n\nNap | manager\n\n### Made by\n\n[x](http://evil) @everyone\n\n### Roblox avatar\n\n_No response_\n\n### Code\n\n${code}\n`, ...more });

test('the robot counts, greets and writes the list', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'crew-')), root = new URL('..', import.meta.url);
  try {
    for (const f of ['js', 'data', '.github', 'README.md', 'package.json']) cpSync(new URL(f, root), join(dir, f), { recursive: true });
    const list = [issue(1, 'Zed', await somebody('Zed', { seat: 'Olga' }), { labels: [{ name: 'crew' }, { name: 'in the game' }], comments: 2 }), issue(2, 'Yan', await somebody('Yan')), issue(3, 'Kevin', await somebody('Kevin')), issue(4, 'Broken', 'R98.nothing')];
    // the real script, with GitHub played by this file
    writeFileSync(join(dir, 'github.mjs'), `const list = ${JSON.stringify(list)}; globalThis.fetch = async (u) => new Response(JSON.stringify(String(u).includes('page=1') ? list : []), { status: 200 });`);
    const out = execFileSync(process.execPath, ['--import', './github.mjs', '.github/board.js', '--dry'], { cwd: dir, encoding: 'utf8', env: { ...process.env, GITHUB_REPOSITORY: 'x/y' } });
    const readme = readFileSync(join(dir, 'README.md'), 'utf8'), saved = JSON.parse(readFileSync(join(dir, 'data/board.json'), 'utf8'));
    assert.match(out, /2 at a desk, 0 waiting, 2 odd/);
    assert.deepEqual(saved.crew.map((p) => [p.name, p.state]), [['Zed', 'in the game'], ['Yan', 'new']]);
    assert.match(readme, /14 of 16 desks are free/); assert.match(readme, /\*\*in the game\*\*/);
    assert.doesNotMatch(readme.split('<!-- board -->')[1], /\]\(http:\/\/evil|@everyone|Nap \| manager/);
    assert.equal((out.match(/\/comments/g) ?? []).length, 3); // Yan, Kevin and Broken; nobody has to greet Zed again
    assert.match(out, /There is a \*\*Kevin\*\* here already/); assert.match(out, /has no code/); assert.match(out, /gets the desk of/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
