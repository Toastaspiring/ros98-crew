// Which announcements there are, and what has become of them. They live in the issues of the GitHub project, like everything here;
// the robot (.github/air.js) keeps a short list in data/air.json, and the sound of those with a yes in data/air/. The site and the
// robot share these rules. Only the owner of the project can say yes or no: by the desk on the site, by a label, or by an answer.
import { LABEL, REPO, field, labels } from './board.js';
import { open } from './call.js';

export const CALL = 'announcement', DECISION = 'decision', OWNER = REPO.split('/')[0];
export const STATE = { ask: 'waiting for Tooooste', yes: 'on the air', no: 'not on the air' }, GAME = 'in the game', FIX = 'needs a fix', TRUST = 'let them in';

/** What the labels say: yes, no, ask, fix, or new. */
export function state(issue) {
  const l = labels(issue), is = (name) => l.includes(name.toLowerCase());
  return is(STATE.yes) || is(GAME) ? 'yes' : is(STATE.no) ? 'no' : is(STATE.ask) ? 'ask' : is(FIX) ? 'fix' : 'new';
}
/** One issue, opened: { issue, url, login, call, pub, code, state, game, shut } */
export async function read(issue) {
  const o = await open(issue.body);
  return { issue: issue.number, url: issue.html_url, login: issue.user?.login ?? '', robot: issue.user?.type === 'Bot', since: issue.created_at, call: o?.call ?? null, pub: o?.pub ?? '', code: o?.code ?? '', state: state(issue), game: labels(issue).includes(GAME), trusted: labels(issue).includes(TRUST), shut: issue.state === 'closed' };
}

// ------------------------------------------------------------------ yes and no
const YES = /^(?:yes|yep|ok|okay|approved?|\u{1F44D}|\u2705)[\s.!]*$/iu, NO = /^(?:no|nope|\u{1F44E}|\u274C)(?:\s*[.,:!-]\s*([\s\S]*)|\s*)$/iu;
/** An answer under an issue: { yes, why }, or null when it is only talk. */
export function answer(text) {
  const s = String(text ?? '').trim();
  if (YES.test(s)) return { yes: true, why: '' };
  const n = NO.exec(s);
  return n ? { yes: false, why: (n[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 200) } : null;
}
/** The fingerprint of a code. A yes is only for the sound that he has heard, not for one that somebody put in its place later. */
export const print = async (code) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)))].slice(0, 6).map((b) => b.toString(16).padStart(2, '0')).join('');
/** The form that the desk fills in: one line for each, "yes 14 <fingerprint>" or "no 15 <fingerprint> too quiet". */
export const decisions = (body) => (field(body, 'What Tooooste says') || String(body ?? '')).split('\n').map((l) => /^\s*(yes|no)\s+#?(\d{1,7})\b(?:\s+([0-9a-f]{12})\b)?\s*(.*)$/i.exec(l)).filter(Boolean).map(([, w, n, p, why]) => ({ issue: +n, yes: w.toLowerCase() === 'yes', print: p ?? '', why: why.trim().slice(0, 200) }));

// ------------------------------------------------------------------ forms, filled in
const at = (template, f) => `https://github.com/${REPO}/issues/new?${new URLSearchParams({ template, ...f })}`;
/** The code is too long for a link, always: whoever sends it pastes it into the last field. */
export const callForm = (c, code) => ({ url: at('air.yml', { title: `Announcement by ${c.by}`, by: c.by, words: c.words }), paste: code });
export const decisionForm = (list) => at('decision.yml', { title: list.length > 1 ? `${list.length} decisions` : 'A decision', says: list.map((d) => `${d.yes ? 'yes' : 'no'} ${d.issue}${d.print ? ' ' + d.print : ''}${d.why ? ' ' + d.why.replace(/\s+/g, ' ') : ''}`).join('\n') });
/** What an issue looks like when it has been dealt with (without the sound, that has a place of its own then). */
export const callText = (c, note) => `### By\n\n${c.by}\n\n### What it says\n\n\`\`\`text\n${c.words}\n\`\`\`\n\n### The sound\n\n${note}\n`;

// ------------------------------------------------------------------ asking
const SAVED = `https://raw.githubusercontent.com/${REPO}/main/data/`;
/** The robot's list: { on, ask, no } */
export async function fetchAir() {
  const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const x = await get(`${SAVED}air.json`).catch(() => get('data/air.json'));
  return { on: x.on ?? [], ask: x.ask ?? [], no: x.no ?? [] };
}
/** The code of one that is on the air. */
export async function fetchSound(id) {
  for (const u of [`data/air/${id}.txt`, `${SAVED}air/${id}.txt`]) { const r = await fetch(u).catch(() => null); if (r?.ok) { const o = await open(await r.text()); if (o) return o; } }
  return null;
}
/** Everything that waits for an answer, with its sound. Straight from GitHub. */
export async function fetchDesk() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/issues?labels=${CALL}&state=open&per_page=100`, { headers: { Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error(`GitHub says ${r.status}`);
  return (await Promise.all((await r.json()).filter((i) => !i.pull_request && ['ask', 'new'].includes(state(i))).map(read))).filter((x) => x.call);
}
export { LABEL };
