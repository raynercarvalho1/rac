/* Dia a Dia RAC — registros e ícones por categoria (padrão global; docs/design-system.md, "Registros e ícones por categoria").
   Carregada em toda página, antes de js/app.js. Mora aqui só o DESENHO (um ícone SVG por categoria, caixa de 40 px, tom suave) e o decorador que põe o ícone no começo de cada
   registro das listas; a REGRA (qual categoria vale para um registro) é NUCLEO.catDe (nucleo.js), a partir dos metadados reais do registro, nunca do título; as cores
   são os tokens --rac-cat-* de css/rac.css. Sem dependência e sem tela própria: não lê banco, não grava nada e não muda o que cada módulo mostra.
   Como uma lista entra no padrão (as três formas, da mais simples à mais precisa):
     1. nada a fazer: toda <ul class="wl"> dentro de uma página com categoria na rota (campo "cat" de js/rotas.js) ganha o ícone dessa categoria;
     2. data-cat="<categoria>" na lista (ou "none" para uma lista densa, sem ícone nem cartão: <ul class="wl denso">);
     3. data-cat="<categoria>" no <li> quando o registro tem categoria própria (vem de NUCLEO.catDe). */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  /* traços de 24×24, estilo do registro de rotas (traço 2, pontas redondas); "preenchido" = só o animais (a pata) */
  var ICONES = {
    saude: ["M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z", "M3.2 12h6.3l.5-1 2 4.5 2-7 1.5 3.5h5.3"],
    esportes: ["M22 12h-2.5a2 2 0 0 0-1.9 1.5l-2.4 8.4a.25.25 0 0 1-.5 0L9.2 2.2a.25.25 0 0 0-.5 0L6.4 10.5A2 2 0 0 1 4.5 12H2"],
    animais: { cheio: true, formas: ["ellipse:6,10,2,2.6", "ellipse:10,5.8,2,2.6", "ellipse:14.5,5.8,2,2.6", "ellipse:18.5,10,2,2.6", "path:M12 11.5c-3 0-6 4.2-6 6.4 0 1.6 1.3 2.4 2.8 2.4 1.2 0 2-.6 3.2-.6s2 .6 3.2.6c1.5 0 2.8-.8 2.8-2.4 0-2.2-3-6.4-6-6.4z"] },
    educacao: ["M3 8l9-4 9 4-9 4z", "M7 10.5V15c0 1.4 2.2 3 5 3s5-1.6 5-3v-4.5M21 8v6"],
    financas: ["M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1", "M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"],
    compras: ["M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6", "circle:10,20,1.2", "circle:17,20,1.2"],
    veiculos: ["M5 16V11.5L7 6.5h10l2 5V16", "M3.5 11.5h17V16h-17z", "circle:7.5,16.5,1.4", "circle:16.5,16.5,1.4"],
    agenda: ["rect:3,4,18,18,2", "M8 2v4M16 2v4M3 10h18", "M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"],
    documentos: ["M7 3h7l5 5v13H7z", "M14 3v5h5M10 13h6M10 17h6"],
    carreira: ["rect:3,7.5,18,12,2", "M9 7.5V5h6v2.5M3 13h18M11 13v2h2v-2"],
    familia: ["M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"],
    sistema: ["circle:12,12,3", "M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"],
    neutro: ["circle:12,12,3.2", "circle:12,12,8.5"]
  };
  function catEl(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]); return e; }
  function catForma(def, cheio) {
    var m = /^(path|ellipse|circle|rect):(.*)$/.exec(def), t = m ? m[1] : "path", v = m ? m[2] : def, n;
    if (t === "path") return catEl("path", { d: v });
    n = v.split(",");
    if (t === "circle") return catEl("circle", { cx: n[0], cy: n[1], r: n[2] });
    if (t === "ellipse") return catEl("ellipse", { cx: n[0], cy: n[1], rx: n[2], ry: n[3] });
    return catEl("rect", { x: n[0], y: n[1], width: n[2], height: n[3], rx: n[4] || 0 });
  }
  /* o SVG de uma categoria (sem a caixa) */
  function catSvg(chave) { return catDesenho(ICONES[chave] || ICONES.neutro); }
  function catDesenho(d) {
    var cheio = !!(d && d.cheio), formas = cheio ? d.formas : d, s = catEl("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }), i;
    s.setAttribute("fill", cheio ? "currentColor" : "none"); if (!cheio) { s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); }
    for (i = 0; i < formas.length; i++) s.appendChild(catForma(formas[i], cheio));
    return s;
  }
  /* a caixa de 40 px com o ícone (a cor vem do data-cat, por CSS); decorativa: o texto do registro já diz o que é */
  function catIcone(chave) {
    var c = ICONES[chave] ? chave : "neutro", b = document.createElement("span");
    b.className = "rac-cat-ico"; b.setAttribute("data-cat", c); b.setAttribute("aria-hidden", "true"); b.appendChild(catSvg(c)); return b;
  }
  /* como cada lista conhecida se comporta (uma tabela só; o resto do site não precisa saber): denso = linhas de dados (conta, ficha, jogos, fatos): sem cartão e sem ícone;
     compacto = histórico e atividade: cartão menor; sem = cartão sem ícone de categoria (a linha já traz o seu próprio: status, logotipo, miniatura). */
  var MODOS = {
    denso: ["alconta", "ccconta", "ccdocs", "cadtxt", "cadficha", "hjfontes", "hjitens", "tabjogos", "ecfatos", "ecpontos", "buscares", "inbc-msgs", "nlpesos"],
    compacto: ["hjhist", "iahist", "abhist", "nlguard"],
    sem: ["sissaude", "agl", "proxl", "wtimes", "rumores"]
  };
  function catTem(ul, nomes) { var i; for (i = 0; i < nomes.length; i++) if ((" " + ul.className + " ").indexOf(" " + nomes[i] + " ") >= 0) return true; return false; }
  function catClasse(ul, c) { if ((" " + ul.className + " ").indexOf(" " + c + " ") < 0) ul.className += " " + c; }
  /* a categoria padrão da página aberta, do campo "cat" do registro de rotas (js/rotas.js) */
  function catRotaPadrao() {
    var h = (location.hash || "").replace(/^#/, "").split("/")[0], r = window.ROTAS && window.ROTAS[h];
    return r && r.cat ? r.cat : "";
  }
  /* categoria de quem contém a lista (o componente da Minha Casa traz a do seu domínio: Compras, Saúde…); "neutro" ali = segue a regra da rota */
  function catDoContorno(ul) { var e = ul.parentNode, v; while (e && e.getAttribute) { v = e.getAttribute("data-cat"); if (v && v !== "neutro") return v; e = e.parentNode; } return ""; }
  /* decora os registros de uma raiz: <ul class="wl"> (a lista padrão do site) e a lista do Design System (rac-lista) */
  var SEL = "ul.wl, ul.rac-lista";
  function catDecorar(raiz) {
    var listas, i, j, ul, li, padrao, cat, kids, k, ja, host;
    if (!raiz || !raiz.querySelectorAll) return;
    catRegistrosProprios(raiz); catLinhasDoDS(raiz); catTabelas(raiz); catTextos(raiz);
    padrao = catRotaPadrao(); listas = raiz.querySelectorAll(SEL);
    for (i = 0; i < listas.length; i++) {
      ul = listas[i];
      if (catTem(ul, MODOS.denso)) catClasse(ul, "denso"); if (catTem(ul, MODOS.compacto)) catClasse(ul, "compacto"); if (catTem(ul, MODOS.sem)) ul.setAttribute("data-cat", "none");
      if (ul.getAttribute("data-cat") === "none" || /(^|\s)denso(\s|$)/.test(ul.className)) continue;
      kids = ul.children;
      for (j = 0; j < kids.length; j++) {
        li = kids[j]; if (li.tagName !== "LI") continue;
        if (li.getAttribute("data-cat") === "none") continue;
        /* na lista do Design System a linha inteira é o <a>/<div class="rac-linha-item">: o ícone entra DENTRO dela; já tem ícone próprio (rac-linha-ico) = fica como está */
        host = /(^|\s)rac-lista(\s|$)/.test(ul.className) ? li.firstElementChild : li; if (!host) continue;
        ja = false; for (k = host.firstElementChild; k && !ja; k = k.nextElementSibling) ja = /(^|\s)(rac-cat-ico|rac-linha-ico)(\s|$)/.test(k.className || ""); if (ja) continue;   /* a linha já tem ícone (o dela ou o da categoria): não repete */
        if (host !== li && !/(^|\s)rac-linha-item(\s|$)/.test(host.className || "")) continue;
        cat = li.getAttribute("data-cat") || ul.getAttribute("data-cat") || catDoContorno(ul) || padrao || "neutro";
        host.insertBefore(catIcone(cat), host.firstChild); if (!/(^|\s)rac-reg(\s|$)/.test(li.className)) li.className += (li.className ? " " : "") + "rac-reg";
      }
    }
  }
  /* registros próprios que não são <ul class="wl">: cada módulo desenha a sua linha (nota e produto do Mercado, nota do Fiscal, item de estudo, registro do Knowledge, aniversário…).
     Mesmo cartão e mesmo ícone das listas. Cada entrada: seletor do registro; "resumo" = o ícone entra no <summary> e o cartão é o <details>; "depois" = o ícone entra depois desse filho
     (a caixa de marcar); "so" = só conta se tiver esse filho; "cat" = categoria fixa da família (a categoria real do registro vem do data-cat que o módulo põe, ex.: a do produto). */
  var PROPRIOS = [
    { sel: ".plst > .plr", cat: "compras" },
    { sel: "details.mknota > summary", resumo: true, so: ".when", cat: "compras" },
    { sel: "ul.fxlista > li > details > summary", resumo: true, cat: "financas" },
    { sel: ".exl > label", depois: "input", cat: "educacao" },
    { sel: ".kn-item", cat: "sistema" },
    { sel: ".bdrow", cat: "agenda" }
  ];
  function catPrimeiroIcone(el, depois) { var k = depois ? el.querySelector(":scope > " + depois) : null; k = k ? k.nextElementSibling : el.firstElementChild; return !!k && /(^|\s)rac-cat-ico(\s|$)/.test(k.className || ""); }
  function catRegistrosProprios(raiz) {
    var n, i, lista, el, cartao, ico, ref, cat, regra;
    for (n = 0; n < PROPRIOS.length; n++) {
      regra = PROPRIOS[n]; lista = raiz.querySelectorAll(regra.sel);
      for (i = 0; i < lista.length; i++) {
        el = lista[i]; cartao = regra.resumo ? el.parentNode : el;
        if (regra.so && !el.querySelector(regra.so)) continue;
        if (catPrimeiroIcone(el, regra.depois)) continue;
        cat = cartao.getAttribute("data-cat") || el.getAttribute("data-cat") || regra.cat; ico = catIcone(cat);
        ref = regra.depois ? el.querySelector(":scope > " + regra.depois) : null;
        if (ref) el.insertBefore(ico, ref.nextSibling); else el.insertBefore(ico, el.firstChild);
        if (!/(^|\s)rac-reg(\s|$)/.test(cartao.className)) cartao.className += (cartao.className ? " " : "") + "rac-reg";
      }
    }
  }
  /* linha do Design System (.rac-linha-item, vinda de rkLista ou desenhada pelo módulo): o dado da direita é um VALOR (dinheiro, medida, contagem)? fica na coluna da direita;
     é data, hora ou situação? vai para a linha de cima, com o ícone, e o título ocupa a largura toda (no celular e no tablet vertical; o CSS decide) */
  var CAT_VALOR = /(R\$|US\$|€)\s?[\d.,]+|^[−+\-]?\d[\d.,]*\s?(km|kg|g|ml|l|min|h|%|un|bpm|kcal)?$/i;
  function catLinhasDoDS(raiz) {
    var linhas = raiz.querySelectorAll(".rac-linha-item"), i, m, k;
    for (i = 0; i < linhas.length; i++) {
      if (/(^|\s)rac-linha-item--cima(\s|$)/.test(linhas[i].className)) continue;
      m = null; for (k = linhas[i].firstElementChild; k && !m; k = k.nextElementSibling) if (/(^|\s)rac-linha-meta(\s|$)/.test(k.className || "")) m = k;
      if (m && !CAT_VALOR.test((m.textContent || "").trim())) linhas[i].className += " rac-linha-item--cima";
    }
  }
  /* colunas numéricas das tabelas (dinheiro, medida, percentual, contagem): alinhadas à direita; o cabeçalho acompanha a coluna */
  var CAT_NUM = /^[−+\-]?\s?((R\$|US\$|€)\s?)?\d[\d.,]*\s?(%|km|kg|g|ml|l|min|h|un|bpm|kcal|\/un|\/kg)?$/i;
  function catTabelas(raiz) {
    var tabs = raiz.querySelectorAll("table"), t, linhas, c, i, j, todas, cel, n;
    for (t = 0; t < tabs.length; t++) {
      linhas = tabs[t].querySelectorAll("tbody tr"); if (!linhas.length) continue;
      n = linhas[0].children.length;
      for (c = 0; c < n; c++) {
        todas = true; for (i = 0; i < linhas.length && todas; i++) { cel = linhas[i].children[c]; if (!cel) { todas = false; break; } j = (cel.textContent || "").trim(); if (j && j !== "–" && j !== "—" && !CAT_NUM.test(j)) todas = false; }
        if (!todas) continue;
        for (i = 0; i < linhas.length; i++) { cel = linhas[i].children[c]; if (cel && !/(^|\s)num(\s|$)/.test(cel.className)) cel.className += (cel.className ? " " : "") + "num"; }
        cel = tabs[t].querySelectorAll("thead tr")[0]; cel = cel && cel.children[c]; if (cel && !/(^|\s)num(\s|$)/.test(cel.className)) cel.className += (cel.className ? " " : "") + "num";
      }
    }
  }
  /* observa a área principal: os módulos desenham depois de ler o banco, então a decoração roda de novo quando a página muda (junta várias mudanças numa só) */
  var alvo = null, ocupado = false;
  function catAgendar() { if (ocupado) return; ocupado = true; try { catDecorar(alvo); } finally { ocupado = false; } }
  function catIniciar() {
    alvo = document.querySelector("main"); if (!alvo) return;
    catDecorar(alvo);
    if (window.MutationObserver) new MutationObserver(catAgendar).observe(alvo, { childList: true, subtree: true });
    window.addEventListener("hashchange", catAgendar);
  }
  /* o ícone de um registro, a partir dos seus metadados reais (NUCLEO.catDe): é o que os módulos chamam */
  function catDeMeta(meta) { return catIcone(window.NUCLEO ? window.NUCLEO.catDe(meta) : "neutro"); }
  /* Emoji -> categoria do Design System: SVG para os dois papéis (RAC Tech, 05/12/2026); emoji sem par continua como emoji. */
  var EMOJI_CAT = {
    "🛒": "compras", "🏪": "compras", "🏠": "familia", "🐾": "animais", "🐶": "animais", "🍼": "familia", "👶": "familia", "👥": "familia",
    "💼": "carreira", "🧳": "carreira", "🚗": "veiculos", "🚙": "veiculos", "🛵": "veiculos", "⛽": "veiculos",
    "🎓": "educacao", "📚": "educacao", "📄": "documentos", "📎": "documentos", "🧾": "documentos", "📝": "documentos", "🗒️": "documentos", "🔗": "documentos",
    "📅": "agenda", "🎂": "agenda", "📌": "agenda", "❤️": "saude", "💊": "saude", "🏥": "saude", "⚖️": "saude", "🏃": "esportes", "🏋️": "esportes",
    "💰": "financas", "💸": "financas", "🛟": "sistema", "⚙️": "sistema"
  };
  function catEmoji(em) {
    var k = EMOJI_CAT[em];
    return k ? catIcone(k) : document.createTextNode(em);
  }
  /* Emoji no começo de um botão, aba, título ou etiqueta vira ícone de linha do mesmo tamanho do texto (validação de design, 30/12/2026). Só o que está NA TELA muda: o texto no código,
     os dados e os títulos escritos pelo dono ficam como estão; emoji sem par aqui (carinhas da Saúde, 🎉) continua emoji. */
  var TRACOS = {
    ia: ["M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z", "M19 16v4M17 18h4"],
    alerta: ["M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z", "M12 9.5v4M12 17h.01"],
    ajustes: ["M4 7h10M18 7h2M4 17h2M10 17h10", "circle:16,7,2", "circle:8,17,2"],
    busca: ["circle:11,11,7", "M20.5 20.5l-4.6-4.6"],
    anexo: ["M20 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.6 1.6 0 0 1-2.3-2.3l7.8-7.8"],
    tempo: ["circle:12,12,9", "M12 7v5l3.5 2"],
    ceu: ["circle:8.5,8.5,3.5", "M8.5 1.8v1.4M1.8 8.5h1.4M3.8 3.8l1 1M13.2 3.8l-1 1", "M9 20h8.5a3.8 3.8 0 0 0 .4-7.6A5.5 5.5 0 0 0 7.6 14 3 3 0 0 0 9 20z"],
    chuva: ["M7 15.5h10a4 4 0 0 0 .4-8A6 6 0 0 0 6 8.8a3.4 3.4 0 0 0 1 6.7z", "M8.5 18.5l-1 2.5M12.5 18.5l-1 2.5M16.5 18.5l-1 2.5"],
    camera: ["M4 7.5h3.2L9 5h6l1.8 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1z", "circle:12,13,3.5"],
    celular: ["rect:7,2.5,10,19,2", "M11 18.5h2"],
    cadeado: ["rect:5,10.5,14,10,2", "M8 10.5V7.5a4 4 0 0 1 8 0v3"],
    feito: ["circle:12,12,9", "M8 12.3l2.8 2.7L16 9.5"],
    lugar: ["M12 21.5s7-6.2 7-11.5a7 7 0 0 0-14 0c0 5.3 7 11.5 7 11.5z", "circle:12,10,2.5"],
    raio: ["M13 2.5 5 13.5h6l-1 8 8-11h-6z"],
    carta: ["rect:3,5,18,14,2", "M3.5 7l8.5 6 8.5-6"],
    som: ["M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z", "M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"],
    livro: ["M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z", "M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"],
    caixa: ["M4 13.5 6.5 5h11L20 13.5V19H4z", "M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20"],
    exame: ["M9 3h6M10 3v6l-5 9.5A1.7 1.7 0 0 0 6.5 21h11a1.7 1.7 0 0 0 1.5-2.5L14 9V3", "M7.5 15h9"],
    vacina: ["M14.5 4.5l5 5M17 2.5 21.5 7M16 8l-8.5 8.5-3 .5.5-3L13.5 5.5M4.5 17 2.5 21.5M9 10l2.5 2.5"],
    mala: ["rect:4,8,16,12,2", "M9 8V5h6v3M9 12v4M15 12v4"],
    bola: ["circle:12,12,9", "M6 5.5a9 9 0 0 1 0 13M18 5.5a9 9 0 0 0 0 13"],
    bomba: ["M5 20.5V5.5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v15M3.5 20.5h12", "M5 10h9M14 12.5h1.5a1.5 1.5 0 0 1 1.5 1.5v2.5a1.5 1.5 0 0 0 3 0V9l-3-3"],
    componente: ["rect:4,4,7,7,1.5", "rect:13,4,7,7,1.5", "rect:4,13,7,7,1.5", "M16.5 13v7M13 16.5h7"]
  };
  var EMOJI_TRACO = { "✨": "ia", "⚠": "alerta", "⚙": "ajustes", "🔎": "busca", "🔍": "busca", "📎": "anexo", "⏳": "tempo", "⛅": "ceu", "☔": "chuva", "📷": "camera", "📱": "celular", "🔒": "cadeado",
    "✅": "feito", "📍": "lugar", "⚡": "raio", "✉": "carta", "🔊": "som", "📚": "livro", "📥": "caixa", "🔬": "exame", "💉": "vacina", "🧳": "mala", "⚾": "bola", "🧩": "componente", "⛽": "bomba" };
  var EMOJI_INICIO = /^\s*((?:[\uD83C-\uD83E][\uDC00-\uDFFF]|[\u231A-\u27BF\u2B50])\uFE0F?)\s*/;
  var SEL_TXT = "button, summary, summary > span, a.rac-btn, a.ghostbtn, a.btn, .seg a, .rac-chip, .rh-chip, .rac-alerta-ico, .rac-info-ico, .rac-selo > span, .oli-ico, .wico, .pnico, .tl-icone, .hbl, .agico, .sisdot, .hjdef, .rac-t-legenda, .rac-estado > .rac-t-texto, h2, h3";
  function catTextos(raiz) {
    var l = raiz.querySelectorAll(SEL_TXT), i, no, m, k, s;
    for (i = 0; i < l.length; i++) {
      no = l[i].firstChild; if (!no || no.nodeType !== 3) continue;
      m = EMOJI_INICIO.exec(no.data); if (!m) continue;
      k = m[1].replace("\uFE0F", ""); k = EMOJI_TRACO[k] ? TRACOS[EMOJI_TRACO[k]] : ICONES[EMOJI_CAT[k] || EMOJI_CAT[k + "\uFE0F"]]; if (!k) continue;
      s = document.createElement("span"); s.className = "rac-ico-txt"; s.setAttribute("aria-hidden", "true"); s.appendChild(catDesenho(k));
      no.data = no.data.slice(m[0].length); if (!no.data && !no.nextSibling) s.className += " rac-ico-txt--so";   /* só o ícone: sem o respiro do texto */
      l[i].insertBefore(s, no);
    }
  }
  window.RACcat = { textos: catTextos, emoji: catEmoji, deMeta: catDeMeta, icone: catIcone, svg: catSvg, decorar: catDecorar, categoriaDaRota: catRotaPadrao, ICONES: ICONES };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", catIniciar); else catIniciar();
})();
