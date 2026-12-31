import { work } from './work.js';

onmessage = ({ data: [n, job] }) => { try { const r = work(job); postMessage([n, r], [(r.pcm ?? r.sound).buffer]); } catch (e) { postMessage([n, null, String(e)]); } };
