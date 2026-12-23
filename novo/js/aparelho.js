/* Câmera, GPS, mapas, fotos do celular, voz, QR e leitura de placa. */
import { gz, carregaScript, norm } from "./base.js";
import { prontos } from "./nomes.js";
/* --- fotos --- */
const jpeg = (c, q) =>
  new Promise((o, n) =>
    c.toBlob(
      (b) => (b ? o(b) : n(Error("Não consegui preparar a foto."))),
      "image/jpeg",
      q,
    ),
  );
export async function prepara(src, w, h) {
  const f = async (m, q, quadro) => {
    const c = document.createElement("canvas"),
      k = Math.min(1, m / Math.max(w, h));
    if (quadro) {
      const l = Math.min(w, h);
      c.width = c.height = m;
      c.getContext("2d").drawImage(
        src,
        (w - l) / 2,
        (h - l) / 2,
        l,
        l,
        0,
        0,
        m,
        m,
      );
    } else {
      c.width = Math.round(w * k);
      c.height = Math.round(h * k);
      c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
    }
    return jpeg(c, q);
  };
  return [await f(2000, 0.86), await f(200, 0.8, true)];
}
export async function preparaArquivo(a) {
  let i;
  try {
    i = await createImageBitmap(a, { imageOrientation: "from-image" });
  } catch {
    throw Error("Não consegui abrir a foto " + a.name + ".");
  }
  const r = await prepara(i, i.width, i.height);
  i.close?.();
  return r;
}
/* Data e lugar gravados na foto (EXIF). */
export async function exif(a) {
  const d = new DataView(await a.slice(0, 262144).arrayBuffer()),
    r = { quando: a.lastModified || Date.now() };
  try {
    if (d.getUint16(0) !== 0xffd8) return r;
    let o = 2;
    while (o < d.byteLength - 4) {
      const m = d.getUint16(o),
        l = d.getUint16(o + 2);
      if (m === 0xffe1 && d.getUint32(o + 4) === 0x45786966) {
        const T = o + 10,
          L = d.getUint16(T) === 0x4949,
          u16 = (x) => d.getUint16(T + x, L),
          u32 = (x) => d.getUint32(T + x, L),
          ifd = (x) => {
            const n = u16(x),
              e = {};
            for (let i = 0; i < n; i++) {
              const k = x + 2 + i * 12;
              e[u16(k)] = { n: u32(k + 4), v: k + 8 };
            }
            return e;
          },
          txt = (e) => {
            let s = "",
              p = e.n > 4 ? u32(e.v) : e.v;
            for (let i = 0; i < e.n - 1; i++)
              s += String.fromCharCode(d.getUint8(T + p + i));
            return s;
          },
          rac = (e, i) => {
            const p = u32(e.v) + i * 8;
            return u32(p) / (u32(p + 4) || 1);
          };
        const a0 = ifd(u32(4));
        if (a0[0x8769]) {
          const x = ifd(u32(a0[0x8769].v)),
            t = x[0x9003] || x[0x9004];
          if (t) {
            const m = txt(t).match(/(\d+):(\d+):(\d+) (\d+):(\d+):(\d+)/);
            if (m) {
              r.quando = +new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
              r.exif = true;
            }
          }
        }
        if (a0[0x8825]) {
          const g = ifd(u32(a0[0x8825].v)),
            c = (e, s) => {
              const v = rac(e, 0) + rac(e, 1) / 60 + rac(e, 2) / 3600;
              return /[SW]/.test(txt(s)) ? -v : v;
            };
          if (g[2] && g[4]) {
            const la = c(g[2], g[1]),
              lo = c(g[4], g[3]);
            if ((la || lo) && Math.abs(la) <= 90)
              Object.assign(r, { lat: la, lng: lo });
          }
          if (g[6]) r.alt = Math.round(rac(g[6], 0));
        }
        break;
      }
      if (m === 0xffda) break;
      o += 2 + l;
    }
  } catch {}
  return r;
}
/* Junta fotos tiradas em sequência: pausa maior que 4 min ou mais de 40 m vira outra planta. */
export function agrupar(fs, min = 4) {
  fs = [...fs].sort((a, b) => a.quando - b.quando);
  const g = [];
  for (const f of fs) {
    const u = g.at(-1)?.at(-1);
    if (
      u &&
      f.quando - u.quando < min * 60e3 &&
      !(f.lat != null && u.lat != null && metros(f, u) > 40)
    )
      g.at(-1).push(f);
    else g.push([f]);
  }
  return g;
}
export const metros = (a, b) =>
  Math.hypot(
    (a.lat - b.lat) * 111320,
    (a.lng - b.lng) * 111320 * Math.cos((a.lat * Math.PI) / 180),
  );
/* --- câmera --- */
let fluxo = null;
export async function ligarCamera(v, { alta = true } = {}) {
  desligarCamera();
  if (!navigator.mediaDevices?.getUserMedia)
    throw Error("Este navegador não abre a câmera aqui.");
  const f = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: "environment" },
      width: { ideal: alta ? 2560 : 1280 },
      height: { ideal: alta ? 1920 : 960 },
    },
  });
  if (!v.isConnected) {
    f.getTracks().forEach((t) => t.stop());
    return;
  }
  fluxo = f;
  v.srcObject = f;
  v.setAttribute("playsinline", "");
  v.muted = true;
  await v.play();
}
export function desligarCamera() {
  fluxo?.getTracks().forEach((t) => t.stop());
  fluxo = null;
}
export async function clicar(v) {
  if (!v.videoWidth) throw Error("A câmera ainda está abrindo.");
  return prepara(v, v.videoWidth, v.videoHeight);
}
/* --- lugar --- */
let ger = null;
export let ponto = null;
const og = new Set();
export const aoPonto = (f) => {
  og.add(f);
  if (ponto) f(ponto);
  return () => og.delete(f);
};
export function ligarGPS() {
  if (ger != null || !navigator.geolocation) return;
  ger = navigator.geolocation.watchPosition(
    (p) => {
      const c = p.coords;
      ponto = {
        lat: c.latitude,
        lng: c.longitude,
        alt: c.altitude == null ? null : Math.round(c.altitude),
        prec: Math.round(c.accuracy),
        t: Date.now(),
      };
      og.forEach((f) => f(ponto));
    },
    (e) =>
      og.forEach((f) =>
        f(
          null,
          e.code === 1 ? "Localização bloqueada" : "Procurando satélites",
        ),
      ),
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 },
  );
}
export function desligarGPS() {
  if (ger != null) navigator.geolocation.clearWatch(ger);
  ger = null;
}
export const pontoFresco = () =>
  ponto && Date.now() - ponto.t < 15000 ? ponto : null;
const M = {};
const mapa = (n) =>
  (M[n] ||= gz(`dados/${n}.gz`)
    .then(JSON.parse)
    .catch((e) => {
      delete M[n];
      throw e;
    }));
function dentro([, b, rs], x, y) {
  if (x < b[0] || y < b[1] || x > b[2] || y > b[3]) return false;
  let d = false;
  for (const r of rs) {
    let px = r[0],
      py = r[1];
    const x0 = px,
      y0 = py,
      n = r.length;
    for (let i = 2; i <= n; i += 2) {
      let qx, qy;
      if (i < n) {
        qx = px + r[i];
        qy = py + r[i + 1];
      } else {
        qx = x0;
        qy = y0;
      }
      if (py > y !== qy > y && x < ((qx - px) * (y - py)) / (qy - py) + px)
        d = !d;
      px = qx;
      py = qy;
    }
  }
  return d;
}
/* Município e unidade de conservação, sem internet. */
export async function ondeE(lat, lng) {
  const x = lng * 1e4,
    y = lat * 1e4,
    [m, u] = await Promise.all([mapa("municipios"), mapa("ucs")]);
  return {
    mun: m.find((z) => dentro(z, x, y))?.[0] || "",
    ucs: u.filter((z) => dentro(z, x, y)).map((z) => z[0]),
  };
}
/* --- voz --- */
let W = null,
  nid = 0;
const esp = new Map();
export const voz = { estado: "", p: 0 };
const ov = new Set();
export const aoVoz = (f) => {
  ov.add(f);
  return () => ov.delete(f);
};
function worker() {
  if (W) return W;
  W = new Worker("js/voz-worker.js");
  W.onmessage = ({ data: m }) => {
    if (m.t === "baixando") Object.assign(voz, { estado: "baixando", p: m.p });
    if (m.t === "baixado") voz.estado = "baixada";
    if (m.t === "pronto") voz.estado = "pronta";
    const e = esp.get(m.id);
    if (m.t === "parcial") e?.parcial?.(m.texto);
    if (m.t === "texto") {
      e?.ok(m.texto);
      esp.delete(m.id);
    }
    if (m.t === "erro") {
      voz.erro = m.erro;
      if (voz.estado === "baixando") voz.estado = "";
      e?.no(Error(m.erro));
      esp.delete(m.id);
    }
    ov.forEach((f) => f(voz));
  };
  W.onerror = () => {
    voz.estado = "";
    voz.erro = "A voz não abriu neste celular.";
    for (const e of esp.values()) e.no(Error(voz.erro));
    esp.clear();
    W = null;
    ov.forEach((f) => f(voz));
  };
  return W;
}
export const baixarVoz = () => {
  voz.estado = "baixando";
  worker().postMessage({ t: "baixar" });
};
export function testeVoz() {
  const id = ++nid,
    w = worker();
  return new Promise((ok, no) => {
    esp.set(id, { ok, no });
    w.postMessage({ t: "abrir", id });
    w.postMessage({ t: "fechar", id });
  });
}
export async function vozGuardada() {
  try {
    const c = await caches.open("jbm-voz-1");
    const files = [
      "decoder.onnx",
      "joiner.onnx",
      "tokens.txt",
      "modelo.json",
      ...[0, 1, 2, 3, 4].map((i) => "encoder.parte" + i),
    ];
    for (const f of files) if (!(await c.match("voz/" + f))) return false;
    const motor = await caches.open("jbm-novo:peso-2");
    for (const f of [
      "ort.js",
      "ort-wasm-simd-threaded.mjs",
      "ort-wasm-simd-threaded.wasm",
    ])
      if (!(await motor.match("lib/" + f))) return false;
    return true;
  } catch {
    return false;
  }
}
/* Grava o áudio (para nunca perder) e escreve ao mesmo tempo. */
export async function ouvir({ parcial, nivel } = {}) {
  const f = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: false,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
  let A;
  try {
    A = new (window.AudioContext || window.webkitAudioContext)();
    await A.resume();
    const src = A.createMediaStreamSource(f),
      id = ++nid;
    await A.audioWorklet.addModule("js/captura.js");
    const no = new AudioWorkletNode(A, "captura", {
      processorOptions: { para: 16000 },
    });
    src.connect(no);
    const grav = window.MediaRecorder ? new MediaRecorder(f) : null,
      ped = [];
    if (grav) {
      grav.ondataavailable = (e) => e.data.size && ped.push(e.data);
      grav.start(1000);
    }
    const w = worker(),
      texto = new Promise((ok, no2) => esp.set(id, { ok, no: no2, parcial }));
    texto.catch(() => {});
    w.postMessage({ t: "abrir", id });
    no.port.onmessage = ({ data: x }) => {
      let s = 0;
      for (let i = 0; i < x.length; i += 8) s += x[i] * x[i];
      nivel?.(Math.sqrt(s / (x.length / 8)));
      w.postMessage({ t: "som", id, x }, [x.buffer]);
    };
    let fim = null;
    return {
      parar: () =>
        (fim ||= (async () => {
          const som = grav
            ? new Promise((o) => {
                grav.onstop = () => o(new Blob(ped, { type: grav.mimeType }));
                grav.stop();
              })
            : null;
          await new Promise((o) => setTimeout(o, 120));
          no.port.onmessage = null;
          src.disconnect();
          f.getTracks().forEach((t) => t.stop());
          A.close();
          w.postMessage({ t: "fechar", id });
          return { som: await som, texto };
        })()),
    };
  } catch (err) {
    f.getTracks().forEach((t) => t.stop());
    A?.close().catch(() => {});
    throw err;
  }
}
/* --- QR --- */
export async function lerQR(v, achou) {
  let bd = null;
  try {
    if (
      "BarcodeDetector" in window &&
      (await BarcodeDetector.getSupportedFormats()).includes("qr_code")
    )
      bd = new BarcodeDetector({ formats: ["qr_code"] });
  } catch {}
  if (!bd) await carregaScript("lib/jsQR.js");
  let vivo = true;
  const c = document.createElement("canvas"),
    x = c.getContext("2d", { willReadFrequently: true });
  (async () => {
    while (vivo && v.isConnected) {
      if (v.videoWidth) {
        try {
          let t = "";
          if (bd) t = (await bd.detect(v))[0]?.rawValue || "";
          else {
            const k = Math.min(1, 720 / v.videoWidth);
            c.width = v.videoWidth * k;
            c.height = v.videoHeight * k;
            x.drawImage(v, 0, 0, c.width, c.height);
            t =
              jsQR(
                x.getImageData(0, 0, c.width, c.height).data,
                c.width,
                c.height,
              )?.data || "";
          }
          if (t && vivo) achou(t);
        } catch {}
      }
      await new Promise((o) => setTimeout(o, 140));
    }
  })();
  return () => {
    vivo = false;
  };
}
/* --- OCR da placa --- */
let O = null;
const ocr = () =>
  (O ||= (async () => {
    await carregaScript("lib/tesseract.min.js");
    const b = new URL("lib/", location.href).href;
    return Tesseract.createWorker("por", 1, {
      workerPath: b + "tesseract-worker.min.js",
      corePath: b + "tesseract-core-simd-lstm.wasm.js",
      langPath: b,
      workerBlobURL: false,
    });
  })().catch((e) => {
    O = null;
    throw e;
  }));
export async function lerPlaca(blob) {
  const [w] = await Promise.all([ocr(), prontos()]);
  return (await w.recognize(blob)).data.text.trim();
}
