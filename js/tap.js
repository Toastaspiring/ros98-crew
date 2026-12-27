// Listens to the microphone and hands the sound on in pieces of 1024 samples.
class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.piece = new Float32Array(1024); this.at = 0; }
  process([input]) {
    const n = input[0]?.length ?? 0;
    for (let i = 0; i < n; i++) {
      let v = 0;
      for (const channel of input) v += channel[i];
      this.piece[this.at++] = v / input.length;
      if (this.at === 1024) { this.port.postMessage(this.piece.slice()); this.at = 0; }
    }
    return true;
  }
}
registerProcessor('tap', Tap);
