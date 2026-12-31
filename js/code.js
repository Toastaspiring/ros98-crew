// Data as a short text that fits into a form or a link: json, squeezed, in letters, and signed by whoever made it:
// KIND.<data>.<whose>.<signature>
import { bytes, letters, sign, verify } from './sign.js';

const through = async (b, stream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(stream)).arrayBuffer());

export async function close(kind, data, pass) {
  const code = `${kind}.${letters(await through(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream('deflate-raw')))}`;
  return pass ? `${code}.${pass.x + pass.y}.${await sign(pass, code)}` : code;
}

/** All codes of a kind in a text. (Some programs break long lines, so there is a second look without the gaps.) */
export function find(kind, text) {
  // (an announcement has its sound inside)
  const look = (s) => s.match(new RegExp(`\\b${kind}\\.[\\w-]{10,${kind === 'A98' ? 60000 : 9000}}(?:\\.[\\w-]{86}\\.[\\w-]{86}(?![\\w-]))?`, 'g')) ?? [];
  const s = String(text ?? ''), found = look(s), whole = (l) => l.filter((c) => c.split('.').length === 4).length;
  if (found.length && whole(found) === found.length) return found;
  const again = look(s.replace(/\s+(?=[ART]98\.)/g, '|').replace(/\s+/g, ''));
  return whole(again) > whole(found) || !found.length ? again : found;
}

/** { data, pub: whose it is, code }, or null. pub is empty when nobody signed it, or somebody else did. */
export async function open(kind, text, most = 60000) {
  const code = find(kind, text)[0];
  if (!code) return null;
  try {
    const [, body, pub, signature] = code.split('.'), out = await through(bytes(body), new DecompressionStream('deflate-raw'));
    if (out.length > most) return null;
    const data = JSON.parse(new TextDecoder().decode(out));
    return Array.isArray(data) ? { data, code, pub: pub && (await verify(pub, signature, `${kind}.${body}`)) ? pub : '' } : null;
  } catch { return null; }
}
