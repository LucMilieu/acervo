/* Exemplos inventados, importação do acervo antigo (só leitura) e cópia de segurança. */
import { tx, todos, uid, hoje, ler, por, b64 } from "./base.js";
import * as D from "./dados.js";
import * as N from "./nomes.js";
import { prepara, ondeE } from "./aparelho.js";
const jpg = (c, q = 0.85) => new Promise((o) => c.toBlob(o, "image/jpeg", q));
/* Desenho simples de planta: nenhuma foto real vai junto com o aplicativo. */
export async function desenha(tipo, n) {
  const c = document.createElement("canvas");
  c.width = c.height = 700;
  const x = c.getContext("2d");
  let s = n * 9301 + 7;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = ["#20301f", "#2b2a1c", "#18281f", "#33301f"][n % 4];
  x.fillRect(0, 0, 700, 700);
  for (let i = 0; i < 90; i++) {
    x.fillStyle = `hsla(${80 + R() * 50},30%,${12 + R() * 14}%,.5)`;
    x.beginPath();
    x.ellipse(R() * 700, R() * 700, 20 + R() * 70, 8 + R() * 20, R() * 6, 0, 7);
    x.fill();
  }
  const h = 95 + R() * 35;
  x.translate(350, tipo === "roseta" ? 370 : 430);
  if (tipo === "roseta") {
    for (let a = 0; a < 3; a++)
      for (let i = 0; i < 9; i++) {
        x.save();
        x.rotate((i / 9) * 6.283 + a * 0.35);
        const l = 300 - a * 75;
        x.fillStyle = `hsl(${h + a * 8},${38 + a * 6}%,${24 + a * 9 + R() * 4}%)`;
        x.beginPath();
        x.moveTo(-30, 0);
        x.quadraticCurveTo(-46, -l * 0.6, 0, -l);
        x.quadraticCurveTo(46, -l * 0.6, 30, 0);
        x.fill();
        x.strokeStyle = "rgba(235,240,190,.35)";
        x.lineWidth = n % 2 ? 8 : 2;
        for (let k = 40; k < l - 40; k += 26) {
          x.beginPath();
          x.moveTo(-28, -k);
          x.lineTo(28, -k - 6);
          x.stroke();
        }
        x.restore();
      }
    if (n % 3 === 0) {
      x.fillStyle = "#C12725";
      for (let i = 0; i < 14; i++) {
        x.beginPath();
        x.ellipse(
          (R() - 0.5) * 50,
          -i * 16,
          17,
          28,
          (i % 2 ? 1 : -1) * 0.7,
          0,
          7,
        );
        x.fill();
      }
    }
  } else {
    for (let i = 0; i < 6; i++) {
      x.save();
      x.rotate((i - 2.5) * 0.42);
      x.strokeStyle = "#5b7040";
      x.lineWidth = 9;
      x.beginPath();
      x.moveTo(0, 200);
      x.lineTo(0, -120);
      x.stroke();
      x.translate(0, -120);
      x.fillStyle = `hsl(${h},42%,${26 + R() * 14}%)`;
      x.beginPath();
      x.moveTo(0, 40);
      x.bezierCurveTo(-135, 30, -95, -120, 0, -190);
      x.bezierCurveTo(95, -120, 135, 30, 0, 40);
      x.fill();
      x.strokeStyle = "rgba(230,240,200,.4)";
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(0, 40);
      x.lineTo(0, -170);
      x.stroke();
      x.restore();
    }
  }
  return prepara(c, 700, 700);
}
const EX = [
  [
    "BRO",
    "Vriesea hieroglyphica",
    "Estufa bromélias",
    "Juquitiba, SP",
    "Silvestre",
    "roseta",
  ],
  [
    "BRO",
    "Billbergia amoena",
    "Estufa bromélias",
    "Juquitiba, SP",
    "Silvestre",
    "roseta",
  ],
  [
    "ARA",
    "Philodendron spiritus-sancti",
    "Estufa aráceas",
    "Domingos Martins, ES",
    "Doação",
    "folha",
  ],
  [
    "ARA",
    "Anthurium pentaphyllum",
    "Estufa aráceas",
    "Tapiraí, SP",
    "Silvestre",
    "folha",
  ],
  [
    "BRO",
    "Vriesea hieroglyphica",
    "Estufa bromélias",
    "Iguape, SP",
    "Silvestre",
    "roseta",
  ],
  ["BRO", "", "Quarentena", "Juquitiba, SP", "Silvestre", "roseta"],
  ["ARA", "Monstera adansonii", "Viveiro de plantas", "", "", "folha"],
  [
    "BRO",
    "Nidularium innocentii",
    "Estufa bromélias",
    "Tapiraí, SP",
    "Silvestre",
    "roseta",
  ],
  ["", "", "Quarentena", "", "", "folha"],
];
export async function exemplos() {
  if (D.P.size) throw Error("Os exemplos só entram com o aplicativo vazio, para não se misturar às plantas de verdade.");
  await N.prontos();
  const t = Date.now() - 864e5 * 9,
    ps = [],
    es = [],
    fs = [];
  let k = Math.max(
    1000,
    D.CFG.ultimoNum || 0,
    ...[...D.P.values()].map((p) => +p.num || 0),
  );
  const nova = async (i, x) => {
    const u = uid(),
      f = uid(),
      [b, m] = await desenha(x.d, i + 1);
    delete x.d;
    fs.push({ id: f, blob: b, mini: m, orgao: "auto", exemplo: true });
    const p = {
      uid: u,
      fotos: [f],
      viva: true,
      exemplo: true,
      coletores: ["Lucas Gonçalves Ferreira", "Marcio de Melo Leodegario"],
      data: hoje(new Date(t)),
      hora: `${9 + (i % 3)}h${10 + i * 3}`,
      ...x,
    };
    p._t = Object.fromEntries(Object.keys(p).map((c) => [c, 1]));
    ps.push(p);
    return p;
  };
  const ev = (p, tipo, d, nota = "") =>
    es.push({
      uid: uid(),
      planta: p.uid,
      tipo,
      data: hoje(new Date(t + 864e5 * d)),
      hora: "10h00",
      por: "Lucas Gonçalves Ferreira",
      nota,
      _c: t + d,
      exemplo: true,
    });
  for (const [i, [s, n, l, m, o, d]] of EX.entries()) {
    const p = await nova(i, {
      d,
      num: ++k,
      sub: "",
      nome: n,
      fam: n ? N.exato(n)?.fam || "" : N.familiaDaSigla(s),
      lugar: l,
      colecao: "Conservação",
      mun: m,
      origem: o,
      coleta: `EXE ${200 + i}`,
      etapa: "jardim",
      etq: i !== 5,
      conf: n ? i !== 3 : undefined,
      det: n ? "Marcos de Freitas Mortara" : "",
      visto: hoje(new Date(t + ((864e5 * i) % 7))),
      habito: s === "BRO" ? "Epífita" : "Terrícola",
    });
    ev(p, "coleta", 0, m);
    ev(p, "entrada", 1, l);
    if (n) ev(p, "nome", 2, n);
    if (i === 1) ev(p, "flor", 5, "Duas hastes abertas");
  }
  for (let i = 0; i < 3; i++)
    ev(
      await nova(12 + i, {
        d: i % 2 ? "folha" : "roseta",
        coleta: `EXE ${212 + i}`,
        etapa: "mata",
        mun: "Juquitiba, SP",
        ucs: [],
        lat: -23.93 - i / 1000,
        lng: -47.07,
        prec: 6,
        nota: [
          "No tronco de uma canela, três metros de altura",
          "Sobre pedra, na sombra",
          "Beira do riacho, peguei um broto",
        ][i],
      }),
      "coleta",
      0,
    );
  await tx(["plantas", "eventos", "fotos"], "readwrite", (x) => {
    for (const p of ps) x.objectStore("plantas").put(p, p.uid);
    for (const e of es) x.objectStore("eventos").put(e, e.uid);
    for (const f of fs) x.objectStore("fotos").put(f, f.id);
  });
  for (const p of ps) D.P.set(p.uid, p);
  D.E.push(...es);
  if (!D.CFG.servidor) await D.salvaCfg({ ultimoNum: k });
  return ps.length;
}
export async function limpa() {
  const ps = [...D.P.values()].filter((p) => p.exemplo),
    i = new Set(ps.map((p) => p.uid)),
    es = D.E.filter((e) => i.has(e.planta));
  await tx(["plantas", "eventos", "fotos"], "readwrite", (x) => {
    for (const p of ps) {
      x.objectStore("plantas").delete(p.uid);
      for (const f of p.fotos) x.objectStore("fotos").delete(f);
    }
    for (const e of es) x.objectStore("eventos").delete(e.uid);
  });
  for (const u of i) D.P.delete(u);
  for (const e of es) D.E.splice(D.E.indexOf(e), 1);
  return ps.length;
}
/* Resposta inventada, no mesmo formato da API do Pl@ntNet, para mostrar a tela antes de existir a chave. */
export async function exemploPN(id) {
  await N.prontos();
  const L = [
      ["Vriesea hieroglyphica", 0.61],
      ["Vriesea fosteriana", 0.17],
      ["Vriesea tessellata", 0.08],
      ["Nidularium innocentii", 0.03],
    ],
    r = [];
  for (const [i, [n, s]] of L.entries()) {
    const im = [];
    for (let k = 0; k < 3; k++) {
      const [, b] = await desenha("roseta", i * 3 + k + 1);
      im.push({
        organ: ["leaf", "flower", "habit"][k],
        url: { m: "data:image/jpeg;base64," + (await b64(b)) },
        citation: "desenho de exemplo",
      });
    }
    r.push({
      score: s,
      species: {
        scientificNameWithoutAuthor: n,
        family: { scientificNameWithoutAuthor: "Bromeliaceae" },
        commonNames: [],
      },
      images: im,
    });
  }
  return {
    ...D.limpaPN({ results: r }),
    exemplo: true,
    fotos: D.P.get(id).fotos.slice(0, 5),
  };
}
/* Lê o acervo do aplicativo antigo. É um GET: não grava nada na planilha nem guarda a senha. */
export async function trazer(txt) {
  const m = String(txt).match(/(?:#|&)cfg=([^&\s]+)/);
  if (!m)
    throw Error(
      "Cole o link de configuração inteiro, copiado do aplicativo antigo.",
    );
  let o;
  try {
    const b = atob(decodeURIComponent(m[1]));
    try {
      o = JSON.parse(decodeURIComponent(escape(b)));
    } catch {
      o = JSON.parse(b);
    }
  } catch {
    throw Error("Este link está incompleto.");
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec\/?$/.test(o.u))
    throw Error("O link não aponta para a planilha do acervo.");
  const u = new URL(o.u);
  u.searchParams.set("token", o.t);
  const j = await (await fetch(u, { cache: "no-store" })).json();
  if (!j.ok) throw Error(j.erro || "A planilha recusou o acesso.");
  return doAntigo(j);
}
export async function doAntigo(j) {
  await N.prontos();
  await limpa();
  const cab = j.acervo?.cab;
  if (!Array.isArray(cab) || !Array.isArray(j.acervo.linhas))
    throw Error("A planilha respondeu em um formato que não conheço.");
  const tem = new Set([...D.P.values()].map((p) => p.antigo).filter(Boolean)),
    ps = [],
    t = Date.now(),
    q = (x) => String(x ?? "").trim();
  for (const l of j.acervo.linhas) {
    const a = Object.fromEntries(cab.map((h, i) => [h, l[i]])),
      r = q(a["Registro"]);
    if (!r || tem.has(r)) continue;
    tem.add(r);
    const nome = [q(a["Gênero"]), q(a["Epíteto"])].filter(Boolean).join(" "),
      x = N.aceito(nome),
      ac = (re) => {
        const h = cab.find((h) => re.test(String(h).trim()));
        return h == null ? "" : a[h];
      },
      dt = q(ac(/^data( d[ae] coleta)?$/i)),
      d =
        dt.match(/^(\d{4}-\d\d-\d\d)/)?.[1] ||
        dt
          .match(/^(\d\d?)\/(\d\d?)\/(\d{4})/)
          ?.slice(1)
          .reverse()
          .map((z) => z.padStart(2, "0"))
          .join("-") ||
        "",
      num = (z) => {
        const v = parseFloat(q(z).replace(",", "."));
        return Number.isFinite(v) ? v : null;
      },
      lat = num(ac(/^lat/i)),
      lng = num(ac(/^(lon|lng)/i)),
      uf = q(ac(/^(uf|estado)$/i)),
      mu = q(ac(/^munic/i)),
      or = q(a["Origem"]);
    let hs = 5381;
    for (const c of r) hs = ((hs * 33) ^ c.charCodeAt(0)) >>> 0;
    /* mesmo registro, mesma identidade: duas pessoas podem importar sem duplicar */ const p =
      {
        uid: `antigo-${hs.toString(36)}-${r.replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40)}`,
        antigo: r,
        etapa: "jardim",
        viva: !/^mort/i.test(q(ac(/^(status|situa)/i))),
        fotos: [],
        nomeOriginal: nome,
        nome: x?.nome || nome,
        detId: uid(),
        conf: false,
        fam: q(a["Família"]) || x?.fam || "",
        qual: q(a["Qualificador"]),
        det: q(a["Determinação"]),
        lugar: q(a["Local no JBM"]),
        mun: mu ? mu + (uf.length === 2 ? ", " + uf : "") : "",
        local: q(a["Local"]),
        aquisicao: /^sim/i.test(q(a["Doação"])) ? "Doação" : "",
        origem: /^silvestre/i.test(or)
          ? "Silvestre"
          : /cultiv/i.test(or)
            ? "Cultivo"
            : "",
        semOrigem: /^desconhec/i.test(or),
        doador: q(a["Doador"]),
        coleta: q(a["N. de coleta"]),
        coletores: q(a["Coletores"])
          .split(";")
          .map((z) => z.trim())
          .filter(Boolean),
        habito: q(a["Hábito"]),
        habitat: q(a["Habitat"]),
        nota: q(a["Observações"]),
        data: d,
        colecao: "Conservação",
        lat: lat != null && lng != null ? lat : null,
        lng: lat != null && lng != null ? lng : null,
        _sujo: 1,
      };
    p._t = Object.fromEntries(
      Object.keys(p)
        .filter((k) => k[0] !== "_")
        .map((k) => [k, t]),
    );
    if (!p.mun && p.lat != null && Math.abs(p.lat) < 90) {
      const o = await ondeE(p.lat, p.lng).catch(() => null);
      if (o?.mun) {
        p.mun = o.mun;
        p.ucs = o.ucs;
        p._t.mun = p._t.ucs = t;
      }
    }
    p._import = true;
    p._op = uid();
    p._edit = { ...p._t };
    ps.push(p);
  }
  await tx(["plantas"], "readwrite", (z) => {
    for (const p of ps) z.objectStore("plantas").put(p, p.uid);
  });
  for (const p of ps) D.P.set(p.uid, p);
  return ps.length;
}
export async function marcaTudo() {
  const ps = [...D.P.values()].filter((p) => !p.exemplo),
    es = D.E.filter((e) => !e.exemplo),
    fs = (await todos("fotos")).filter((f) => !f.exemplo && f.blob);
  if ([...D.P.values()].some((p) => p.exemplo))
    throw Error("Remova os exemplos.");
  await tx(["plantas", "eventos", "fotos"], "readwrite", (t) => {
    for (const p of ps) {
      p._op = uid();
      p._edit = Object.fromEntries(
        Object.keys(p)
          .filter((k) => !k.startsWith("_"))
          .map((k) => [k, true]),
      );
      p._sujo = 1;
      if (p.pn?.exemplo) p.pn = null;
      if (p.num && !p._rev) p.numLocal = true;
      if (p.conf === true) {
        p.conf = false;
        p._edit.conf = true;
      }
      t.objectStore("plantas").put(p, p.uid);
    }
    for (const e of es) {
      e._sujo = 1;
      t.objectStore("eventos").put(e, e.uid);
    }
    for (const f of fs) t.objectStore("fotos").put({ ...f, _sujo: 1 }, f.id);
  });
}
export function baixa(nome, partes, tipo) {
  const u = URL.createObjectURL(new Blob(partes, { type: tipo })),
    a = Object.assign(document.createElement("a"), { href: u, download: nome });
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}
export async function backup() {
  if (D.CFG.servidor && !D.CFG.curador)
    throw Error("A cópia completa requer curadoria.");
  const c = {
    ultima: D.CFG.ultima,
    contadores: D.CFG.contadores,
    sigla: D.CFG.sigla,
    acervo: D.CFG.acervo,
  };
  const refs = [
    ...new Set(
      [...D.P.values()].flatMap((p) => [
        ...p.fotos,
        ...(p.sons || []),
        ...(p.paginas || []),
      ]),
    ),
  ];
  for (const id of refs) {
    if (!(await ler("fotos", id))?.blob) await D.fotoURL(id, false);
    if (!(await ler("fotos", id))?.blob)
      throw Error("Há fotos que este celular ainda não baixou. Conecte à internet e tente de novo.");
  }
  c.manifesto = refs;
  const p = [
    '{"app":"jbm-acervo-novo","v":1,"cfg":',
    JSON.stringify(c),
    ',"plantas":',
    JSON.stringify([...D.P.values()]),
    ',"eventos":',
    JSON.stringify(D.E),
    ',"fotos":[',
  ];
  let n = 0;
  for (const f of await todos("fotos")) {
    const { blob, mini, ...r } = f;
    p.push(
      (n++ ? "," : "") +
        JSON.stringify({
          ...r,
          b: blob ? await b64(blob) : "",
          bt: blob?.type,
          m: mini ? await b64(mini) : "",
        }),
    );
  }
  p.push("]}");
  baixa(`acervo-${hoje()}.json`, p, "application/json");
}
export async function restaura(a) {
  let j;
  try {
    j = JSON.parse(await a.text());
  } catch {
    throw Error("Este arquivo não é uma cópia do acervo.");
  }
  if (j.app !== "jbm-acervo-novo" || !Array.isArray(j.plantas))
    throw Error("Este arquivo não é uma cópia deste aplicativo.");
  if (D.CFG.servidor || D.P.size)
    throw Error(
      "A cópia só entra em um celular com o aplicativo vazio, para não apagar nada.",
    );
  const bl = async (s, t) =>
      s ? (await fetch(`data:${t};base64,${s}`)).blob() : null,
    fs = [];
  for (const f of j.fotos || []) {
    if (await ler("fotos", f.id)) continue;
    const { b, bt, m, ...r } = f;
    fs.push({
      ...r,
      blob: await bl(b, bt || "image/jpeg"),
      mini: await bl(m, "image/jpeg"),
    });
  }
  const ps = j.plantas.filter((p) => p?.uid && !D.P.has(p.uid)),
    ja = new Set(D.E.map((e) => e.uid)),
    es = (j.eventos || []).filter((e) => e?.uid && !ja.has(e.uid));
  const have = new Set(fs.filter((f) => f.blob?.size).map((f) => f.id));
  for (const p of ps) {
    if (!/^[\w-]{8,64}$/.test(p.uid) || !Array.isArray(p.fotos))
      throw Error("Ficha inválida.");
    for (const id of [...p.fotos, ...(p.sons || []), ...(p.paginas || [])])
      if (!have.has(id) && !(await ler("fotos", id))?.blob)
        throw Error("Mídia ausente: " + id);
  }
  await tx(["plantas", "eventos", "fotos"], "readwrite", (t) => {
    for (const p of ps) t.objectStore("plantas").put(p, p.uid);
    for (const e of es) t.objectStore("eventos").put(e, e.uid);
    for (const f of fs) t.objectStore("fotos").put(f, f.id);
  });
  for (const p of ps) D.P.set(p.uid, p);
  D.E.push(...es);
  const mx = Math.max(D.CFG.ultimoNum || 1000, ...ps.map((p) => +p.num || 0));
  const contadores = { ...D.CFG.contadores };
  for (const [g, n] of Object.entries(j.cfg?.contadores || {}))
    contadores[g] = Math.max(n, contadores[g] || 0);
  if (j.cfg?.sigla)
    contadores[j.cfg.sigla] = Math.max(
      contadores[j.cfg.sigla] || 0,
      j.cfg.ultima || 0,
    );
  await D.salvaCfg({
    ultimoNum: mx,
    contadores,
    acervo: j.cfg?.acervo || D.CFG.acervo,
  });
  return ps.length + es.length + fs.length;
}
/* Papelada */
const csv = (l) =>
  "\ufeff" +
  l
    .map((r) =>
      r
        .map((v) => {
          let s = String(v ?? "");
          if (/^[=+@\t]|^-(?!\d)/.test(s)) s = "'" + s;
          return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        })
        .join(";"),
    )
    .join("\r\n");
export function darwin(privado = false) {
  const c = [
    "occurrenceID",
    "vitality",
    "parentPlantID",
    "acquisition",
    "informationWithheld",
    "institutionCode",
    "collectionCode",
    "catalogNumber",
    "otherCatalogNumbers",
    "recordNumber",
    "recordedBy",
    "eventDate",
    "family",
    "genus",
    "specificEpithet",
    "infraspecificEpithet",
    "identificationQualifier",
    "scientificName",
    "vernacularName",
    "identifiedBy",
    "dateIdentified",
    "country",
    "stateProvince",
    "municipality",
    "locality",
    "decimalLatitude",
    "decimalLongitude",
    "coordinateUncertaintyInMeters",
    "minimumElevationInMeters",
    "habitat",
    "establishmentMeans",
    "occurrenceRemarks",
    "basisOfRecord",
    "localNoJardim",
    "dataDeIngresso",
    "doador",
  ];
  const l = [...D.P.values()]
    .filter((p) => p.num && !p.numLocal && !p.exemplo)
    .sort((a, b) => a.num - b.num || String(a.sub).localeCompare(b.sub))
    .map((p) => {
      const [g = "", e = "", i = ""] = (p.nome || "")
        .split(" ")
        .filter((x) => !/^(var|subsp)\.$/.test(x));
      if (!privado)
        p = {
          ...p,
          mun: "",
          lat: null,
          lng: null,
          prec: null,
          alt: null,
          local: "",
          ucs: [],
          nota: "",
          doador: "",
          lugar: "",
          habitat: "",
          coletores: [],
          det: "",
          coleta: "",
          antigo: "",
          data: "",
          entrada: "",
        };
      return [
        p.uid,
        p.viva === false ? "dead" : "alive",
        p.mae || "",
        p.aquisicao || "",
        privado ? "" : "Localidade, pessoas, datas e notas omitidas",
        "JBMB",
        p.colecao || "",
        `${p.num}${p.sub || ""}`,
        [D.codigo(p), p.antigo].filter(Boolean).join(" | "),
        (p.coleta || "").split(" ")[1] || p.coleta || "",
        (p.coletores || []).join(" | "),
        p.data || "",
        p.fam || "",
        g,
        e,
        i,
        p.qual || "",
        p.nome || "",
        N.exato(p.nome)?.pop || "",
        p.det || "",
        p.detData || "",
        p.mun ? "Brasil" : "",
        p.mun?.match(/, (..)$/)?.[1] || "",
        p.mun?.replace(/, ..$/, "") || "",
        [p.local, ...(p.ucs || [])].filter(Boolean).join("; "),
        p.lat ?? "",
        p.lng ?? "",
        p.prec ?? "",
        p.alt ?? "",
        [p.habitat, p.habito].filter(Boolean).join("; "),
        "",
        p.nota || "",
        "LivingSpecimen",
        p.lugar || "",
        p.entrada || "",
        p.doador || "",
      ];
    });
  if (!l.length)
    throw Error("Só entram plantas com número definitivo. Os números daqui ainda são provisórios ou de exemplo.");
  baixa(`darwin-${hoje()}.csv`, [csv([c, ...l])], "text/csv;charset=utf-8");
  return l.length;
}
export function relatorio() {
  const v = D.vivas().filter((p) => !p.exemplo),
    n = v.filter((p) => p.num && !p.numLocal),
    g = (f) =>
      Object.entries(
        n.reduce((a, p) => {
          const k = f(p) || "Não informado";
          a[k] = (a[k] || 0) + 1;
          return a;
        }, {}),
      ).sort((a, b) => b[1] - a[1]);
  const l = [
    ["Relatório do acervo, Jardim Botânico Mborayhu", hoje()],
    [],
    ["Plantas vivas", v.length],
    ["Com número definitivo", n.length],
    [
      "Com nome até espécie",
      n.filter((p) => p.conf && !p.qual && p.nome?.includes(" ")).length,
    ],
    ["Com foto", n.filter((p) => p.fotos?.length).length],
    ["Com origem conhecida", n.filter((p) => D.origemOK(p)).length],
    [
      "Espécies diferentes",
      new Set(
        n
          .filter((p) => p.conf && !p.qual && p.nome?.includes(" "))
          .map((p) => p.nome.split(" ").slice(0, 2).join(" ")),
      ).size,
    ],
    [],
    ["Por família"],
    ...g((p) => p.fam),
    [],
    ["Por lugar"],
    ...g((p) => p.lugar),
    [],
    ["Por município de origem"],
    ...g((p) => p.mun),
    [],
    ["Entradas por mês"],
    ...g((p) => p.entrada?.slice(0, 7)).sort((a, b) =>
      a[0].localeCompare(b[0]),
    ),
  ];
  baixa(`relatorio-acervo-${hoje()}.csv`, [csv(l)], "text/csv;charset=utf-8");
}
export async function jabot() {
  const rows = [...D.P.values()].filter(
    (p) => p.num && !p.numLocal && !p.exemplo && p.viva !== false,
  );
  if (!rows.length) throw Error("Sem registros definitivos.");
  const { carregaScript } = await import("./base.js");
  await carregaScript("lib/xlsx.full.min.js");
  const data = rows.map((p) => {
    const [genus, sp1, rank1, sp2] = (p.nome || "").split(" "),
      [minorarea, majorarea] = (p.mun || "").split(", "),
      [yy, mm, dd] = (p.data || "").split("-");
    return {
      numtombo: p.num,
      sufixo: p.sub || "",
      family: p.fam,
      genus,
      cf: p.qual,
      sp1,
      author1: "",
      rank1: rank1 === "subsp." ? "ssp." : rank1,
      sp2,
      author2: "",
      rank2: "",
      sp3: "",
      author3: "",
      vernacular: N.exato(p.nome)?.pop,
      country: p.mun ? "Brasil" : "",
      majorarea,
      minorarea,
      gazetteer: p.local,
      uc: p.ucs?.join(", "),
      latitude: p.lat == null ? "" : +p.lat.toFixed(5),
      longitude: p.lng == null ? "" : +p.lng.toFixed(5),
      collector: p.coletores?.[0],
      number: p.coleta?.split(" ").at(-1),
      addcoll: p.coletores?.slice(1).join("; "),
      yy,
      mm,
      dd,
      detby: p.det,
      local_cultivo: p.lugar,
      coletor_cultivo: "",
      numcoleta_cultivo: "",
      data_coleta_cultivo: "",
      secao: "",
      canteiro: "",
      plantado_por: "",
      ano_plantio: "",
      mes_plantio: "",
      dia_plantio: "",
      latitude_plantio: "",
      longitude_plantio: "",
      nomevulgar_placa: "",
      dist_geo_placa: "",
    };
  });
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(data), "Acervo");
  XLSX.writeFile(book, "JABOT-revisar-" + hoje() + ".xls", {
    bookType: "biff8",
  });
  return data.length;
}
