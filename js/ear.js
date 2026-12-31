// Hearing an announcement the way the office does: chime, click, voice, click, chime.
import { studio } from './booth.js';
import { work } from './work.js';

let worker, n = 0;
const jobs = new Map();
function begin() {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data: [k, r, e] }) => { const j = jobs.get(k); jobs.delete(k); if (r) j?.yes(r); else j?.no(new Error(e)); };
    // (an old browser: then without)
    worker.onerror = () => { worker = null; for (const j of jobs.values()) j.again(); jobs.clear(); };
  } catch { worker = null; }
  return worker;
}
function ask(job) {
  const here = () => new Promise((r) => setTimeout(r, 40)).then(() => work(job));
  if (!begin()) return here();
  return new Promise((yes, no) => { jobs.set(++n, { yes, no, again: () => here().then(yes, no) }); worker.postMessage([n, job]); });
}

/** A recording, small enough for a form. */
export const shrink = async (take, most) => (await ask({ small: { pcm: take.pcm.slice(take.from, take.to), rate: take.rate }, most })).sound;
const done = new Map();
/** A squeezed sound, as it comes out of the loudspeaker: { pcm, rate, marks }. key: when there is more than one with this id. */
export function office(sound, id, key = id) {
  let r = done.get(key);
  if (!r) { r = ask({ loud: sound, id }); done.set(key, r); r.catch(() => done.delete(key)); if (done.size > 12) done.delete(done.keys().next().value); }
  return r;
}

const PARTS = [['up', 'chime'], ['on', 'click'], ['voice', 'voice'], ['off', 'click'], ['down', 'chime']];
export const loudspeaker = {
  now: null, // what is playing
  /** on(loud from 0 to 1, which part: 0 to 4, or -1, seconds); end() comes when it is over, or somebody stopped it */
  async play({ pcm, rate, marks }, { on = () => {}, end = () => {} } = {}) {
    this.stop();
    studio.hushed();
    const me = (this.now = { end });
    await studio.wake();
    if (this.now !== me) return;
    const ctx = studio.ctx, b = ctx.createBuffer(1, pcm.length, rate), s = ctx.createBufferSource(), a = ctx.createAnalyser(), wave = new Float32Array(1024);
    b.copyToChannel(pcm, 0);
    s.buffer = b;
    a.fftSize = 1024;
    s.connect(a).connect(ctx.destination);
    me.s = s;
    const t0 = ctx.currentTime;
    s.onended = () => { if (this.now === me) this.stop(); };
    s.start();
    const step = () => {
      if (this.now !== me) return;
      a.getFloatTimeDomainData(wave);
      let sum = 0;
      for (const v of wave) sum += v * v;
      const t = ctx.currentTime - t0;
      on(Math.min(1, Math.sqrt(sum / wave.length) * 3.4), t >= marks.end ? -1 : PARTS.findLastIndex(([k]) => t >= marks[k] - 0.02), t);
      requestAnimationFrame(step);
    };
    step();
  },
  stop() { const me = this.now; if (!me) return; this.now = null; try { me.s?.stop(); } catch { /* it had not begun */ } me.end(); },
};
export { PARTS };
