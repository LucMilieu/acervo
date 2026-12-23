/* Telas. Cada uma devolve {html, monta?, sai?}. */
import {
  $,
  esc,
  ico,
  norm,
  dia,
  diaLongo,
  hoje,
  aviso,
  vibra,
  ler,
  por,
  VERSAO,
} from "./base.js";
import * as N from "./nomes.js";
import * as D from "./dados.js";
import * as A from "./aparelho.js";
const cfg = () => D.CFG;
export const ir = (h, troca) => {
  const u = "#/" + h;
  if (troca) {
    history.replaceState(null, "", u);
    dispatchEvent(new HashChangeEvent("hashchange"));
  } else if (location.hash === u)
    dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = u;
};
export const volta = () => {
  if (history.length > 1) history.back();
  else ir("inicio");
};

/* ---- peças ---- */
export const foto = (id, cls = "th", alt = "") =>
  `<span class="${cls}">${id ? `<img data-f="${esc(id)}" alt="${esc(alt)}">` : ico("leaf", 22)}</span>`;
export async function hidrata(r = document) {
  for (const i of r.querySelectorAll("img[data-f]")) {
    const id = i.dataset.f,
      g = i.dataset.g;
    i.removeAttribute("data-f");
    D.fotoURL(id, !g)
      .then((u) => {
        if (u) i.src = u;
        else
          i.replaceWith(
            Object.assign(document.createElement("span"), {
              innerHTML: ico("img", 20),
            }),
          );
      })
      .catch(() => {});
  }
}
const sq = (v) =>
  `<span class="sq" role="img" aria-label="${v.filter(Boolean).length} de ${v.length} partes completas">${v.map((x) => `<u class="${x ? "s" : ""}"></u>`).join("")}</span>`;
const cab = (t, d = "") =>
  `<div class="cab"><button class="ic" data-a="volta" aria-label="Voltar">${ico("back")}</button><b>${esc(t)}</b><span>${d}</span></div>`;
const nav = (o) =>
  `<nav class="nv" aria-label="Principal">${[["inicio", "home", "Início"], ["tarefas", "list", "Tarefas"], 0, ["acervo", "grid", "Acervo"], ["ler", "qr", "Ler placa"]].map((x) => (x ? `<a href="#/${x[0]}" class="${x[0] === o ? "on" : ""}" ${x[0] === o ? 'aria-current="page"' : ""}>${ico(x[1])}${x[2]}</a>` : `<a href="#/coletar" class="co">${ico("cam", 28)}Coletar</a>`)).join("")}</nav>`;
const chip = (t, a, v, on, x = "") =>
  `<button class="p" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}" ${x}>${t}</button>`;
const sci = (p) => `<span class="sci">${esc(D.nomeDe(p))}</span>`;
const linha = (p, dir = "", h = "") =>
  `<a class="li" href="#/${h || "planta/" + p.uid}">${foto(p.fotos?.[0])}<span><span class="t">${esc(D.codigo(p))}</span>${sci(p)}</span>${dir}</a>`;
const falta = () => ({
  html: `<div class="tela">${cab("")}<h1 class="t">Não achei esta planta</h1><p class="lead" style="margin-top:14px">Ela pode ter sido registrada em outro celular que ainda não enviou.</p></div>`,
});
const teste = () =>
  cfg().servidor
    ? ""
    : `<p class="sm lin" style="margin-top:10px">${ico("file", 16)}<span>Versão de teste: tudo fica só neste celular.</span></p>`;
export function qr(t, s = 100) {
  const q = window.qrcode(0, "M");
  q.addData(t, /^[0-9A-Z $%*+\-./:]+$/.test(t) ? "Alphanumeric" : "Byte");
  q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg role="img" aria-label="Código QR" width="${s}" height="${s}" viewBox="-4 -4 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><path fill="#000" d="${d}"/></svg>`;
}
export const etiqueta = (p) =>
  `<div class="etq"><div><div class="t">${N.sigla(p.fam)}<br>${p.num}${p.sub ? " " + p.sub : ""}</div><small>${p.numLocal ? "PROVISÓRIO<br>" : ""}<span class="sci">${esc(D.nomeDe(p))}</span>${esc([p.coleta, p.restrita ? "" : p.mun?.replace(", ", " ")].filter(Boolean).join(" · ") || "Origem a completar")}<br>${esc(diaLongo(p.data || p.entrada))}</small></div>${qr(D.link(p))}</div>`;
export async function imprimir(html) {
  $("#papel").innerHTML = html;
  await document.fonts?.ready;
  await new Promise((r) => setTimeout(r, 60));
  window.print();
}

/* ---- voz: grava, escreve ao vivo e nunca perde o áudio ---- */
const painel = (dica) =>
  `<div class="vz"><div class="r"><button class="m q" data-voz aria-label="Falar">${ico("mic", 28)}</button><div class="ond" data-ond></div><span class="sm" style="color:#fff" data-tempo>${esc(dica)}</span></div><p class="lead" data-txt aria-live="polite" hidden></p></div>`;
function ligaVoz(r, { fim, auto, audio } = {}) {
  const b = $("[data-voz]", r),
    on = $("[data-ond]", r),
    tm = $("[data-tempo]", r),
    tx = $("[data-txt]", r);
  let s = null,
    t0,
    iv,
    oc = false;
  const parar = async () => {
    if (!s || oc) return;
    oc = true;
    clearInterval(iv);
    b.classList.add("q");
    b.innerHTML = ico("mic", 28);
    b.ariaLabel = "Falar de novo";
    tm.textContent = "Escrevendo…";
    vibra();
    const x = await s.parar();
    s = null;
    if (audio) {
      await audio(x.som);
      x.som = null;
    }
    let t = "",
      erro = "";
    const lento = setTimeout(() => {
      if (!audio && A.voz.estado === "baixando")
        tm.textContent = `Preparando a voz, ${Math.round(A.voz.p * 100)}%`;
    }, 1500);
    try {
      t = await x.texto;
    } catch (e) {
      erro = e.message;
    }
    clearTimeout(lento);
    oc = false;
    tm.textContent = t ? "Pronto" : erro ? "Áudio guardado" : "Não ouvi nada";
    if (t) {
      tx.hidden = false;
      tx.textContent = `“${t}”`;
    }
    if (erro)
      aviso(
        navigator.onLine
          ? erro
          : "A voz ainda não foi baixada neste celular. O áudio ficou guardado.",
      );
    fim?.(t, x.som);
  };
  const ir = async () => {
    if (s) return parar();
    if (oc) return;
    oc = true;
    tm.textContent = "Abrindo…";
    try {
      on.innerHTML = "";
      s = await A.ouvir({
        parcial: (t) => {
          if (t) {
            tx.hidden = false;
            tx.textContent = t;
          }
        },
        nivel: (n) => {
          const u = document.createElement("u");
          u.style.height = Math.min(40, 3 + n * 320) + "px";
          on.append(u);
          while (on.children.length > on.clientWidth / 8)
            on.firstChild.remove();
        },
      });
    } catch (e) {
      oc = false;
      tm.textContent = "Microfone indisponível";
      return aviso(
        e.name === "NotAllowedError"
          ? "Libere o microfone nas permissões do navegador."
          : "Não consegui abrir o microfone.",
      );
    }
    oc = false;
    if (!r.isConnected) {
      await parar();
      return;
    }
    vibra();
    t0 = Date.now();
    b.classList.remove("q");
    b.innerHTML =
      '<span style="width:22px;height:22px;background:#fff"></span>';
    b.ariaLabel = "Parar";
    iv = setInterval(() => {
      const q = Math.floor((Date.now() - t0) / 1000);
      tm.textContent = `${Math.floor(q / 60)}:${String(q % 60).padStart(2, "0")}`;
      if (q >= 90) parar();
    }, 300);
  };
  b.onclick = ir;
  if (auto) ir();
  return () => {
    clearInterval(iv);
    if (s && !oc)
      s.parar().then((x) => {
        x.texto.catch(() => {});
        fim?.("", x.som);
      });
  };
}
const guardaSom = async (id, b) => {
  if (b?.size > 0) {
    const f = await D.guardaFoto(b, null, { som: true });
    await D.muda(id, { sons: [...(D.P.get(id)?.sons || []), f] });
  }
};

/* ================= TELAS ================= */
const T = {};
export default T;

T.quem = () => {
  const s = {
    n: cfg().nome || "",
    g: cfg().sigla || "",
    u: cfg().ultima ?? "",
  };
  return {
    html: `<div class="mos">${[
      "C12725;1/1/3/4",
      "7C1816;1/4/2/5",
      "E2383B;1/5/3/7",
      "A21D1E;2/4/3/5",
    ]
      .map((x) => {
        const [c, g] = x.split(";");
        return `<div style="background:#${c};grid-area:${g}"></div>`;
      })
      .join("")}<b>Jardim<br>Botânico<br>Mborayhu</b></div>
<div class="tela" style="min-height:0"><h1 class="t">Quem é você?</h1><div id="qs" style="margin-top:20px;display:grid;gap:8px"></div><div id="ou" hidden><label class="lbl" for="qn">Seu nome</label><div class="campo"><input id="qn" autocomplete="name"></div><label class="lbl" for="qg" style="display:block">Suas iniciais, três letras</label><div class="campo"><input id="qg" maxlength="3" autocapitalize="characters"></div></div>
<h2 class="t" style="margin-bottom:6px">Sua última coleta foi a número</h2><p class="sm">Está no seu caderno. Daqui em diante o app conta por você.</p><div class="campo f" style="margin-top:12px;min-height:64px"><span class="t" id="qp" style="font-size:26px;color:var(--cinza)">${esc(s.g || "···")}</span><input id="qu" aria-label="Número da última coleta" inputmode="numeric" placeholder="0" value="${esc(s.u)}" style="font:800 26px/1 Lettera,Arial"></div></div><div class="pe"><button class="go" id="qk">Começar</button></div>`,
    monta(r) {
      const pint = () => {
        $("#qs", r).innerHTML = [...D.EQUIPE, ["Sou outra pessoa", ""]]
          .map(
            ([n, g]) =>
              `<button class="p ${s.n === n || (!g && s.outro) ? "on" : ""}" style="min-height:56px;justify-content:space-between;padding:0 22px;white-space:normal" data-q="${esc(n)}|${g}">${esc(n)}${s.n === n ? ico("check") : ""}</button>`,
          )
          .join("");
        $("#ou", r).hidden = !s.outro;
        $("#qp", r).textContent = s.g || "···";
      };
      if (s.n && !D.EQUIPE.some((e) => e[0] === s.n)) {
        s.outro = true;
        $("#qn", r).value = s.n;
        $("#qg", r).value = s.g;
      }
      pint();
      r.addEventListener("click", (e) => {
        const q = e.target.closest("[data-q]");
        if (q) {
          const [n, g] = q.dataset.q.split("|");
          Object.assign(
            s,
            g ? { n, g, outro: false } : { n: "", g: "", outro: true },
          );
          pint();
        }
      });
      $("#qg", r).oninput = (e) => {
        s.g = e.target.value = norm(e.target.value)
          .toUpperCase()
          .replace(/[^A-Z]/g, "");
        $("#qp", r).textContent = s.g || "···";
      };
      $("#qn", r).oninput = (e) => (s.n = e.target.value.trim());
      $("#qk", r).onclick = async () => {
        if (cfg().servidor && (s.n !== cfg().nome || s.g !== cfg().sigla))
          return aviso("Identidade vinculada ao servidor.");
        if (!s.n || s.g.length !== 3)
          return aviso(
            s.outro
              ? "Escreva seu nome e três iniciais."
              : "Escolha quem é você.",
          );
        const u = $("#qu", r).value.replace(/\D/g, ""),
          novo = !cfg().nome;
        await D.salvaCfg({
          nome: s.n,
          sigla: s.g,
          ultima: Math.max(+u || 0, D.ultimo(s.g)),
          contadores: { ...cfg().contadores, [cfg().sigla || s.g]: D.ultimo() },
        });
        navigator.storage?.persist?.();
        if (
          novo &&
          !(
            navigator.connection?.saveData ||
            navigator.connection?.type === "cellular"
          )
        )
          A.baixarVoz();
        ir("inicio", true);
      };
    },
  };
};

T.inicio = () => {
  const t = D.tarefas(),
    nv = [...D.P.values()],
    tar = (c, i, n, a, b, h) =>
      n
        ? `<a class="tar ${c}" href="#/${h}">${ico(i, 24)}<span><b>${a}</b><small>${b}</small></span><em>${n}</em></a>`
        : "",
    pn = t.nome.filter((p) => p.pn?.res?.length).length,
    s = D.sujos();
  return {
    html: `<div class="mos">${[
      "C12725;1/1/3/4",
      "7C1816;1/4/2/5",
      "E2383B;1/5/3/7",
      "A21D1E;2/4/3/5",
      "B63629;3/1/4/2",
      "D7CDC4;3/2/4/3",
      "7C1816;3/3/4/4",
      "C12725;3/4/4/6",
      "A21D1E;3/6/4/7",
    ]
      .map((x) => {
        const [c, g] = x.split(";");
        return `<div style="background:#${c};grid-area:${g}"></div>`;
      })
      .join(
        "",
      )}<b>Jardim<br>Botânico<br>Mborayhu</b><a href="#/ajustes" aria-label="Ajustes" class="ic" style="position:absolute;right:16px;top:calc(16px + var(--topo));color:#141414;box-shadow:none">${ico("gear")}</a></div>
<div class="tela" style="min-height:0"><h1 class="t" style="font-size:52px;line-height:.9">acervo vivo</h1>
${cfg().servidor ? `<p class="sm lin" style="margin-top:12px">${ico(s ? "file" : "check", 16, 2.6)}<span>${s ? `${s} ${s === 1 ? "coisa" : "coisas"} para enviar. Vai sozinho quando houver internet.` : cfg().ultimaTroca ? "Última troca: " + new Date(cfg().ultimaTroca).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "Aguardando primeira troca."}${D.estado.erro ? " " + esc(D.estado.erro) : ""}</span></p>` : teste()}
${
  !nv.length
    ? `<h2 class="t">Comece por aqui</h2><a class="tar ama" href="#/coletar">${ico("cam", 24)}<span><b>Registrar uma planta</b><small>Uma foto basta</small></span></a>${cfg().servidor ? "" : `<button class="tar lil" data-a="exemplos">${ico("grid", 24)}<span><b>Ver com exemplos</b><small>12 plantas inventadas</small></span></button>`}<a class="tar ver" href="#/ajustes">${ico("book", 24)}<span><b>Trazer o acervo atual</b><small>Só lê a planilha, não muda nada nela</small></span></a>`
    : `<h2 class="t">Falta fazer</h2>${tar("ama", "warn", D.conflitos().length, "Duas versões", "Escolha qual está certa", "duvidas")}${tar("ama", "tag", t.entrada.length, "Dar entrada", "Chegaram e ainda não têm número", "entrada")}${tar("lil", "search", t.nome.length, "Dar nome", pn ? `${pn} já ${pn === 1 ? "tem sugestão" : "têm sugestões"} do Pl@ntNet` : "Estão no acervo sem espécie", "tarefas/nome")}${tar("lil", "check", t.conferir.length, "Conferir nomes", "Revise a determinação", "conferir")}${tar("ver", "book", t.origem.length, "Contar a origem", "Alguém tem isso no caderno", "tarefas/origem")}${Object.values(t).some((x) => x.length) ? "" : '<p class="lead">Nada pendente. Tudo em dia.</p>'}`
}
<h2 class="t">Atalhos</h2><div class="g2"><a class="te ped" href="#/temos">${ico("search", 30)}Já temos essa?</a><a class="te ped" href="#/ronda">${ico("walk", 30)}Ronda</a><a class="te ped" href="#/mutirao">${ico("tag", 30)}Mutirão</a><a class="te ped" href="#/papelada">${ico("file", 30)}Papelada</a></div></div>${nav("inicio")}`,
  };
};

/* Os exemplos saem sozinhos na primeira planta de verdade. */
async function semExemplos() {
  if (![...D.P.values()].some((p) => p.exemplo)) return;
  await (await import("./exemplos.js")).limpa();
  aviso("Tirei os exemplos. Agora é para valer.");
}
/* ---- Coletar: a foto já guarda a planta ---- */
let atual = null;
T.coletar = () => {
  let solta;
  const hj = () =>
    D.vivas().filter(
      (p) => p.data === hoje() && p.coleta?.startsWith(cfg().sigla + " "),
    ).length;
  if (
    atual &&
    (D.P.get(atual)?.etapa !== "mata" ||
      !D.P.get(atual) ||
      D.P.get(atual).data !== hoje())
  )
    atual = null;
  const num = () =>
    atual ? D.P.get(atual).coleta : `${cfg().sigla} ${D.proxColeta()}`;
  return {
    html: `<div class="cam"><video playsinline muted></video><div class="so"></div><div class="cima"><button class="ic vd" data-a="volta" aria-label="Fechar">${ico("x")}</button><span class="p vd" id="lg" style="min-width:0;overflow:hidden">${ico("pin", 18)}<span style="overflow:hidden;text-overflow:ellipsis">Procurando lugar</span></span><a class="p vd" href="#/saida" id="hj"></a></div>
<div class="bx"><p style="margin:0 0 4px;font-size:14px;font-weight:600">Escreva na fita da planta</p><div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><span class="t" id="nm" style="font-size:clamp(44px,16vw,66px);white-space:nowrap"></span><span id="mn" style="display:flex;gap:4px"></span></div>
<div style="display:flex;justify-content:space-between;align-items:center;margin:20px 0 14px"><button class="p vd" id="an" style="min-width:112px;min-height:52px">${ico("mic", 20)}Anotar</button><button class="disp" id="ds" aria-label="Fotografar"></button><button class="p" id="px" style="min-width:112px;min-height:52px;color:#141414">Próxima${ico("arrow", 18)}</button></div>
<div style="display:flex;justify-content:space-between;gap:8px"><a class="p vd" href="#/temos" style="font-size:14px;padding:0 12px">${ico("search", 18)}Já temos essa?</a><a class="p vd" href="#/galeria" style="font-size:14px;padding:0 12px">${ico("img", 18)}Fotos do celular</a></div><input type="file" accept="image/*" capture="environment" id="cap" hidden></div></div>`,
    monta(r) {
      const v = $("video", r),
        ds = $("#ds", r);
      let ocupado = false,
        sem = false,
        ult = null,
        feita = 0;
      const pinta = () => {
        $("#nm", r).textContent = num();
        $(".bx p", r).textContent = atual
          ? "Mais fotos desta planta, ou Próxima"
          : "Escreva na fita da planta";
        $("#hj", r).textContent = hj() + " hoje";
        const p = D.P.get(atual);
        $("#mn", r).innerHTML = (p?.fotos || [])
          .slice(-2)
          .map(
            (f) =>
              `<span class="th" style="width:44px;height:58px;outline:2px solid #fff"><img data-f="${f}" alt=""></span>`,
          )
          .join("");
        hidrata($("#mn", r));
        $("#px", r).style.opacity = $("#an", r).style.opacity = atual
          ? 1
          : 0.45;
      };
      pinta();
      A.ligarCamera(v).catch(() => {
        sem = true;
        aviso(
          "A câmera não abriu aqui. O botão vermelho usa a câmera do celular.",
        );
      });
      A.ligarGPS();
      const situa = async (id, p) => {
        const o = await A.ondeE(p.lat, p.lng).catch(() => null);
        await D.muda(id, {
          fonteGPS: "GPS",
          instanteGPS: p.t,
          lat: p.lat,
          lng: p.lng,
          alt: p.alt,
          prec: p.prec,
          ...(o ? { mun: o.mun, ucs: o.ucs } : {}),
        });
      };
      solta = A.aoPonto(async (p, e) => {
        if (!p) {
          if (!ult) $("#lg span", r).textContent = e;
          return;
        }
        /* Na mata o GPS demora: aceita o ponto até 2 minutos depois da foto, com a mesma planta ainda na tela. */
        const q = D.P.get(atual);
        if (
          q &&
          feita &&
          Date.now() - feita < 120000 &&
          (q.lat == null ||
            (p.prec < (q.prec || 999) * 0.6 && A.metros(p, q) < 60))
        )
          situa(atual, p);
        if (!ult || A.metros(ult, p) > 200) {
          ult = p;
          const o = await A.ondeE(p.lat, p.lng).catch(() => null);
          if (o) {
            ult.n = o.ucs[0] || o.mun || "Lugar encontrado";
          }
        }
        $("#lg span", r).textContent =
          `${(ult.n || "").replace(/, ..$/, "")} ${p.prec} m`;
      });
      const guarda = async ([b, m], pt) => {
        await semExemplos();
        const f = await D.guardaFoto(b, m);
        if (!atual) {
          const p = await D.novaColeta({ fotos: [f] });
          atual = p.uid;
          feita = Date.now();
          if (pt) await situa(atual, pt);
        } else await D.muda(atual, { fotos: [...D.P.get(atual).fotos, f] });
        vibra(30);
        pinta();
      };
      ds.onclick = async () => {
        if (ocupado) return;
        if (sem) return $("#cap", r).click();
        ocupado = true;
        const pt = A.pontoFresco();
        $("#px", r).disabled = true;
        v.classList.remove("flash");
        void v.offsetWidth;
        v.classList.add("flash");
        try {
          await guarda(await A.clicar(v), pt);
        } catch (e) {
          aviso(e.message);
        }
        ocupado = false;
        $("#px", r).disabled = false;
      };
      $("#cap", r).onchange = async (e) => {
        const a = e.target.files[0];
        e.target.value = "";
        if (a)
          try {
            await guarda(await A.preparaArquivo(a));
          } catch (x) {
            aviso(x.message);
          }
      };
      $("#px", r).onclick = () => {
        if (!atual) return aviso("Tire uma foto primeiro.");
        atual = null;
        pinta();
        vibra();
      };
      $("#an", r).onclick = () => {
        if (!atual) return aviso("Tire uma foto primeiro.");
        ir("anotar/" + atual);
      };
    },
    sai() {
      if (!location.hash.includes("anotar")) atual = null;
      A.desligarCamera();
      solta?.();
      A.desligarGPS();
    },
  };
};

const CHV = {
  habito: ["Epífita", "Rupícola", "Terrícola", "Hemiepífita"],
  habitat: [
    "Mata fechada",
    "Mata ciliar",
    "Borda de mata",
    "Restinga",
    "Afloramento rochoso",
    "Campo de altitude",
  ],
  material: ["Broto", "Muda", "Semente", "Estaca", "Planta inteira"],
};
T.anotar = (id) => {
  const p = D.P.get(id);
  if (!p) return falta();
  let solta;
  return {
    html: `<div class="tela">${cab("Anotar")}<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><h1 class="t" style="font-size:42px">${esc(p.coleta || D.codigo(p))}</h1><p class="sm" style="margin-top:6px">${esc([dia(p.data), p.hora, p.mun].filter(Boolean).join(", "))}. Já está guardada.</p></div>${foto(p.fotos[0])}</div>
<div style="margin-top:20px">${painel("Toque e fale")}</div><div id="ex"></div></div><div class="pe"><button class="go" data-a="volta">Pronto</button></div>`,
    monta(r) {
      let op = [];
      const pinta = () => {
        const q = D.P.get(id);
        $("#ex", r).innerHTML =
          `${op.length ? `<p class="lbl">Que planta você falou?</p><div class="w">${op.map((n) => chip(`<span class="sci" style="font-size:18px">${esc(n)}</span>`, "", n, q.nome === n, "data-n")).join("")}</div>` : ""}<label class="lbl" for="nt" style="display:block">Anotação</label><textarea id="nt" placeholder="Fale ou escreva">${esc(q.nota || "")}</textarea>${Object.entries(
            CHV,
          )
            .map(
              ([c, o]) =>
                `<p class="lbl">${{ habito: "Como cresce", habitat: "Ambiente", material: "O que você pegou" }[c]}</p><div class="rola">${o.map((x) => chip(x, "", x, q[c] === x, `data-c="${c}"`)).join("")}</div>`,
            )
            .join(
              "",
            )}<p class="lbl">Tirou amostra para herbário?</p><div class="w">${chip("Sim", "", "s", q.herbario === true, 'data-c="herbario"')}${chip("Não", "", "n", q.herbario === false, 'data-c="herbario"')}</div><p class="sm lin" style="margin-top:18px">${ico("check", 16)}<span>A voz vira texto aqui no celular, sem internet. O áudio também fica guardado.</span></p>`;
        $("#nt", r).onchange = (e) =>
          D.muda(id, { nota: e.target.value.trim() });
      };
      pinta();
      r.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-c],[data-n]");
        if (!b) return;
        const q = D.P.get(id),
          v = b.dataset.v;
        if ("n" in b.dataset) {
          if (q.nome === v)
            await D.muda(id, { nome: "", fam: "", conf: undefined });
          else {
            const x = N.aceito(v);
            await D.dizerNome(id, x?.nome || v, x?.fam || "", "");
          }
        } else {
          const c = b.dataset.c;
          if (c === "herbario")
            await D.muda(id, {
              herbario: q.herbario === (v === "s") ? null : v === "s",
            });
          else await D.muda(id, { [c]: q[c] === v ? "" : v });
        }
        pinta();
      });
      solta = ligaVoz(r, {
        audio: (som) => guardaSom(id, som),
        async fim(t, som) {
          if (t) {
            const q = D.P.get(id),
              x = N.entender(t),
              c = { nota: [q.nota, t].filter(Boolean).join("\n") };
            for (const k of ["habito", "habitat", "material"])
              if (x[k] && !q[k]) c[k] = x[k];
            if (x.herbario && q.herbario == null) c.herbario = true;
            await D.muda(id, c);
            await N.prontos();
            op = N.noMeio(t).map((z) => z.nome);
          }
          if (r.isConnected) pinta();
        },
      });
    },
    sai() {
      solta?.();
    },
  };
};

/* ---- Fotos tiradas com a câmera do celular ---- */
let gal = null;
T.galeria = () => ({
  html: `<div class="tela">${cab("Fotos do celular")}<div id="gx"></div></div><input type="file" accept="image/*" multiple id="gi" hidden><div class="pe"><button class="go" id="gg">Escolher fotos</button></div>`,
  monta(r) {
    const gi = $("#gi", r),
      gg = $("#gg", r);
    const pinta = () => {
      const x = $("#gx", r);
      if (!gal?.length) {
        x.innerHTML =
          '<h1 class="t">Fotografou sem abrir o app?</h1><p class="lead" style="margin-top:14px">Escolha as fotos do dia, todas de uma vez. O app separa as plantas pelo horário.</p><p class="sm" style="margin-top:16px">Se a localização faltar, você completa depois em Origem.</p>';
        gg.textContent = "Escolher fotos";
        return;
      }
      const n = gal.reduce((a, g) => a + g.length, 0);
      x.innerHTML = `<h1 class="t"><span style="color:#141414">${n} ${n === 1 ? "foto" : "fotos"},</span><br>${gal.length} ${gal.length === 1 ? "planta" : "plantas"}</h1><p class="lead" style="margin-top:12px">Separei pelo horário. Confira se cada grupo é uma planta só.</p>${gal.map((g, i) => `${i ? `<div style="display:flex;align-items:center;gap:12px;margin-top:10px"><span style="flex:1;height:1px;background:var(--linha)"></span><button class="p mini" style="min-height:44px;box-shadow:inset 0 0 0 1px #141414" data-j="${i}">Juntar</button></div>` : ""}<div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px"><span class="t" style="font-size:20px">${esc(cfg().sigla)} ${D.proxColeta() + i}</span><span class="sm">${new Date(g[0].quando).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}${g[0].lat != null ? " · com lugar" : ""}</span></div><div class="rola" style="gap:4px;margin-top:8px">${g.map((f, k) => `<button data-k="${i},${k}" aria-label="${k ? "Cortar aqui: vira outra planta" : "Primeira foto"}" class="th" style="width:78px;height:78px"><img src="${f.u}" alt=""></button>`).join("")}</div>`).join("")}<p class="sm" style="margin-top:18px">Toque numa foto para cortar a sequência ali.</p>`;
      gg.textContent = `Guardar ${gal.length} ${gal.length === 1 ? "planta" : "plantas"}`;
    };
    pinta();
    gi.onchange = async () => {
      const fs = [...gi.files];
      gi.value = "";
      if (!fs.length) return;
      gg.disabled = true;
      const o = [];
      for (const [i, a] of fs.entries()) {
        gg.textContent = `Abrindo ${i + 1} de ${fs.length}`;
        try {
          const [e, [b, m]] = [await A.exif(a), await A.preparaArquivo(a)];
          o.push({ ...e, b, m, u: URL.createObjectURL(m) });
        } catch (e) {
          aviso(e.message);
        }
      }
      gal = A.agrupar(o);
      gg.disabled = false;
      pinta();
    };
    r.addEventListener("click", (e) => {
      const j = e.target.closest("[data-j]"),
        k = e.target.closest("[data-k]");
      if (j) {
        const i = +j.dataset.j;
        gal[i - 1].push(...gal.splice(i, 1)[0]);
        pinta();
      }
      if (k) {
        const [i, q] = k.dataset.k.split(",").map(Number);
        if (q) {
          gal.splice(i + 1, 0, gal[i].splice(q));
          pinta();
        }
      }
    });
    gg.onclick = async () => {
      if (!gal?.length) return gi.click();
      await semExemplos();
      gg.disabled = true;
      try {
        while (gal.length) {
          const g = gal[0],
            ids = [];
          for (const f of g)
            ids.push(await D.guardaFoto(f.b, f.m, { quando: f.quando }));
          const f = g.find((x) => x.lat != null) || {},
            d = new Date(g[0].quando),
            o =
              f.lat != null
                ? await A.ondeE(f.lat, f.lng).catch(() => ({}))
                : {};
          await D.novaColeta({
            fotos: ids,
            data: hoje(d),
            hora: `${d.getHours()}h${String(d.getMinutes()).padStart(2, "0")}`,
            ...(f.lat != null
              ? {
                  lat: f.lat,
                  lng: f.lng,
                  alt: f.alt ?? null,
                  mun: o.mun,
                  ucs: o.ucs,
                }
              : {}),
          });
          gal.shift();
        }
        gal = null;
        aviso("Plantas guardadas.");
        ir("saida", true);
      } catch (e) {
        aviso(e.message);
        gg.disabled = false;
        pinta();
      }
    };
  },
});

/* ---- Saída ---- */
T.saida = () => {
  const pend = D.vivas().filter(
      (p) => p.etapa === "mata" && !p.num && !p.exemplo,
    ),
    chave = (p) => p.saida || p.uid,
    pref = cfg().loteSelecionado || D.lote(),
    lotes = [...new Set(pend.map(chave))],
    lote = lotes.includes(pref) || !lotes.length ? pref : lotes.at(-1),
    rotulo = (k) => {
      const x = pend.filter((p) => chave(p) === k),
        lg = x.find((p) => p.mun)?.mun?.replace(/, ..$/, "");
      return [dia(x[0].data), lg, x.length].filter(Boolean).join(" · ");
    },
    t = pend
      .filter((p) => (p.saida || p.uid) === lote)
      .sort((a, b) =>
        (a.data + (a.hora || "")).localeCompare(b.data + (b.hora || ""), "pt", {
          numeric: true,
        }),
      ),
    m = [...new Set(t.map((p) => p.mun?.replace(/, ..$/, "")).filter(Boolean))],
    eq = [...new Set([...D.EQUIPE.map((x) => x[0]), cfg().nome])],
    tem = (n) => t.length && t.every((p) => p.coletores?.includes(n)),
    or = (o) => t.length && t.every((p) => p.origem === o);
  return {
    html: `<div class="tela nua"><div class="cabe" style="background:var(--rubi)"><button class="ic" data-a="volta" aria-label="Voltar">${ico("back")}</button><h1 class="t" style="font-size:42px;margin-top:18px;color:#fff">${esc(m.length ? m.slice(0, 2).join(" e ") : "Saída")}</h1><p style="margin:6px 0 0">${t.length} ${t.length === 1 ? "planta esperando" : "plantas esperando"} entrada</p></div>
<div class="corpo">${lotes.length > 1 ? `<p class="lbl" style="margin-top:18px">Que saída?</p><div class="rola">${lotes.map((k) => chip(esc(rotulo(k)), "", k, k === lote, "data-lote")).join("")}</div>` : ""}${t.length ? `<p class="lbl" style="margin-top:18px">Quem estava junto, vale para todas</p><div class="rola">${eq.map((n) => chip(esc(n.split(" ")[0]), "", n, tem(n), "data-e")).join("")}</div><p class="lbl" style="margin-top:14px">De onde vieram</p><div class="w">${["Silvestre", "Cultivo"].map((o) => chip(o, "", o, or(o), "data-o")).join("")}</div><div style="margin-top:12px">${t.map((p) => `<a class="li" href="#/anotar/${p.uid}">${foto(p.fotos[0])}<span><span class="t">${esc(p.coleta)}</span>${p.nome ? sci(p) : `<small>${esc(p.nota?.split("\n")[0].slice(0, 60) || p.habito || "Sem anotação")}</small>`}</span><span class="sm">${esc(p.hora || "")}</span></a>`).join("")}</div>` : '<p class="lead" style="margin-top:24px">Nenhuma planta esperando. Toda foto feita em Coletar aparece aqui.</p>'}${t.length ? '<button class="lk" id="novaSaida" style="margin-top:14px">Separar as próximas em outra saída</button>' : ""}</div></div><div class="pe">${t.length ? '<a class="go" href="#/entrada/' + encodeURIComponent(lote) + '">Cheguei ao viveiro</a>' : '<a class="go" href="#/coletar">Coletar</a>'}</div>`,
    monta(r) {
      const nv = $("#novaSaida", r);
      if (nv) nv.onclick = async () => {
        await D.salvaCfg({
          saida: cfg().sigla + "-" + hoje() + "-" + Date.now(),
          saidaDia: hoje(),
          loteSelecionado: null,
        });
        atual = null;
        ir("coletar");
      };
      r.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-e],[data-o],[data-lote]");
        if (!b) return;
        const v = b.dataset.v;
        if ("lote" in b.dataset) {
          await D.salvaCfg({ loteSelecionado: v });
          return ir("saida", true);
        }
        for (const p of t) {
          if ("e" in b.dataset) {
            const c = new Set(p.coletores || []);
            tem(v) ? c.delete(v) : c.add(v);
            await D.muda(p.uid, { coletores: [...c] });
          } else await D.muda(p.uid, { origem: or(v) ? "" : v });
        }
        ir("saida", true);
      });
    },
  };
};

/* ---- Tarefas ---- */
T.tarefas = (f = "") => {
  const t = D.tarefas(),
    it = [
      ...(!f || f === "entrada"
        ? t.entrada.map((p) => [p, "Dar entrada", "ama", "entrada"])
        : []),
      ...(!f || f === "nome"
        ? t.nome
            .sort(
              (a, b) =>
                (b.pn?.res?.length ? 1 : 0) - (a.pn?.res?.length ? 1 : 0),
            )
            .map((p) => [
              p,
              p.pn?.res?.length
                ? `${Math.min(3, p.pn.res.length)} ${p.pn.res.length === 1 ? "sugestão" : "sugestões"}`
                : "Dar nome",
              "lil",
              (p.pn?.res?.length ? "foto/" : "nome/") + p.uid,
            ])
        : []),
      ...(!f || f === "conferir"
        ? t.conferir.map((p) => [p, "Conferir nome", "lil", "conferir"])
        : []),
      ...(!f || f === "origem"
        ? t.origem.map((p) => [p, "Contar a origem", "ver", "caderno/" + p.uid])
        : []),
      ...(!f || f === "etiqueta"
        ? t.etiqueta.map((p) => [
            p,
            "Pôr etiqueta",
            "ped",
            "etiquetas/" + p.uid,
          ])
        : []),
    ],
    c = (k, n, l) =>
      `<a class="p ${f === k ? "on" : ""} ${f === k ? "" : l}" style="box-shadow:none" href="#/tarefas${k ? "/" + k : ""}">${n}</a>`;
  return {
    html: `<div class="tela"><h1 class="t">Tarefas</h1><p class="lead" style="margin:10px 0 16px">Qualquer pessoa da equipe pode pegar uma.</p><div class="rola">${c("", "Tudo", "ped")}${c("entrada", "Entrada " + t.entrada.length, "ama")}${c("nome", "Nome " + t.nome.length, "lil")}${c("conferir", "Conferir " + t.conferir.length, "lil")}${c("origem", "Origem " + t.origem.length, "ver")}${c("etiqueta", "Etiqueta " + t.etiqueta.length, "ped")}</div><div style="margin-top:8px">${
      it
        .slice(0, 150)
        .map(
          ([p, a, l, h]) =>
            `<a class="li" href="#/${h}">${foto(p.fotos?.[0])}<span><span class="t">${esc(D.codigo(p))}</span><span class="p mini ${l}" style="margin-top:5px">${a}</span></span>${sq(D.partes(p))}</a>`,
        )
        .join("") ||
      '<p class="lead" style="padding:20px 0">Nada por aqui. Tudo em dia.</p>'
    }</div>${it.length > 150 ? `<p class="sm" style="margin-top:12px">Mostrando 150 de ${it.length}.</p>` : ""}${it.length ? `<p class="sm lin" style="margin-top:14px;align-items:center">${sq([1, 1, 1, 1])} foto, número, nome e origem</p>` : ""}</div>${nav("tarefas")}`,
  };
};

/* ---- Dar entrada ---- */
T.entrada = (lote) => {
  const all = D.tarefas().entrada,
    k = lote || all[0]?.saida || all[0]?.uid,
    t = all.filter((p) => (p.saida || p.uid) === k),
    s = {
      ids: new Set(t.map((p) => p.uid)),
      l: cfg().ultLugar || "Quarentena",
      c: "Conservação",
    };
  return {
    html: `<div class="tela">${cab("Dar entrada")}<div id="en"></div></div><div class="pe"><button class="go" id="eg"></button></div>`,
    monta(r) {
      const lg = [
        ...new Set([
          ...D.LUGARES,
          ...D.vivas()
            .map((p) => p.lugar)
            .filter(Boolean),
        ]),
      ];
      const pinta = () => {
        const n = s.ids.size;
        $("#en", r).innerHTML = t.length
          ? `<h1 class="t" style="font-size:36px"><span style="color:#141414">Para onde ${n === 1 ? "vai" : "vão"}</span><br>${n === 1 ? "esta" : "estas " + n}?</h1><div class="g2" style="gap:6px;margin-top:18px">${t.map((p) => `<button data-p="${p.uid}" aria-pressed="${s.ids.has(p.uid)}" style="display:flex;align-items:center;gap:10px;height:56px;padding-right:10px;background:#fff;opacity:${s.ids.has(p.uid) ? 1 : 0.5}">${foto(p.fotos[0])}<span class="t" style="font-size:16px;flex:1">${esc(p.coleta)}</span>${s.ids.has(p.uid) ? `<span style="color:var(--carmim)">${ico("check", 20, 3)}</span>` : ""}</button>`).join("")}</div><p class="lbl">Lugar</p><div class="w">${lg.map((x) => chip(esc(x), "", x, s.l === x, "data-l")).join("")}<button class="p" data-outro>${ico("plus", 16)}Outro</button></div><p class="lbl">Coleção</p><div class="w">${D.COLECOES.map((x) => chip(x, "", x, s.c === x, "data-col")).join("")}</div>`
          : '<h1 class="t">Nada para dar entrada</h1><p class="lead" style="margin-top:14px">As plantas fotografadas em Coletar aparecem aqui quando chegam.</p>';
        hidrata(r);
        const g = $("#eg", r);
        g.disabled = !n;
        g.innerHTML = n
          ? `${ico("print")}Numerar ${n === 1 ? "esta planta" : `as ${n}`}`
          : "Escolha as plantas";
      };
      pinta();
      r.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.p) {
          s.ids.has(b.dataset.p)
            ? s.ids.delete(b.dataset.p)
            : s.ids.add(b.dataset.p);
          pinta();
        }
        if ("l" in b.dataset) {
          s.l = b.dataset.v;
          pinta();
        }
        if ("col" in b.dataset) {
          s.c = b.dataset.v;
          pinta();
        }
        if ("outro" in b.dataset) {
          const x = prompt("Nome do lugar");
          if (x?.trim()) {
            s.l = x.trim();
            if (!lg.includes(s.l)) lg.push(s.l);
            pinta();
          }
        }
      });
      $("#eg", r).onclick = async (e) => {
        e.currentTarget.disabled = true;
        try {
          const f = await D.numerar(
            t.map((p) => p.uid).filter((i) => s.ids.has(i)),
            { lugar: s.l, colecao: s.c },
          );
          await D.salvaCfg({ ultLugar: s.l });
          ir("etiquetas/" + f.map((p) => p.uid).join(","), true);
        } catch (x) {
          aviso(x.message, 6000);
          pinta();
        }
      };
    },
  };
};

/* ---- Etiquetas: uma por vez, com leitura de confirmação ---- */
T.etiquetas = (ids = "") => {
  const l = ids
    .split(",")
    .map((i) => D.P.get(i))
    .filter((p) => p?.num);
  if (!l.length) return falta();
  let i = 0,
    para,
    impr = false;
  return {
    html: '<div id="et"></div>',
    monta(r) {
      const fim = () => {
        para?.();
        A.desligarCamera();
      };
      const pinta = () => {
        fim();
        if (i >= l.length) {
          r.innerHTML = `<div class="tela">${cab("Etiquetas")}<h1 class="t">${l.some((p) => !D.P.get(p.uid).etq) ? "Há etiquetas pendentes" : l.length === 1 ? "Pronto" : `${l.length} plantas prontas`}</h1><p class="lead" style="margin:14px 0 18px">Já fazem parte do acervo. Se faltar o nome, dá para completar depois.</p>${l.map((p) => linha(D.P.get(p.uid))).join("")}</div><div class="pe"><a class="go" href="#/tarefas">Ver tarefas</a></div>`;
          hidrata(r);
          return;
        }
        const p = (l[i] = D.P.get(l[i].uid));
        r.innerHTML = `<div class="tela nua"><div class="corpo" style="padding-top:calc(20px + var(--topo))">${cab(l.length > 1 ? `${i + 1} de ${l.length}` : "Etiqueta", l.length > 1 && l.length < 13 ? sq(l.map((_, k) => k <= i)) : "")}</div><div style="background:var(--carmim);color:#fff;padding:26px 24px;border-bottom-right-radius:88px"><p style="margin:0 0 8px;font-weight:600">${esc(p.coleta || p.antigo || "Esta planta")} agora é</p><h1 class="t" style="font-size:clamp(70px,25vw,100px);line-height:.84;color:#fff">${N.sigla(p.fam)}<br>${p.num}${p.sub ? " " + p.sub : ""}</h1><div style="margin-top:22px">${etiqueta(p)}</div></div><div class="corpo" style="display:flex;gap:14px;margin-top:24px;align-items:center">${p.fotos[0] ? `<span class="th" style="width:88px;height:88px"><img data-f="${p.fotos[0]}" alt="A planta desta etiqueta"></span>` : ""}<div><h2 class="t" style="margin:0 0 6px">Amarre nesta planta</h2><p class="sm">${p.coleta ? `Procure a fita com <b>${esc(p.coleta)}</b>. ` : ""}A segunda etiqueta vai enterrada no vaso.</p></div></div><div class="corpo" id="cv" hidden style="margin-top:18px"><div class="vis" style="height:220px"><video playsinline muted></video><div class="mira"></div></div></div></div><div class="pe col"><button class="go" data-cf>${ico(impr ? "qr" : "print")}${impr ? "Ler etiqueta para confirmar" : l.length > 1 ? `Imprimir ${2 * l.length} etiquetas` : "Imprimir o par"}</button><button class="go l" style="min-height:52px;font-size:15px" data-ok>${impr ? "Já amarrei" : "Imprimir depois"}</button></div>`;
        hidrata(r);
      };
      pinta();
      r.addEventListener("click", async (e) => {
        if (e.target.closest("[data-cf]")) {
          if (!impr) {
            await imprimir(l.map((p) => etiqueta(p).repeat(2)).join(""));
            impr = true;
            return pinta();
          }
          $("#cv", r).hidden = false;
          $("#cv", r).scrollIntoView({ block: "center" });
          const v = $("video", r);
          try {
            await A.ligarCamera(v, { alta: false });
            para = await A.lerQR(v, async (t) => {
              const q = D.acharNumero(t);
              if (q?.uid === l[i].uid) {
                para();
                vibra([30, 60, 30]);
                await D.muda(q.uid, { etq: true, visto: hoje() });
                aviso("Confere: " + D.codigo(q));
                i++;
                pinta();
              } else if (q)
                aviso("Esta é a " + D.codigo(q) + ". Procure a certa.");
            });
          } catch {
            aviso("A câmera não abriu.");
          }
        }
        if (e.target.closest("[data-ok]")) {
          if (impr)
            await D.muda(l[i].uid, { etq: true, manual: true, visto: hoje() });
          i = impr ? i + 1 : l.length;
          pinta();
        }
      });
    },
    sai() {
      para?.();
      A.desligarCamera();
    },
  };
};

/* ---- Placas ---- */
export const herbario = (p) =>
  `<div class="her cx"><b>Jardim Botânico Mborayhu</b><br>${esc(p.fam || "Família a determinar")}<br><span class="sci">${esc(D.nomeDe(p))}</span><br>Det. ${esc(p.det || "—")}${p.detData ? ", " + esc(diaLongo(p.detData)) : ""}<br><br>${esc((p.restrita ? [] : [p.mun, p.local, ...(p.ucs || [])]).filter(Boolean).join(". ") || "Procedência a completar")}${p.lat != null && !p.restrita ? `<br>${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}${p.alt != null ? ", " + p.alt + " m" : ""}` : ""}<br>${esc([p.habitat, p.habito].filter(Boolean).join(". "))}<br>${p.restrita ? "Localidade restrita" : esc(p.nota || "")}<br><br>Col. ${esc((p.coletores || []).join(", "))} ${esc((p.coleta || "").split(" ")[1] || "")}, ${esc(diaLongo(p.data))}<br>Cultivada como ${esc(D.codigo(p))}</div>`;
T.placa = (id) => {
  const p = D.P.get(id);
  if (!p) return falta();
  let q = "jardim";
  const pop = () => p.pop || N.exato(p.nome)?.pop || "";
  const plc = () =>
      `<div class="plc" style="background:#141414;color:#fff;padding:18px;display:flex;justify-content:space-between;gap:12px;border-bottom-right-radius:44px"><div style="display:flex;flex-direction:column;justify-content:space-between;gap:16px;min-width:0"><div><span class="sci" style="font-size:25px">${esc(D.nomeDe(p))}</span><p style="margin:6px 0 0;font-size:13px">${esc(pop())}</p></div><div><span class="t" style="font-size:19px">${esc(D.codigo(p))}</span><p style="margin:3px 0 0;font-size:12px">${esc(p.fam || "")}</p></div></div><span style="background:#fff;align-self:flex-start;padding:4px;color:#000">${qr(D.link(p), 92)}</span></div>`,
    her = () => herbario(p);
  return {
    html: `<div class="tela">${cab("Imprimir")}<h1 class="t">Que placa?</h1><div id="pv" style="background:var(--pedra2);margin:18px -20px;padding:24px"></div><div id="po" style="display:grid;gap:8px"></div></div><div class="pe"><button class="go" id="pi">${ico("print")}Imprimir</button></div>`,
    monta(r) {
      const o = {
        jardim: ["Placa de jardim", "Para o visitante ler e escanear", plc],
        vaso: [
          "Etiqueta de vaso, em par",
          "Uma à vista, outra enterrada",
          () => etiqueta(p),
        ],
        herb: ["Etiqueta de herbário", "Com coletor, data e localidade", her],
      };
      const pinta = () => {
        $("#pv", r).innerHTML = o[q][2]();
        $("#po", r).innerHTML = Object.entries(o)
          .map(
            ([k, v]) =>
              `<button class="p ${k === q ? "on" : ""}" data-k="${k}" style="min-height:64px;justify-content:space-between;padding:0 22px"><span>${v[0]}<small style="display:block;font-weight:400;font-size:13px">${v[1]}</small></span>${k === q ? ico("check") : ""}</button>`,
          )
          .join("");
      };
      if (!p.num) {
        q = "herb";
        delete o.jardim;
        delete o.vaso;
      }
      pinta();
      r.addEventListener("click", (e) => {
        const b = e.target.closest("[data-k]");
        if (b) {
          q = b.dataset.k;
          pinta();
        }
      });
      $("#pi", r).onclick = () =>
        imprimir(q === "vaso" ? etiqueta(p).repeat(2) : o[q][2]());
    },
  };
};

/* ---- Dar nome ---- */
let preNome = null;
export const levaNome = (n) => (preNome = n);
T.nome = (id) => {
  const p = D.P.get(id);
  if (!p) return falta();
  let solta;
  const s = { sel: null, q: p.qual ?? null, lista: [] };
  return {
    html: `<div class="tela">${cab(D.codigo(p))}<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h1 class="t">Que planta<br>é esta?</h1><button data-a="verfoto" data-v="${esc(p.fotos[0] || "")}" aria-label="Ampliar foto">${foto(p.fotos[0]).replace('class="th"', 'class="th" style="width:96px;height:96px"')}</button></div>
<a class="tar lil" href="#/foto/${id}" style="margin-top:18px">${ico("spark", 24)}<span><b>${p.pn?.res?.length && !p.pn.exemplo ? "Ver sugestões do Pl@ntNet" : "Perguntar ao Pl@ntNet"}</b><small>${
      p.pn?.res?.length && !p.pn.exemplo
        ? esc(
            p.pn.res
              .slice(0, 2)
              .map((x) => x.nome)
              .join(", "),
          )
        : "Compara a sua foto com milhões de outras"
    }</small></span>${ico("arrow", 20)}</a>
<div class="campo f" style="margin-top:12px">${ico("search", 20)}<input id="nb" aria-label="Buscar espécie" placeholder="Digite um pedaço do nome" autocomplete="off" autocapitalize="none" spellcheck="false"><button id="nv" aria-label="Falar o nome">${ico("mic", 22)}</button></div><div id="nz" hidden style="margin-top:10px">${painel("Diga só o nome")}</div><div id="nl"></div>
<p class="lbl">Quanta certeza?</p><div class="w" id="nc"></div><p class="sm" style="margin-top:16px">Nomes da Flora e Funga do Brasil, sem precisar de internet.</p></div><div class="pe"><button class="go l" id="nn" style="flex:0 0 112px;font-size:15px">Não sei</button><button class="go" id="ns" disabled>Salvar nome</button></div>`,
    monta(r) {
      const tem = D.conta();
      const pl = () => {
          $("#nl", r).innerHTML = s.lista
            .map((x, i) => {
              const c = tem(x.nome);
              return `<button class="sug ${s.sel === x ? "on" : ""}" data-i="${i}"><span><span class="sci">${esc(x.nome)}</span><small>${esc([x.fam, x.pop, x.era ? "antes " + x.era : "", c ? `temos ${c}` : ""].filter(Boolean).join(" · "))}</small></span>${s.sel === x ? ico("check") : ""}</button>`;
            })
            .join("");
          $("#ns", r).disabled = !s.sel;
        },
        pc = () =>
          ($("#nc", r).innerHTML = [
            ["", "Certeza"],
            ["cf.", "Parece (cf.)"],
            ["aff.", "Próxima de (aff.)"],
          ]
            .map(([v, t]) => chip(t, "", v, s.q === v, "data-q"))
            .join(""));
      pc();
      const nb = $("#nb", r);
      let tt;
      const livre = (q) => ({
        nome: q.trim().replace(/^./, (c) => c.toUpperCase()),
        fam: "",
        livre: true,
        pop: "fora da lista, cultivada ou exótica",
      });
      const busca = async () => {
        await N.prontos();
        s.sel = null;
        const q = nb.value;
        s.lista = N.buscar(q, { tem });
        if (/^\S{4,} \S{3,}/.test(q) && !s.lista.length) s.lista = [livre(q)];
        pl();
      };
      nb.oninput = () => {
        clearTimeout(tt);
        tt = setTimeout(busca, 120);
      };
      if (preNome) {
        const n = preNome;
        preNome = null;
        N.prontos().then(() => {
          const x = N.aceito(n) || livre(n);
          s.lista = [x];
          s.sel = x;
          nb.value = x.nome;
          pl();
        });
      }
      $("#nv", r).onclick = () => {
        $("#nz", r).hidden = false;
        solta?.();
        solta = ligaVoz(r, {
          auto: true,
          async fim(t) {
            if (!t) return;
            await N.prontos();
            s.lista = N.deOuvido(t)
              .map((n) => N.aceito(n))
              .filter(Boolean);
            s.sel = null;
            pl();
            if (!s.lista.length)
              aviso("Não reconheci. Digite as primeiras letras.");
          },
        });
      };
      r.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (b?.dataset.i) {
          s.sel = s.lista[+b.dataset.i];
          nb.blur();
          pl();
        }
        if (b && "q" in b.dataset) {
          s.q = b.dataset.v;
          pc();
          pl();
        }
      });
      $("#nn", r).onclick = () => {
        aviso("Tudo bem. Ela continua na lista para outra pessoa.");
        volta();
      };
      $("#ns", r).onclick = async () => {
        if (s.q === null) return aviso("Falta dizer quanta certeza você tem.");
        let { nome, fam } = s.sel;
        if (s.sel.livre) {
          const g = N.exato(nome.split(" ")[0]);
          fam = g?.fam || "";
          if (!fam) {
            const f = prompt("De que família ela é? (termina em aceae)") || "";
            fam = N.familias().find((x) => norm(x) === norm(f)) || "";
          }
        }
        await D.dizerNome(id, nome, fam, s.q);
        const q = D.P.get(id);
        vibra(30);
        aviso(q.num ? `Agora é ${D.codigo(q)}.` : "Nome guardado.");
        ir("planta/" + id, true);
      };
    },
    sai() {
      solta?.();
    },
  };
};

/* ---- Pl@ntNet: comparar lado a lado ---- */
const ORG = [
    ["auto", "spark", "Qualquer"],
    ["flower", "flower", "Flor"],
    ["leaf", "leaf", "Folha"],
    ["fruit", "fruit", "Fruto"],
    ["bark", "bark", "Caule"],
  ],
  ORGN = {
    flower: "flor",
    leaf: "folha",
    fruit: "fruto",
    bark: "caule",
    habit: "planta toda",
    other: "detalhe",
    auto: "",
  };
const pct = (x) => Math.round(x * 100) + "%";
const ufDe = (p) => p.mun?.slice(-2) || "";

T.foto = (id) => {
  const p0 = D.P.get(id);
  if (!p0) return falta();
  const s = {
    demo: null,
    sel: new Set((p0.pn?.fotos || p0.fotos).slice(0, 5)),
    i: 0,
    q: 0,
    modo: p0.pn?.res && !p0.pn.exemplo ? "ver" : "pedir",
    m: 0,
  };
  let vivo = true;
  return {
    html: `<div class="tela">${cab(D.codigo(p0), `<span class="sm">Pl@ntNet</span>`)}<div id="pn"></div></div><div class="pe" id="pp"></div><input type="file" accept="image/*" capture="environment" id="pf" hidden>`,
    monta(r) {
      const box = $("#pn", r),
        pe = $("#pp", r),
        tem = D.conta();
      const mos = () =>
        Array.from(
          { length: 36 },
          (_, i) =>
            `<u style="animation-delay:${((i * 7) % 36) / 20}s;background:${["#C12725", "#7C1816", "#E2383B", "#A21D1E", "#B63629", "#D7CDC4"][(i * 5 + ((i / 6) | 0)) % 6]}"></u>`,
        ).join("");
      async function pinta() {
        const p = { ...D.P.get(id), ...(s.demo ? { pn: s.demo } : {}) },
          f = p.fotos;
        if (!f.length) {
          box.innerHTML =
            '<h1 class="t">Falta uma foto</h1><p class="lead" style="margin-top:14px">Fotografe a flor ou a folha, bem de perto.</p>';
          pe.innerHTML = `<button class="go" data-mais>${ico("cam")}Fotografar</button>`;
          return;
        }
        if (s.modo === "pedir") {
          const at = f[Math.min(s.i, f.length - 1)],
            o = (await ler("fotos", at))?.orgao || "auto";
          box.innerHTML = `<h1 class="t">Que planta é?</h1><div class="pnf" style="margin-top:16px"><img data-f="${at}" data-g="1" alt="Foto enviada"></div><div class="rola" style="gap:4px;margin-top:4px">${f.map((x, i) => `<button class="th" style="width:58px;height:58px;${i === s.i ? "outline:3px solid var(--preto);outline-offset:-3px" : ""}" data-i="${i}" aria-label="Foto ${i + 1}"><img data-f="${x}" alt="" style="opacity:${s.sel.has(x) ? 1 : 0.35}"></button>`).join("")}<button class="th" style="width:58px;height:58px;color:#141414" data-mais aria-label="Tirar outra foto">${ico("plus")}</button></div><p class="lbl">O que aparece nesta foto?</p><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px">${ORG.map(([k, i, t]) => `<button class="te ${o === k ? "on" : "ped"}" style="min-height:76px;padding:10px 6px;align-items:center;justify-content:center;gap:7px;font-size:12px" data-o="${k}" aria-pressed="${o === k}">${ico(i, 24)}${t}</button>`).join("")}</div><p class="sm" style="margin-top:14px">${f.length > 1 ? `<button class="lk" style="font-size:13px" data-usa>${s.sel.has(at) ? "Não usar esta foto" : "Usar esta foto"}</button><br>` : ""}Flor é o que mais ajuda. Várias fotos da mesma planta acertam mais.</p>${p.pn?.erro ? `<p class="sm" style="margin-top:8px">Última tentativa: ${esc(p.pn.erro)}</p>` : ""}`;
          pe.innerHTML = D.podePerguntar()
            ? `<button class="go" data-ask ${s.sel.size ? "" : "disabled"}>${ico("spark")}Perguntar${s.sel.size > 1 ? ` com ${s.sel.size} fotos` : ""}</button>`
            : `<div style="flex:1"><p class="sm" style="margin-bottom:10px">${cfg().servidor ? "Sem internet agora. Guarde a pergunta: ela vai sozinha quando houver sinal." : "O Pl@ntNet responde quando o app for ligado ao servidor do Jardim. Por enquanto, veja como será."}</p><button class="go" ${cfg().servidor ? "data-fila" : "data-ex"}>${cfg().servidor ? "Guardar pergunta" : "Ver um exemplo"}</button></div>`;
        }
        if (s.modo === "indo") {
          box.innerHTML = `<h1 class="t">Comparando…</h1><div class="pnf" style="margin-top:16px"><img data-f="${[...s.sel][0]}" data-g="1" alt=""><div class="pnm" aria-hidden="true">${mos()}</div></div><p class="lead" style="margin-top:16px">Procurando plantas parecidas no Pl@ntNet.</p>`;
          pe.innerHTML = "";
        }
        if (s.modo === "ver") {
          const { res, gen, gp, exemplo } = p.pn;
          if (!res.length) {
            box.innerHTML = `<h1 class="t">Não reconheceu</h1><p class="lead" style="margin-top:14px">Tente uma foto mais de perto, de preferência da flor.</p>`;
            pe.innerHTML = `<button class="go l" data-re>Outra foto</button><a class="go" href="#/nome/${id}">Buscar o nome</a>`;
            return;
          }
          s.q = Math.min(s.q, res.length - 1);
          const x = res[s.q],
            uf = ufDe(p),
            c = tem(x.nome),
            duv = x.p < 0.35,
            gx = gp >= 0.5 && res[0].p < 0.6 && gen,
            im = x.imgs[Math.min(s.m, x.imgs.length - 1)];
          box.innerHTML = `${exemplo ? '<p class="p mini ama" style="margin-bottom:12px">Exemplo inventado, não é uma resposta de verdade</p>' : ""}<h1 class="t" style="font-size:32px">${duv ? "Não tenho certeza" : x.p > 0.75 ? "Parece ser" : "Pode ser"}</h1><p class="sci" style="font-size:29px;margin:6px 0 0;color:var(--carmim)">${esc(x.nome)}</p><p class="sm" style="margin:4px 0 14px">${esc([x.fam, x.pop, x.era ? "no Pl@ntNet: " + x.era : ""].filter(Boolean).join(" · "))}</p>
<div class="cmp"><figure><div class="desl">${f.map((y) => `<img data-f="${y}" data-g="1" alt="A sua planta">`).join("")}</div><figcaption class="p mini">A sua</figcaption></figure><figure>${x.imgs.length ? `<div class="desl" data-ref>${x.imgs.map((y) => `<img src="${esc(y.u)}" alt="${esc(x.nome)}, ${esc(ORGN[y.o] || "")}" loading="lazy" referrerpolicy="no-referrer">`).join("")}</div>` : `<span style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--cinza)">${ico("img", 28)}</span>`}<figcaption class="p mini">${esc(im?.o && ORGN[im.o] ? ORGN[im.o].replace(/^./, (z) => z.toUpperCase()) : "Referência")}</figcaption></figure></div>${x.imgs.length ? `<p class="sm" style="margin-top:6px;font-size:11px">Arraste para ver mais. <span id="credito">${esc(im?.c || "Pl@ntNet")}</span></p>` : ""}
<div class="cand" role="group" aria-label="Candidatas" style="margin-top:12px">${res.map((y, i) => `<button data-c="${i}" class="${i === s.q ? "on" : ""}" aria-pressed="${i === s.q}"><span class="t">${pct(y.p)}</span><span class="sci" style="font-size:16px">${esc(y.nome)}</span></button>`).join("")}</div><div class="bar" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<u class="${i < Math.round(x.p * 20) ? "s" : ""}"></u>`).join("")}</div>
<div class="w" style="margin-top:16px">${c ? `<a class="p mini lil" href="#/temos/${encodeURIComponent(x.nome)}">Já temos ${c}</a>` : '<span class="p mini ama">Ainda não temos</span>'}${x.ufs?.length ? (uf && x.ufs.includes(uf) ? `<span class="p mini ver">Ocorre em ${uf}</span>` : uf ? `<span class="p mini ped" style="white-space:normal">${ico("warn", 16)}Não consta em ${uf}</span>` : `<span class="p mini ver">Ocorre no Brasil</span>`) : `<span class="p mini ped">Sem dados de ocorrência</span>`}</div>
${gx ? `<button class="sug" data-gen="${esc(gen)}" style="margin-top:16px"><span><span class="sci">${esc(gen)} sp.</span><small>Se a dúvida for só a espécie, fique no gênero</small></span>${ico("arrow", 20)}</button>` : ""}${res[0].p < 0.5 ? `<button class="tar lil" data-re>${ico("flower", 24)}<span><b>Juntar outra foto</b><small>Uma flor costuma tirar a dúvida</small></span></button>` : ""}<p class="sm" style="margin-top:18px">Identificação por <a class="lk" style="min-height:0" href="https://identify.plantnet.org" target="_blank" rel="noopener">Pl@ntNet</a>, conferida com a Flora do Brasil. Quem decide é você.</p>`;
          pe.innerHTML = `<a class="go l" style="flex:0 0 122px;font-size:15px" href="#/nome/${id}">Nenhuma</a><button class="go" data-esta>${ico("check")}É esta</button>`;
          const rf = $("[data-ref]", box);
          if (rf)
            rf.onscroll = () => {
              const k = Math.round(rf.scrollLeft / rf.clientWidth);
              if (k !== s.m) {
                s.m = k;
                $("#credito", box).textContent = x.imgs[k]?.c || "Pl@ntNet";
                const o = ORGN[x.imgs[k]?.o];
                $(".cmp figure:last-child figcaption", box).textContent = o
                  ? o.replace(/^./, (z) => z.toUpperCase())
                  : "Referência";
              }
            };
        }
        hidrata(r);
      }
      pinta();
      async function pede() {
        s.modo = "indo";
        await pinta();
        try {
          await D.perguntar(id, [...s.sel]);
          s.modo = "ver";
          s.q = 0;
          vibra([20, 50, 20]);
        } catch (e) {
          s.modo = "pedir";
          aviso(e.message, 6000);
        }
        if (vivo) pinta();
      }
      r.addEventListener("click", async (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const d = b.dataset,
          p = { ...D.P.get(id), ...(s.demo ? { pn: s.demo } : {}) };
        if ("fila" in d || "ask" in d) {
          if (p.restrita) return aviso("Esta planta está marcada como restrita. As fotos não saem do Jardim.");
          if (!s.sel.size) return aviso("Escolha ao menos uma foto.");
          if ("fila" in d) {
            await D.enfileira(id, [...s.sel]);
            aviso("Guardado. A resposta aparece em Dar nome.");
            return volta();
          }
        }
        if ("mais" in d || "re" in d) {
          if ("re" in d && p.pn?.res) s.modo = "pedir";
          $("#pf", r).click();
          return pinta();
        }
        if (d.i) {
          s.i = +d.i;
          return pinta();
        }
        if (d.o) {
          const k = p.fotos[s.i],
            f = await ler("fotos", k);
          if (f) await por("fotos", k, { ...f, orgao: d.o });
          return pinta();
        }
        if ("usa" in d) {
          const k = p.fotos[s.i];
          s.sel.has(k)
            ? s.sel.delete(k)
            : s.sel.size < 5
              ? s.sel.add(k)
              : aviso("Até 5 fotos por pergunta.");
          return pinta();
        }
        if ("ask" in d) return pede();
        if ("ex" in d) {
          s.modo = "indo";
          await pinta();
          await new Promise((z) => setTimeout(z, 1600));
          s.demo = await (await import("./exemplos.js")).exemploPN(id);
          s.modo = "ver";
          if (vivo) pinta();
          return;
        }
        if (d.c) {
          s.q = +d.c;
          s.m = 0;
          return pinta();
        }
        if ("esta" in d) {
          const x = p.pn.res[s.q];
          if (p.pn.exemplo)
            return aviso("Isto é só um exemplo; nada foi gravado.");
          levaNome(x.nome);
          return ir("nome/" + id);
        }
        if (d.gen) {
          if (p.pn.exemplo)
            return aviso("Isto é só um exemplo; nada foi gravado.");
          levaNome(d.gen);
          return ir("nome/" + id);
        }
      });
      $("#pf", r).onchange = async (e) => {
        const a = e.target.files[0];
        e.target.value = "";
        if (!a) return;
        try {
          const f = await D.guardaFoto(...(await A.preparaArquivo(a))),
            p = await D.muda(id, { fotos: [...D.P.get(id).fotos, f] });
          if (s.sel.size >= 5) s.sel.delete([...s.sel][0]);
          s.sel.add(f);
          s.i = p.fotos.length - 1;
          s.modo = "pedir";
          pinta();
        } catch (x) {
          aviso(x.message);
        }
      };
    },
    sai() {
      vivo = false;
    },
  };
};

/* ---- Ficha ---- */
T.planta = (id) => {
  const p = D.P.get(id);
  if (!p) return falta();
  const c = (a, b) =>
      b ? `<div><span class="sm">${a}</span><b>${esc(b)}</b></div>` : "",
    mae = p.mae && D.P.get(p.mae),
    fil = [...D.P.values()].filter((x) => x.mae === id),
    px = !p.nome
      ? ["nome/" + id, "search", "Dar nome"]
      : !p.num
        ? p.antigo
          ? ["mutirao", "tag", "Dar número"]
          : ["entrada", "tag", "Dar entrada"]
        : ["evento/" + id, "plus", "Contar o que aconteceu"];
  return {
    html: `<div class="tela nua"><div class="cabe" style="background:${p.viva === false ? "var(--preto)" : "var(--carmim)"}"><div style="display:flex;justify-content:space-between"><button class="ic" data-a="volta" aria-label="Voltar">${ico("back")}</button><span style="display:flex;gap:8px"><a class="p" href="#/placa/${id}">${ico("print", 18)}Placa</a></span></div><h1 class="t" style="font-size:clamp(38px,14vw,62px);line-height:.9;margin-top:22px;color:#fff;overflow-wrap:anywhere">${esc(D.codigo(p))}</h1><a href="#/nome/${id}" style="display:block;margin-top:12px"><span class="sci" style="font-size:26px">${esc(D.nomeDe(p))}</span></a><p style="margin:6px 0 0;font-size:14px">${esc([p.fam, N.exato(p.nome)?.pop].filter(Boolean).join(", ") || "Toque no nome para dizer qual é")}</p>${p.viva === false ? '<p style="margin:10px 0 0;font-weight:600">Morreu. A história continua guardada.</p>' : ""}</div>
<div class="corpo"><div class="dl" style="margin-top:12px">${c("Está em", p.lugar)}${c("Coleção", p.colecao)}${c("Veio de", p.mun || (p.semOrigem && "Ninguém sabe") || (p.doador && "Doação de " + p.doador))}${c("Localidade", p.local)}${c("Coleta", p.coleta)}${c("Origem", p.origem)}${c("Data", p.data && diaLongo(p.data))}${c("Como cresce", p.habito)}${c("Ambiente", p.habitat)}${c("Altitude", p.alt != null ? p.alt + " m" : "")}${c("Código antigo", p.num ? p.antigo : "")}${c("Quem coletou", (p.coletores || []).map((x) => x.split(" ")[0]).join(", "))}${c("Identificou", p.det)}</div>${p.ucs?.length ? `<p class="sm lin" style="margin-top:12px">${ico("pin", 16)}<span>Provável unidade de conservação, confira o limite: ${esc(p.ucs.join("; "))}</span></p>` : ""}${p.nota ? `<p class="lead" style="margin-top:14px;white-space:pre-line">${esc(p.nota)}</p>` : ""}
<div style="display:flex;align-items:center;gap:10px;margin-top:16px"><div class="rola" style="gap:4px;margin:0;padding:0;flex:1">${p.fotos.map((f) => `<button data-a="verfoto" data-v="${f}" aria-label="Ampliar foto">${foto(f)}</button>`).join("")}<button class="th" style="color:#141414" id="mf" aria-label="Adicionar foto">${ico("plus")}</button></div>${sq(D.partes(p))}</div>
${!D.origemOK(p) && !p.semOrigem ? `<a class="tar ver" href="#/caderno/${id}" style="margin-top:14px">${ico("book", 24)}<span><b>Contar a origem</b></span>${ico("arrow", 20)}</a>` : ""}${mae ? `<p class="sm" style="margin-top:14px">Muda de <a class="lk" href="#/planta/${mae.uid}">${esc(D.codigo(mae))}</a></p>` : ""}${fil.length ? `<p class="sm" style="margin-top:14px">Mudas: ${fil.map((x) => `<a class="lk" href="#/planta/${x.uid}">${esc(D.codigo(x))}</a>`).join(", ")}</p>` : ""}
${p.sons?.length ? `<div class="w" style="margin-top:14px">${p.sons.map((s, i) => `<button class="p" data-a="toca" data-v="${s}">${ico("mic", 18)}Ouvir áudio${p.sons.length > 1 ? " " + (i + 1) : ""}</button>`).join("")}</div>` : ""}${p.paginas?.length ? `<p class="lbl">Páginas do caderno</p><div class="rola" style="gap:4px">${p.paginas.map((f) => `<button data-a="verfoto" data-v="${f}" aria-label="Ampliar página">${foto(f)}</button>`).join("")}</div>` : ""}${D.origemOK(p) || p.semOrigem ? `<a class="lk" href="#/caderno/${id}" style="margin-top:10px">Corrigir a origem</a>` : ""}<h2 class="t" style="margin-bottom:6px">História</h2>${
      D.historia(id)
        .map((h) => {
          const [t, i, l] = D.TIPOS[h.tipo] || [h.tipo, "file", "ped"];
          return `<div class="hi"><span class="${l}">${ico(i)}</span><p><b>${esc(t)}</b><br><span class="sm" style="font-size:14px">${esc([h.nota, h.por?.split(" ")[0]].filter(Boolean).join(", "))}</span></p><span class="sm">${esc(dia(h.data))}</span></div>`;
        })
        .join("") || '<p class="sm">Ainda sem história.</p>'
    }</div></div><input type="file" accept="image/*" id="fi" hidden><div class="pe"><a class="go" href="#/${px[0]}">${ico(px[1])}${px[2]}</a>${px[0].startsWith("evento") ? "" : `<a class="go k" style="flex:0 0 60px;padding:0" href="#/evento/${id}" aria-label="Contar o que aconteceu">${ico("plus")}</a>`}</div>`,
    monta(r) {
      $("#mf", r).onclick = () => $("#fi", r).click();
      $("#fi", r).onchange = async (e) => {
        const a = e.target.files[0];
        if (!a) return;
        try {
          const f = await D.guardaFoto(...(await A.preparaArquivo(a)));
          await D.muda(id, { fotos: [...D.P.get(id).fotos, f] });
          ir("planta/" + id, true);
        } catch (x) {
          aviso(x.message);
        }
      };
    },
  };
};

/* ---- Acervo ---- */
let bq = { q: "", f: "" };
T.acervo = () => ({
  html: `<div class="tela"><h1 class="t" style="font-size:40px">Acervo</h1><div style="display:flex;gap:8px;margin-top:16px"><label class="campo" style="flex:1">${ico("search", 20)}<input id="aq" type="search" placeholder="Nome, número ou lugar" value="${esc(bq.q)}" autocomplete="off"></label><a class="ic" href="#/ler" aria-label="Ler etiqueta" style="width:56px;height:56px;background:#141414;color:#fff">${ico("qr", 24)}</a></div><div class="rola" id="af" style="margin-top:12px"></div><p class="sm" id="an" style="margin:10px 0 0"></p><div id="al"></div></div>${nav("acervo")}`,
  monta(r) {
    const t = [...D.P.values()].filter((p) => !p.apagada && p.etapa !== "mata"),
      sg = Object.entries(
        t.reduce((a, p) => {
          const s = N.sigla(p.fam);
          a[s] = (a[s] || 0) + 1;
          return a;
        }, {}),
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map((x) => x[0]),
      lg = [...new Set(t.map((p) => p.lugar).filter(Boolean))].slice(0, 10),
      flor = new Set(
        D.E.filter(
          (e) =>
            e.tipo === "flor" && Date.now() - new Date(e.data) < 30 * 864e5,
        ).map((e) => e.planta),
      );
    let mx = 60;
    const tx = (p) =>
      p._b ||
      (Object.defineProperty(p, "_b", {
        value: norm(
          [
            D.codigo(p),
            p.nome,
            p.nomeOriginal,
            p.fam,
            p.lugar,
            p.mun,
            p.coleta,
            p.antigo,
            p.nota,
            N.exato(p.nome)?.pop,
          ].join(" "),
        ),
        configurable: true,
      }),
      p._b);
    const pinta = () => {
      $("#af", r).innerHTML = [
        "",
        ...sg,
        ...(flor.size ? ["Em flor"] : []),
        ...lg,
      ]
        .map((x) => chip(esc(x || "Tudo"), "", x, bq.f === x, "data-x"))
        .join("");
      const w = norm(bq.q).split(/\s+/).filter(Boolean),
        f = t
          .filter(
            (p) =>
              (!bq.f ||
                N.sigla(p.fam) === bq.f ||
                p.lugar === bq.f ||
                (bq.f === "Em flor" && flor.has(p.uid))) &&
              w.every((x) => tx(p).includes(x)),
          )
          .sort(
            (a, b) =>
              (b.num || 0) - (a.num || 0) ||
              String(a.antigo).localeCompare(b.antigo),
          );
      $("#an", r).textContent =
        `${f.length} ${f.length === 1 ? "planta" : "plantas"}`;
      $("#al", r).innerHTML =
        f
          .slice(0, mx)
          .map((p) =>
            linha(
              p,
              `<span class="sm" style="max-width:88px;text-align:right">${esc(p.viva === false ? "Morreu" : (p.lugar || "").replace("Estufa ", "").replace("Viveiro de plantas", "Viveiro"))}</span>`,
            ),
          )
          .join("") +
          (f.length > mx
            ? '<button class="go l" style="margin-top:16px" data-mais>Mostrar mais</button>'
            : "") ||
        '<p class="lead" style="padding:20px 0">Nada com esse nome ou número.</p>';
      hidrata(r);
    };
    pinta();
    $("#aq", r).oninput = (e) => {
      bq.q = e.target.value;
      mx = 60;
      pinta();
    };
    r.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b && "x" in b.dataset) {
        bq.f = b.dataset.v;
        mx = 60;
        pinta();
      }
      if (b && "mais" in b.dataset) {
        mx += 100;
        pinta();
      }
    });
  },
});

/* ---- O que aconteceu? ---- */
T.evento = (id, pre = "") => {
  const p = D.P.get(id);
  if (!p) return falta();
  let solta;
  const s = { t: pre, v: "", n: 1, som: null, txt: "", f: null };
  return {
    html: `<div class="tela">${cab(D.codigo(p))}<h1 class="t" style="font-size:36px"><span style="color:#141414">O que</span> aconteceu?</h1><div class="g2" id="eo" style="margin-top:18px"></div><div id="ed"></div><div class="g2" style="gap:8px;margin-top:18px"><button class="p" id="ef" style="min-height:56px">${ico("cam", 20)}Foto</button><button class="p" id="ev" style="min-height:56px">${ico("mic", 20)}Falar</button></div><textarea id="textoEvento" aria-label="Anotação" placeholder="Escreva, se quiser" style="margin-top:8px"></textarea><div id="ez" hidden style="margin-top:10px">${painel("Conte o que viu")}</div><label class="lbl" style="display:block">Quando<span class="campo" style="margin-top:8px"><input type="date" id="dt" value="${hoje()}" max="${hoje()}"></span></label></div><input type="file" accept="image/*" capture="environment" id="ei" hidden><div class="pe"><button class="go" id="eg">Guardar</button></div>`,
    monta(r) {
      const pinta = () => {
        $("#eo", r).innerHTML = [
          "flor",
          "fruto",
          "lugar",
          "divisao",
          "visto",
          "morte",
        ]
          .map((k) => {
            const [t, i, l] = D.TIPOS[k];
            return `<button class="te ${s.t === k ? "on" : l}" data-t="${k}" aria-pressed="${s.t === k}">${ico(i, 32)}${t}</button>`;
          })
          .join("");
        $("#ed", r).innerHTML =
          s.t === "lugar"
            ? `<p class="lbl">Para onde foi?</p><div class="w">${[
                ...new Set([
                  ...D.LUGARES,
                  ...D.vivas()
                    .map((x) => x.lugar)
                    .filter(Boolean),
                ]),
              ]
                .filter((x) => x !== p.lugar)
                .map((x) => chip(esc(x), "", x, s.v === x, "data-l"))
                .join("")}</div>`
            : s.t === "divisao"
              ? `<p class="lbl">Quantas mudas novas?</p><div class="w">${[1, 2, 3, 4, 5, 6].map((n) => chip(n, "", n, s.n === n, "data-n")).join("")}</div><p class="sm" style="margin-top:10px">Cada muda ganha o mesmo número com uma letra e etiqueta própria.</p>`
              : s.t === "morte"
                ? '<p class="sm" style="margin-top:14px">Ela sai das listas, mas a história e o número ficam guardados para sempre.</p>'
                : "";
        $("#ef", r).innerHTML =
          ico(s.f ? "check" : "cam", 20) + (s.f ? "Com foto" : "Foto");
      };
      pinta();
      r.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const d = b.dataset;
        if (d.t) {
          s.t = d.t;
          pinta();
        }
        if ("l" in d) {
          s.v = d.v;
          pinta();
        }
        if ("n" in d) {
          s.n = +d.v;
          pinta();
        }
      });
      $("#ef", r).onclick = () => $("#ei", r).click();
      $("#ei", r).onchange = async (e) => {
        const a = e.target.files[0];
        if (a)
          try {
            s.f = await A.preparaArquivo(a);
            pinta();
          } catch (x) {
            aviso(x.message);
          }
      };
      $("#ev", r).onclick = () => {
        $("#ez", r).hidden = false;
        solta?.();
        solta = ligaVoz(r, {
          auto: true,
          audio: (som) => guardaSom(id, som),
          async fim(t, som) {
            s.txt = t;
            s.som = som;
            if (som) {
              await guardaSom(id, som);
              s.som = null;
            }
            const x = N.entender(t);
            if (!s.t && (x.flor || x.fruto)) {
              s.t = x.flor ? "flor" : "fruto";
              if (r.isConnected) pinta();
            }
          },
        });
      };
      $("#eg", r).onclick = async (e) => {
        if (
          $("[data-voz]", r)?.ariaLabel === "Parar" ||
          /Abrindo|Escrevendo|Preparando/.test(
            $("[data-tempo]", r)?.textContent || "",
          ) ||
          s.som
        )
          return aviso("Toque no quadrado para terminar a gravação.");
        if (!s.t) return aviso("Escolha o que aconteceu.");
        if (s.t === "lugar" && !s.v) return aviso("Para onde ela foi?");
        if (s.t === "divisao" && !p.num)
          return aviso("Dê número a esta planta antes de dividir.");
        const dt = $("#dt", r).value || hoje();
        if (dt > hoje()) return aviso("A data está no futuro.");
        e.currentTarget.disabled = true;
        try {
          const c = { visto: dt };
          if (s.f) c.fotos = [...p.fotos, await D.guardaFoto(...s.f)];
          if (s.t === "lugar") c.lugar = s.v;
          if (s.t === "morte") c.viva = false;
          const nota = [
            s.t === "lugar" ? `De ${p.lugar || "?"} para ${s.v}` : "",
            s.t === "divisao" ? `${s.n} ${s.n === 1 ? "muda" : "mudas"}` : "",
            s.txt,
            $("#textoEvento", r).value,
          ]
            .filter(Boolean)
            .join(". ");
          if (s.t !== "divisao")
            await D.muda(id, c, { tipo: s.t, data: dt, nota });
          if (s.t === "divisao") {
            const f = await D.dividir(id, s.n, c, {
              tipo: s.t,
              data: dt,
              nota,
            });
            return ir(
              "etiquetas/" + [id, ...f.map((x) => x.uid)].join(","),
              true,
            );
          }
          vibra(30);
          aviso("Guardado.");
          volta();
        } catch (x) {
          aviso(x.message);
          e.target.disabled = false;
        }
      };
    },
    sai() {
      solta?.();
    },
  };
};

/* ---- Ler placa: QR, nome escrito ou número ---- */
T.ler = () => {
  let para;
  return {
    html: `<div class="vis" style="height:52dvh"><video playsinline muted></video><div class="mira"></div><button class="ic" data-a="volta" aria-label="Fechar" style="position:absolute;left:16px;top:calc(18px + var(--topo));box-shadow:none">${ico("x")}</button><span class="p vd" style="position:absolute;right:16px;top:calc(18px + var(--topo))">Aponte para a etiqueta</span></div><div class="corpo" style="padding-top:20px;padding-bottom:40px" id="lr"></div>`,
    monta(r) {
      const v = $("video", r),
        x = $("#lr", r);
      let ult = "";
      const pronto = () => {
        x.innerHTML = `<h1 class="t" style="font-size:30px">Ler placa</h1><p class="lead" style="margin:10px 0 16px">O QR abre sozinho. Placa só com nome? Toque para o app ler as letras.</p><button class="go k" id="lo">${ico("eye")}Ler o nome escrito</button><label class="campo" style="margin-top:10px"><span class="sm" style="white-space:nowrap">QR sujo?</span><input id="ln" placeholder="BRO 1047 A" autocomplete="off"></label><div id="lx"></div>`;
        $("#lo", r).onclick = lePlaca;
        $("#ln", r).onchange = (e) => {
          const p = D.acharNumero(e.target.value);
          p
            ? mostra(p)
            : aviso("Não achei, ou há mais de uma. Digite o código inteiro, com a letra.");
        };
      };
      const mostra = (p) => {
        vibra([20, 40, 20]);
        x.innerHTML = `<h1 class="t" style="font-size:40px">${esc(D.codigo(p))}</h1><p style="margin:8px 0 14px">${sci(p)}</p><div class="w">${[
          ["flor", "lil"],
          ["lugar", "ver"],
          ["visto", "ped"],
        ]
          .map(
            ([k, l]) =>
              `<a class="p ${l}" style="box-shadow:none" href="#/evento/${p.uid}/${k}">${ico(D.TIPOS[k][1], 18)}${D.TIPOS[k][0]}</a>`,
          )
          .join(
            "",
          )}</div><a class="go" style="margin-top:18px" href="#/planta/${p.uid}">Abrir a ficha</a><button class="go l" style="min-height:52px;margin-top:8px" id="lm">Ler outra</button>`;
        $("#lm", r).onclick = () => {
          ult = "";
          pronto();
        };
      };
      async function lePlaca(e) {
        const b = e.currentTarget;
        b.disabled = true;
        b.textContent = "Lendo…";
        try {
          const [g] = await A.clicar(v),
            t = await A.lerPlaca(g);
          await N.prontos();
          if (!r.isConnected) return;
          let nomes = [];
          for (const l of t.split("\n")) {
            const y = N.aceito(l.trim());
            if (y) nomes.push(y.nome);
          }
          if (!nomes.length)
            nomes = t
              .split("\n")
              .filter((l) => l.replace(/[^a-z]/gi, "").length > 5)
              .flatMap((l) => N.deOuvido(l, 2));
          nomes = [...new Set(nomes)].slice(0, 3);
          const lx = $("#lx", r);
          if (!lx) return;
          if (!nomes.length) {
            lx.innerHTML =
              '<p class="lead" style="margin-top:16px">Não consegui ler. Chegue mais perto e evite sombra na placa.</p>';
          } else {
            const ac = (n) => D.vivas().filter((p) => p.nome === n);
            lx.innerHTML = `<p class="lbl">Li na placa</p>${nomes
              .map((n) => {
                const a = ac(n);
                return `<p class="sci" style="font-size:24px;margin:10px 0 2px;color:var(--carmim)">${esc(n)}</p>${
                  a.length
                    ? a
                        .slice(0, 8)
                        .map((p) =>
                          linha(
                            p,
                            `<span class="sm">${esc(p.lugar || "")}</span>`,
                          ),
                        )
                        .join("")
                    : '<p class="sm">Nenhuma no acervo com este nome.</p>'
                }<button class="lk" data-nova="${esc(n)}">Não é nenhuma destas: registrar outra</button>`;
              })
              .join("")}`;
            hidrata(lx);
            lx.onclick = async (z) => {
              const q = z.target.closest("[data-nova]");
              if (!q) return;
              const a = N.aceito(q.dataset.nova),
                f = await D.guardaFoto(...(await A.clicar(v))),
                p = await D.muda(
                  crypto.randomUUID(),
                  {
                    nome: a?.nome || q.dataset.nova,
                    fam: a?.fam || "",
                    fotos: [f],
                    etapa: "jardim",
                    det: "Placa antiga",
                    conf: false,
                  },
                  { tipo: "nome", nota: "Lido na placa antiga" },
                );
              await D.numerar([p.uid], { lugar: cfg().ultLugar || "" });
              ir("etiquetas/" + p.uid);
            };
          }
        } catch (z) {
          aviso(z.message);
        }
        if (b.isConnected) {
          b.disabled = false;
          b.innerHTML = ico("eye") + "Ler o nome escrito";
        }
      }
      pronto();
      A.ligarCamera(v)
        .then(async () => {
          para = await A.lerQR(v, (t) => {
            if (t === ult) return;
            ult = t;
            const p = D.acharNumero(t);
            p ? mostra(p) : aviso("Este QR não é de uma planta deste celular.");
          });
        })
        .catch(() => aviso("A câmera não abriu. Digite o número da etiqueta."));
    },
    sai() {
      para?.();
      A.desligarCamera();
    },
  };
};

/* ---- Já temos essa? ---- */
T.temos = (n = "") => {
  let solta;
  return {
    html: `<div class="tela">${cab("Já temos essa?")}<div>${painel("Diga o nome")}</div><label class="campo f" style="margin-top:10px">${ico("search", 20)}<input id="tq" placeholder="Ou digite" autocomplete="off" autocapitalize="none" value="${esc(n)}"></label>${cfg().servidor && cfg().ultimaTroca ? `<p class="sm" style="margin-top:8px">Contando o que este celular recebeu até ${esc(dia(hoje(new Date(cfg().ultimaTroca))).toLowerCase())}.</p>` : ""}<div id="tl"></div></div>`,
    monta(r) {
      const tem = D.conta(),
        q = $("#tq", r),
        res = (m) => {
          const t = D.temos(m),
            mu = t.muns.filter((x) => x[0] !== "origem desconhecida"),
            pt = A.pontoFresco();
          $("#tl", r).innerHTML =
            `<div style="background:${t.n ? "var(--carmim)" : "var(--preto)"};color:#fff;margin:18px -20px 0;padding:24px 20px 28px;border-bottom-right-radius:88px"><p class="t" style="font-size:${t.n ? 84 : 46}px;line-height:.9">${t.n || "Ainda não"}</p><p style="margin:10px 0 0"><span class="sci" style="font-size:23px">${esc(m.includes(" ") ? m : m + " (todas)")}</span></p><p style="margin:6px 0 0;font-weight:600" id="aqui">${t.n ? (t.n === 1 ? "planta no acervo" : "plantas no acervo") : "Seria a primeira do Jardim."}</p></div>${mu.length ? `<h2 class="t">De onde vieram</h2>${mu.map(([a, b]) => `<div class="hi"><p>${esc(a)}</p><b>${b}</b></div>`).join("")}` : ""}${
              t.n
                ? `${t.individuos > t.n || t.incertas ? `<p class="sm" style="margin-top:14px">${[t.individuos > t.n ? `Com as mudas, são ${t.individuos} vasos` : "", t.incertas ? `${t.incertas} com nome ainda por conferir` : ""].filter(Boolean).join(". ")}.</p>` : ""}<h2 class="t">Quais são</h2>${t.x
                    .slice(0, 30)
                    .map((p) =>
                      linha(p, `<span class="sm">${esc(p.lugar || "")}</span>`),
                    )
                    .join("")}`
                : ""
            }`;
          hidrata(r);
          if (t.n && pt)
            A.ondeE(pt.lat, pt.lng)
              .then((o) => {
                const e = $("#aqui", r);
                if (e && o.mun) {
                  const k = t.muns.find((x) => x[0] === o.mun)?.[1];
                  e.textContent = k
                    ? `${k} ${k === 1 ? "veio" : "vieram"} de ${o.mun.replace(/, ..$/, "")}, onde você está.`
                    : `Nenhuma de ${o.mun.replace(/, ..$/, "")}, onde você está.`;
                }
              })
              .catch(() => {});
        },
        ops = (l) => {
          $("#tl", r).innerHTML = l
            .map(
              (x) =>
                `<button class="sug" data-m="${esc(x.nome)}"><span><span class="sci">${esc(x.nome)}</span><small>${esc([x.fam, x.pop].filter(Boolean).join(" · "))}</small></span><b>${D.temos(x.nome).n || "—"}</b></button>`,
            )
            .join("");
        };
      A.ligarGPS();
      let tt;
      q.oninput = () => {
        clearTimeout(tt);
        tt = setTimeout(async () => {
          await N.prontos();
          ops(N.buscar(q.value, { tem }));
        }, 120);
      };
      r.addEventListener("click", (e) => {
        const b = e.target.closest("[data-m]");
        if (b) {
          q.value = b.dataset.m;
          res(b.dataset.m);
        }
      });
      if (n) N.prontos().then(() => res(n));
      solta = ligaVoz(r, {
        async fim(t) {
          if (!t) return;
          await N.prontos();
          const l = N.deOuvido(t).map(N.aceito).filter(Boolean);
          l.length
            ? ops(l)
            : aviso("Não reconheci. Digite as primeiras letras.");
        },
      });
    },
    sai() {
      solta?.();
      A.desligarGPS();
    },
  };
};

/* ---- Ronda ---- */
T.ronda = () => {
  let para,
    l = "";
  let vi = new Set(),
    fora = new Set(),
    base = [];
  const gravar = () =>
    D.salvaCfg({ ronda: { l, vi: [...vi], fora: [...fora], base } });
  return {
    html: '<div id="rd"></div>',
    monta(r) {
      const esc0 = () => {
        const m = {};
        for (const p of D.vivas())
          if (p.num && p.lugar) m[p.lugar] = (m[p.lugar] || 0) + 1;
        r.innerHTML = `<div class="tela">${cab("Ronda")}<h1 class="t">Que lugar você vai olhar?</h1><p class="lead" style="margin:12px 0 18px">Passe pelas plantas lendo as etiquetas. No fim, o app diz quais ninguém achou.</p>${
          Object.entries(m)
            .sort((a, b) => b[1] - a[1])
            .map(
              ([k, n]) =>
                `<button class="tar ped" data-l="${esc(k)}">${ico("pin", 24)}<span><b>${esc(k)}</b></span><em>${n}</em></button>`,
            )
            .join("") ||
          '<p class="lead">Ainda não há plantas numeradas com lugar.</p>'
        }</div>`;
      };
      const alvo = () => base.map((id) => D.P.get(id)).filter(Boolean),
        mapa = () => {
          const a = alvo();
          return a
            .map(
              (p) =>
                `<u style="background:${vi.has(p.uid) ? ["#C12725", "#A21D1E", "#E2383B", "#B63629", "#7C1816"][p.num % 5] : p.num % 2 ? "#D7CDC4" : "#E4DDD5"}"></u>`,
            )
            .join("");
        };
      const anda = async () => {
        const old = cfg().ronda;
        if (old?.l === l && old.vi.length && confirm("Continuar a ronda que você começou aqui?")) {
          base = old.base;
          vi = new Set(old.vi);
          fora = new Set(old.fora);
        } else
          base = D.vivas()
            .filter((p) => p.num && p.lugar === l)
            .map((p) => p.uid);
        await gravar();
        r.innerHTML = `<div class="vis" style="height:44dvh"><video playsinline muted></video><div class="mira"></div><button class="ic" data-a="volta" aria-label="Sair" style="position:absolute;left:16px;top:calc(18px + var(--topo));box-shadow:none">${ico("x")}</button></div><div class="corpo" style="padding-top:18px;padding-bottom:110px"><div style="display:flex;justify-content:space-between;align-items:baseline"><h1 class="t" style="font-size:30px">${esc(l)}</h1><span class="t" id="rn" style="font-size:22px"></span></div><p class="sm" id="ru" style="margin-top:6px;min-height:36px">Aponte para cada etiqueta. Não precisa tocar em nada.</p><div class="mapa" id="rm"></div><label class="campo"><span class="sm" style="white-space:nowrap">QR sujo?</span><input id="ri" autocapitalize="characters" placeholder="BRO 1047 A"></label></div><div class="pe"><button class="go" data-fim>Terminar ronda</button></div>`;
        const pt = () => {
          $("#rn", r).textContent =
            `${alvo().filter((p) => vi.has(p.uid)).length} de ${alvo().length}`;
          $("#rm", r).innerHTML = mapa();
        };
        pt();
        let ult = "";
        const viu = async (t) => {
          const p = D.acharNumero(t);
          if (!p) return aviso("Não achei, ou há mais de uma. Digite o código inteiro, com a letra.");
          if (vi.has(p.uid) && p.lugar === l) return;
          vi.add(p.uid);
          vibra(40);
          let m = `${D.codigo(p)}, ${D.nomeDe(p)}`;
          if (!base.includes(p.uid)) {
            fora.add(p.uid);
            m += ". É de outro lugar; decida no fim.";
          } else await D.muda(p.uid, { visto: hoje() });
          await gravar();
          if ($("#ru", r)) {
            $("#ru", r).textContent = m;
            pt();
          }
        };
        $("#ri", r).onchange = (e) => {
          viu(e.target.value);
          e.target.value = "";
        };
        try {
          const v = $("video", r);
          await A.ligarCamera(v, { alta: false });
          para = await A.lerQR(v, (t) => {
            if (t !== ult) {
              ult = t;
              viu(t);
            }
          });
        } catch {
          aviso("A câmera não abriu. Digite os números.");
        }
      };
      const fim = async () => {
        para?.();
        A.desligarCamera();
        await D.salvaCfg({ ronda: null });
        const f = alvo().filter((p) => !vi.has(p.uid));
        r.innerHTML = `<div class="tela">${cab(l)}<h1 class="t">${f.length ? `${f.length} ${f.length === 1 ? "planta não apareceu" : "plantas não apareceram"}` : "Todas no lugar"}</h1><p class="lead" style="margin:12px 0 14px">${f.length ? "Procure mais uma vez. Se não achar, conte o que aconteceu." : "Ronda completa."}</p>${f.map((p) => linha(p, `<span class="sm">vista ${esc(p.visto ? dia(p.visto).toLowerCase() : "nunca")}</span>`, "evento/" + p.uid)).join("")}</div><div class="pe"><a class="go" href="#/inicio">Concluir</a></div>`;
        const o = [...fora]
          .map((id) => D.P.get(id))
          .filter((p) => p?.viva !== false && p?.num && p.lugar !== l);
        if (o.length) {
          const d = document.createElement("div");
          d.innerHTML = `<h2 class="t">Estavam aqui, mas são de outro lugar</h2>${o.map((p) => `<div class="li">${foto(p.fotos[0])}<span><span class="t">${esc(D.codigo(p))}</span><small>${esc(p.lugar || "Sem lugar")}</small></span><button class="p" data-traz="${p.uid}">Mudar para cá</button></div>`).join("")}`;
          $(".tela", r).append(d);
        }
        hidrata(r);
      };
      esc0();
      r.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (b?.dataset.l) {
          l = b.dataset.l;
          anda();
        }
        if (b?.dataset.traz) {
          const p = D.P.get(b.dataset.traz);
          b.disabled = true;
          D.muda(
            p.uid,
            { lugar: l, visto: hoje() },
            { tipo: "lugar", nota: `De ${p.lugar || "?"} para ${l}. Ronda` },
          ).then(() => (b.textContent = "Mudou"));
        }
        if (b && "fim" in b.dataset) fim();
      });
    },
    sai() {
      para?.();
      A.desligarCamera();
    },
  };
};

/* ---- Mutirão ---- */
T.mutirao = () => {
  const t = D.vivas().filter((p) => p.etapa !== "mata"),
    ok = t.filter((p) => p.num),
    f = t.filter((p) => !p.num && p.antigo);
  let q = "";
  return {
    html: `<div class="tela">${cab("Mutirão")}<h1 class="t">Numerar o que<br>já existe</h1><p class="lead" style="margin-top:12px">Cada quadradinho é uma planta. Fica vermelho quando ela ganha número.</p><div class="mapa">${t
      .slice(0, 450)
      .map(
        (p, i) =>
          `<u style="background:${p.num ? ["#C12725", "#A21D1E", "#E2383B", "#B63629", "#7C1816"][i % 5] : i % 2 ? "#D7CDC4" : "#E4DDD5"}"></u>`,
      )
      .join(
        "",
      )}</div><p class="t" style="font-size:24px">${ok.length} de ${t.length}</p><h2 class="t">O que tem na próxima planta?</h2><a class="tar ama" href="#/ler">${ico("eye", 24)}<span><b>Uma placa com o nome</b><small>O app lê e procura na lista</small></span>${ico("arrow", 20)}</a><button class="tar ped" id="mn">${ico("cam", 24)}<span><b>Nada</b><small>Foto e número, o resto vem depois</small></span>${ico("arrow", 20)}</button>${f.length ? `<h2 class="t">Ou procure pelo código antigo</h2><label class="campo">${ico("search", 20)}<input id="mq" placeholder="Código, nome ou coletor" autocomplete="off"></label><div id="ml"></div>` : ""}</div><input type="file" accept="image/*" capture="environment" id="mi" hidden>`,
    monta(r) {
      $("#mn", r).onclick = () => $("#mi", r).click();
      $("#mi", r).onchange = async (e) => {
        const a = e.target.files[0];
        if (!a) return;
        try {
          const x = await D.guardaFoto(...(await A.preparaArquivo(a))),
            p = await D.muda(crypto.randomUUID(), {
              fotos: [x],
              etapa: "jardim",
            });
          await D.numerar([p.uid], { lugar: cfg().ultLugar || "" });
          ir("etiquetas/" + p.uid);
        } catch (z) {
          aviso(z.message);
        }
      };
      const l = $("#ml", r);
      if (l) {
        const pt = () => {
          l.innerHTML = f
            .filter((p) =>
              norm(
                [
                  p.antigo,
                  p.nome,
                  p.coleta,
                  (p.coletores || []).join(" "),
                ].join(" "),
              ).includes(norm(q)),
            )
            .slice(0, 40)
            .map(
              (p) =>
                `<button class="li" data-u="${p.uid}">${foto(p.fotos[0])}<span><span class="t">${esc(p.antigo)}</span>${sci(p)}</span><span class="p mini ama">Numerar</span></button>`,
            )
            .join("");
          hidrata(l);
        };
        pt();
        $("#mq", r).oninput = (e) => {
          q = e.target.value;
          pt();
        };
        l.onclick = async (e) => {
          const b = e.target.closest("[data-u]");
          if (b)
            try {
              await D.numerar([b.dataset.u]);
              ir("etiquetas/" + b.dataset.u);
            } catch (z) {
              aviso(z.message, 6000);
            }
        };
      }
    },
  };
};

/* ---- Origem / caderno ---- */
T.caderno = (id) => {
  const p = D.P.get(id);
  if (!p) return falta();
  let solta;
  const s = {
    o: p.origem === "Doação" ? "" : p.origem || "",
    mun: p.mun || "",
  };
  return {
    html: `<div class="tela">${cab(D.codigo(p))}<h1 class="t">De onde ela veio?</h1><div class="g2" id="co" style="margin-top:18px"></div><div id="cd"></div><div style="margin-top:18px">${painel("Leia o caderno em voz alta")}</div><button class="p" id="cf" style="min-height:52px;width:100%;margin-top:8px">${ico("cam", 20)}Guardar foto da página</button><label class="lbl" style="display:block">Foi doação? Quem doou<span class="campo" style="margin-top:7px"><input id="doador" value="${esc(p.doador || "")}" placeholder="Deixe vazio se não foi" autocomplete="off"></span></label><details style="margin-top:18px"><summary class="lk" style="cursor:pointer">Ponto exato e restrição</summary><label class="lbl" style="display:block">Localidade<span class="campo" style="margin-top:7px"><input id="localidade" value="${esc(p.local || "")}" placeholder="Estrada, sítio, trilha" autocomplete="off"></span></label><div class="g2" style="gap:8px"><label class="lbl">Latitude<span class="campo" style="margin-top:7px"><input id="latitude" inputmode="text" value="${esc(p.lat ?? "")}" placeholder="-23,93"></span></label><label class="lbl">Longitude<span class="campo" style="margin-top:7px"><input id="longitude" inputmode="text" value="${esc(p.lng ?? "")}" placeholder="-47,07"></span></label></div><label class="p" style="margin-top:14px;white-space:normal;min-height:60px"><input type="checkbox" id="restrita" ${p.restrita ? "checked" : ""} style="width:22px;height:22px;accent-color:#C12725">Planta visada: esconder o lugar em etiquetas e fora do Jardim</label></details><p class="sm" style="margin-top:10px">Letra de mão ainda engana o computador. Ler em voz alta é mais rápido e mais certo.</p></div><input type="file" accept="image/*" capture="environment" id="ci" hidden><datalist id="cm"></datalist><div class="pe"><button class="go" id="cs">Guardar origem</button></div>`,
    monta(r) {
      const val = (k) => $("#" + k, r)?.value.trim() ?? "";
      const guarda = () => {
        for (const k of ["cn", "cq", "cw", "cy", "cz"])
          if ($("#" + k, r)) s[k] = $("#" + k, r).value;
      };
      const pinta = () => {
        guarda();
        $("#co", r).innerHTML = [
          ["Silvestre", "leaf", "ver"],
          ["Cultivo", "split", "ver"],
          ["Ninguém sabe", "eye", "ped"],
        ]
          .map(
            ([t, i, l]) =>
              `<button class="te ${s.o === t ? "on" : l}" style="min-height:88px" data-o="${t}" aria-pressed="${s.o === t}">${ico(i, 28)}${t}</button>`,
          )
          .join("");
        const cp = (k, l, v, x = "") =>
          `<label class="lbl" style="display:block;margin-top:16px">${l}<span class="campo" style="margin-top:7px"><input id="${k}" value="${esc(s[k] ?? v ?? "")}" ${x} autocomplete="off"></span></label>`;
        $("#cd", r).innerHTML =
          !s.o || s.o === "Ninguém sabe"
            ? ""
            : "" +
              cp(
                "cw",
                "Município",
                p.mun,
                'list="cm" placeholder="Juquitiba, SP"',
              ) +
              cp(
                "cy",
                "Data, se souber",
                p.data,
                `type="date" max="${hoje()}"`,
              ) +
              cp("cq", "Quem coletou", (p.coletores || []).join(", ")) +
              cp("cn", "Número de coleta", p.coleta, 'placeholder="MFM 87"');
      };
      pinta();
      A.ondeE(0, 0).catch(() => {});
      import("./base.js")
        .then((b) => b.gz("dados/municipios.gz"))
        .then((t) => {
          $("#cm", r).innerHTML = JSON.parse(t)
            .map((m) => `<option value="${esc(m[0])}">`)
            .join("");
        })
        .catch(() => {});
      r.addEventListener("click", (e) => {
        const b = e.target.closest("[data-o]");
        if (b) {
          s.o = b.dataset.o;
          pinta();
        }
      });
      $("#cf", r).onclick = () => $("#ci", r).click();
      $("#ci", r).onchange = async (e) => {
        const a = e.target.files[0];
        if (!a) return;
        try {
          const f = await D.guardaFoto(...(await A.preparaArquivo(a)), {
            caderno: true,
          });
          await D.muda(id, { paginas: [...(D.P.get(id).paginas || []), f] });
          aviso("Página guardada nesta planta.");
        } catch (z) {
          aviso(z.message);
        }
      };
      solta = ligaVoz(r, {
        audio: (som) => guardaSom(id, som),
        async fim(t, som) {
          if (!t) return;
          const q = D.P.get(id);
          await D.muda(id, { nota: [q.nota, t].filter(Boolean).join("\n") });
          const ms = [...$("#cm", r).children].map((o) => o.value),
            nt = " " + norm(t).replace(/[^a-z ]/g, " ") + " ",
            m = ms
              .filter((x) => {
                const y = norm(x.replace(/, ..$/, ""));
                return y.length > 4 && nt.includes(" " + y + " ");
              })
              .sort(
                (a, b) =>
                  b.length - a.length ||
                  (/(SP|PR|SC|RJ|ES|MG)$/.test(a) ? -1 : 1),
              )[0];
          pinta();
          if (m && $("#cw", r) && !val("cw")) {
            $("#cw", r).value = m;
            aviso("Entendi " + m + ". Confira.");
          }
        },
      });
      $("#cs", r).onclick = async () => {
        if (!s.o) return aviso("Escolha de onde ela veio.");
        const la = val("latitude").replace(",", "."),
          lo = val("longitude").replace(",", ".");
        if (!!la !== !!lo || !(Math.abs(+la) <= 90 && Math.abs(+lo) <= 180))
          return aviso("Confira as duas coordenadas.");
        const lat = la ? +la : null,
          lng = lo ? +lo : null;
        const c = {
          local: val("localidade"),
          ...((p.lat ?? null) !== lat || (p.lng ?? null) !== lng
            ? {
                lat,
                lng,
                prec: null,
                alt: null,
                ucs: [],
                fonteGPS: "Correção manual",
              }
            : {}),
          ...($("#cw", r) ? { mun: val("cw") } : {}),
          origem: s.o,
          doador: val("doador"),
          aquisicao: val("doador") ? "Doação" : "",
          restrita: $("#restrita", r).checked,
          semOrigem: false,
        };
        if (s.o === "Ninguém sabe") c.semOrigem = true;
        else {
          if (val("cw")) c.mun = val("cw");
          if (val("cy")) c.data = val("cy");
          if (val("cn")) c.coleta = val("cn");
          if (val("cq"))
            c.coletores = val("cq")
              .split(/[,;]/)
              .map((x) => x.trim())
              .filter(Boolean);
        }
        await D.muda(id, c, {
          tipo: "origem",
          nota: [s.o, c.mun, c.doador].filter(Boolean).join(", "),
        });
        aviso("Origem guardada.");
        volta();
      };
    },
    sai() {
      solta?.();
    },
  };
};

/* ---- Duas versões da mesma planta ---- */
const CAMPO = {
  nome: "Nome",
  qual: "Certeza",
  fam: "Família",
  lugar: "Lugar",
  mun: "Município",
  nota: "Anotação",
  origem: "Origem",
  coleta: "Número de coleta",
  coletores: "Quem coletou",
  data: "Data",
  habito: "Como cresce",
  habitat: "Ambiente",
  num: "Número",
  sub: "Letra da muda",
  conf: "Conferência",
  viva: "Está viva",
  local: "Localidade",
  doador: "Doador",
  colecao: "Coleção",
};
T.duvidas = () => {
  const l = D.conflitos(),
    v = (x) =>
      esc(
        Array.isArray(x)
          ? x.join(", ")
          : x === true
            ? "Sim"
            : x === false
              ? "Não"
              : (x ?? "") === ""
                ? "Vazio"
                : String(x),
      );
  return {
    html: `<div class="tela">${cab("Duas versões")}<h1 class="t">${l.length ? "Qual está certa?" : "Tudo resolvido"}</h1><p class="lead" style="margin:12px 0 18px">${l.length ? "Duas pessoas mexeram na mesma planta. O resto do acervo já foi enviado." : "Nenhuma planta com duas versões."}</p>${l
      .map((p) => {
        const c = p._conflict,
          k = c.campos.filter((x) => CAMPO[x]);
        return `<div style="border-top:1px solid var(--linha);padding:16px 0">${linha(p)}${
          c.remote
            ? `<div class="g2" style="gap:8px;margin-top:10px">${[
                [p, "l", "Deste celular"],
                [c.remote, "r", "Do Jardim"],
              ]
                .map(
                  ([x, q, n]) =>
                    `<button class="te ${q === "l" ? "ama" : "ver"}" data-q="${q}" data-u="${p.uid}" style="text-align:left;gap:8px"><small style="font-weight:600">${n}</small>${(k.length ? k : ["nome"]).map((f) => `<span><small>${CAMPO[f]}</small><br>${v(x[f])}</span>`).join("")}</button>`,
                )
                .join("")}</div>`
            : `<button class="tar ama" data-q="l" data-u="${p.uid}">${ico("tag", 24)}<span><b>${c.campos.includes("coleta") ? "Trocar o número de coleta" : "Dar outro número ou letra"}</b><small>${c.campos.includes("coleta") ? "Outra planta já usa este" : "Outra planta já usa este. Pede etiqueta nova"}</small></span></button>`
        }</div>`;
      })
      .join("")}</div>`,
    monta(r) {
      r.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-q]");
        if (!b) return;
        try {
          await D.resolver(b.dataset.u, b.dataset.q === "l");
          D.trocar().catch(() => {});
          ir("duvidas", true);
        } catch (x) {
          aviso(x.message, 6000);
        }
      });
    },
  };
};

/* ---- Conferir ---- */
T.conferir = () => {
  let pul = new Set();
  return {
    html: '<div id="cc"></div>',
    monta(r) {
      const pinta = () => {
        const l = D.tarefas().conferir.filter((p) => !pul.has(p.uid)),
          p = l[0];
        if (!p) {
          r.innerHTML = `<div class="tela">${cab("Conferir")}<h1 class="t">${pul.size ? "Puladas: " + pul.size : "Tudo conferido"}</h1></div><div class="pe"><a class="go" href="#/inicio">Voltar ao início</a></div>`;
          return;
        }
        const h = D.historia(p.uid).find((x) => x.tipo === "nome"),
          pn = p.pnAcerto;
        r.innerHTML = `<div class="tela">${cab(`Conferir, faltam ${l.length}`)}<p class="t" style="font-size:22px">${esc(D.codigo(p))}</p><p class="sm" style="margin-top:14px">${esc((p.det || "Alguém").split(" ")[0])} sugeriu</p><h1 class="sci" style="font-size:40px;line-height:1;color:var(--carmim);margin:4px 0 0">${esc(D.nomeDe(p))}</h1><button data-a="verfoto" data-v="${esc(p.fotos[0] || "")}" style="display:block;width:100%;margin-top:20px" aria-label="Ampliar foto"><span class="th" style="width:100%;height:240px">${p.fotos[0] ? `<img data-f="${p.fotos[0]}" data-g="1" alt="Planta a conferir">` : ico("leaf", 40)}</span></button><div class="w" style="margin-top:14px">${h?.nota?.startsWith("Antes") ? `<span class="p mini lil">${esc(h.nota.split(". ")[0])}</span>` : ""}${p.mun ? `<span class="p mini ver">${esc(p.mun)}</span>` : ""}${pn ? `<span class="p mini ped">${pn.pos === 0 ? "Pl@ntNet concorda" : pn.pos > 0 ? `Pl@ntNet: ${pn.pos + 1}ª opção` : "Pl@ntNet sugeriu outra"}</span>` : ""}</div><p class="sm" style="margin-top:16px">Nada se perde: o nome anterior fica na história.</p></div><div class="pe"><button class="go l" style="flex:0 0 96px;font-size:15px" data-x="p">Pular</button><a class="go l" style="flex:0 0 100px;font-size:15px" href="#/nome/${p.uid}">Corrigir</a><button class="go" data-x="s">${ico("check")}Certo</button></div>`;
        hidrata(r);
        r.onclick = async (e) => {
          const b = e.target.closest("[data-x]");
          if (!b) return;
          if (b.dataset.x === "s") {
            if (cfg().servidor && !cfg().curador)
              return aviso("Só a curadoria confirma nomes. Você pode sugerir outro em Corrigir.");
            if (!p.detId) {
              await D.muda(p.uid, { detId: crypto.randomUUID() });
              return pinta();
            }
            await D.muda(
              p.uid,
              { conf: true, detId: p.detId, revisor: cfg().nome },
              { tipo: "conferido", nota: D.nomeDe(p) },
            );
            vibra(20);
          } else pul.add(p.uid);
          pinta();
        };
      };
      pinta();
    },
  };
};

/* ---- Papelada ---- */
T.papelada = () => {
  const v = D.vivas().filter((p) => !p.exemplo),
    n = v.filter((p) => p.num && !p.numLocal),
    esp = new Set(
      n
        .filter((p) => p.conf && !p.qual && p.nome?.includes(" "))
        .map((p) => p.nome.split(" ").slice(0, 2).join(" ")),
    ),
    fam = new Set(n.map((p) => p.fam).filter(Boolean)),
    cp = v.filter((p) => D.partes(p).every(Boolean)).length,
    c = (a, b) =>
      `<div><span class="sm">${b}</span><b class="t" style="font-size:30px">${a}</b></div>`,
    her = v.filter((p) => p.herbario);
  return {
    html: `<div class="tela">${cab("Papelada")}<h1 class="t">Papelada pronta</h1><div class="dl" style="margin-top:14px">${c(v.length, "Plantas vivas")}${c(n.length, "Com número")}${c(esp.size, "Espécies")}${c(fam.size, "Famílias")}${c(cp, "Fichas completas")}${c(D.E.filter((e) => !e.exemplo && Date.now() - new Date(e.data) < 30 * 864e5).length, "Registros em 30 dias")}</div><button class="tar ama"  data-a="jabot" style="margin-top:18px">${ico("file", 24)}<span><b>Planilha para o JABOT</b><small>Rascunho, com o ponto exato. Uso interno</small></span></button><button class="tar ver" data-a="relatorio">${ico("list", 24)}<span><b>Relatório do acervo</b><small>Números, famílias e plantas novas</small></span></button><button class="tar ped" data-a="darwin">${ico("grid", 24)}<span><b>Lista para divulgar</b><small>Sem lugar, pessoas nem datas</small></span></button>${her.length ? `<button class="tar lil" data-a="herbario">${ico("print", 24)}<span><b>Etiquetas de herbário</b><small>${her.length} com amostra</small></span></button>` : ""}<p class="sm" style="margin-top:16px">Só entram plantas com número definitivo. Confira a planilha com o modelo do JABOT antes de enviar.</p></div>`,
  };
};

/* ---- Ajustes ---- */
T.ajustes = () => {
  let s;
  const pl = D.placarPN();
  return {
    html: `<div class="tela">${cab("Ajustes")}<h1 class="t">Ajustes</h1><a class="li" href="#/quem" style="margin-top:14px"><span class="th">${ico("user")}</span><span><span class="t">${esc(cfg().nome || "")}</span><small>${esc(cfg().sigla)}, próxima coleta ${D.proxColeta()}</small></span></a>
<h2 class="t">Voz sem internet</h2><p class="sm" id="vs"></p><button class="p" id="vb" style="margin-top:10px">Baixar a voz</button>
<h2 class="t">Pl@ntNet</h2><p class="sm">${pl.n ? `Nos nomes já conferidos, acertou a espécie de primeira em ${pl.um} de ${pl.n}. Estava entre as três em ${pl.tres}. Gênero certo em ${pl.gen}.` : "Quando uma segunda pessoa confere o nome, o app anota se o Pl@ntNet tinha acertado."}</p><div class="w" style="margin-top:10px"><button class="p" data-a="pnauto" aria-pressed="${!!cfg().pnAuto}">Perguntar sozinho no Wi-Fi</button>${D.vivas().some((p) => p.pedido) ? '<button class="p" id="cancelar">Cancelar perguntas guardadas</button>' : ""}</div><p class="sm" style="margin-top:10px">Ligado, ele pergunta pelas plantas sem nome. Só a foto vai, nunca o lugar.</p>
<h2 class="t">Servidor do Jardim</h2><p class="sm">${cfg().servidor ? "Ligado. As plantas e fotos vão para a planilha nova." : "Desligado. Tudo fica só neste celular."}</p><div style="display:grid;gap:8px;margin-top:10px"><label class="campo"><input id="su" type="password" placeholder="Cole seu código de acesso" autocomplete="off"></label><button class="p" id="sl">${cfg().servidor ? "Trocar o código" : "Ligar"}</button>${cfg().servidor ? '<button class="p" data-a="enviar">Enviar agora</button>' : ""}</div>${cfg().servidor ? `<p class="sm" style="margin-top:10px">Sem internet, este celular ainda pode numerar ${(cfg().blocos || []).reduce((n, b) => n + Math.max(0, b[1] - b[0] + 1), 0)} plantas.</p>` : ""}
<h2 class="t">Trazer o acervo atual</h2><p class="sm">Cole o link de configuração do aplicativo antigo. O app só lê: nada muda na planilha. A senha não fica guardada.</p><div class="campo" style="margin-top:10px"><input id="il" type="password" placeholder="Link de configuração" autocomplete="off"></div><button class="p" id="ib" style="margin-top:8px">Trazer</button>
<h2 class="t">Cópia de segurança</h2><div class="w"><button class="p" data-a="backup">Baixar cópia</button><button class="p" id="rb">Restaurar</button><input type="file" id="ri" accept=".json,application/json" hidden></div>
${cfg().servidor ? "" : '<h2 class="t">Exemplos</h2><div class="w"><button class="p" data-a="exemplos">Pôr exemplos</button><button class="p" data-a="limpaEx">Tirar exemplos</button></div>'}<p class="sm" style="margin-top:28px">Versão ${VERSAO}. Voz: Kroko ASR, CC-BY-SA. Nomes: Flora e Funga do Brasil, JBRJ. Mapas: IBGE e MMA. Identificação: Pl@ntNet. <a class="lk" style="min-height:0;font-size:13px" href="creditos.html">Fontes e licenças</a></p></div>`,
    monta(r) {
      const cn = $("#cancelar", r);
      if (cn) cn.onclick = async () => {
        for (const p of D.vivas())
          if (p.pedido && p.pedido.por === cfg().usuario)
            await D.muda(p.uid, { pedido: null });
        ir("ajustes", true);
      };
      const pv = async () => {
        const g = await A.vozGuardada(),
          e = $("#vs", r);
        if (!e) return;
        e.textContent =
          A.voz.estado === "baixando" && !g
            ? `Baixando, ${Math.round(A.voz.p * 100)}%. Pode continuar usando o app.`
            : g
              ? "Pronta neste celular. Funciona sem internet."
              : "Baixa uma vez, 87 MB. Melhor no Wi-Fi.";
        $("#vb", r).hidden = g || A.voz.estado === "baixando";
      };
      pv();
      s = A.aoVoz(pv);
      $("#vb", r).onclick = () => {
        A.baixarVoz();
        pv();
      };
      $("#sl", r).onclick = async () => {
        let url, token;
        try {
          ({ u: url, t: token } = JSON.parse(atob($("#su", r).value.trim())));
        } catch {
          return aviso("Este código está incompleto. Copie de novo, inteiro.");
        }
        if (
          !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(
            url,
          ) &&
          !/^http:\/\/localhost/.test(url)
        )
          return aviso(
            "Este código não é do servidor do Jardim.",
          );
        if (!token) return aviso("Este código está incompleto.");
        if (!navigator.onLine) return aviso("Conecte para testar o servidor.");
        if (D.estado.enviando) return aviso("Aguarde o envio.");
        await semExemplos();
        try {
          const j = await D.servidor("oi", {}, 15000, { url, token });
          if (cfg().acervo && cfg().acervo !== j.acervo)
            throw Error("Este código é de outro acervo. Peça ajuda antes de continuar.");
          if (cfg().usuario && cfg().usuario !== j.usuario)
            throw Error("Este celular já está ligado com outra pessoa.");
          if (
            !confirm(
              "Entrar como " +
                j.nome +
                " e juntar as " +
                D.P.size +
                " plantas deste celular ao acervo do Jardim?",
            )
          )
            return;
          if (!cfg().acervo) await (await import("./exemplos.js")).marcaTudo();
          await D.salvaCfg({
            servidor: { url, token },
            acervo: j.acervo,
            usuario: j.usuario,
            nome: j.nome,
            curador: j.curador,
            temPN: j.plantnet,
            ...(!cfg().usuario ? { desde: 0, blocos: [] } : {}),
          });
          await D.trocar();
          aviso("Sincronização concluída.");
        } catch (e) {
          aviso(e.message, 6000);
        }
        ir("ajustes", true);
      };
      $("#ib", r).onclick = async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        b.textContent = "Trazendo…";
        try {
          const n = await (
            await import("./exemplos.js")
          ).trazer($("#il", r).value);
          aviso(`${n} plantas trazidas.`);
          ir("mutirao");
        } catch (x) {
          aviso(x.message, 6000);
          b.disabled = false;
          b.textContent = "Trazer";
        }
      };
      $("#rb", r).onclick = () => $("#ri", r).click();
      $("#ri", r).onchange = async (e) => {
        const a = e.target.files[0];
        if (!a) return;
        try {
          const n = await (await import("./exemplos.js")).restaura(a);
          aviso(`${n} itens restaurados.`);
          ir("inicio");
        } catch (x) {
          aviso(x.message);
        }
      };
    },
    sai() {
      s?.();
    },
  };
};
