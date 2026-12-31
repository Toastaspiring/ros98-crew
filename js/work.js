// The heavy lifting for announcements: make a recording small, and send one through the loudspeaker of the office. It happens in
// the background (js/worker.js) when the browser can do that, and otherwise right here.
import { announce, resample, seedOf } from './horn.js';
import { RATE, squeeze, unsqueeze } from './squeeze.js';

/** { small: what develop() of js/studio.js found (pcm, rate), most: bytes } or { loud: a squeezed sound, id } */
export function work(job) {
  if (job.small) {
    const { pcm, rate } = job.small, x = new Float64Array(pcm.length);
    for (let i = 0; i < x.length; i++) x[i] = pcm[i] / 32768;
    return { sound: squeeze(resample(x, rate, RATE), job.most) };
  }
  return announce(unsqueeze(job.loud), RATE, { seed: seedOf(job.id) });
}
