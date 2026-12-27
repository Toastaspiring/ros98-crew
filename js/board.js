// Who works here, and what they write to each other. All of it lives in the issues of the GitHub project: the site reads
// them here, and so does the robot at the reception, which tidies up (.github/board.js).
// What people write there is only ever text, and what counts is signed (js/key.js).
import { find } from './code.js';
import { open, title, words } from './npc.js';
import { rude, said, written } from './polite.js';
import { open as openLetter, threads, where } from './post.js';

export const REPO = 'Toastaspiring/ros98-crew';
export const LABEL = 'crew', POST = 'post';
export const DESKS = 16;
const OWNER = REPO.split('/')[0];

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
export const labels = (issue) => (issue.labels ?? []).map((l) => (typeof l === 'string' ? l : l.name).toLowerCase());

/** One issue: one person, or a new version of one. */
export async function person(issue) {
  const l = labels(issue), state = l.includes('in the game') ? 'in the game' : l.includes('voice recorded') ? 'recorded' : 'new';
  const o = await open(issue.body);
  return {
    npc: o?.npc ?? null, code: o?.code ?? '', pub: o?.pub ?? '', was: o?.was ?? [], when: o?.when ?? 0, gone: !!o?.gone, state, trusted: l.includes('let them in'),
    issue: issue.number, url: issue.html_url, since: issue.created_at, login: issue.user?.login ?? '', robot: issue.user?.type === 'Bot',
    name: o?.npc.name || title(field(issue.body, 'Name'), 16), job: o?.npc.job || words(field(issue.body, 'Job'), 34), by: o?.npc.by || title(field(issue.body, 'Made by')) || title(issue.user?.login) || 'somebody',
    // a closed issue gives the desk back, except when the person has moved in
    open: issue.state !== 'closed' || state === 'in the game',
  };
}

/**
 * Whether somebody may change a person who is here already: same key, same GitHub account (what Tooooste sends in for others
 * is not his, except when nobody has signed it yet), or Tooooste says so.
 */
export function may(base, p) {
  const account = !p.robot && !!p.login && p.login === base.login && (p.login !== OWNER || !base.pub);
  return !!p.pub && (p.pub === base.pub || account || p.trusted);
}

/** All letters in some issues, opened. */
export async function letters(issues) {
  const out = [];
  for (const i of issues) for (const code of find('T98', i.body)) { const o = await openLetter(code); if (o) out.push({ ...o, issue: i.number, url: i.html_url, order: i.number, login: i.user?.login ?? '', done: labels(i).includes('in the game'), trusted: labels(i).includes('let them in') }); }
  return out;
}

/**
 * Everybody who has a desk, everybody who waits for one, new versions of them, forms that make no sense, and the post.
 * temps: id -> name of the placeholders; more: letters from elsewhere.
 * A new version is a form of its own; it counts at once, and the robot puts it where it belongs later.
 */
export async function readBoard(issues, temps, more = []) {
  const real = issues.filter((i) => !i.pull_request), forms = real.filter((i) => labels(i).includes(LABEL));
  const all = (await Promise.all(forms.map(person))).filter((p) => p.open).sort((a, b) => a.issue - b.issue);
  const people = [], odd = [], changes = [], ids = new Map(), names = new Map([...temps.values()].map((n) => [n.toLowerCase(), null]));
  for (const p of all) {
    if (!p.npc || !p.name) { odd.push({ ...p, why: 'code' }); continue; }
    if (!p.trusted && rude(said(p.npc))) { odd.push({ ...p, why: 'rude' }); continue; } // (Tooooste may think that it is fine)
    const low = p.name.toLowerCase(), base = ids.get(p.npc.id), free = !names.has(low) || (base && names.get(low) === base);
    if (base && !may(base, p)) odd.push({ ...p, why: 'key', of: base });
    else if (!free) odd.push({ ...p, why: 'name', of: base });
    else if (base) {
      changes.push({ ...p, of: base });
      if (p.when < base.when) continue;
      names.delete(base.name.toLowerCase());
      names.set(low, base);
      Object.assign(base, { npc: p.npc, name: p.name, job: p.job, by: p.by, when: p.when, code: p.code, pub: p.pub, gone: p.gone, was: [...new Set([...p.was, ...base.was, base.pub])].filter((k) => k && k !== p.pub) });
    } else { ids.set(p.npc.id, p); names.set(low, p); people.push(p); }
  }
  const here = people.filter((p) => !p.gone);
  // (closed forms only count when they are letters: the robot closes those it has put somewhere else)
  const all_ = await letters(real.filter((i) => i.state !== 'closed' || labels(i).includes(POST))), mail = all_.filter((e) => e.trusted || !rude(written(e.letter))), post = threads([...mail, ...more], keys(here), temps);
  return { crew: here.slice(0, DESKS), waiting: here.slice(DESKS), left: people.filter((p) => p.gone), changes, odd, mail, threads: post.threads, returned: [...post.odd, ...all_.filter((e) => !mail.includes(e)).map((e) => ({ ...e, why: 'rude' }))] };
}
export const keys = (people) => new Map(people.map((p) => [p.npc.id, { name: p.name, pubs: [p.pub, ...p.was].filter(Boolean) }]));

// who goes home first, when nobody has chosen a desk. The others talk about Kevin all day, so he is the last
const GOES = ['Tim', 'Ivy', 'Luis', 'Dana', 'Priya', 'Pat', 'Zoe', 'Ben', 'Finn', 'Mina', 'Olga', 'Ana', 'Rob', 'Walt', 'Mo', 'Kevin'];
/** Who sits where: the new ones first, then those who only keep the chairs warm. names: of the placeholders. */
export function desks(crew, names) {
  const left = [...names], chosen = new Set(crew.map((p) => p.npc.seat));
  const out = crew.map((p) => {
    // (a desk that somebody else asked for stays free for them)
    const who = left.includes(p.npc.seat) ? p.npc.seat : GOES.find((n) => left.includes(n) && !chosen.has(n)) ?? GOES.find((n) => left.includes(n)) ?? left[0];
    left.splice(left.indexOf(who), 1);
    return { person: p, instead: who };
  });
  return [...out, ...left.slice(0, Math.max(0, DESKS - out.length)).map((temp) => ({ temp }))];
}

// ------------------------------------------------------------------ forms, filled in
const LONG = 6300; // GitHub does not like longer addresses (and those who still have to log in there get an error from about 7000)
/** { url, paste: what is too long for a link and has to be pasted into the last field } */
function form(template, fields) {
  const at = (f) => `https://github.com/${REPO}/issues/new?${new URLSearchParams({ template, ...f })}`;
  const url = at(fields);
  if (url.length < LONG) return { url, paste: '' };
  const { code, ...rest } = fields;
  return { url: at(rest), paste: code };
}
export const avatarOf = (npc) => (npc.look.user ? `${npc.look.who} (${npc.look.user})` : 'dressed piece by piece');
export const crewForm = (npc, code, what = 'New in the office') => form('crew.yml', { title: `${what}: ${npc.name}`, name: npc.name, job: npc.job, by: npc.by, roblox: avatarOf(npc), code });
/** What the form of a person looks like when it has been sent. */
export const crewText = (npc, code) => sheet([['Name', npc.name], ['Job', npc.job], ['Made by', npc.by], ['Roblox avatar', avatarOf(npc)], ['Code', boxed(code)]]);
// (in a box of its own, text stays text)
const boxed = (text) => '```text\n' + text + '\n```', sheet = (list) => list.map(([k, v]) => `### ${k}\n\n${v}\n`).join('\n');

const VERB = { ask: ['suggests', 'would rather say it like this'], yes: ['says: deal!'], no: ['says: no, thanks'] };
/** A letter for people who read along: [what it is, the words]. names: of both. */
export function told(l, names, scenes) {
  const me = names[l.by] || 'Somebody', you = names[1 - l.by], what = l.kind === 'line' ? `a line for ${names[1]}` : 'a conversation', w = where(l);
  const short = l.word === 'ask' ? (l.rev > 1 ? `${me} to ${you}: yes, but...` : `${me} suggests ${what}${l.kind === 'line' ? '' : ` to ${you}`}`) : `${me} ${VERB[l.word][0]} (${what}${l.kind === 'line' ? '' : ` with ${you}`})`;
  const text = [l.kind === 'line' ? scenes?.[l.scene]?.title : w && w[0].toUpperCase() + w.slice(1), ...l.lines.filter(([, t]) => t).map(([s, t]) => `${names[s]}: ${words(t, 120)}`)].filter(Boolean).join('\n');
  return [short, text];
}
/** items: [{ letter, code, names }] */
export function postForm(items, scenes) {
  const t = items.map((i) => told(i.letter, i.names, scenes)), long = t.map(([a, b]) => `${a}\n${b}`).join('\n\n'), code = items.map((i) => i.code).join('\n');
  const f = { title: items.length > 1 ? `${items.length} letters` : t[0][0], words: long, code }, all = form('post.yml', f);
  return all.paste ? form('post.yml', { ...f, words: t.map(([a]) => a).join('\n') }) : all;
}
export const postText = (item, scenes) => { const [what, text] = told(item.letter, item.names, scenes); return { title: what, body: sheet([['The words', boxed(text)], ['Code', boxed(item.code)]]) }; };

// ------------------------------------------------------------------ asking GitHub
async function ask(label) {
  const out = [];
  for (let page = 1; page < 5; page++) {
    const r = await fetch(`https://api.github.com/repos/${REPO}/issues?labels=${label}&state=all&per_page=100&page=${page}`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(`GitHub says ${r.status}`);
    const some = await r.json();
    out.push(...some);
    if (some.length < 100) break;
  }
  return out;
}
/** If GitHub does not want to talk (it answers 60 questions an hour), the robot's last list has to do. */
export async function fetchBoard(temps, more = []) {
  try {
    const both = await Promise.all([ask(LABEL), ask(POST)]), issues = [...new Map(both.flat().map((i) => [i.number, i])).values()];
    return { ...(await readBoard(issues, temps, more)), live: true };
  } catch {
    const r = await fetch(`https://raw.githubusercontent.com/${REPO}/main/data/board.json`).then((x) => (x.ok ? x : fetch('data/board.json')));
    if (!r.ok) throw new Error('no board');
    return { ...(await unfold(await r.json(), temps, more)), live: false };
  }
}
/** The robot's list, and back. */
export const fold = (b) => ({ crew: [...b.crew, ...b.waiting].map((p) => ({ name: p.name, job: p.job, by: p.by, state: p.state, issue: p.issue, url: p.url, since: p.since, code: p.code, was: p.was })), post: b.threads.map((t) => ({ code: t.code, issue: t.from.issue, url: t.from.url, state: t.state, done: t.from.done })) });
export async function unfold(x, temps, more = []) {
  const here = [], list = [];
  for (const p of x.crew ?? []) { const o = await open(p.code); if (o) here.push({ ...p, npc: o.npc, pub: o.pub, was: p.was ?? o.was, name: title(p.name, 16), job: words(p.job, 34), by: title(p.by) }); }
  for (const l of x.post ?? []) { const o = await openLetter(l.code); if (o) list.push({ ...o, ...l, order: l.issue }); }
  const post = threads([...list, ...more], keys(here), temps);
  return { crew: here.slice(0, DESKS), waiting: here.slice(DESKS), left: [], changes: [], odd: [], mail: list, threads: post.threads, returned: post.odd };
}
