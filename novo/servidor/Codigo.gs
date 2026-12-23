/* Servidor do Acervo vivo. Cole em uma planilha NOVA: Extensões > Apps Script, e salve.
 * 1. Implantar > Nova implantação > App da Web. Executar como: você. Acesso: qualquer pessoa. Copie o endereço que termina em /exec.
 * 2. Volte à planilha e recarregue. No menu "Acervo vivo", toque em "Preparar" e cole o endereço.
 * 3. No mesmo menu, "Código de acesso" mostra o código de cada pessoa. É só colar no aplicativo, em Ajustes.
 * 4. Para o Pl@ntNet, "Chave do Pl@ntNet". Nenhuma senha ou chave fica escrita neste arquivo. */
var CAB_P = [
  "uid",
  "rev",
  "Código",
  "Família",
  "Nome",
  "Certeza",
  "Conferido",
  "Lugar",
  "Coleção",
  "Município",
  "Origem",
  "Coletores",
  "Coleta",
  "Data",
  "Entrada",
  "Código antigo",
  "Viva",
  "Nota",
  "json",
];
var CAB_E = [
  "uid",
  "rev",
  "Planta",
  "Data",
  "O que aconteceu",
  "Quem",
  "Nota",
  "json",
];
function props_() {
  return PropertiesService.getScriptProperties();
}
function preparar() {
  var p = props_(),
    s = SpreadsheetApp.getActiveSpreadsheet();
  p.setProperty("PLANILHA", s.getId());
  if (!p.getProperty("ACERVO")) p.setProperty("ACERVO", Utilities.getUuid());
  [
    ["Plantas", CAB_P],
    ["Eventos", CAB_E],
  ].forEach(function (x) {
    if (!s.getSheetByName(x[0])) {
      var a = s.insertSheet(x[0]);
      a.getRange(1, 1, 1, x[1].length).setValues([x[1]]).setFontWeight("bold");
      a.setFrozenRows(1);
    }
  });
  // Cada propriedade USUARIO_<id> guarda nome, código secreto e se a pessoa confere nomes.
  if (
    !Object.keys(p.getProperties()).some(function (k) {
      return k.indexOf("USUARIO_") === 0;
    })
  )
    [
      "Marcos de Freitas Mortara",
      "Marcio de Melo Leodegario",
      "Lucas Gonçalves Ferreira",
    ].forEach(function (n) {
      pessoa_(n, true);
    });
  if (!p.getProperty("PASTA"))
    p.setProperty("PASTA", DriveApp.createFolder("Acervo vivo, fotos").getId());
  if (!p.getProperty("NUMERO")) p.setProperty("NUMERO", "1000");
  if (!p.getProperty("REV")) p.setProperty("REV", "0");
}
function pessoa_(nome, curador) {
  props_().setProperty(
    "USUARIO_" + Utilities.getUuid().slice(0, 8),
    JSON.stringify({
      token: Utilities.getUuid() + Utilities.getUuid(),
      nome: nome,
      curador: curador,
    }),
  );
}
/* ---- Menu da planilha: ninguém precisa mexer em propriedades ---- */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Acervo vivo")
    .addItem("Preparar", "menuPreparar")
    .addItem("Código de acesso", "menuAcesso")
    .addItem("Nova pessoa", "menuPessoa")
    .addItem("Cancelar um acesso", "menuCancelar")
    .addItem("Chave do Pl@ntNet", "menuPlantnet")
    .addToUi();
}
function pede_(titulo, texto) {
  var ui = SpreadsheetApp.getUi(),
    r = ui.prompt(titulo, texto, ui.ButtonSet.OK_CANCEL);
  return r.getSelectedButton() === ui.Button.OK
    ? r.getResponseText().trim()
    : "";
}
function menuPreparar() {
  preparar();
  var u = pede_("Endereço", "Cole o endereço do App da Web (termina em /exec)");
  if (!u) return;
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(u))
    return SpreadsheetApp.getUi().alert("Este endereço não termina em /exec.");
  props_().setProperty("ENDERECO", u);
  var n = pede_(
    "Último número",
    "Maior número já usado em etiquetas do Jardim. Se nunca numeraram, deixe vazio.",
  );
  if (/^\d+$/.test(n))
    props_().setProperty(
      "NUMERO",
      String(Math.max(Number(n), Number(props_().getProperty("NUMERO")))),
    );
  menuAcesso();
}
function pessoas_() {
  var l = props_().getProperties();
  return Object.keys(l)
    .filter(function (k) {
      return k.indexOf("USUARIO_") === 0;
    })
    .map(function (k) {
      var u = JSON.parse(l[k]);
      u.id = k;
      return u;
    });
}
function codigo_(u) {
  return Utilities.base64Encode(
    JSON.stringify({ u: props_().getProperty("ENDERECO"), t: u.token }),
  );
}
function menuAcesso() {
  if (!props_().getProperty("ENDERECO"))
    return SpreadsheetApp.getUi().alert('Use "Preparar" primeiro.');
  var h = pessoas_()
    .map(function (u) {
      return (
        "<p><b>" +
        u.nome.replace(/[<>&]/g, "") +
        '</b><br><textarea readonly onclick="this.select()" style="width:100%;height:70px">' +
        codigo_(u) +
        "</textarea></p>"
      );
    })
    .join("");
  SpreadsheetApp.getUi().showModalDialog(
    HtmlService.createHtmlOutput(
      '<div style="font:15px sans-serif"><p>Um código por pessoa. Ele vale como senha: mande só para o dono.</p>' +
        h +
        "</div>",
    )
      .setWidth(460)
      .setHeight(520),
    "Código de acesso",
  );
}
function menuPessoa() {
  var n = pede_("Nova pessoa", "Nome completo"),
    ui = SpreadsheetApp.getUi();
  if (!n) return;
  pessoa_(
    n,
    ui.alert("Esta pessoa pode conferir nomes?", ui.ButtonSet.YES_NO) ===
      ui.Button.YES,
  );
  menuAcesso();
}
function menuCancelar() {
  var n = pede_("Cancelar um acesso", "Nome completo de quem perdeu o celular ou saiu"),
    x = pessoas_().filter(function (u) {
      return u.nome === n;
    });
  x.forEach(function (u) {
    props_().deleteProperty(u.id);
  });
  SpreadsheetApp.getUi().alert(x.length ? "Acesso cancelado." : "Não achei este nome.");
}
function menuPlantnet() {
  var k = pede_("Pl@ntNet", "Cole a chave de my.plantnet.org");
  if (k) props_().setProperty("PLANTNET", k);
}
function doGet() {
  return sai_({ ok: true, app: "acervo-vivo" });
}
function sai_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents),
      pr = props_(),
      list = pr.getProperties(),
      user;
    Object.keys(list)
      .filter(function (k) {
        return k.indexOf("USUARIO_") === 0;
      })
      .some(function (k) {
        var u = JSON.parse(list[k]);
        if (u.token && u.token === d.token) {
          user = u;
          user.id = k;
          return true;
        }
        return false;
      });
    if (!user) throw Error("Credencial inválida ou revogada.");
    d.user = user;
    if (d.acao !== "oi" && d.acervo !== pr.getProperty("ACERVO"))
      throw Error("Acervo diferente.");

    var f = {
      oi: oi_,
      reservar: comTrava_(reservar_),
      trocar: comTrava_(trocar_),
      foto: foto_,
      verfoto: verfoto_,
      plantnet: plantnet_,
    }[d.acao];
    if (!f) return sai_({ ok: false, erro: "Pedido desconhecido." });
    var r = f(d);
    r.ok = true;
    return sai_(r);
  } catch (x) {
    return sai_({
      ok: false,
      erro: String(x.message || x).replace(/api-key=[^&\s]+/gi, "api-key=***"),
    });
  }
}
function comTrava_(f) {
  return function (d) {
    var t = LockService.getScriptLock();
    if (!t.tryLock(25000))
      throw Error("O servidor está ocupado. O app tenta de novo sozinho.");
    try {
      var r = f(d);
      SpreadsheetApp.flush();
      return r;
    } finally {
      t.releaseLock();
    }
  };
}
function plan_() {
  return SpreadsheetApp.openById(props_().getProperty("PLANILHA"));
}
function oi_(d) {
  var s = plan_();
  ["Plantas", "Eventos"].forEach(function (n) {
    if (!s.getSheetByName(n)) throw Error("Falta aba " + n);
  });
  pasta_().getId();
  return {
    acervo: props_().getProperty("ACERVO"),
    usuario: d.user.id,
    nome: d.user.nome,
    curador: !!d.user.curador,
    plantnet: !!props_().getProperty("PLANTNET"),
  };
}
/* Reserva números: cada celular pode numerar sem internet e nenhum número se repete. */
function reservar_(d) {
  var p = props_(),
    n = Math.min(100, Math.max(1, Number(d.quantos) || 30)),
    a = Number(p.getProperty("NUMERO") || 1000);
  a = Math.max(a, 1000);
  n = Math.floor(n);
  p.setProperty("RES_" + (a + 1), JSON.stringify([a + n, d.user.id]));
  p.setProperty("NUMERO", String(a + n));
  return { de: a + 1, ate: a + n };
}
function limpo_(v) {
  v = v == null ? "" : String(v);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function linhaP_(p, r) {
  var c = p.num ? String(p.num) + (p.sub || "") : "";
  return [
    p.uid,
    r,
    c,
    p.fam,
    p.nome,
    p.qual,
    p.conf === true ? "Sim" : p.conf === false ? "Falta" : "",
    p.lugar,
    p.colecao,
    p.mun,
    p.origem,
    (p.coletores || []).join("; "),
    p.coleta,
    p.data,
    p.entrada,
    p.antigo,
    p.viva === false ? "Não" : "Sim",
    p.nota,
  ]
    .map(function (v, i) {
      return i === 1 ? v : limpo_(v);
    })
    .concat([JSON.stringify(p)]);
}
function linhaE_(e, r) {
  return [e.uid, r, e.planta, e.data, e.tipo, e.por, e.nota]
    .map(function (v, i) {
      return i === 1 ? v : limpo_(v);
    })
    .concat([JSON.stringify(e)]);
}
// Valida o lote completo em memória. Versões do servidor, nunca horário do telefone.
function trocar_(d) {
  const sheet = plan_(),
    pr = props_(),
    desde = Number(d.desde) || 0;
  let rev = Number(pr.getProperty("REV")),
    rows = [],
    writes = [],
    ack = [],
    conflicts = [];
  const owners = new Map(),
    numbers = new Map(),
    coletas = new Map();
  for (const plant of [true, false]) {
    const key = plant ? "plantas" : "eventos",
      tab = sheet.getSheetByName(plant ? "Plantas" : "Eventos"),
      width = (plant ? CAB_P : CAB_E).length;
    const n = tab.getLastRow() - 1,
      arr = n ? tab.getRange(2, 1, n, width).getValues() : [],
      ix = new Map();
    function index(p) {
      if (p.num) {
        owners.set(p.num + "|" + (p.sub || "A"), p.uid);
        if (!p.mae) numbers.set(p.num, p.uid);
      }
      if (p.coleta && !p.mae && !p.antigo) coletas.set(p.coleta, p.uid);
    }
    arr.forEach((l, i) => {
      ix.set(l[0], i);
      rev = Math.max(rev, +l[1]);
      if (plant) index(JSON.parse(l[width - 1]));
    });
    for (const o of d[key] || []) {
      id_(o.uid);
      let i = ix.get(o.uid),
        old = i == null ? null : JSON.parse(arr[i][width - 1]),
        p;
      if (!plant) {
        if (old) {
          ack.push(o.uid);
          continue;
        }
        // A história espera junto com a planta em conflito.
        if (conflicts.some((c) => c.uid === o.planta)) continue;
        p = Object.assign({}, o, { por: d.user.nome, autor: d.user.id });
      } else {
        if (!o._op) throw Error("Atualize o aplicativo.");
        if (old && old._op === o._op) {
          ack.push(o.uid);
          continue;
        }
        const changes = Object.keys(o._edit || {}),
          v = (old && old._v) || {},
          bad = [];
        p = old
          ? Object.assign({}, old)
          : { uid: o.uid, viva: true, fotos: [] };
        p._v = Object.assign({}, v);
        p._t = Object.assign({}, p._t);
        for (const k of changes) {
          if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(k) || k === "uid") continue;
          let val = o[k] === undefined ? null : o[k];
          const merge = ["fotos", "sons", "paginas"].includes(k);
          if (merge) val = Array.from(new Set((p[k] || []).concat(val || [])));
          if (
            k === "conf" &&
            val === true &&
            (!d.user.curador ||
              !old ||
              !old.detId ||
              o.detId !== old.detId ||
              o.nome !== old.nome)
          )
            bad.push("conf");
          if (old && JSON.stringify(val) === JSON.stringify(old[k])) continue;
          if (
            old &&
            !d.user.curador &&
            old.restrita &&
            ["restrita", "mun", "fotos", "pedido", "pn"].includes(k)
          )
            bad.push(k);
          if (old && !merge && ((v[k] || 0) !== (o._v?.[k] || 0) || o._import))
            bad.push(k);
          if (old && old.num && ["num", "mae"].includes(k)) bad.push(k);
          if (
            k === "conf" &&
            val === true &&
            (!d.user.curador ||
              !old ||
              o.detId !== old.detId ||
              o.nome !== old.nome)
          )
            bad.push(k);
          p[k] = val;
          p._v[k] = rev + 1;
          p._t[k] = o._t?.[k] || Date.now();
        }
        if (old?.detId !== p.detId || old?.nome !== p.nome) {
          p.conf = false;
          p._v.conf = rev + 1;
        }
        if (p.conf && changes.includes("conf")) p.revisor = d.user.nome;
        if (p.numLocal) bad.push("provisório");
        if (p.num) {
          const keyNum = p.num + "|" + (p.sub || "A");
          if (owners.has(keyNum) && owners.get(keyNum) !== p.uid)
            bad.push("sub");
          if (p.mae) {
            if (
              !/^[B-Z]$/.test(p.sub) ||
              !numbers.has(p.num) ||
              !ix.has(p.mae) ||
              JSON.parse(arr[ix.get(p.mae)][width - 1]).num !== p.num ||
              !p.sub
            )
              bad.push("mae");
          } else if (!old?.num) {
            const b = JSON.parse(pr.getProperty("RES_" + p.reserva) || "null");
            if (
              !b ||
              b[1] !== d.user.id ||
              !Number.isSafeInteger(p.num) ||
              p.num < p.reserva ||
              p.num > b[0] ||
              numbers.has(p.num)
            )
              bad.push("reserva");
          }
        }
        if (
          !p.mae &&
          !p.antigo &&
          p.coleta &&
          coletas.has(p.coleta) &&
          coletas.get(p.coleta) !== p.uid
        )
          bad.push("coleta");
        if (bad.length) {
          conflicts.push({
            uid: o.uid,
            campos: Array.from(new Set(bad)),
            remote: old ? visible(old) : null,
          });
          continue;
        }
        p._op = o._op;
        p._rev = rev + 1;
        p.editor = d.user.id;
        index(p);
      }
      const line = (plant ? linhaP_ : linhaE_)(p, ++rev);
      if (line[width - 1].length > 49000)
        throw Error(
          "Ficha grande demais: " +
            o.uid +
            ". Reduza as referências antes de reenviar.",
        );
      if (i == null) {
        i = arr.length;
        ix.set(o.uid, i);
      }
      arr[i] = line;
      writes.push(() => tab.getRange(i + 2, 1, 1, width).setValues([line]));
      ack.push(o.uid);
    }
    for (const l of arr)
      if (+l[1] > desde) rows.push([+l[1], key, l[width - 1]]);
  }
  pr.setProperty("REV", String(rev));
  writes.forEach((f) => f());
  SpreadsheetApp.flush();
  rows.sort((a, b) => a[0] - b[0]);
  const page = rows.slice(0, 400),
    out = {
      conflicts,
      ack,
      plantas: [],
      eventos: [],
      agora: page.length ? page[page.length - 1][0] : rev,
      mais: rows.length > 400,
    };
  function visible(obj) {
    if (!d.user.curador) {
      for (const k of [
        "lat",
        "lng",
        "alt",
        "prec",
        "local",
        "ucs",
        "nota",
        "paginas",
        "sons",
        "doador",
      ])
        delete obj[k];
      if (obj.restrita) {
        delete obj.mun;
        obj.fotos = [];
        delete obj.pn;
        delete obj.pedido;
      }
    }
    return obj;
  }
  for (const x of page) out[x[1]].push(visible(JSON.parse(x[2])));
  out.confirmadas = rows
    .filter((x) => x[1] === "plantas" && ack.includes(JSON.parse(x[2]).uid))
    .map((x) => visible(JSON.parse(x[2])));
  return out;
}

function pasta_() {
  return DriveApp.getFolderById(props_().getProperty("PASTA"));
}
function id_(x) {
  if (!/^[\w-]{8,64}$/.test(x || "")) throw Error("Foto inválida.");
  return x;
}
function foto_(d) {
  var n = id_(d.id),
    t = /^(image\/(jpeg|png|webp)|audio\/[\w.+-]+)$/.test(d.tipo || "")
      ? d.tipo
      : "image/jpeg",
    p = pasta_();
  if (p.getFilesByName(n).hasNext()) return {};
  p.createFile(Utilities.newBlob(Utilities.base64Decode(d.b64), t, n));
  return {};
}
function verfoto_(d) {
  if (!d.user.curador) {
    const tab = plan_().getSheetByName("Plantas"),
      n = tab.getLastRow() - 1;
    if (
      n <= 0 ||
      !tab
        .getRange(2, CAB_P.length, n, 1)
        .getValues()
        .some((l) => {
          const p = JSON.parse(l[0]);
          return !p.restrita && p.fotos?.includes(d.id);
        })
    )
      throw Error("Mídia restrita.");
  }
  var f = pasta_().getFilesByName(id_(d.id));
  if (!f.hasNext()) throw Error("Foto ainda não enviada.");
  var b = f.next().getBlob();
  return {
    tipo: b.getContentType(),
    b64: Utilities.base64Encode(b.getBytes()),
  };
}
/* A chave do Pl@ntNet fica só aqui. */
function plantnet_(d) {
  var k = props_().getProperty("PLANTNET");
  if (!k) throw Error("Falta a chave do Pl@ntNet no servidor.");
  comTrava_(function () {
    var p = props_(),
      key = "PN_" + new Date().toISOString().slice(0, 10),
      n = Number(p.getProperty(key) || 0);
    if (n >= Number(p.getProperty("LIMITE_PN") || 450))
      throw Error("Limite diário do Jardim.");
    p.setProperty(key, String(n + 1));
  })();
  var fs = (d.fotos || []).slice(0, 5);
  if (!fs.length) throw Error("Nenhuma foto para enviar.");
  var B = "acervo" + Utilities.getUuid().replace(/-/g, ""),
    c = [],
    txt = function (s) {
      c = c.concat(Utilities.newBlob(s).getBytes());
    };
  fs.forEach(function (f) {
    var o =
      ["leaf", "flower", "fruit", "bark", "auto"].indexOf(f.orgao) < 0
        ? "auto"
        : f.orgao;
    txt(
      "--" +
        B +
        '\r\nContent-Disposition: form-data; name="organs"\r\n\r\n' +
        o +
        "\r\n",
    );
  });
  fs.forEach(function (f, i) {
    txt(
      "--" +
        B +
        '\r\nContent-Disposition: form-data; name="images"; filename="foto' +
        i +
        '.jpg"\r\nContent-Type: image/jpeg\r\n\r\n',
    );
    c = c.concat(Utilities.base64Decode(f.b64));
    txt("\r\n");
  });
  txt("--" + B + "--\r\n");
  var r = UrlFetchApp.fetch(
      "https://my-api.plantnet.org/v2/identify/all?include-related-images=true&no-reject=false&nb-results=10&lang=pt&api-key=" +
        encodeURIComponent(k),
      {
        method: "post",
        contentType: "multipart/form-data; boundary=" + B,
        payload: c,
        muteHttpExceptions: true,
      },
    ),
    q = r.getResponseCode();
  if (q === 404) return { resposta: { results: [] } };
  if (q === 429)
    throw Error("O limite de hoje do Pl@ntNet acabou. Amanhã volta.");
  if (q === 401 || q === 403)
    throw Error("O Pl@ntNet recusou a chave do Jardim.");
  if (q !== 200) throw Error("O Pl@ntNet não respondeu agora (" + q + ").");
  var j = JSON.parse(r.getContentText());
  return {
    resposta: {
      remainingIdentificationRequests: j.remainingIdentificationRequests,
      results: (j.results || []).map(function (x) {
        var s = x.species || {};
        return {
          score: x.score,
          species: {
            scientificNameWithoutAuthor: s.scientificNameWithoutAuthor,
            family: {
              scientificNameWithoutAuthor: (s.family || {})
                .scientificNameWithoutAuthor,
            },
            commonNames: (s.commonNames || []).slice(0, 2),
          },
          images: (x.images || []).slice(0, 6).map(function (i) {
            return {
              organ: i.organ,
              url: { m: (i.url || {}).m },
              citation:
                i.citation || [i.author, i.license].filter(String).join(", "),
            };
          }),
        };
      }),
    },
  };
}
