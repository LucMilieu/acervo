import { $, aviso } from "./base.js";
import * as D from "./dados.js";
import * as N from "./nomes.js";
import * as A from "./aparelho.js";
import T, {
  ir,
  volta,
  hidrata,
  imprimir,
  herbario,
  saiuDoFluxo,
} from "./telas.js";
const app = $("#app");
let viva = null;
function rota() {
  const [n, ...r] = (location.hash.replace(/^#\/?/, "") || "inicio")
    .split("/")
    .map(decodeURIComponent);
  if (!D.CFG.nome && n !== "quem") return ir("quem", true);
  try {
    viva?.sai?.();
  } catch (e) {
    console.error(e);
  }
  saiuDoFluxo(n);
  const f = Object.hasOwn(T, n) ? T[n] : T.inicio;
  viva = f(...r);
  const d = document.createElement("div");
  d.innerHTML = viva.html;
  app.replaceChildren(d);
  hidrata(d);
  viva.monta?.(d);
  viva.nome = n;
  scrollTo(0, 0);
  const h = d.querySelector("h1");
  if (h) {
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
}
const X = () => import("./exemplos.js");
const acoes = {
  volta,
  async exemplos() {
    aviso("Desenhando os exemplos…");
    const n = await (await X()).exemplos();
    aviso(`${n} plantas de exemplo.`);
    ir("inicio");
  },
  async limpaEx() {
    const n = await (await X()).limpa();
    aviso(n ? `${n} exemplos tirados.` : "Não há exemplos.");
    ir("inicio");
  },
  async verfoto(id) {
    if (!id) return;
    const u = await D.fotoURL(id, false);
    if (!u) return;
    const d = document.createElement("button");
    d.ariaLabel = "Fechar foto";
    d.style.cssText =
      "position:fixed;inset:0;z-index:40;background:#000;overflow:auto;display:flex;align-items:center;justify-content:center";
    d.innerHTML = `<img src="${u}" alt="Foto ampliada" style="max-width:100%;max-height:100%;object-fit:contain">`;
    d.onclick = () => d.remove();
    document.body.append(d);
    d.focus();
  },
  async toca(id) {
    const u = await D.fotoURL(id, false);
    if (!u) throw Error("Este áudio ainda não chegou neste celular.");
    await new Audio(u).play();
  },
  async darwin() {
    (await X()).darwin();
  },
  async jabot() {
    if (D.CFG.servidor && !D.CFG.curador)
      return aviso("Só a curadoria baixa esta planilha.");
    const n = await (await X()).jabot();
    aviso(`${n} plantas na planilha.`);
  },
  async relatorio() {
    if (D.CFG.servidor && !D.CFG.curador)
      throw Error("Só a curadoria baixa o relatório.");
    (await X()).relatorio();
  },
  async herbario() {
    if (D.CFG.servidor && !D.CFG.curador)
      throw Error("Só a curadoria imprime estas etiquetas.");
    await imprimir(
      D.vivas()
        .filter((x) => x.herbario)
        .map(herbario)
        .join(""),
    );
  },
  async backup() {
    await (await X()).backup();
  },
  async pnauto() {
    await D.salvaCfg({ pnAuto: !D.CFG.pnAuto });
    ir("ajustes", true);
  },
  async enviar() {
    aviso("Enviando…");
    await D.trocar();
    aviso(D.sujos() ? "Ainda falta enviar." : "Tudo enviado.");
  },
};
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-a]");
  if (!b || !b.dataset.a || !acoes[b.dataset.a]) return;
  try {
    await acoes[b.dataset.a](b.dataset.v);
  } catch (x) {
    console.error(x);
    aviso(x.message || "Não deu certo. Tente de novo.", 6000);
  }
});
addEventListener("hashchange", rota);
/* Com o teclado aberto, a tela que não rola usa só a parte visível. */
const vv = window.visualViewport,
  alt = () => {
    document.documentElement.style.setProperty("--alt", vv.height + "px");
    document.documentElement.classList.toggle(
      "teclado",
      vv.height < 480 && document.activeElement?.tagName === "INPUT",
    );
  };
if (vv) {
  vv.addEventListener("resize", alt);
  document.addEventListener("focusin", alt);
  document.addEventListener("focusout", () => setTimeout(alt, 50));
  alt();
}
addEventListener("unhandledrejection", (e) => {
  console.error(e.reason);
  aviso(e.reason?.message || "Algo não deu certo.");
});
addEventListener("online", () => D.trocar().catch(() => {}));
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    if (D.CFG.servidor) D.trocar().catch(() => {});
    if (viva?.nome === "coletar") rota();
  } else if (viva?.nome === "coletar") A.desligarCamera();
});
let ref;
D.aoMudar(() => {
  clearTimeout(ref);
  if (viva?.nome === "inicio" || viva?.nome === "tarefas")
    ref = setTimeout(() => {
      if (["inicio", "tarefas"].includes(viva?.nome)) {
        const y = scrollY;
        rota();
        scrollTo(0, y);
      }
    }, 400);
});
(async () => {
  try {
    await D.abrir();
    D.contaFotos();
    await N.prontos().catch(() => {});
    rota();
    N.prontos()
      .then(() => {
        if (viva?.nome === "inicio") return;
      })
      .catch((e) => aviso(e.message));
    if (D.CFG.servidor) D.trocar().catch(() => {});
  } catch (e) {
    console.error(e);
    app.innerHTML =
      '<div class="tela"><h1 class="t">Não consegui abrir os dados</h1><p class="lead" style="margin-top:14px">Feche outras abas do aplicativo e abra de novo. Não limpe os dados do navegador.</p></div>';
  }
  if ("serviceWorker" in navigator) {
    const r = await navigator.serviceWorker
      .register("sw.js", { updateViaCache: "none" })
      .catch(() => null);
    if (!r) return;
    const b = $("#nova"),
      m = (w) => {
        b.hidden = false;
        b.onclick = () => {
          w.postMessage("troca");
        };
      };
    if (r.waiting && navigator.serviceWorker.controller) m(r.waiting);
    r.addEventListener("updatefound", () => {
      const w = r.installing;
      w?.addEventListener("statechange", () => {
        if (w.state === "installed" && navigator.serviceWorker.controller) m(w);
      });
    });
    const tinha = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (tinha) location.reload();
    });
  }
})();
