/* Nomes: Flora e Funga do Brasil dentro do aparelho, siglas e correção do latim falado. */
import { gz, norm } from "./base.js";
export const FOCO = new Set([
  "Bromeliaceae",
  "Araceae",
  "Orchidaceae",
  "Begoniaceae",
  "Gesneriaceae",
  "Cactaceae",
  "Marantaceae",
  "Heliconiaceae",
  "Piperaceae",
]);
let UF = [],
  FAM = [],
  TXT = "",
  GEN = null,
  SIG = {},
  FON = null,
  pronto = null;
export const prontos = () =>
  (pronto ||= (async () => {
    const [t, s] = await Promise.all([
      gz("dados/flora.gz"),
      fetch("dados/siglas.json").then((r) => r.json()),
    ]);
    SIG = s;
    const a = t.indexOf("\n"),
      b = t.indexOf("\n", a + 1);
    UF = t.slice(0, a).split(" ");
    FAM = t.slice(a + 1, b).split("|");
    TXT = t.slice(b);
  })().catch((e) => {
    pronto = null;
    throw e;
  }));
export const sigla = (f) => (!f ? "IND" : SIG[f] || "IND");
export const familiaDaSigla = (s) =>
  Object.keys(SIG).find((f) => SIG[f] === s) || "";
export const familias = () => Object.keys(SIG);
function linha(l) {
  const [n, f, a, m, e, p] = l.split("|"),
    k = m ? parseInt(m, 16) : 0;
  return {
    nome: n,
    fam: f === "" || f === undefined ? "" : FAM[f],
    aceito: a || "",
    ufs: k ? UF.filter((_, i) => Math.floor(k / 2 ** i) % 2) : [],
    est: e || "",
    pop: p || "",
  };
}
const rx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function exato(n) {
  if (!n || !TXT) return null;
  let i = TXT.indexOf("\n" + n + "|");
  if (i < 0 && /^\S+ [a-z-]+ [a-z-]+$/.test(n))
    for (const r of ["var.", "subsp."])
      if (i < 0) i = TXT.indexOf("\n" + n.replace(/ (\S+)$/, ` ${r} $1`) + "|");
  if (i < 0) return null;
  const f = TXT.indexOf("\n", i + 1);
  return linha(TXT.slice(i + 1, f < 0 ? undefined : f));
}
/* Resolve sinônimo: devolve o registro aceito e de onde veio. */
export function aceito(n) {
  const a = exato(n);
  if (!a) return null;
  if (!a.aceito) return a;
  const b = exato(a.aceito);
  return {
    ...(b || { nome: a.aceito, fam: a.fam, ufs: [], est: "", pop: "" }),
    era: a.nome,
  };
}
/* "phil spir" acha Philodendron spiritus-sancti. Também busca nome popular. */
export function buscar(q, { tem = () => 0, max = 7 } = {}) {
  const w = norm(q)
    .replace(/\b(var|subsp|ssp|cf|aff)\.? /g, "")
    .replace(/[^a-z\- ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!w.length || w.join("").length < 2) return [];
  const r = new Map(),
    R = new RegExp(
      "\\n(" +
        w.map((x, i) => rx(x) + "[^ |\\n]*").join(" (?:var\\. |subsp\\. )?") +
        (w.length === 1 ? "(?: [^|\\n]*)?" : "[^|\\n]*") +
        "\\|[^\\n]*)",
      "gi",
    );
  let m,
    c = 0;
  const sin = [];
  while ((m = R.exec(TXT)) && c++ < 900) {
    const l = linha(m[1]);
    if (l.aceito) sin.push(l);
    else r.set(l.nome, l);
  }
  if (r.size < max)
    for (const l of sin.slice(0, 40)) {
      const a = aceito(l.nome);
      if (!r.has(a.nome)) r.set(a.nome, a);
    }
  if (w.length === 1 && w[0].length > 3) {
    const E = new RegExp("\\n([a-z\\-]+ " + rx(w[0]) + "[^\\n]*)", "gi");
    c = 0;
    while ((m = E.exec(TXT)) && c++ < 60) {
      const l = linha(m[1]);
      if (!l.aceito) r.set(l.nome, l);
    }
  }
  const P = new RegExp(
    "\\n([^|\\n]*\\|\\d*\\|\\|[^|\\n]*\\|[^|\\n]*\\|[^\\n]*" +
      rx(norm(q).trim())
        .replace(
          /[aeiouc]/g,
          (c) =>
            ({
              a: "[aáâãà]",
              e: "[eéê]",
              i: "[ií]",
              o: "[oóôõ]",
              u: "[uúü]",
              c: "[cç]",
            })[c],
        )
        .replace(/ /g, "[ -]") +
      "[^\\n]*)",
    "g",
  );
  c = 0;
  if (q.trim().length > 3)
    while ((m = P.exec(TXT)) && c++ < 20) {
      const l = linha(m[1]);
      if (!r.has(l.nome)) r.set(l.nome, l);
    }
  const so = w.length === 1,
    pt = (x) =>
      (tem(x.nome) ? 0 : 4) +
      (FOCO.has(x.fam) ? 0 : 3) +
      (so && !x.nome.includes(" ") ? -5 : 0) +
      (x.nome.split(" ").length > 2 ? 2 : 0) +
      (x.era ? 1 : 0);
  return [...r.values()]
    .sort((a, b) => pt(a) - pt(b) || a.nome.localeCompare(b.nome))
    .slice(0, max);
}
/* Transforma escrita e fala numa mesma chave de som. */
const TR = [
  ["ph", "f"],
  ["th", "t"],
  ["rh", "r"],
  ["ch", "k"],
  ["sch", "x"],
  ["ae", "e"],
  ["oe", "e"],
  ["y", "i"],
  ["sc(?=[ei])", "s"],
  ["c(?=[ei])", "s"],
  ["g(?=[ei])", "j"],
  ["gu(?=[ei])", "g"],
  ["qu", "k"],
  ["c", "k"],
  ["q", "k"],
  ["x", "s"],
  ["z", "s"],
  ["h", ""],
  ["w", "v"],
  ["um$", "o"],
  ["un$", "o"],
  ["ao$", "o"],
  ["n(?=[pb])", "m"],
  ["m(?=[^aeioupb])", "n"],
  ["u$", "o"],
  ["i$", "e"],
  ["l(?=[^aeiou])", "u"],
  ["(.)\\1", "$1"],
].map(([a, b]) => [new RegExp(a, "g"), b]);
export function som(s) {
  s = norm(s).replace(/[^a-z]/g, "");
  for (const [a, b] of TR) s = s.replace(a, b);
  return s;
}
const SIM = new Set(
  "pb bp td dt kg gk fv vf sj js mn nm rl lr ei ie ou uo ld dl tk kt pk kp bv vb ea ae oa ao sk ks".split(
    " ",
  ),
);
const LX = new Float32Array(64);
export function dist(a, b, mx = 99) {
  const n = b.length;
  for (let j = 0; j <= n; j++) LX[j] = j;
  for (let i = 1; i <= a.length; i++) {
    let p = LX[0],
      mn = (LX[0] = i);
    for (let j = 1; j <= n; j++) {
      const x = a[i - 1],
        y = b[j - 1],
        c = p + (x === y ? 0 : SIM.has(x + y) ? 0.5 : 1);
      p = LX[j];
      LX[j] = Math.min(LX[j] + 0.9, LX[j - 1] + 0.9, c);
      if (LX[j] < mn) mn = LX[j];
    }
    if (mn > mx) return 99;
  }
  return LX[n];
}
function preparaSom() {
  if (FON) return FON;
  const g = new Map(),
    e = [];
  for (const l of TXT.split("\n")) {
    if (!l) continue;
    const [n, f, a] = l.split("|"),
      fm = FAM[f] || "";
    if (!FOCO.has(fm) || a) continue;
    const p = n.split(" ");
    if (p.length > 2) continue;
    if (!g.has(p[0])) g.set(p[0], { nome: p[0], k: som(p[0]), e: [] });
    if (p[1]) g.get(p[0]).e.push([p[1], som(p[1])]);
  }
  for (const x of g.values()) {
    e.push([x.nome, x.k]);
    for (const [n, k] of x.e) e.push([x.nome + " " + n, x.k + k]);
  }
  return (FON = { g: [...g.values()].filter((x) => x.nome.length > 4), e });
}
/* Só o nome foi falado: compara com todos os nomes do foco. */
export function deOuvido(t, max = 3) {
  const { e } = preparaSom(),
    q = som(t);
  if (q.length < 3) return [];
  const r = [];
  let lim = 0.62;
  for (const [n, k] of e) {
    const m = Math.max(q.length, k.length);
    if (Math.abs(q.length - k.length) > m * 0.5) continue;
    const d = dist(q, k, lim * m) / m;
    if (d < lim) r.push([d, n]);
    if (r.length > 400) {
      r.sort((a, b) => a[0] - b[0]);
      r.length = 30;
      lim = r[29][0] + 0.01;
    }
  }
  return r
    .sort((a, b) => a[0] - b[0])
    .slice(0, max)
    .map((x) => x[1]);
}
const COM = new Set(
  "no na nos nas um uma uns umas de do da dos das em com sem por para pra que o a os as e ao eu tem foi esta esse essa este aqui ali mais muito bem seu sua tres dois duas quatro cinco metros metro altura perto tronco canela riacho rio peguei coletei tirei achei encontrei broto pedra rocha sombra sol beira cachoeira terrestre mata floresta fechada solo umido seco flor flores vermelha amarela branca roxa verde rosa mudas muda barranco meia fruto frutos maduro caida caido chao galho quebrado planta plantas inteira pequena grande raiz exposta doacao veio santa espirito santo restinga pleno areia subindo arvore folha folhas furada trilha cima muro seca touceira ciliar semente sementes altitude cem duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos mil amostra herbario bromelia orquidea aracea samambaia epifita rupicola lugar estufa vaso cacho dessa desta entre lado estrada".split(
    " ",
  ),
);
/* Nome no meio da frase: experimenta janelas de 1 a 3 palavras. */
export function noMeio(t, max = 3) {
  const { g } = preparaSom(),
    w = t.match(/[\p{L}-]+/gu) || [],
    r = new Map();
  for (let i = 0; i < w.length; i++)
    for (let n = 1; n < 4 && i + n <= w.length; n++) {
      const j = w.slice(i, i + n),
        c = j.map((x) => COM.has(norm(x)));
      if (
        c.every(Boolean) ||
        (c[0] && (n === 1 || j[0].length > 2)) ||
        (c[n - 1] && j[n - 1].length > 3)
      )
        continue;
      const q = som(j.join(""));
      if (q.length < 4) continue;
      for (const x of g) {
        if (Math.abs(q.length - x.k.length) > 3) continue;
        const m = Math.max(q.length, x.k.length),
          d = dist(q, x.k, 0.42 * m) / m + 0.02 * n;
        if (d < 0.42 && d < (r.get(x.nome)?.d ?? 9))
          r.set(x.nome, { d, x, i, n });
      }
    }
  return [...r.values()]
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map(({ d, x, i, n }) => {
      let b = null;
      for (let z = 1; z < 4; z++) {
        const q = som(w.slice(i + n, i + n + z).join(""));
        if (q.length < 4) continue;
        for (const [e, k] of x.e) {
          const m = Math.max(q.length, k.length),
            v = dist(q, k, 0.34 * m) / m;
          if (v < 0.3 && (!b || v < b[0])) b = [v, e];
        }
      }
      return { nome: x.nome + (b ? " " + b[1] : ""), d };
    });
}
/* O que mais dá para tirar da frase. */
const RG = {
  habito: [
    ["Hemiepífita", /hemiep/i],
    [
      "Epífita",
      /ep[ií]f[ií]ta|\bpifita|no tronco|num galho|no galho|na [aá]rvore/i,
    ],
    [
      "Rupícola",
      /rup[ií]cola|sobre (a )?(pedra|rocha)|na pedra|na rocha|pared[ãa]o/i,
    ],
    [
      "Terrícola",
      /terr[ií]cola|terrestre|no ch[ãa]o|no solo|no barranco|em barranco/i,
    ],
    ["Hemiepífita", /hemiep/i],
  ],
  habitat: [
    ["Mata ciliar", /ciliar|riacho|beira d[oa] (rio|c[óo]rrego)|cachoeira/i],
    ["Restinga", /restinga/i],
    ["Afloramento rochoso", /afloramento|pared[ãa]o|laje/i],
    ["Borda de mata", /borda|beira da (estrada|trilha)/i],
    ["Campo de altitude", /campo de altitude|rupestre/i],
    ["Mata fechada", /mata fechada|mata densa/i],
  ],
  material: [
    ["Broto", /\bbrotos?\b|keiki/i],
    ["Muda", /\bmudas?\b/i],
    ["Semente", /sementes?/i],
    ["Estaca", /estacas?/i],
    ["Planta inteira", /planta inteira|inteira/i],
  ],
};
export function entender(t) {
  const o = {};
  for (const c in RG) {
    const x = RG[c].find(([, r]) => r.test(t));
    if (x) o[c] = x[0];
  }
  if (
    /com flor|florid|flor (vermelha|amarela|branca|roxa|rosa)/i.test(t) &&
    !/sem flor/i.test(t)
  )
    o.flor = true;
  if (/com fruto|fruto maduro/i.test(t)) o.fruto = true;
  return o;
}
