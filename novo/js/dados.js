/* Plantas, histórias, numeração e troca com o servidor. Tudo é gravado primeiro no aparelho. */
import {
  ler,
  todos,
  por,
  tx,
  uid,
  hoje,
  hora,
  norm,
  b64,
  aviso,
} from "./base.js";
import { sigla, aceito } from "./nomes.js";
import { prepara } from "./aparelho.js";
export let P = new Map(),
  E = [],
  CFG = {};
const ouvintes = new Set();
export const aoMudar = (f) => ouvintes.add(f);
const mudou = () => ouvintes.forEach((f) => f());
export const LUGARES = [
  "Quarentena",
  "Viveiro de plantas",
  "Estufa bromélias",
  "Estufa aráceas",
  "Jardim",
];
export const COLECOES = ["Conservação", "Histórico-cultural"];
export const EQUIPE = [
  ["Marcos de Freitas Mortara", "MFM"],
  ["Marcio de Melo Leodegario", "MML"],
  ["Lucas Gonçalves Ferreira", "LGF"],
];
export const TIPOS = {
  flor: ["Deu flor", "flower", "lil"],
  fruto: ["Deu fruto", "fruit", "ama"],
  lugar: ["Mudou de lugar", "move", "ver"],
  divisao: ["Dividi em mudas", "split", "ver"],
  visto: ["Só passei para ver", "eye", "ped"],
  morte: ["Morreu", "dead", "ped"],
  coleta: ["Coletada", "cam", "ver"],
  entrada: ["Entrou no Jardim", "vaso", "ama"],
  nome: ["Ganhou nome", "search", "lil"],
  origem: ["Origem contada", "book", "ver"],
  conferido: ["Nome conferido", "check", "lil"],
};
export async function abrir() {
  const [p, e, c] = await Promise.all([
    todos("plantas"),
    todos("eventos"),
    ler("meta", "cfg"),
  ]);
  P = new Map(p.map((x) => [x.uid, x]));
  E = e;
  CFG = c || {};
}
export async function contaFotos() {
  if (CFG.servidor)
    estado.fotos = (await todos("fotos")).filter(
      (f) => f._sujo && f.blob && !f.exemplo,
    ).length;
}
let queue = Promise.resolve();
export function serial(fn) {
  const run = () =>
    navigator.locks ? navigator.locks.request("jbm-escrita", fn) : fn();
  const p = queue.then(run, run);
  queue = p.catch(() => {});
  return p;
}
async function cfg(x) {
  const c = { ...CFG, ...(await ler("meta", "cfg")), ...x };
  await por("meta", "cfg", c);
  Object.assign(CFG, c);
}
export function salvaCfg(x) {
  return serial(() => cfg(x));
}
function altera(a, campos, ev) {
  const id = a.uid,
    t = Date.now(),
    c = { ...campos };
  if (c.conf === true && (!a.detId || c.detId !== a.detId))
    throw Error("Nome alterado. Reabra a conferência.");
  if (
    a.num &&
    ["nome", "qual", "fam", "sub", "num", "coleta", "mun", "data"].some(
      (k) => k in c && c[k] !== a[k],
    )
  )
    c.etq = false;
  for (const k of ["fotos", "sons", "paginas"])
    if (c[k]) c[k] = [...new Set([...(a[k] || []), ...c[k]])];
  const n = {
    ...a,
    ...c,
    _conflict: undefined,
    _t: { ...a._t },
    _edit: { ...a._edit },
    _op: uid(),
    _sujo: 1,
  };
  for (const k in c) {
    n._t[k] = t;
    n._edit[k] = true;
  }
  const h = ev
    ? {
        uid: uid(),
        planta: id,
        data: hoje(),
        hora: hora(),
        por: CFG.nome || "",
        _c: t,
        _sujo: 1,
        ...ev,
      }
    : null;
  return [n, h];
}
async function commit(items) {
  await tx(["plantas", "eventos"], "readwrite", (x) => {
    for (const [n, h] of items) {
      x.objectStore("plantas").put(n, n.uid);
      if (h) x.objectStore("eventos").put(h, h.uid);
    }
  });
  for (const [n, h] of items) {
    P.set(n.uid, n);
    if (h) E.push(h);
  }
  mudou();
  logo();
  return items[0][0];
}
async function write(id, c, e) {
  const a = (await ler("plantas", id)) ||
    P.get(id) || { uid: id, _t: {}, fotos: [], viva: true };
  return commit([altera(a, c, e)]);
}
export function muda(id, c, e) {
  return serial(() => write(id, c, e));
}
export const vivas = () =>
  [...P.values()].filter((p) => p.viva !== false && !p.apagada);
export const codigo = (p) =>
  p.num
    ? `${sigla(p.fam)} ${p.num}${p.sub ? " " + p.sub : ""}`
    : p.antigo || p.coleta || "Sem número";
export const nomeDe = (p) =>
  p.nome
    ? p.qual && p.nome.includes(" ")
      ? p.nome.replace(/^(\S+) /, `$1 ${p.qual} `)
      : p.nome.includes(" ")
        ? p.nome
        : p.nome + " sp."
    : p.fam || "Sem nome ainda";
export const partes = (p) => [
  p.fotos?.length > 0,
  !!p.num,
  !!p.nome?.includes(" ") && p.conf === true && !p.qual,
  origemOK(p),
];
/* Grava só os campos mudados, cada um com seu horário: dois celulares podem completar a mesma planta. */

export const historia = (id) =>
  E.filter((e) => e.planta === id && !e.apagada).sort(
    (a, b) => b.data.localeCompare(a.data) || b._c - a._c,
  );
/* Número de coleta: um contador por pessoa. */
export const conhecido = (p) => ["Silvestre", "Cultivo"].includes(p.origem);
export const origemOK = (p) =>
  conhecido(p) && !!(p.mun || p.local || p.lat != null);
export function ultimo(g = CFG.sigla) {
  return Math.max(
    0,
    CFG.contadores?.[g] || 0,
    g === CFG.sigla ? CFG.ultima || 0 : 0,
    ...[...P.values()].map((p) =>
      p.coleta?.startsWith(g + " ") ? Number(p.coleta.split(" ")[1]) || 0 : 0,
    ),
  );
}
export const proxColeta = () => ultimo() + 1;
export const lote = () =>
  (CFG.saidaDia === hoje() && CFG.saida) || CFG.sigla + "-" + hoje();
export const novaColeta = (campos) =>
  serial(async () => {
    await abrir();
    if ([...P.values()].some((p) => p.exemplo))
      throw Error("Retire os exemplos primeiro.");
    const n = proxColeta();
    await cfg({
      ultima: n,
      loteSelecionado: null,
      contadores: { ...CFG.contadores, [CFG.sigla]: n },
    });
    return write(
      uid(),
      {
        coleta: CFG.sigla + " " + n,
        saida: lote(),
        coletores: [CFG.nome],
        data: hoje(),
        hora: hora(),
        etapa: "mata",
        ...campos,
      },
      { tipo: "coleta" },
    );
  });

/* Número do Jardim: único e nunca reaproveitado. Com servidor, cada celular reserva um bloco e pode numerar sem internet. */
async function numero() {
  if (CFG.servidor) {
    if (!CFG.acervo) throw Error("Reconecte em Ajustes.");
    let b = (CFG.blocos || []).filter((x) => x[0] <= x[1]);
    if (!b.length) {
      await reservar();
      b = (CFG.blocos || []).filter((x) => x[0] <= x[1]);
    }
    if (!b.length)
      throw Error(
        "Os números reservados neste celular acabaram. Conecte à internet uma vez para reservar mais.",
      );
    const n = b[0][0]++;
    await cfg({ blocos: b });
    return { num: n, reserva: b[0][2] };
  }
  const n =
    Math.max(
      CFG.ultimoNum || 1000,
      ...[...P.values()].map((p) => +p.num || 0),
    ) + 1;
  await cfg({ ultimoNum: n });
  return { num: n };
}
async function reservar() {
  try {
    const r = await servidor("reservar", { quantos: 30 });
    await cfg({
      blocos: [
        ...(CFG.blocos || []).filter((x) => x[0] <= x[1]),
        [r.de, r.ate, r.de],
      ],
    });
  } catch (e) {
    throw e;
  }
}
export const numerar = (ids, campos = {}) =>
  serial(async () => {
    await abrir();
    const f = [];
    if (CFG.servidor) {
      let saldo = () =>
        (CFG.blocos || []).reduce(
          (a, b) => a + Math.max(0, b[1] - b[0] + 1),
          0,
        );
      const pede = ids.filter((i) => !P.get(i)?.num).length;
      while (saldo() < pede) {
        if (!navigator.onLine)
          throw Error(
            `Sem internet, este celular só tem ${saldo()} números guardados e você pediu ${pede}. Escolha menos plantas ou conecte uma vez.`,
          );
        await reservar();
      }
    }
    for (const id of ids) {
      const p = P.get(id);
      if (p.num) {
        f.push(p);
        continue;
      }
      f.push(
        await write(
          id,
          {
            ...(await numero()),
            numLocal: !CFG.servidor,
            etapa: "jardim",
            entrada: hoje(),
            etq: false,
            colecao: p.colecao || "Conservação",
            ...campos,
          },
          { tipo: "entrada", nota: campos.lugar || p.lugar || "" },
        ),
      );
    }
    return f;
  });
export const dividir = (
  id,
  n,
  c = {},
  ev = { tipo: "divisao", nota: String(n) },
) =>
  serial(async () => {
    await abrir();
    const p = P.get(id);
    if (!p?.num || p.viva === false || !Number.isInteger(n) || n < 1)
      throw Error("Divisão inválida.");
    const used = new Set(
      [...P.values()].filter((x) => x.num === p.num).map((x) => x.sub || "A"),
    );
    const letters = [..."BCDEFGHIJKLMNOPQRSTUVWXYZ"].filter(
      (k) => !used.has(k),
    );
    if (n > letters.length) throw Error("Faltam letras. Nenhuma muda criada.");
    const items = [altera(p, { ...c, sub: p.sub || "A" }, ev)];
    for (const sub of letters.slice(0, n)) {
      const fields = {};
      for (const k of [
        "num",
        "numLocal",
        "nome",
        "fam",
        "qual",
        "origem",
        "mun",
        "local",
        "ucs",
        "coleta",
        "coletores",
        "data",
        "lat",
        "lng",
        "prec",
        "alt",
        "colecao",
        "lugar",
        "aquisicao",
        "doador",
        "restrita",
        "det",
        "detData",
        "exemplo",
      ])
        if (k in p) fields[k] = p[k];
      items.push(
        altera(
          { uid: uid(), viva: true, fotos: [] },
          {
            ...fields,
            sub,
            mae: id,
            etapa: "jardim",
            entrada: ev.data || hoje(),
            etq: false,
            conf: false,
            detId: uid(),
          },
          {
            tipo: "entrada",
            data: ev.data || hoje(),
            nota: "Muda de " + codigo(p),
          },
        ),
      );
    }
    await commit(items);
    return items.slice(1).map((x) => x[0]);
  });
export async function dizerNome(id, nome, fam, qual, extra = {}) {
  const p = P.get(id),
    h = p.pn?.res;
  let ac =
    p.pn && !p.pn.exemplo && h
      ? {
          pos: h.findIndex(
            (x) => x.nome === nome || aceito(x.nome)?.nome === nome,
          ),
          gen: h
            .slice(0, 3)
            .some((x) => x.nome.split(" ")[0] === nome.split(" ")[0]),
        }
      : p.pnAcerto || null;
  return muda(
    id,
    {
      nome,
      fam,
      detId: uid(),
      qual: (nome.includes(" ") && qual) || "",
      det: CFG.nome,
      detData: hoje(),
      conf: false,
      semNome: false,
      pnAcerto: ac,
      ...extra,
    },
    {
      tipo: "nome",
      nota: [p.nome ? "Antes: " + nomeDe(p) : "", nomeDe({ nome, qual, fam })]
        .filter(Boolean)
        .join(". "),
    },
  );
}
export function acharNumero(t) {
  const v = norm(t).toUpperCase(),
    all = [...P.values()],
    one = (a) => (a.length === 1 ? a[0] : null);
  const qr = v.match(/^HTTPS:\/\/MBORAYHU\.ORG\/P\/([\w-]+)$/);
  if (qr) return one(all.filter((p) => p.uid.toUpperCase() === qr[1]));
  const legacy = v.match(/^HTTPS:\/\/MBORAYHU\.ORG\/(\d+)([A-Z])?$/);
  if (legacy) return null; // URLs antigas podem apontar para número provisório já reutilizado
  const m = v.match(/^(?:([A-Z]{3})[\s-]*)?(\d+)\s*([A-Z])?$/);
  const matches = all.filter(
    (p) =>
      [p.antigo, p.coleta].some(
        (x) =>
          x &&
          norm(x).toUpperCase().replace(/\s/g, "") === v.replace(/\s/g, ""),
      ) ||
      (m &&
        p.num === +m[2] &&
        (!m[1] || m[1] === sigla(p.fam)) &&
        (!m[3] || p.sub === m[3])),
  );
  return one(matches);
}
export const conflitos = () => [...P.values()].filter((p) => p._conflict);
export const link = (p) => "HTTPS://MBORAYHU.ORG/P/" + p.uid;
/* "Já temos essa?" */
export function temos(nome) {
  if (!nome) return null;
  nome = aceito(nome)?.nome || nome;
  const g = nome.split(" ")[0],
    so = !nome.includes(" "),
    x = vivas().filter(
      (p) =>
        p.nome &&
        (so
          ? p.nome.split(" ")[0] === g
          : (aceito(p.nome)?.nome || p.nome) === nome) &&
        p.etapa !== "mata" &&
        !p.exemplo,
    ),
    m = {};
  const vistos = new Set();
  for (const p of x) {
    if (vistos.has(p.num || p.uid)) continue;
    vistos.add(p.num || p.uid);
    const l = p.mun || "origem desconhecida";
    m[l] = (m[l] || 0) + 1;
  }
  return {
    individuos: x.length,
    incertas: x.filter((p) => p.qual || !p.conf).length,
    n: vistos.size,
    muns: Object.entries(m).sort((a, b) => b[1] - a[1]),
    x,
  };
}
export const conta = () => {
  const m = new Map();
  return (n) => {
    if (!m.has(n)) m.set(n, temos(n)?.n || 0);
    return m.get(n);
  };
};
/* O que ainda falta dizer sobre a planta. Número e etiqueta não entram: nunca travam o resto. */
export const pendencias = (p) =>
  [
    !p.nome && !p.semNome && "nome",
    !p.origem && !p.semOrigem && "origem",
    !p.lugar && "lugar",
  ].filter(Boolean);
export const tarefas = () => {
  const v = vivas();
  return {
    completar: v
      .filter((p) => pendencias(p).length)
      .sort((a, b) =>
        (
          (a.data || "") +
          (a.hora || "") +
          (a.coleta || a.num || "")
        ).localeCompare(
          (b.data || "") + (b.hora || "") + (b.coleta || b.num || ""),
          "pt",
          { numeric: true },
        ),
      ),
    identificar: v.filter((p) => (p.nome ? !p.nome.includes(" ") : p.semNome)),
    conferir: v.filter((p) => p.nome && p.conf === false),
    etiqueta: v.filter((p) => p.num && !p.etq),
  };
};
/* Fotos: original comprimida + miniatura. */
export async function guardaFoto(blob, mini, x = {}) {
  const f = {
    id: uid(),
    blob,
    mini,
    orgao: "auto",
    quando: Date.now(),
    _sujo: 1,
    ...x,
  };
  await por("fotos", f.id, f);
  if (CFG.servidor) {
    estado.fotos++;
    logo();
  }
  return f.id;
}
const URLS = new Map();
export async function fotoURL(id, mini = true) {
  const k = id + (mini ? "m" : "g");
  if (URLS.has(k)) return URLS.get(k);
  let f = await ler("fotos", id);
  if (!f && CFG.servidor && navigator.onLine) {
    try {
      const r = await servidor("verfoto", { id }),
        bl = await (await fetch("data:" + r.tipo + ";base64," + r.b64)).blob();
      if (bl.type.startsWith("audio")) {
        f = { id, blob: bl, som: true, _sujo: 0 };
        await por("fotos", id, f);
      } else {
        const i = await createImageBitmap(bl),
          [g, m] = await prepara(i, i.width, i.height);
        f = { id, blob: g, mini: m, _sujo: 0 };
        await por("fotos", id, f);
      }
    } catch {}
  }
  const b = f && (mini ? f.mini : f.blob);
  if (!b) return "";
  const u = URL.createObjectURL(b);
  if (URLS.size >= 200) {
    const first = URLS.keys().next().value;
    URL.revokeObjectURL(URLS.get(first));
    URLS.delete(first);
  }
  URLS.set(k, u);
  return u;
}

/* ---------- Servidor (Apps Script do Jardim) ---------- */
export async function servidor(
  acao,
  dados = {},
  ms = 45000,
  alvo = CFG.servidor,
) {
  if (!alvo)
    throw Error("Este celular ainda não está ligado ao servidor do Jardim.");
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(alvo.url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({
        acao,
        acervo: CFG.acervo,
        token: alvo.token,
        quem: CFG.nome || "",
        ...dados,
      }),
      signal: c.signal,
    });
    let j;
    try {
      j = await r.json();
    } catch {
      throw Error("O servidor respondeu de um jeito inesperado.");
    }
    if (!j.ok) throw Error(j.erro || "O servidor recusou.");
    return j;
  } catch (e) {
    throw e.name === "AbortError"
      ? Error("O servidor demorou a responder.")
      : e;
  } finally {
    clearTimeout(t);
  }
}
export const estado = { enviando: false, erro: "", fotos: 0 };
let tl;
function logo() {
  if (!CFG.servidor || !CFG.acervo) return;
  clearTimeout(tl);
  tl = setTimeout(() => trocar().catch(() => {}), 2500);
}
export const sujos = () =>
  [...P.values()].filter((p) => p._sujo && !p._conflict).length +
  E.filter((e) => e._sujo && !P.get(e.planta)?._conflict).length +
  estado.fotos;
let andando = null;
export const trocar = () =>
  (andando ||= (async () => {
    if (!CFG.servidor || !navigator.onLine) return;
    if (!CFG.acervo)
      throw Error("Reconecte o servidor em Ajustes com a nova credencial.");
    Object.assign(estado, { enviando: true, erro: "" });
    try {
      await serial(async () => {
        await abrir();
        await renumerar();
      });
      for (;;) {
        const ps = [...P.values()]
            .filter((p) => p._sujo && !p.exemplo && !p._conflict)
            .sort((a, b) => Number(!!a.mae) - Number(!!b.mae))
            .slice(0, 60),
          es = E.filter(
            (e) =>
              e._sujo &&
              !e.exemplo &&
              (!P.get(e.planta)?._sujo || ps.includes(P.get(e.planta))),
          ).slice(0, 120),
          lp = ({ _sujo, _conflict, ...x }) => x;
        const r = await servidor("trocar", {
          desde: CFG.desde || 0,
          plantas: ps.map(lp),
          eventos: es.map(lp),
        });
        await serial(async () => {
          await abrir();
          /* Só a planta em conflito espera; o resto do acervo segue. */
          const cf = new Map((r.conflicts || []).map((c) => [c.uid, c]));
          const ack = new Set(r.ack || []);
          if (
            ps.some((x) => !ack.has(x.uid) && !cf.has(x.uid)) ||
            es.some((x) => !ack.has(x.uid) && !cf.has(x.planta))
          )
            throw Error("Faltou confirmação do servidor.");
          const sent = new Map(ps.map((p) => [p.uid, p])),
            changed = new Map(),
            events = new Map();
          for (const n of [...r.plantas, ...(r.confirmadas || [])]) {
            if (cf.has(n.uid)) continue;
            const a = P.get(n.uid),
              b = sent.get(n.uid);
            if (a && CFG.curador === false) {
              for (const key of [
                "nota",
                "sons",
                "paginas",
                "doador",
                "local",
                "ucs",
                "lat",
                "lng",
                "alt",
                "prec",
              ])
                if (
                  (a[key] != null && a._v?.[key] === n._v?.[key]) ||
                  b?._edit?.[key]
                )
                  n[key] = a[key];
            }
            if (a?._sujo && a._op !== b?._op) {
              if (!b || n._op !== b._op) continue;
              const local = { ...a, _v: n._v, _rev: n._rev, _edit: {} };
              for (const k in a._edit)
                if (JSON.stringify(a[k]) !== JSON.stringify(b[k]))
                  local._edit[k] = true;
              for (const k in n)
                if (!k.startsWith("_") && !local._edit[k]) local[k] = n[k];
              changed.set(n.uid, local);
            } else if ((n._rev || 0) >= (a?._rev || 0))
              changed.set(n.uid, { fotos: [], ...n, _sujo: 0 });
          }
          for (const b of ps)
            if (
              !cf.has(b.uid) &&
              !changed.has(b.uid) &&
              P.get(b.uid)?._op === b._op
            )
              throw Error("Falta versão confirmada.");
          for (const c of cf.values()) {
            const a = P.get(c.uid),
              b = sent.get(c.uid);
            if (a._op === b._op) changed.set(c.uid, { ...a, _conflict: c });
          }
          for (const e of [...es.filter((e) => ack.has(e.uid)), ...r.eventos])
            events.set(e.uid, { ...e, _sujo: 0 });
          await tx(["plantas", "eventos"], "readwrite", (t) => {
            for (const p of changed.values())
              t.objectStore("plantas").put(p, p.uid);
            for (const e of events.values())
              t.objectStore("eventos").put(e, e.uid);
          });
          await cfg({ desde: r.agora, ultimaTroca: Date.now() });
          await abrir();
        });
        if (!ps.length && !es.length && !r.mais) break;
      }

      if (
        (CFG.blocos || []).reduce(
          (a, x) => a + Math.max(0, x[1] - x[0] + 1),
          0,
        ) < 10
      )
        await serial(async () => {
          await abrir();
          await reservar();
        });
      const fs = (await todos("fotos")).filter(
        (f) => f._sujo && f.blob && !f.exemplo,
      );
      estado.fotos = fs.length;
      for (const f of fs) {
        await servidor(
          "foto",
          { id: f.id, tipo: f.blob.type.split(";")[0], b64: await b64(f.blob) },
          90000,
        );
        await por("fotos", f.id, {
          ...((await ler("fotos", f.id)) || f),
          _sujo: 0,
        });
        estado.fotos--;
      }
      await perguntarPendentes();
    } catch (e) {
      estado.erro = e.message;
      throw e;
    } finally {
      estado.enviando = false;
      mudou();
    }
  })().finally(() => {
    andando = null;
  }));

/* ---------- Pl@ntNet, pelo servidor do Jardim ---------- */
export const podePerguntar = () =>
  !!CFG.servidor && CFG.temPN !== false && navigator.onLine;
export function limpaPN(j, uf = "") {
  // junta sinônimos no nome aceito e soma por gênero
  const m = new Map();
  for (const r of j.results || []) {
    const s = r.species || {},
      n0 = s.scientificNameWithoutAuthor || "",
      a = aceito(n0),
      nome = a?.nome || n0;
    if (!nome) continue;
    const x = m.get(nome) || {
      nome,
      era: a?.era || "",
      fam: a?.fam || s.family?.scientificNameWithoutAuthor || "",
      pop: a?.pop || (s.commonNames || [])[0] || "",
      p: 0,
      ufs: a?.ufs || [],
      naFlora: !!a,
      imgs: [],
    };
    x.p = Math.max(x.p, r.score || 0);
    for (const i of r.images || [])
      if (i.url && x.imgs.length < 6)
        x.imgs.push({
          u: i.url.m || i.url.s || i.url.o,
          o: i.organ || "",
          c: i.citation || [i.author, i.license].filter(Boolean).join(", "),
        });
    m.set(nome, x);
  }
  const res = [...m.values()].sort((a, b) => b.p - a.p).slice(0, 6),
    g = {};
  for (const x of m.values()) {
    const k = x.nome.split(" ")[0];
    g[k] = (g[k] || 0) + x.p;
  }
  const [gn, gp] = Object.entries(g).sort((a, b) => b[1] - a[1])[0] || ["", 0];
  return {
    res,
    gen: gn,
    gp,
    quando: Date.now(),
    resta: j.remainingIdentificationRequests,
  };
}
export async function perguntar(id, fotos) {
  const p = P.get(id),
    env = [];
  if (p.restrita) throw Error("Material restrito.");
  for (const f of fotos.slice(0, 5)) {
    const x = await ler("fotos", f);
    if (!x?.blob) throw Error("Falta baixar uma foto.");
    if (x?.blob)
      env.push({
        b64: await b64(await menor(x.blob, 1000)),
        orgao: p.pedido?.orgaos?.[f] || x.orgao || "auto",
      });
  }
  if (!env.length) throw Error("Escolha ao menos uma foto.");
  const r = await servidor("plantnet", { fotos: env }, 60000),
    pn = limpaPN(r.resposta);
  await muda(id, { pedido: null, pn: { ...pn, fotos } });
  return pn;
}
async function menor(b, m) {
  const i = await createImageBitmap(b),
    k = Math.min(1, m / Math.max(i.width, i.height)),
    c = document.createElement("canvas");
  c.width = i.width * k;
  c.height = i.height * k;
  c.getContext("2d").drawImage(i, 0, 0, c.width, c.height);
  return new Promise((o) => c.toBlob(o, "image/jpeg", 0.86));
}
export async function enfileira(id, fotos) {
  const orgaos = {};
  for (const f of fotos) orgaos[f] = (await ler("fotos", f))?.orgao || "auto";
  await muda(id, { pedido: { fotos, orgaos, por: CFG.usuario } });
}
async function perguntarPendentes() {
  if (!podePerguntar()) return;
  const rede = navigator.connection,
    auto =
      CFG.pnAuto && !rede?.saveData && rede?.type !== "cellular"
        ? vivas().filter(
            (p) =>
              !p.pedido && !p.nome && !p.pn && p.fotos?.length && !p.exemplo,
          )
        : [];
  for (const p of [
    ...vivas().filter((p) => p.pedido && p.pedido.por === CFG.usuario),
    ...auto,
  ]
    .filter((p) => !p.restrita && !p._conflict)
    .slice(0, 15)) {
    const now = P.get(p.uid);
    if (!now || now.restrita) continue;
    try {
      await perguntar(now.uid, now.pedido?.fotos || now.fotos.slice(0, 3));
    } catch (e) {
      /* Sem rede ou sem saldo: para e tenta na próxima. Foto que falta: segue para outra planta. */
      if (!/Falta baixar/.test(e.message)) break;
    }
  }
}
export function placarPN() {
  const x = [...P.values()]
    .filter(
      (p) => p.conf && !p.qual && p.nome?.includes(" ") && p.det !== p.revisor,
    )
    .map((p) => p.pnAcerto)
    .filter(Boolean);
  return {
    n: x.length,
    um: x.filter((a) => a.pos === 0).length,
    tres: x.filter((a) => a.pos >= 0 && a.pos < 3).length,
    gen: x.filter((a) => a.gen).length,
  };
}

/* Ao ligar o servidor: números dados em modo local eram provisórios e são trocados por números reservados. */
async function renumerar() {
  const group = new Map();
  for (const p of P.values())
    if (p.numLocal && p.num && !p.exemplo) {
      if (!group.has(p.num)) group.set(p.num, []);
      group.get(p.num).push(p);
    }
  for (const l of group.values()) {
    if (l.filter((p) => !p.mae).length !== 1)
      throw Error("Confira a matriz do número provisório.");
    const b = await numero();
    await commit(
      l.map((p) =>
        altera(
          p,
          { ...b, numLocal: false, etq: false },
          { tipo: "entrada", nota: "Provisório " + codigo(p) + " → " + b.num },
        ),
      ),
    );
  }
}
export function resolver(id, local) {
  return serial(async () => {
    await abrir();
    const p = P.get(id),
      c = p._conflict,
      r = c.remote;
    if (!r) {
      if (c.campos.includes("conf")) return write(id, { conf: false });
      if (c.campos.includes("coleta")) {
        const n = prompt(
          "Outro número de coleta com iniciais, após verificar o caderno",
        );
        if (!n) return;
        return write(id, { coleta: n });
      }
      if (p.mae) {
        /* Dois celulares dividiram a mesma planta: esta muda leva a próxima letra livre. */
        const usadas = new Set(
          [...P.values()]
            .filter((x) => x.num === p.num && x.uid !== id)
            .map((x) => x.sub || "A"),
        );
        const sub = [..."BCDEFGHIJKLMNOPQRSTUVWXYZ"].find(
          (k) => !usadas.has(k) && k !== p.sub,
        );
        if (!sub) throw Error("Esta planta já tem mudas até a letra Z.");
        return write(id, { sub, etq: false });
      }
      return write(id, { numLocal: true, etq: false });
    }
    const edits = {};
    for (const k of Object.keys(p._edit || {}))
      if (!c.campos.includes(k) || local) edits[k] = p[k];
    if (p._import) {
      if (!local)
        return commit([
          altera(
            r,
            {},
            { tipo: "revisao", nota: "Importação repetida descartada" },
          ),
        ]);
      throw Error("Edite a ficha após aceitar a versão do servidor.");
    }
    if (
      c.campos.some((k) => ["nome", "detId", "conf", "qual", "fam"].includes(k))
    ) {
      for (const k of [
        "nome",
        "det",
        "detId",
        "detData",
        "qual",
        "fam",
        "pnAcerto",
      ])
        if (!local) delete edits[k];
      edits.conf = false;
      edits.etq = false;
    }
    if (c.campos.some((k) => ["num", "reserva", "sub", "mae"].includes(k))) {
      for (const k of ["num", "sub", "mae", "reserva", "numLocal"])
        delete edits[k];
      edits.etq = false;
    }
    await commit([
      altera(r, edits, {
        tipo: "revisao",
        nota: "Conflito " + c.campos.join(", ") + " revisto",
      }),
    ]);
  });
}
