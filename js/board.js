// Who works here. The list lives in the issues of the GitHub project: the site reads them here, and so does
// the robot that keeps the list in the README (.github/board.js). What people write there is only ever text.
import { title, unpack, words } from './npc.js';

export const REPO = 'Toastaspiring/ros98-crew';
export const LABEL = 'crew';
export const DESKS = 16;

/** What somebody wrote under a heading of the form. */
export function field(body, heading) {
  for (const part of String(body ?? '').replace(/\r/g, '').split(/^###\s+/m)) {
    const [head, ...rest] = part.split('\n');
    if (head.trim().toLowerCase().startsWith(heading.toLowerCase())) {
      const text = rest.join('\n').trim();
      return text === '_No response_' ? '' : text;
    }
  }
  return '';
}

/** One issue: one person. */
export async function person(issue) {
  const labels = (issue.labels ?? []).map((l) => (typeof l === 'string' ? l : l.name).toLowerCase());
  const state = labels.includes('in the game') ? 'in the game' : labels.includes('voice recorded') ? 'recorded' : 'new';
  const npc = await unpack(field(issue.body, 'Code'));
  return {
    npc, state, issue: issue.number, url: issue.html_url, since: issue.created_at,
    name: title(field(issue.body, 'Name'), 16) || npc?.name || '', job: words(field(issue.body, 'Job'), 34) || npc?.job || '',
    by: title(field(issue.body, 'Made by')) || npc?.by || title(issue.user?.login) || 'somebody',
    // a closed issue gives the desk back, except when the person has moved in
    open: issue.state !== 'closed' || state === 'in the game',
  };
}

/** Everybody who has a desk, everybody who waits for one, and forms that make no sense. taken: names that are not free. */
export async function readBoard(issues, taken = []) {
  const crew = [], waiting = [], odd = [], names = new Set(taken.map((n) => n.toLowerCase()));
  const all = (await Promise.all(issues.filter((i) => !i.pull_request).map(person))).filter((p) => p.open).sort((a, b) => a.issue - b.issue);
  for (const p of all) {
    if (!p.npc || !p.name) odd.push({ ...p, why: 'code' });
    else if (names.has(p.name.toLowerCase())) odd.push({ ...p, why: 'name' });
    else { names.add(p.name.toLowerCase()); (crew.length < DESKS ? crew : waiting).push(p); }
  }
  return { crew, waiting, odd };
}

/** Who sits where: the new ones first, then those who only keep the chairs warm. temps: their names. */
export function desks(crew, temps) {
  const left = [...temps];
  const out = crew.map((p) => { const i = Math.max(0, left.indexOf(p.npc.seat)); return { person: p, instead: left.splice(i, 1)[0] }; });
  return [...out, ...left.slice(0, Math.max(0, DESKS - out.length)).map((temp) => ({ temp }))];
}

/** The form, filled in. */
export function form(npc, code) {
  const q = new URLSearchParams({ template: 'crew.yml', title: `New in the office: ${npc.name}`, name: npc.name, job: npc.job, by: npc.by, roblox: npc.look.user ? `${npc.look.who} (${npc.look.user})` : 'dressed piece by piece', code });
  return `https://github.com/${REPO}/issues/new?${q}`;
}

/** Asks GitHub; if it does not want to talk, the robot's last list has to do. */
export async function fetchBoard(taken) {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/issues?labels=${LABEL}&state=all&per_page=100`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(`GitHub says ${r.status}`);
    return { ...(await readBoard(await r.json(), taken)), live: true };
  } catch {
    const r = await fetch(`https://raw.githubusercontent.com/${REPO}/main/data/board.json`);
    if (!r.ok) throw new Error('no board');
    const list = (await r.json()).crew ?? [], crew = [];
    for (const p of list) { const npc = await unpack(p.code); if (npc) crew.push({ ...p, npc, name: title(p.name, 16), job: words(p.job, 34), by: title(p.by) }); }
    return { crew, waiting: [], odd: [], live: false };
  }
}
