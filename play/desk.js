// The whole trip of an announcement in one browser tab, with a pretend GitHub (for trying things out):
//   const t = await (await import('/play/desk.js')).office();
//   await t.press()       presses "Send it to Tooooste", pastes, and presses the green button there
//   location.hash = 'desk'
export async function office() {
  const real = window.fetch, issues = [], clip = { text: '' };
  navigator.clipboard.writeText = async (x) => { clip.text = x; };
  window.fetch = (u, o) => {
    const s = String(u);
    if (s.includes('raw.githubusercontent.com')) return Promise.resolve(new Response('', { status: 404 }));
    if (!s.includes('api.github.com/repos/')) return real(u, o);
    const l = /labels=(\w+)/.exec(s)[1], page = +(/[?&]page=(\d+)/.exec(s)?.[1] ?? 1);
    return Promise.resolve(new Response(JSON.stringify(page > 1 ? [] : issues.filter((i) => i.labels.some((x) => x.name === l) && (!s.includes('state=open') || i.state === 'open'))), { headers: { 'content-type': 'application/json' } }));
  };
  const heads = { 'air.yml': [['by', 'By'], ['words', 'What it says'], ['code', 'Code']], 'decision.yml': [['says', 'What Tooooste says']] }, box = (k, v) => (k === 'words' || k === 'by' ? v : '```text\n' + v + '\n```');
  return {
    issues, clip,
    async press(login = 'zoe', find = '#say:not([hidden]) .send a.big, #desk:not([hidden]) .decide a.big') {
      const a = [...document.querySelectorAll(find)].find((x) => x.offsetParent), stop = (e) => e.preventDefault();
      clip.text = '';
      a.addEventListener('click', stop);
      a.click();
      a.removeEventListener('click', stop);
      if (!a.href.includes('github.com')) return 'nothing to send';
      const q = new URL(a.href).searchParams, t = q.get('template'), number = 20 + issues.length;
      issues.push({ number, title: q.get('title'), state: 'open', comments: 0, labels: [{ name: { 'air.yml': 'announcement', 'decision.yml': 'decision' }[t] }], user: { login, type: 'User' }, html_url: `https://github.com/x/y/issues/${number}`, created_at: new Date().toISOString(), body: heads[t].map(([k, v]) => `### ${v}\n\n${box(k, k === 'code' ? clip.text : q.get(k) ?? '')}\n`).join('\n') });
      return issues.at(-1);
    },
    end() { window.fetch = real; },
  };
}
