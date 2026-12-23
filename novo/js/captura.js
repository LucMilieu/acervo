/* Entrega o som do microfone em 16 kHz, em blocos de um décimo de segundo. */
class Captura extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.k = sampleRate / o.processorOptions.para;
    this.b = new Float32Array(1600);
    this.n = 0;
    this.pos = 0;
    this.ac = 0;
    this.q = 0;
  }
  process([e]) {
    const x = e[0];
    if (!x) return true;
    for (let i = 0; i < x.length; i++) {
      this.ac += x[i];
      this.q++;
      this.pos++;
      if (this.pos >= this.k) {
        this.pos -= this.k;
        this.b[this.n++] = this.ac / this.q;
        this.ac = 0;
        this.q = 0;
        if (this.n === 1600) {
          this.port.postMessage(this.b, [this.b.buffer]);
          this.b = new Float32Array(1600);
          this.n = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor("captura", Captura);
