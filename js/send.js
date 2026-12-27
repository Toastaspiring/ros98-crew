// Everything about somebody in one file: who they are (npc.json), how they look, and every line as a sound.
import { chosen } from './booth.js';
import { portrait } from './faces.js';
import { flac, wav } from './flac.js';
import { bare, lines } from './npc.js';
import { plain } from './script.js';
import { memo, takes } from './shelf.js';
import { wait } from './ui.js';
import { zip } from './zip.js';

export const AGREE = 'This is my own character and my own voice. ROS 98 on Roblox may use both, for free. If I change my mind later, I tell Tooooste and he takes them out. If I am under 18, my parents said yes.';

/** Which lines have a take, and which do not: { own, all: [{ key, text, take, scene }] } */
export async function recorded(npc, everybody) {
  const list = await takes.of(npc.id).catch(() => []), kept = memo.get('kept.' + npc.id, {}), by = {};
  for (const t of list) (by[t.line] ??= []).push(t);
  for (const k in by) by[k].sort((a, b) => a.n - b.n);
  const find = (key, text, scene) => ({ key, text, scene, take: chosen(by[key], kept[key], text) });
  return { own: lines(npc).map((l) => find(l.id, l.text, l.scene)), all: everybody.scenes.flatMap((s) => s.lines.map((l) => find('all-' + l.id, plain(l.say), 'all'))) };
}

const file = (npc, part) => `ROS98_${[npc.name, part, npc.by && 'by_' + npc.by].filter(Boolean).join('_').replace(/[^\p{L}\p{N}_-]+/gu, '_')}.zip`;

async function pack(npc, list, name, extra, progress) {
  const files = [], voice = [], n = {};
  for (const [i, l] of list.entries()) {
    const t = l.take, pcm = t.pcm.subarray(t.from, t.to), k = l.scene === 'all' ? l.key.slice(4) : `${l.scene}-${(n[l.scene] = (n[l.scene] ?? 0) + 1)}`;
    let data, end = 'flac';
    try { data = flac(pcm, t.rate, { TITLE: `${npc.name}: ${k}`, ARTIST: npc.by, ALBUM: 'ROS 98' }); } catch { data = wav(pcm, t.rate); end = 'wav'; }
    const path = `${l.scene === 'all' ? 'overtime' : 'voice'}/${k}.${end}`;
    files.push({ name: path, data });
    voice.push({ file: path, scene: l.scene, text: l.text, take: t.n, seconds: +t.seconds.toFixed(2), loud: +t.loud.toFixed(1), peak: +t.peak.toFixed(3), room: +t.room.toFixed(1) });
    progress((i + 1) / list.length);
    await wait(0);
  }
  files.push({ name: 'npc.json', data: JSON.stringify({ ...bare(npc), ...extra, made: new Date().toISOString(), agreed: AGREE, voice }, null, 1) });
  try { files.push({ name: 'portrait.webp', data: new Uint8Array(await (await fetch(await portrait(npc.look))).arrayBuffer()) }); } catch { /* then without */ }
  return new File([zip(files)], name, { type: 'application/zip' });
}

/** One file, or two when there is overtime (Discord takes 20 MB at a time). */
export async function parcel(npc, everybody, code, progress = () => {}) {
  const { own, all } = await recorded(npc, everybody), a = own.filter((l) => l.take), b = all.filter((l) => l.take), sum = a.length + b.length || 1;
  const out = [await pack(npc, a, file(npc), { code }, (k) => progress((k * a.length) / sum))];
  if (b.length) out.push(await pack(npc, b, file(npc, 'overtime'), { overtime: true }, (k) => progress((a.length + k * b.length) / sum)));
  progress(1);
  return out;
}
