/* Mude BUILD a cada versão. Voz e leitor de placa ficam em caches próprios, para não baixar de novo. */
const BUILD = "teste-2",
  P = "jbm-novo:",
  CACHE = P + BUILD,
  PESO = P + "peso-2";
const CORE = [
  "./",
  "index.html",
  "lib/LICENSE-xlsx.txt",
  "creditos.html",
  "app.css",
  "manifest.json",
  "icon-192.png",
  "fonts/LetteraText-Black.woff2",
  "fonts/SilvaText-Light.woff2",
  "fonts/inter.woff2",
  ...[
    "app",
    "base",
    "nomes",
    "dados",
    "aparelho",
    "telas",
    "exemplos",
    "captura",
    "voz-worker",
  ].map((f) => `js/${f}.js`),
  "lib/qrcode.js",
  "lib/jsQR.js",
  "dados/flora.gz",
  "dados/siglas.json",
  "dados/municipios.gz",
  "dados/ucs.gz",
];
const PESADOS = [
  "lib/ort.js",
  "lib/ort-wasm-simd-threaded.mjs",
  "lib/ort-wasm-simd-threaded.wasm",
  "lib/tesseract.min.js",
  "lib/tesseract-worker.min.js",
  "lib/tesseract-core-simd-lstm.wasm.js",
  "lib/por.traineddata.gz",
  "lib/xlsx.full.min.js",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) =>
        c.addAll(CORE.map((u) => new Request(u, { cache: "reload" }))),
      ),
  ),
);
self.addEventListener("message", (e) => {
  if (e.data === "troca") self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(P) && k !== CACHE && k !== PESO)
          await caches.delete(k);
      await self.clients.claim();
    })(),
  );
  /* o resto vem depois, sem atrasar a abertura */
  e.waitUntil(
    caches.open(PESO).then(async (c) => {
      for (const u of PESADOS)
        if (!(await c.match(u))) await c.add(u).catch(() => {});
    }),
  );
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    u.origin !== location.origin ||
    !u.href.startsWith(self.registration.scope)
  )
    return;
    if (e.request.mode === "navigate" && !/\/(creditos\.html|LICENSE-xlsx\.txt)$/.test(u.pathname))
    return e.respondWith(
      caches
        .open(CACHE)
        .then(async (c) => (await c.match("index.html")) || fetch(e.request)),
    );
  const r = u.href.slice(self.registration.scope.length).split(/[?#]/)[0];
  if (r.startsWith("voz/")) return; // o motor de voz cuida do próprio cache
  e.respondWith(
    (async () => {
      const a = await (await caches.open(CACHE)).match(r);
      if (a) return a;
      const c = await caches.open(PESO),
        b = await c.match(r);
      if (b) return b;
      const n = await fetch(e.request);
      if (n.ok && r.startsWith("lib/")) c.put(r, n.clone());
      return n;
    })(),
  );
});
