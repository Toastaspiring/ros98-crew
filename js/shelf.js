// Keeps the takes in this browser (IndexedDB), and small things to remember (localStorage).
// Nothing here ever leaves the device by itself.

let base, spare = null; // spare: only until the page is closed, when the browser does not let us keep anything

const open = () => (base ??= new Promise((yes, no) => {
  const r = indexedDB.open('ros98-voices', 2);
  r.onupgradeneeded = () => {
    const has = r.result.objectStoreNames;
    if (!has.contains('takes')) r.result.createObjectStore('takes', { keyPath: 'id' }).createIndex('role', 'role');
    if (!has.contains('pictures')) r.result.createObjectStore('pictures');
  };
  r.onsuccess = () => yes(r.result);
  r.onerror = () => no(r.error);
}).catch(() => { spare = new Map(); return null; }));

async function ask(mode, work, store = 'takes') {
  const db = await open();
  return new Promise((yes, no) => {
    const t = db.transaction(store, mode), r = work(t.objectStore(store));
    t.oncomplete = () => yes(r?.result);
    t.onerror = t.onabort = () => no(t.error);
  });
}

export const takes = {
  /** take: { role, line, n, ...what develop() found } */
  async add(take) {
    take.id = `${take.role}/${take.line}/${take.n}`;
    if (await open()) await ask('readwrite', (s) => s.put(take)); else spare.set(take.id, take);
    navigator.storage?.persist?.();
    return take;
  },
  async of(role) {
    if (await open()) return ask('readonly', (s) => s.index('role').getAll(role));
    return [...spare.values()].filter((t) => t.role === role);
  },
  async drop(id) { if (await open()) await ask('readwrite', (s) => s.delete(id)); else spare.delete(id); },
  async clear(role) { for (const t of await this.of(role)) await this.drop(t.id); },
  /** How many takes per role. */
  async count() {
    const keys = (await open()) ? await ask('readonly', (s) => s.getAllKeys()) : [...spare.keys()];
    const out = {};
    for (const k of keys) { const [role, line] = k.split('/'); (out[role] ??= new Set()).add(line); }
    return Object.fromEntries(Object.entries(out).map(([r, s]) => [r, s.size]));
  },
  get lasting() { return !spare; },
};

/** Pictures that took some work: a Blob for a key. */
export const album = {
  async get(key) { return (await open()) ? ask('readonly', (s) => s.get(key), 'pictures') : undefined; },
  async set(key, blob) { if (await open()) await ask('readwrite', (s) => s.put(blob, key), 'pictures'); },
};

export const memo = {
  get(key, other = null) { try { return JSON.parse(localStorage.getItem('voices.' + key)) ?? other; } catch { return other; } },
  set(key, value) { try { localStorage.setItem('voices.' + key, JSON.stringify(value)); } catch { /* then not */ } },
};

/** The people somebody is making here. */
export const drafts = {
  all() { return Object.values(memo.get('people', {})).sort((a, b) => (b.touched ?? 0) - (a.touched ?? 0)); },
  get(id) { return memo.get('people', {})[id] ?? null; },
  save(npc) { memo.set('people', { ...memo.get('people', {}), [npc.id]: { ...npc, touched: Date.now() } }); },
  drop(id) { const p = memo.get('people', {}); delete p[id]; memo.set('people', p); },
};
