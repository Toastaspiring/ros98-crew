// What nobody says in this office. Everything that others will read goes past here: in the wizard, on the board, and at the
// robot's. The words are only here as fingerprints, because Olga reads this file, and so might your little sister.
// To find the fingerprint of one more:  node -e "import('./js/polite.js').then((m) => console.log(m.mark('word')))"

const list = (s) => new Set(s.trim().split(/\s+/));
/** Also when they hide inside of another word. */
const DEEP = list(`
  1ry26ve 1xtvzuc 1aphvlf 1o4pi8b 19mj789 1ogqgnx 15fvo3p 14fkbtf 1fhzz46 14oshhs 94e4qo fee1dy 1kah897 yvi33c 1snrtdf 14h9oi0 10xihbf io2faw 1bq7o9k dn85c5 13vvrnl tzl4t2 1f4iqht 1032mzp
  x1gwtw 9qwfiv 1py54ae 1pox7vk 1eaqa9n 20ekfr 1nwvla7 zsp2h0 rzttli rglo6i nzn55j 1xfgh2i hl3vp6 egxquc`), SIZES = [4, 5, 6, 7, 8, 9, 10];
/** Only as words of their own: Essex, a cocktail and a classic are fine. */
const WHOLE = list(`
  1c8m2wt 1bx971f 1c9yn3z 13qx6d5 dzx596 1qocfay 16yqbm2 1y3ndff 1ddoja5 6ichpm ykn8e7 w55gv8 s31e38 h5yv8l 1npkzk5 gngj42 ngd4e0 16dnyit 1ob5fz3 1t0fziv vy81mf 19v7bqx 1wqvgzk nhzd8m 1frp2cz
  1tuoqs8 1268lwx 1im1d8p u74m7v pqb3iw 1rnutik z4446r 141oxyt xny30g 1vhn6s4 1q5twaw 1aa0xqj 1g4wmwe yy78ri 1p1uv49 5kl94a 1wfnhou 1v7p2w2 1x6y0cl 10yzs8e iaifv6 jyg210 vde1zp 1fcbu2d 1m768du
  1mb5nmv vi8muy 2004fv 158b12v 1binbgb 12puiis 6i2x4p 1cnrk16 180gc8s 18yxyyv zwanhs 1c3bpa1 19o6l49 fx8ycu zk9ty6 1yawuzt xk5v1q 1bh03oy rkfry0 161gpzq 11sx6ip ydf5tp gt37k 1mc1123 tg06pa
  r6zbk2 139yxdt 1pxs6i2 j056ce 9y1fov id0657 1g2gkbe y4jmfn 1vudwcx 10w411u 1fc3q8l dzzt2u g61p58 12ehn81 10f4tmu wn47zj lu366s pc1mej 15bikug y5vtm6 1d6wk4n 6pneyg 90oxu9 1b111oc 18pb84d
  1gglqc1 11d6dom cu748w 1p3zm3i ls4dp9 156ieit 1axoqs0 1myapg5 gdno5 146nw1y wq7c6b 1g854dz 13ig1zx 173a3vu zmlmab 10e731c ss1jbv 1mm4jvw 1rzpjqy wmjpjg 1qe90v8`);
/** Two words that are only bad together. */
const PAIRS = list('wnbak8 p80320 1npjkpg x1xmz0 1bnb5tq');

/** FNV-1a: a small number for a word. */
export function mark(w) {
  let h = 0x811c9dc5;
  for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(36);
}

const LOOKS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '|': 'i', '€': 'e', а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', і: 'i' };
const plain = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const inside = (w) => SIZES.some((n) => { for (let i = 0; i + n <= w.length; i++) if (DEEP.has(mark(w.slice(i, i + n)))) return true; return false; });
const is = (w) => WHOLE.has(mark(w)) || DEEP.has(mark(w));
function bad(w) {
  if (w.length < 2) return false;
  const [one, two] = ['$1', '$1$1'].map((r) => w.replace(/(.)\1{2,}/g, r));
  return [...new Set([w, one, two])].some((v) => is(v) || inside(v)) || is(w.replace(/(.)\1+/g, '$1'));
}

/** What Roblox would not let through: 'word', 'link' or 'phone'. Nothing when it is fine. */
export function trouble(text) {
  const s = plain(String(text ?? '')), ends = /\b(?!(?:command|roblox)\.com\b)[a-z\d-]+\.(?:com|net|org|gg|io|xyz|ru|tk|link|shop|me|ly)\b/;
  if (ends.test(s) || /\bdiscord ?(?:gg|app)\b/.test(s)) return 'link';
  if (/(?:\+?\d[\s./-]?){9,}/.test(s)) return 'phone';
  const words = s.split(/[^\p{L}]+/u).filter(Boolean), dressed = s.split(/\s+/).map((w) => w.replace(/^["'(.,]+|["').,?!]+$/g, '')).filter((w) => /^[\p{L}\d@$!|€]*\p{L}[\p{L}\d@$!|€]*$/u.test(w)).map((w) => [...w].map((c) => LOOKS[c] ?? c).join(''));
  if ([...words, ...dressed].some(bad) || words.slice(1).some((w, i) => PAIRS.has(mark(words[i] + w)))) return 'word';
  // l i k e   t h i s
  const spelled = words.map((w) => (w.length === 1 ? w : ' ')).join('').split(' ').filter((w) => w.length > 2);
  return spelled.some(bad) ? 'word' : '';
}
/** The first of some texts that would not get through. */
export const rude = (texts) => texts.find(trouble) ?? '';

/** Everything of a person, and of a letter, that others read. */
export const said = (npc) => [npc.name, npc.job, npc.by, npc.about, ...Object.values(npc.says).flat().map((l) => l.text ?? l), ...npc.moments.flatMap((m) => m.lines.map((l) => l.text ?? l))].filter(Boolean);
export const written = (l) => [l.a.name, l.b.name, l.note, ...l.lines.map(([, t]) => t)].filter(Boolean);
