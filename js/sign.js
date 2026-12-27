// Signatures (ECDSA, P-256): the part that the site and the robot at the reception share.
const KIND = { name: 'ECDSA', namedCurve: 'P-256' }, HOW = { name: 'ECDSA', hash: 'SHA-256' };

export const letters = (bytes) => { let s = ''; for (const c of bytes) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function make() {
  const k = await crypto.subtle.generateKey(KIND, true, ['sign', 'verify']), { d, x, y } = await crypto.subtle.exportKey('jwk', k.privateKey);
  return { d, x, y };
}
const secret = ({ d, x, y }) => crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d, x, y, ext: true }, KIND, false, ['sign']);
const open = (pub) => crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: pub.slice(0, 43), y: pub.slice(43), ext: true }, KIND, false, ['verify']);

export const sign = async (pass, text) => letters(new Uint8Array(await crypto.subtle.sign(HOW, await secret(pass), new TextEncoder().encode(text))));
export async function verify(pub, signature, text) {
  if (!/^[\w-]{86}$/.test(pub ?? '') || !/^[\w-]{86}$/.test(signature ?? '')) return false;
  try { return await crypto.subtle.verify(HOW, await open(pub), bytes(signature), new TextEncoder().encode(text)); } catch { return false; }
}
/** Whether both halves belong together. */
export const check = async (pass) => { try { return await verify(pass.x + pass.y, await sign(pass, 'hello'), 'hello'); } catch { return false; } };
