/* Utilidades, ícones e armazenamento no aparelho. */
export const VERSAO = "teste 5";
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
  cam: "M2.500 7.500H7L9 4h6l2 3.500h4.500v13h-19zM12 10.5a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  list: "M4 6h2M4 12h2M4 18h2M10 6h10M10 12h10M10 18h10",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  user: "M12 3.2a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2zM4.500 21c.5-4.500 3.300-6.800 7.500-6.800s7 2.300 7.500 6.800",
  mic: "M12 2.500a2.700 2.700 0 0 1 2.700 2.700V11a2.700 2.700 0 0 1-5.400 0V5.200A2.700 2.700 0 0 1 12 2.500zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500v4",
  pin: "M12 21s7-6.2 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h.01M20 14h.01M17 17h.01M14 20h.01M20 20h.01",
  print: "M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z",
  img: "M3 4.500h18v15H3zM3 16.500L8.500 11l8.500 8.500M15.800 9h.01",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM15.950 15.950L21 21",
  move: "M3.500 7h16M16 3.500L19.500 7 16 10.500M20.500 17h-16M8 13.500L4.500 17 8 20.500",
  split:
    "M5 13c0-4 2-6 6-6 0 4-2 6-6 6zM5 13v7.500M15 13c0-4 2-6 6-6 0 4-2 6-6 6zM15 13v7.500M2.500 20.500h19",
  eye: "M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  tag: "M4 4h8l8 8-8 8-8-8zM8 8h.01",
  book: "M5 3h14v18H5zM9 3v18M12.900 7.500h2.300",
  file: "M5 3h9l5 5v13H5zM14 3v5h5M9 12.500h6M9 17h6",
  gear: "M3.500 7h7.800M16.700 7h3.800M3.500 17h3.800M12.700 17h7.800M14 4.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4zM10 14.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z",
  flower:
    "M9.47 8.82A3.1 3.1 0 1 1 14.53 8.82A3.1 3.1 0 1 1 16.09 13.63A3.1 3.1 0 1 1 12.00 16.60A3.1 3.1 0 1 1 7.91 13.63A3.1 3.1 0 1 1 9.47 8.82zM12 12.300h.01",
  fruit: "M12 8c-5-2-8 1-7 6s4 7 7 6c3 1 6-1 7-6s-2-8-7-6zM12 8c0-3 1-4 3-5",
  dead: "M2.500 15h11l-1.300 6H3.800zM8 15V8a5.250 5.250 0 0 1 10.500 0c-2.700 2.800-2.700 5.700 0 8.500 2.700-2.800 2.700-5.700 0-8.500",
  leaf: "M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8",
  bark: "M7.500 3v13c0 2.500-1.200 4-3.500 5M16.500 3v13c0 2.500 1.200 4 3.500 5M16.500 10L21 5.500M12 6.500v3M12 14v3.500",
  spark: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z",
  walk: "M13.600 1.500a1.900 1.900 0 1 0 0 3.800 1.900 1.900 0 0 0 0-3.800zM13 9.300l-1.500 5.700M11.500 15l3.500 2.500.8 4M11.500 15L10 18.500 6.500 21.300M13 9.300l2.500 3 3.500.4M13 9.300L9.300 10.500 7.800 14",
  warn: "M12 3.500l9.800 17H2.200zM12 10.900v2.300M12 16.950h.01",
  vaso: "M6 15h12l-1.500 6h-9zM12 15V8.500M12 8.500c0-4 2-6 6-6 0 4-2 6-6 6zM12 11.500c0-3.500-1.900-5.200-5.500-5.200 0 3.500 1.900 5.200 5.500 5.200z",
  mata: "M8.5 2.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM8.500 12.500v8M18.2 10.8a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zM18.200 16.400v4.100M3 20.500h18.500",
  placa: "M3 3.500h18v12H3zM12 15.500v6M7.300 7.600h9.400M7.300 11.500h5",
  leitor:
    "M4 8.500V4h4.500M15.500 4H20v4.500M20 15.500V20h-4.500M8.500 20H4v-4.500M8.500 9h7v6h-7z",
  grupo:
    "M9 3.5a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6zM2.500 20.500c.5-4.200 2.700-6.500 6.500-6.500s6 2.300 6.500 6.500M16.200 3.700a3.300 3.300 0 0 1 0 6.200M18.700 14.600c1.700 1 2.600 3 2.900 5.900",
  duvida:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.300 9.600a2.700 2.700 0 1 1 4 2.400c-.9.5-1.300 1.100-1.300 2M12 17h.01",
  lapis:
    "M4 20l1.200-5L16 4.200l3.800 3.800L9 18.800zM13.500 6.700l3.800 3.800",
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
