// The microphone, the recorder and the loudspeaker.

const dB = (v) => 20 * Math.log10(Math.max(v, 1e-6));
const BEFORE = 0.35; // seconds that are kept from before the button was pressed

export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode && window.isSecureContext);

export class Studio {
  onlevel = () => {}; // (loudness in dB, peak 0..1)
  ontake = () => {}; // (take, why)
  ready = false;
  recording = false;
  floor = -60; // how loud the room is when nobody speaks

  /** Asks for the microphone. Throws what the browser throws. */
  async open({ clean = false, device = '' } = {}) {
    this.close();
    const audio = { echoCancellation: false, autoGainControl: false, noiseSuppression: clean, channelCount: 1 };
    if (device) audio.deviceId = { ideal: device };
    const stream = await navigator.mediaDevices.getUserMedia({ audio });
    try {
      await this.wake();
      if (!this.tapped) { await this.ctx.audioWorklet.addModule(new URL('./tap.js', import.meta.url)); this.tapped = true; }
      this.stream = stream;
      this.source = this.ctx.createMediaStreamSource(stream);
      this.node = new AudioWorkletNode(this.ctx, 'tap');
      this.hush = this.ctx.createGain();
      this.hush.gain.value = 0;
      this.source.connect(this.node).connect(this.hush).connect(this.ctx.destination);
    } catch (e) {
      stream.getTracks().forEach((t) => t.stop());
      throw e;
    }
    this.before = [];
    this.quiet = [];
    this.node.port.onmessage = (e) => this.hear(e.data);
    stream.getAudioTracks()[0].onended = () => { this.stop('gone'); this.close(); this.onlost?.(); };
    this.ready = true;
  }

  async wake() {
    this.ctx ??= new AudioContext({ latencyHint: 'interactive' });
    if (this.ctx.state !== 'running') await this.ctx.resume();
  }

  get device() { return this.stream?.getAudioTracks()[0]?.getSettings?.().deviceId ?? ''; }

  close() {
    this.ready = false;
    if (this.node) this.node.port.onmessage = null;
    for (const n of [this.source, this.node, this.hush]) n?.disconnect();
    this.stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    this.stream = this.node = this.source = this.hush = null;
  }

  hear(piece) {
    let sum = 0, peak = 0;
    for (const v of piece) { sum += v * v; if (Math.abs(v) > peak) peak = Math.abs(v); }
    const loud = dB(Math.sqrt(sum / piece.length));
    const now = this.ctx.currentTime;
    // the room: the quieter part of the last seconds
    this.quiet.push(loud);
    if (this.quiet.length > 240) this.quiet.shift();
    if (this.quiet.length % 12 === 0) this.floor = [...this.quiet].sort((a, b) => a - b)[Math.floor(this.quiet.length * 0.12)];
    this.onlevel(loud, peak);
    if (!this.recording) {
      this.before.push(piece);
      if (this.before.length * 1024 > BEFORE * this.ctx.sampleRate) this.before.shift();
      return;
    }
    this.pieces.push(piece);
    const speaks = loud > Math.max(-46, Math.min(-24, this.floor + 12));
    if (speaks) { this.run = (this.run ?? 0) + 1; if (this.run > 2) this.spoke = now; } else this.run = 0;
    if (this.patience && this.spoke && now - this.spoke > this.patience) this.stop('quiet');
    else if (now - this.since > this.most) this.stop('long');
  }

  /** patience: stop by itself after so many seconds of silence (0: never). most: and after so many in any case */
  record(patience = 0, most = 60) {
    if (!this.ready || this.recording) return;
    this.hushed();
    this.pieces = this.before.slice();
    this.patience = patience;
    this.most = most;
    this.spoke = 0; this.run = 0;
    this.since = this.ctx.currentTime;
    this.recording = true;
  }

  stop(why = 'button') {
    if (!this.recording) return;
    this.recording = false;
    const take = develop(this.pieces, this.ctx.sampleRate);
    this.pieces = null;
    this.before = [];
    this.ontake(take, why);
  }

  cancel() { this.recording = false; this.pieces = null; }

  /** Plays a take, from where the voice begins to where it ends. */
  async play(take, done = () => {}) {
    this.hushed();
    await this.wake();
    const part = take.pcm.subarray(take.from, take.to);
    if (!part.length) return done();
    const b = this.ctx.createBuffer(1, part.length, take.rate), x = b.getChannelData(0);
    for (let i = 0; i < part.length; i++) x[i] = part[i] / 32768;
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.connect(this.ctx.destination);
    s.onended = () => { if (this.playing === s) { this.playing = null; done(); } };
    this.playing = s;
    this.done = done;
    s.start();
  }

  hushed() {
    const s = this.playing;
    if (!s) return;
    this.playing = null;
    s.stop();
    this.done();
  }
}

/** From pieces of sound to a take: where the voice starts and ends, and how good it came in. */
export function develop(pieces, rate) {
  const n = pieces.reduce((s, p) => s + p.length, 0), pcm = new Int16Array(n);
  let at = 0;
  for (const p of pieces) for (const v of p) pcm[at++] = Math.max(-32768, Math.min(32767, Math.round(v * 32767)));
  const step = Math.round(rate / 100), levels = [];
  for (let i = 0; i + step <= n; i += step) {
    let s = 0;
    for (let k = i; k < i + step; k++) s += pcm[k] * pcm[k];
    levels.push(dB(Math.sqrt(s / step) / 32768));
  }
  const sorted = [...levels].sort((a, b) => a - b);
  const room = sorted[Math.floor(sorted.length * 0.08)] ?? -90, top = sorted[Math.floor(sorted.length * 0.95)] ?? -90;
  const line = Math.min(Math.max(room + 9, -58, top - 34), top - 8);
  const on = levels.map((v) => v > line);
  const steady = (i) => on[i] && (on[i + 1] || on[i - 1]) && (on[i + 2] || on[i - 2] || on[i - 1]);
  let a = 0, b = levels.length - 1;
  while (a < levels.length && !steady(a)) a++;
  while (b > a && !steady(b)) b--;
  const spoken = levels.filter((v, i) => i >= a && i <= b && on[i]);
  const found = a < levels.length && top - room > 9 && top > -52 && spoken.length > 8;
  const from = found ? Math.max(0, a * step - Math.round(rate * 0.12)) : 0;
  const to = found ? Math.min(n, (b + 1) * step + Math.round(rate * 0.25)) : n;
  let peak = 0, flat = 0;
  for (let i = from; i < to; i++) { const v = Math.abs(pcm[i]); if (v > peak) peak = v; if (v >= 32700) flat++; }
  const power = spoken.reduce((s, v) => s + 10 ** (v / 10), 0) / Math.max(1, spoken.length);
  return { pcm, rate, from, to, found, peak: peak / 32768, flat, loud: spoken.length ? 10 * Math.log10(power) : -90, room, seconds: (to - from) / rate };
}
