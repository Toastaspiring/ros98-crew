// Pictures of people: their avatar as Roblox draws it, or a paper doll, always with a line of ink around it.
import { doll } from './doll.js';
import { inked, pictures } from './roblox.js';
import { album } from './shelf.js';

const made = new Map(); // key: a promise of an address
export const NOBODY = 'img/ui/nobody.webp';

const key = (l) => (l.own || (!l.user && !l.outfit) ? 'doll:' + l.items.map((i) => i.id).sort().join('.') + (l.colors ?? [l.skin]).join('') : l.outfit ? 'outfit:' + l.outfit : 'user:' + l.user);
export const plain = (look) => !look.user && !look.outfit && !look.items.length;

/** Makes sure the addresses of many are asked for at once. */
export const prepare = (looks) => {
  const users = looks.filter((l) => l.user && !l.own && !l.outfit).map((l) => l.user);
  return users.length > 1 ? pictures('user', users).catch(() => {}) : Promise.resolve();
};

/** The address of a picture. Never fails: whoever cannot be drawn stays a shadow. */
export function portrait(look, fresh = false) {
  if (plain(look)) return Promise.resolve(NOBODY);
  const k = key(look);
  if (fresh) made.delete(k);
  if (!made.has(k)) made.set(k, draw(look, k, fresh).catch(() => { made.delete(k); return NOBODY; }));
  return made.get(k);
}

async function draw(look, k, fresh) {
  // (an avatar can change, so its picture is only good for a day)
  const day = k.startsWith('user:') ? Math.floor(Date.now() / 864e5) : 0, name = `${k}@${day}`;
  let blob = fresh ? null : await album.get(name).catch(() => null);
  if (!blob) {
    let c;
    if (k.startsWith('doll:')) c = await doll(look);
    else { const [what, id] = [k.split(':')[0], look.outfit || look.user], url = (await pictures(what, [id])).get(id); c = url && (await inked(url)); }
    if (!c) throw new Error('nothing to see');
    blob = await new Promise((y) => c.toBlob(y, 'image/webp', 0.9));
    album.set(name, blob).catch(() => {});
  }
  return URL.createObjectURL(blob);
}
