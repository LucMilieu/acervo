/* Transcrição em português dentro do aparelho. Modelo: Kroko ASR (Banafo), CC-BY-SA; veja voz/LICENCA.txt */
"use strict";
importScripts("../lib/ort.js");
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("../lib/", self.location.href).href;
const INICIO = 4800; // silêncio inicial: melhora a primeira palavra
let S = null,
  cargaP = null;
const CACHE = "jbm-voz-1";
const url = (f) => new URL("../voz/" + f, self.location.href).href;
async function parte(f, cont) {
  let c = null;
  try {
    c = await caches.open(CACHE);
  } catch {}
  const u = url(f),
    tem = c && (await c.match(u));
  if (tem) return tem.arrayBuffer();
  const r = await fetch(u);
  if (!r.ok) throw Error("Não consegui baixar a voz (" + r.status + ").");
  const b = await r.clone().arrayBuffer();
  if (c) await c.put(u, r);
  return b;
}
const PARTES = [
  "encoder.parte0",
  "encoder.parte1",
  "encoder.parte2",
  "encoder.parte3",
  "encoder.parte4",
];
async function baixar() {
  for (let i = 0; i < PARTES.length; i++) {
    await parte(PARTES[i]);
    postMessage({ t: "baixando", p: (i + 1) / PARTES.length });
  }
  for (const f of ["decoder.onnx", "joiner.onnx", "tokens.txt", "modelo.json"])
    await parte(f);
}
function carregar() {
  return (cargaP ||= (async () => {
    await baixar();
    let n = 0;
    for (const p of PARTES) n += (await parte(p)).byteLength;
    const enc = new Uint8Array(n);
    let o = 0;
    for (const p of PARTES) {
      const b = await parte(p);
      enc.set(new Uint8Array(b), o);
      o += b.byteLength;
    }
    const op = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
    const e = await ort.InferenceSession.create(enc, op),
      d = await ort.InferenceSession.create(await parte("decoder.onnx"), op),
      j = await ort.InferenceSession.create(await parte("joiner.onnx"), op);
    const dec = new TextDecoder(),
      tk = dec
        .decode(await parte("tokens.txt"))
        .split("\n")
        .filter(Boolean)
        .map((l) => l.slice(0, l.lastIndexOf(" ")));
    S = { e, d, j, tk, m: JSON.parse(dec.decode(await parte("modelo.json"))) };
  })().catch((e) => {
    cargaP = null;
    throw e;
  }));
}
/* fbank de 80 faixas, igual ao kaldi (janela povey, 25 ms / 10 ms, 20 Hz a 7600 Hz) */
const NF = 512,
  JAN = 400,
  PAS = 160,
  FA = 80;
const jan = Float64Array.from({ length: JAN }, (_, i) =>
  Math.pow(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (JAN - 1)), 0.85),
);
const mel = (f) => 1127 * Math.log(1 + f / 700);
const faixas = (() => {
  const lo = mel(20),
    hi = mel(7600),
    d = (hi - lo) / (FA + 1),
    r = [];
  for (let b = 0; b < FA; b++) {
    const l = lo + b * d,
      c = l + d,
      h = c + d,
      w = [];
    let i0 = -1;
    for (let i = 0; i < NF / 2; i++) {
      const m = mel((16000 / NF) * i);
      if (m > l && m < h) {
        if (i0 < 0) i0 = i;
        w.push(m <= c ? (m - l) / (c - l) : (h - m) / (h - c));
      }
    }
    r.push([i0, w]);
  }
  return r;
})();
const cosT = new Float64Array(NF / 2),
  sinT = new Float64Array(NF / 2);
for (let i = 0; i < NF / 2; i++) {
  cosT[i] = Math.cos((2 * Math.PI * i) / NF);
  sinT[i] = -Math.sin((2 * Math.PI * i) / NF);
}
function fft(re, im) {
  for (let i = 1, j = 0; i < NF; i++) {
    let b = NF >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  for (let L = 2; L <= NF; L <<= 1) {
    const h = L >> 1,
      s = NF / L;
    for (let i = 0; i < NF; i += L)
      for (let k = 0; k < h; k++) {
        const a = i + k,
          b = a + h,
          c = cosT[k * s],
          z = sinT[k * s],
          x = re[b] * c - im[b] * z,
          y = re[b] * z + im[b] * c;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
  }
}
const PISO = Math.log(1.1920929e-7);
const re = new Float64Array(NF),
  im = new Float64Array(NF),
  q = new Float64Array(JAN);
function quadro(x, n, t, out, o) {
  // equivalente a snip_edges=false
  const ini = t * PAS + PAS / 2 - JAN / 2;
  let m = 0;
  for (let i = 0; i < JAN; i++) {
    let k = ini + i;
    while (k < 0 || k >= n) k = k < 0 ? -k - 1 : 2 * n - 1 - k;
    q[i] = x[k];
    m += q[i];
  }
  m /= JAN;
  for (let i = 0; i < JAN; i++) q[i] -= m;
  re.fill(0);
  im.fill(0);
  for (let i = JAN - 1; i > 0; i--) re[i] = (q[i] - 0.97 * q[i - 1]) * jan[i];
  re[0] = 0.03 * q[0] * jan[0];
  fft(re, im);
  for (let b = 0; b < FA; b++) {
    const [i0, w] = faixas[b];
    let e = 0;
    for (let i = 0; i < w.length; i++) {
      const k = i0 + i;
      e += w[i] * (re[k] * re[k] + im[k] * im[k]);
    }
    out[o + b] = Math.log(Math.max(e, 1.1920929e-7));
  }
}
/* Uma escuta: recebe o áudio aos pedaços e escreve enquanto a pessoa fala. */
let E = null;
const pred = async (h) =>
  (
    await S.d.run({
      y: new ort.Tensor(
        "int64",
        BigInt64Array.from(h.slice(-2).map(BigInt)),
        [1, 2],
      ),
    })
  ).decoder_out;
async function abrir(id) {
  await carregar();
  const st = {};
  for (const [k, s, t] of S.m.estados) {
    const l = s.reduce((a, b) => a * b, 1);
    st[k] =
      t === "int64"
        ? new ort.Tensor("int64", new BigInt64Array(l), s)
        : new ort.Tensor("float32", new Float32Array(l), s);
  }
  E = {
    id,
    st,
    x: new Float32Array(16000 * 30),
    n: INICIO,
    h: [0, 0],
    dec: await pred([0, 0]),
    p: 0,
    f: new Float32Array(3000 * FA),
    nf: 0,
  };
}
async function somar(x) {
  if (!E) return;
  if (E.n + x.length > E.x.length) {
    const y = new Float32Array((E.n + x.length) * 2);
    y.set(E.x.subarray(0, E.n));
    E.x = y;
  }
  E.x.set(x, E.n);
  E.n += x.length;
  await andar(false);
}
async function andar(fim) {
  const { T, passo, estados } = S.m;
  let alvo = fim
    ? Math.floor((E.n + PAS / 2) / PAS)
    : Math.max(0, Math.floor((E.n - JAN / 2 - PAS / 2) / PAS));
  if (alvo * FA > E.f.length) {
    const f = new Float32Array(alvo * 2 * FA);
    f.set(E.f.subarray(0, E.nf * FA));
    E.f = f;
  }
  for (; E.nf < alvo; E.nf++) quadro(E.x, E.n, E.nf, E.f, E.nf * FA);
  while (fim ? E.p < E.nf : E.p + T <= E.nf) {
    const bl = new Float32Array(T * FA).fill(PISO);
    bl.set(E.f.subarray(E.p * FA, Math.min(E.nf, E.p + T) * FA));
    const r = await S.e.run({
      x: new ort.Tensor("float32", bl, [1, T, FA]),
      ...E.st,
    });
    for (const [k] of estados) E.st[k] = r["new_" + k];
    const eo = r.encoder_out,
      q = eo.dims[1],
      D = eo.dims[2];
    for (let i = 0; i < q; i++) {
      const l = (
        await S.j.run({
          encoder_out: new ort.Tensor(
            "float32",
            eo.data.slice(i * D, (i + 1) * D),
            [1, D],
          ),
          decoder_out: E.dec,
        })
      ).logit.data;
      let b = 0;
      for (let k = 1; k < l.length; k++) if (l[k] > l[b]) b = k;
      if (b !== 0 && b !== 2) {
        E.h.push(b);
        E.dec = await pred(E.h);
      }
    }
    E.p += passo;
    postMessage({ t: "parcial", id: E.id, texto: junta(E.h) });
  }
}
async function fechar() {
  await somar(new Float32Array(12800));
  await andar(true);
  const t = junta(E.h);
  E = null;
  return t;
}
const junta = (h) =>
  h
    .slice(2)
    .map((i) => S.tk[i])
    .join("")
    .replace(/▁/g, " ")
    .trim();
let fila = Promise.resolve();
onmessage = ({ data: m }) => {
  fila = fila.then(async () => {
    try {
      if (m.t === "baixar") {
        await baixar();
        postMessage({ t: "baixado" });
      }
      if (m.t === "carregar") {
        await carregar();
        postMessage({ t: "pronto" });
      }
      if (m.t === "abrir") await abrir(m.id);
      if (m.t === "som" && E?.id === m.id) await somar(m.x);
      if (m.t === "fechar" && E?.id === m.id)
        postMessage({ t: "texto", id: m.id, texto: await fechar() });
    } catch (e) {
      postMessage({ t: "erro", id: m.id, erro: e.message || String(e) });
    }
  });
};
