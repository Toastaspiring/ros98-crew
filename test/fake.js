// For trying the booth without a microphone: await (await import('/test/fake.js')).fake()
export const until = async (f, ms = 12000) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await new Promise((r) => setTimeout(r, 25)); return Math.round(performance.now() - t); };
export async function fake(file = '/test/voice.wav') {
  const ctx = new AudioContext(); await ctx.resume();
  const voice = await ctx.decodeAudioData(await (await fetch(file)).arrayBuffer());
  const out = ctx.createMediaStreamDestination(), loud = ctx.createGain(), noise = ctx.createGain(), hiss = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() - 0.5) * 0.0016;
  hiss.buffer = b; hiss.loop = true; hiss.connect(noise).connect(out); hiss.start(); loud.connect(out);
  navigator.mediaDevices.getUserMedia = async () => out.stream.clone();
  navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'audioinput', deviceId: 'a', label: 'Headset' }, { kind: 'audioinput', deviceId: 'b', label: 'Webcam' }];
  localStorage.setItem('voices.checked', 'true');
  const speak = () => { const s = ctx.createBufferSource(); s.buffer = voice; s.connect(loud); s.start(); };
  const $ = (s) => document.querySelector(s);
  return { loud, noise, speak, state: ctx.state,
    /** Presses the red button, talks, waits for the end; gives what Tooooste says about it. */
    async take(talk = true) {
      $('.rec').click(); await until(() => $('.deck.on')); await new Promise((r) => setTimeout(r, 150));
      if (talk) speak(); else setTimeout(() => $('.rec').click(), 1100);
      await until(() => !$('.deck.on')); await new Promise((r) => setTimeout(r, 350));
      return $('.director p').innerText;
    } };
}
