// An announcement: a sentence, and somebody saying it, for the loudspeakers in the ceiling. It is made on the site (js/air.js) and
// travels through GitHub as one signed code, with the sound inside. Nobody hears it before Tooooste has said yes (js/desk.js).
import { close, open as read } from './code.js';
import { small, title, whole, words } from './npc.js';
import { rude } from './polite.js';
import { bytes, letters } from './sign.js';
import { RATE } from './squeeze.js';

export const LONG = 15, WORDS = 160; // seconds, and letters
export const ROOM = (seconds) => Math.min(32000, Math.round(seconds * 2100) + 1500); // bytes for the sound: a form on GitHub holds 65000 letters
export const AGREE = 'These are my own words and my own voice. ROS 98 on Roblox may use both, for free. If I change my mind later, I tell Tooooste and he takes it out. If I am under 18, my parents said yes.';

export const newCall = (more = {}) => ({ id: 'a' + small() + small().slice(0, 3), words: '', by: '', sound: null, when: 0, ...more });
/** How long a squeezed sound is. */
export const long = (sound) => (sound?.length > 5 ? (sound[2] | (sound[3] << 8) | (sound[4] << 16)) / RATE : 0);

/** One that makes sense, or null. */
export function clean(c) {
  if (!/^a[a-z0-9]{6,11}$/.test(c?.id ?? '') || !(c.sound instanceof Uint8Array) || c.sound[0] !== 1) return null;
  const said = words(c.words, WORDS), by = title(c.by), seconds = long(c.sound);
  return said && by && seconds > 0.3 && seconds <= LONG + 1 && c.sound.length <= ROOM(LONG + 1) ? { id: c.id, words: said, by, seconds: Math.round(seconds * 10) / 10, sound: c.sound, when: whole(c.when, 0, 1e11, 0) } : null;
}
export function pack(c, pass) {
  const x = clean(c);
  if (!x) throw new Error('nothing in it');
  return close('A98', [1, x.id, x.by, x.words, x.when || Math.floor(Date.now() / 1000), letters(x.sound)], pass);
}
/** Reads one: { call, pub (empty when nobody signed it), code }, or null. */
export async function open(text) {
  const c = await read('A98', text, 90000);
  if (c?.data[0] !== 1) return null;
  try {
    const [, id, by, said, when, sound] = c.data, call = clean({ id, by, words: said, when, sound: bytes(String(sound)) });
    return call && { call, pub: c.pub, code: c.code };
  } catch { return null; }
}
/** What nobody may say in Roblox, if there is any. */
export const bad = (c) => rude([c.words, c.by].filter(Boolean));
