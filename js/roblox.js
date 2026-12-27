// Asks Roblox about avatars and items. Roblox itself does not talk to other websites, so this goes through
// roproxy.com, a public mirror of its addresses. It only ever gets the number or name that was typed in.

const at = (part, path) => `https://${part}.roproxy.com${path}`;

async function ask(url, init = {}) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { ...init, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (r.ok) return r.json();
    if ((r.status === 429 || r.status >= 500) && i < 3) { await new Promise((y) => setTimeout(y, 700 * 2 ** i)); continue; }
    throw Object.assign(new Error(`Roblox says ${r.status}`), { status: r.status });
  }
}

// what can be worn: number of the kind, what it is, how many at once, and which other kinds it takes the place of
export const KINDS = {
  2: ['T-shirt', 1], 8: ['Hat', 3], 11: ['Shirt', 1], 12: ['Pants', 1], 17: ['Head', 1, [79]], 18: ['Face', 1, [79]], 27: ['Torso', 1], 28: ['Right arm', 1], 29: ['Left arm', 1], 30: ['Left leg', 1], 31: ['Right leg', 1],
  41: ['Hair', 2], 42: ['Face thing', 3], 43: ['Neck', 2], 44: ['Shoulder', 2], 45: ['Front', 2], 46: ['Back', 2], 47: ['Waist', 2],
  64: ['T-shirt', 1], 65: ['Shirt', 1], 66: ['Pants', 1], 67: ['Jacket', 1], 68: ['Sweater', 1], 69: ['Shorts', 1], 70: ['Left shoe', 1], 71: ['Right shoe', 1], 72: ['Dress', 1],
  76: ['Eyebrows', 1], 77: ['Eyelashes', 1], 79: ['Head', 1, [17, 18]],
};
export const wearable = (type) => Object.hasOwn(KINDS, type);

/** Puts something on, and takes off what is in the way. */
export function wear(items, item) {
  const [, most, instead = []] = KINDS[item.type];
  let list = items.filter((i) => i.id !== item.id && !instead.includes(i.type));
  const same = list.filter((i) => i.type === item.type);
  if (same.length >= most) list = list.filter((i) => i !== same[0]);
  return [...list, item];
}

/** A name, a number or a link to a profile: who is that? */
export async function findUser(text) {
  const t = text.trim(), id = /users\/(\d+)/.exec(t)?.[1] ?? /^\d{1,14}$/.exec(t)?.[0];
  if (id) { const u = await ask(at('users', `/v1/users/${id}`)); return { id: u.id, name: u.name, shown: u.displayName }; }
  const name = t.replace(/^@/, '');
  if (!/^\w{3,20}$/.test(name)) return null;
  // (as plain text, because the mirror does not answer the question browsers ask before they send anything else)
  const r = await ask(at('users', '/v1/usernames/users'), { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ usernames: [name], excludeBannedUsers: false }) });
  const u = r.data?.[0];
  return u ? { id: u.id, name: u.name, shown: u.displayName } : null;
}

const hex = (c) => (/^[0-9a-f]{6}$/i.test(c ?? '') ? '#' + c.toLowerCase() : null);
function dressed(a) {
  const c = a.bodyColor3s, k = ['headColor3', 'torsoColor3', 'rightArmColor3', 'leftArmColor3', 'rightLegColor3', 'leftLegColor3'].map((n) => hex(c?.[n]));
  return {
    items: (a.assets ?? []).filter((i) => wearable(i.assetType?.id)).map((i) => ({ id: i.id, type: i.assetType.id, name: i.name, ...(i.meta?.order ? { order: i.meta.order } : {}) })),
    colors: k.every(Boolean) ? k : null, skin: k[0] ?? '#eab892', scale: a.scales ?? a.scale ?? null,
  };
}
export const avatar = async (user) => dressed(await ask(at('avatar', `/v2/avatar/users/${user}/avatar`)));
export const outfit = async (id) => dressed(await ask(at('avatar', `/v1/outfits/${id}/details`)));
export async function outfits(user) {
  const r = await ask(at('avatar', `/v2/avatar/users/${user}/outfits?page=1&itemsPerPage=25&isEditable=true`));
  return (r.data ?? []).filter((o) => o.outfitType !== 'DynamicHead').map((o) => ({ id: o.id, name: o.name }));
}

const WHERE = { user: ['/v1/users/avatar?userIds=', '720x720'], outfit: ['/v1/users/outfits?userOutfitIds=', '420x420'], item: ['/v1/assets?assetIds=', '250x250'] };
const seen = new Map();
/** Pictures of users, outfits or items: a Map of number to address. */
export async function pictures(what, ids) {
  const [path, size] = WHERE[what], out = new Map();
  let open = [];
  for (const id of new Set(ids)) { const u = seen.get(what + id); if (u) out.set(id, u); else open.push(id); }
  for (let i = 0; open.length && i < 5; i++) {
    if (i) await new Promise((y) => setTimeout(y, 900 * i));
    const r = await ask(at('thumbnails', `${path}${open.slice(0, 60).join(',')}&size=${size}&format=Png&isCircular=false`));
    for (const d of r.data ?? []) if (d.state !== 'Pending') { open = open.filter((x) => x !== d.targetId); if (d.imageUrl?.startsWith('https://')) { out.set(d.targetId, d.imageUrl); seen.set(what + d.targetId, d.imageUrl); } }
  }
  return out;
}

/** What somebody typed to put something on: { asset }, { bundle } or { text }. */
export function wanted(text) {
  const t = text.trim();
  const bundle = /bundles\/(\d+)/.exec(t)?.[1], asset = /(?:catalog|library|asset|item)\/(\d+)/.exec(t)?.[1] ?? /(?:rbxassetid:\/\/|[?&]id=)(\d+)/.exec(t)?.[1] ?? /^\d{3,16}$/.exec(t)?.[0];
  return bundle ? { bundle: +bundle } : asset ? { asset: +asset } : { text: t };
}
export async function item(id) {
  const d = await ask(at('economy', `/v2/assets/${id}/details`));
  return { id: d.AssetId ?? id, type: d.AssetTypeId, name: d.Name };
}
export async function bundle(id) {
  const d = await ask(at('catalog', `/v1/bundles/${id}/details`));
  return (d.items ?? []).filter((i) => i.type === 'Asset' && wearable(i.assetType)).map((i) => ({ id: i.id, type: i.assetType, name: i.name }));
}
/** Looks through the catalogue. */
export async function search(text) {
  const r = await ask(at('catalog', `/v1/search/items/details?Category=1&Limit=30&Keyword=${encodeURIComponent(text.slice(0, 60))}`));
  const out = [];
  for (const d of r.data ?? []) {
    if (d.itemType === 'Bundle') continue;
    if (wearable(d.assetType)) out.push({ id: d.id, type: d.assetType, name: d.name });
  }
  return out;
}

/** A picture with a line of ink around it, like everybody in the office has. */
export async function inked(url, { width = 5, most = 640 } = {}) {
  const im = await createImageBitmap(await (await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' })).blob());
  return outline(im, width, most);
}
export function outline(im, width = 5, most = 640) {
  const a = new OffscreenCanvas(im.width, im.height), x = a.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, a.width, a.height).data;
  let l = a.width, t = a.height, r = 0, b = 0;
  for (let y = 0; y < a.height; y++) for (let q = 0; q < a.width; q++) if (d[(y * a.width + q) * 4 + 3] > 24) { if (q < l) l = q; if (q > r) r = q; if (y < t) t = y; if (y > b) b = y; }
  if (r <= l) return null;
  const k = Math.min(1, most / (b - t)), w = Math.round((r - l + 1) * k), h = Math.round((b - t + 1) * k), m = Math.ceil(width) + 2;
  const shape = new OffscreenCanvas(w + 2 * m, h + 2 * m), s = shape.getContext('2d');
  s.drawImage(im, l, t, r - l + 1, b - t + 1, m, m, w, h);
  const ink = new OffscreenCanvas(shape.width, shape.height), i = ink.getContext('2d');
  i.drawImage(shape, 0, 0);
  i.globalCompositeOperation = 'source-in';
  i.fillStyle = '#282432';
  i.fillRect(0, 0, ink.width, ink.height);
  const out = document.createElement('canvas');
  out.width = shape.width; out.height = shape.height;
  const o = out.getContext('2d');
  for (let n = 0; n < 28; n++) { const g = (n / 28) * 6.283, z = width * (0.86 + 0.14 * Math.sin(n * 2.4)); o.drawImage(ink, z * Math.cos(g), z * Math.sin(g)); }
  o.drawImage(shape, 0, 0);
  return out;
}
