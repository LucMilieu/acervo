/* Gera a folha de pictogramas do Jardim a partir dos mesmos desenhos do aplicativo.
 * node ferramentas/pictogramas.mjs <pasta de saída>. Precisa do Playwright. */
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { createRequire } from "module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const raiz = new URL("../", import.meta.url).pathname,
  fora = process.argv[2],
  D = eval(
    `({${
      readFileSync(raiz + "js/base.js", "utf8")
        .split("const D = {")[1]
        .split("\n};")[0]
    }})`,
  );
const G = {
  Plantas: {
    leaf: "Folha",
    flower: "Flor",
    fruit: "Fruto",
    bark: "Caule",
    vaso: "Planta cultivada",
    mata: "Planta silvestre",
    split: "Mudas",
    dead: "Morreu",
  },
  "Trabalho no Jardim": {
    cam: "Coletar, fotografar",
    walk: "Ronda",
    placa: "Placa",
    tag: "Etiqueta",
    move: "Mudou de lugar",
    pin: "Lugar",
    grupo: "Equipe, mutirão",
    user: "Pessoa",
    book: "Caderno de campo",
    eye: "Observar",
    spark: "Sugestão do Pl@ntNet",
    mic: "Falar",
  },
  "Uso geral": {
    home: "Início",
    grid: "Acervo",
    list: "Lista",
    search: "Buscar",
    lapis: "Completar, escrever",
    file: "Documento",
    img: "Imagem",
    print: "Imprimir",
    qr: "Código QR",
    leitor: "Ler código",
    gear: "Ajustes",
    warn: "Atenção",
    duvida: "Não se sabe",
    check: "Certo",
    x: "Fechar",
    plus: "Adicionar",
    arrow: "Avançar",
    back: "Voltar",
  },
};
const tudo = Object.assign({}, ...Object.values(G));
for (const k in D) if (!tudo[k]) throw Error("Falta nome para " + k);
const arq = (n) =>
  n
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
const svg = (k, s = 24, x = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#141414" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${x}><path d="${D[k]}"/></svg>`;
mkdirSync(fora + "/svg", { recursive: true });
mkdirSync(fora + "/png", { recursive: true });
for (const k in tudo)
  writeFileSync(`${fora}/svg/${arq(tudo[k])}.svg`, svg(k, 96));
const f64 = (n) => readFileSync(raiz + "fonts/" + n).toString("base64");
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Lettera;src:url(data:font/woff2;base64,${f64("LetteraText-Black.woff2")})}
@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${f64("inter.woff2")})}
*{box-sizing:border-box}@page{size:297mm 420mm;margin:0}body{margin:0;width:297mm;height:419mm;padding:16mm;font:3.4mm/1.35 Inter;color:#141414;position:relative}
h1{font:800 17mm/.95 Lettera;letter-spacing:-.025em;color:#C12725;margin:0}h2{font:800 6mm/1 Lettera;letter-spacing:-.02em;margin:9mm 0 3mm}
.g{display:grid;grid-template-columns:repeat(8,1fr);gap:1.2mm}.g div{background:#efedec;padding:3.5mm 3mm;height:34mm;display:flex;flex-direction:column;justify-content:space-between;font-weight:600;font-size:3mm;line-height:1.2}
.g svg{width:14mm;height:14mm}.c{display:grid;grid-template-columns:repeat(4,1fr);gap:1.2mm}.c div{height:27mm;display:flex;align-items:center;justify-content:center;gap:5mm}.c svg{width:13mm;height:13mm}
.r{display:grid;grid-template-columns:repeat(3,1fr);gap:8mm;margin-top:8mm}</style>
<div style="display:flex;justify-content:space-between;align-items:flex-start"><h1>Pictogramas</h1><p style="margin:2mm 0 0;text-align:right;font-weight:600">Jardim Botânico Mborayhu<br>Proposta 2, dezembro de 2026</p></div>
${Object.entries(G)
  .map(
    ([t, o]) =>
      `<h2>${t}</h2><div class="g">${Object.entries(o)
        .map(([k, n]) => `<div>${svg(k)}<span>${n}</span></div>`)
        .join("")}</div>`,
  )
  .join("")}
<h2>Cores</h2><div class="c">${[
  ["#C12725", "#fff"],
  ["#141414", "#fff"],
  ["#B5D1CC", "#141414"],
  ["#F5F5B8", "#141414"],
]
  .map(
    ([b, c]) =>
      `<div style="background:${b}">${["vaso", "walk", "placa"].map((k) => svg(k).replace("#141414", c)).join("")}</div>`,
  )
  .join("")}</div>
<div class="r"><p>Todos usam a mesma grade de 24 por 24, traço 2 e pontas redondas. Ao ampliar, amplie o traço junto.</p><p>Entre dois traços, ou eles se juntam ou fica um respiro visível. Uma cor só por desenho. Traço preto em fundo claro, traço branco em fundo escuro.</p><p>Tamanho mínimo: 20 pixels em tela, 6 milímetros impresso. Sempre que couber, com a palavra ao lado.</p></div>`;
const b = await chromium.launch(),
  p = await b.newPage({ viewport: { width: 1123, height: 1584 } });
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
await p.pdf({
  path: fora + "/JBMB_Pictogramas.pdf",
  preferCSSPageSize: true,
  printBackground: true,
});
await p.screenshot({ path: fora + "/folha.png" });
for (const k in tudo) {
  await p.setContent(
    `<body style="margin:0">${svg(k, 512, 'style="display:block"')}`,
  );
  await p
    .locator("svg")
    .screenshot({
      path: `${fora}/png/${arq(tudo[k])}.png`,
      omitBackground: true,
    });
}
await b.close();
console.log(Object.keys(tudo).length, "pictogramas");
