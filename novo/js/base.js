/* Utilidades, ícones e armazenamento no aparelho. */
export const VERSAO = "teste 2";
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const norm = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export const uid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
export const hoje = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const hora = (d = new Date()) =>
  `${d.getHours()}h${String(d.getMinutes()).padStart(2, "0")}`;
const MES = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];
export const dia = (s) => {
  if (!s) return "Sem data";
  const [a, m, d] = s.split("-");
  return s === hoje()
    ? "Hoje"
    : `${+d} ${MES[m - 1]}${+a === new Date().getFullYear() ? "" : " " + a}`;
};
export const diaLongo = (s) => {
  if (!s) return "sem data";
  const [a, m, d] = s.split("-");
  return `${+d} ${MES[m - 1]} ${a}`;
};
let tT;
export function aviso(t, ms = 3800) {
  const e = $("#aviso");
  e.textContent = t;
  e.classList.add("on");
  clearTimeout(tT);
  tT = setTimeout(() => e.classList.remove("on"), ms);
}
export const vibra = (p = 20) => {
  try {
    navigator.vibrate?.(p);
  } catch {}
};

const D = {
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  plus: "M12 5v14M5 12h14",
  check: "M4 12.5l5 5L20 6.5",
  x: "M6 6l12 12M18 6L6 18",
  cam: "M3 8h4l2-3h6l2 3h4v11H3zM12 17a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4z",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  list: "M4 6h2M4 12h2M4 18h2M10 6h10M10 12h10M10 18h10",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c.6-4 3.6-6 8-6s7.4 2 8 6",
  mic: "M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v4",
  pin: "M12 21s7-6.2 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M18 18h2v2h-2M14 18v2",
  print: "M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z",
  img: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.500 9.500h.01",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.500 16.500L21 21",
  move: "M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4",
  split: "M12 21v-8M12 13L5 5M12 13l7-8M5 10V5h5M14 5h5v5",
  eye: "M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  tag: "M4 4h8l8 8-8 8-8-8zM8 8h.01",
  book: "M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6",
  file: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100",
  flower:
    "M12 14a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM12 9c-3-3-2-6 0-6s3 3 0 6zM12 14c-3 3-2 6 0 6s3-3 0-6zM9.500 11.500c-3-3-6-2-6 0s3 3 6 0zM14.500 11.500c3 3 6 2 6 0s-3-3-6 0z",
  fruit: "M12 8c-5-2-8 1-7 6s4 7 7 6c3 1 6-1 7-6s-2-8-7-6zM12 8c0-3 1-4 3-5",
  dead: "M12 21V9M12 13c-4 0-6-2-6-6 4 0 6 2 6 6zM12 11c0-3 2-5 6-5M4 21h16",
  leaf: "M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8",
  bark: "M8 3v18M16 3v18M12 5v4M12 13v6M8 21H5M16 21h3",
  spark: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z",
  walk: "M13 5h.01M10 21l2-6-3-3 1-5 4 1 2 3 3 1M9 8l-3 2v3M12 15l3 6",
  warn: "M12 4l9 16H3zM12 10v4M12 17h.01",
};
export const ico = (n, s = 22, w = 2) =>
  `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${D[n]}"/></svg>`;

/* IndexedDB próprio: não encosta nos dados do aplicativo antigo. */
const LOJAS = ["plantas", "eventos", "fotos", "sons", "meta"];
const db = new Promise((ok, no) => {
  const r = indexedDB.open("jbm-acervo-novo", 1);
  r.onupgradeneeded = () => {
    for (const l of LOJAS)
      if (!r.result.objectStoreNames.contains(l)) r.result.createObjectStore(l);
  };
  r.onsuccess = () => {
    r.result.onversionchange = () => r.result.close();
    ok(r.result);
  };
  r.onerror = () => no(r.error);
  r.onblocked = () => aviso("Feche outras abas do aplicativo.");
});
export async function tx(lojas, modo, f) {
  const d = await db;
  return new Promise((ok, no) => {
    const t = d.transaction(lojas, modo);
    let r;
    try {
      r = f(t);
    } catch (e) {
      t.abort();
      return no(e);
    }
    t.oncomplete = () => ok(r && "result" in r ? r.result : r);
    const falha = () =>
      no(
        t.error?.name === "QuotaExceededError"
          ? Error(
              "O celular está sem espaço. Nada foi apagado; libere espaço e tente de novo.",
            )
          : t.error || Error("Não consegui guardar no aparelho."),
      );
    t.onerror = falha;
    t.onabort = falha;
  });
}
export const ler = (l, k) =>
  tx([l], "readonly", (t) => t.objectStore(l).get(k));
export const todos = (l) =>
  tx([l], "readonly", (t) => t.objectStore(l).getAll());
export const chaves = (l) =>
  tx([l], "readonly", (t) => t.objectStore(l).getAllKeys());
export const por = (l, k, v) =>
  tx([l], "readwrite", (t) => {
    t.objectStore(l).put(v, k);
  });
export const tirar = (l, k) =>
  tx([l], "readwrite", (t) => {
    t.objectStore(l).delete(k);
  });
export async function gz(f) {
  const r = await fetch(f);
  if (!r.ok) throw Error("Falta um arquivo do aplicativo: " + f);
  let b = await r.arrayBuffer();
  const u = new Uint8Array(b);
  if (u[0] === 31 && u[1] === 139)
    return new Response(
      new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).text();
  return new TextDecoder().decode(b);
}
export const b64 = (b) =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.split(",")[1]);
    r.onerror = () => no(r.error);
    r.readAsDataURL(b);
  });
const scripts = {};
export const carregaScript = (u) =>
  (scripts[u] ||= new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = u;
    s.onload = ok;
    s.onerror = () => {
      delete scripts[u];
      no(Error("Não consegui abrir " + u));
    };
    document.head.append(s);
  }));
