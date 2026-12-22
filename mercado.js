/* Aba Mercado do Dia a Dia RAC: controle de compras do mercado, privado.
   Os dados ficam no Supabase do Rayner; só quem faz login vê alguma coisa (RLS no banco).
   A chave abaixo é a publicável, feita para ficar no site; a segurança vem das regras do banco.
   Bibliotecas (supabase-js e SheetJS) só carregam quando a aba é aberta. */
(function () {
  /* o cliente do Supabase, o endereço e a chave pública moram na camada de dados (js/dados.js, Fase 2 · A1): o Mercado usa a mesma instância do site */
  var XLSX_JS = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  var PCT = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

  var sb = null, user = null, rows = null, loadingRows = null, mig046 = null; /* null = ainda não sei; true/false = o banco tem (ou não) a migration 046 */
  var st = { mes: null, q: "", prod: null, ord: { k: "var", d: -1 }, pmes: "" };

  /* ---------- utilidades ---------- */
  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false) return;
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else e.setAttribute(k, v);
    });
    (function add(list) {
      list.forEach(function (c) {
        if (c === null || c === undefined || c === false) return;
        if (Array.isArray(c)) { add(c); return; }
        e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
      });
    })(Array.prototype.slice.call(arguments, 2));
    return e;
  }
  function panel(title, sub) {
    var p = h("div", { class: "panel" });
    if (title) p.appendChild(h("h2", { text: title }));
    if (sub) p.appendChild(h("p", { class: "sub", style: "margin:-6px 0 12px", text: sub }));
    return p;
  }
  /* número que leva ao resultado (kLigar, app.js); sem ele, fica como antes */
  function kLig(el, ir) { return typeof kLigar === "function" ? kLigar(el, ir) : el; }
  function norm(t) { return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function money(v) { return BRL.format(v || 0); }
  function mesKey(iso) { return iso.slice(0, 7); }
  function mesNome(k) { var p = k.split("-"); return MESES[+p[1] - 1] + " " + p[0]; }
  function mesCurto(k) { var p = k.split("-"); return MESES[+p[1] - 1].slice(0, 3) + "/" + p[0].slice(2); }
  function dataBR(iso) { var p = iso.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function sum(arr, f) { return arr.reduce(function (a, x) { return a + (f ? f(x) : x); }, 0); }
  function groupBy(arr, f) { var m = {}; arr.forEach(function (x) { var k = f(x); (m[k] = m[k] || []).push(x); }); return m; }
  function loadScript(src) {
    return new Promise(function (res, rej) {
      if (document.querySelector('script[src="' + src + '"]')) { res(); return; }
      var s = document.createElement("script"), h = window.RACnucleo && window.RACnucleo.SRI_LIBS[src]; if (h) { s.integrity = h; s.crossOrigin = "anonymous"; } s.src = src; s.onload = res; s.onerror = function () { rej(new Error("não carregou " + src)); };
      document.head.appendChild(s);
    });
  }
  function client() {
    if (sb) return Promise.resolve(sb);
    return window.RACdados.cliente().then(function (c) { sb = c; return sb; });
  }
  function root() { return document.getElementById("mercado-view"); }
  function msg(text) { var r = root(); r.innerHTML = ""; r.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: text }))); }

  /* ---------- entrada: chamada pelo roteador do site ---------- */
  function render(sub, arg) {
    msg("Carregando…");
    client().then(function (c) { return c.auth.getSession(); }).then(function (r) {
      user = r.data && r.data.session && r.data.session.user;
      if (!user) { drawLogin(sub, arg); return; }
      ligarAtualizar();
      return loadRows().then(function () { return sub === "" || sub === "central" || sub === "categoria" || sub === "produto" || sub === "estabelecimento" || sub === "area" || sub === "painel" || sub === "categorias" ? loadOnline() : null; }).then(function () { drawApp(sub, arg); reler(sub, arg); });
    }).catch(function (e) { msg("Não consegui abrir o controle de mercado agora (" + (e.message || e) + ")."); });
  }

  function drawLogin(sub, arg) {
    var r = root(); r.innerHTML = "";
    var f = h("form", { class: "panel lockbox", autocomplete: "on" },
      h("div", { class: "lockic mk" }, svgCart()),
      h("h2", { text: "Central de Compras" }),
      h("p", { class: "sub", text: "Entre com a sua conta para ver as suas compras." }),
      h("input", { type: "email", id: "mk-email", placeholder: "E-mail", "aria-label": "E-mail", autocomplete: "username", required: "" }),
      h("input", { type: "password", id: "mk-pw", placeholder: "Senha", "aria-label": "Senha", autocomplete: "current-password", required: "" }),
      h("button", { type: "submit", id: "mk-enter", text: "Entrar" }),
      h("p", { class: "sub", id: "mk-msg", role: "status" }));
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var b = document.getElementById("mk-enter"), m = document.getElementById("mk-msg");
      b.disabled = true; m.textContent = "Entrando…";
      sb.auth.signInWithPassword({ email: document.getElementById("mk-email").value.trim(), password: document.getElementById("mk-pw").value })
        .then(function (res) {
          b.disabled = false;
          if (res.error) { m.textContent = /invalid/i.test(res.error.message) ? "E-mail ou senha incorretos." : "Não consegui entrar: " + res.error.message; return; }
          render(sub, arg);
        });
    });
    r.appendChild(f);
  }

  /* Todas as linhas da visão "compras" (um item por linha), em páginas de 1000 */
  /* lê as linhas sem mexer na memória (quem guarda é loadRows ou a releitura); a ordem por id desempata as páginas: nenhuma linha some nem se repete entre uma página e outra */
  function lerLinhas() {
    var out = [];
    function page(from) {
      var cols = "id,nota_id,data,mes,mercado,numero,forma_pagamento,categoria,descricao,produto,produto_id,quantidade,unidade,valor_unitario,valor_total,desconto,observacao";
      return sb.from("compras").select(mig046 === false ? cols : cols + ",subcategoria")
        .order("data", { ascending: true }).order("id", { ascending: true }).range(from, from + 999)
        .then(function (r) {
          /* antes da migration 046 a coluna subcategoria não existe: tenta de novo sem ela (o Mercado continua funcionando) */
          if (r.error && mig046 !== false && /subcategoria/i.test(r.error.message || "")) { mig046 = false; return page(from); }
          if (r.error) throw new Error(r.error.message);
          if (mig046 === null) mig046 = true;
          out = out.concat(r.data || []);
          return (r.data || []).length === 1000 ? page(from + 1000) : out;
        });
    }
    return page(0).then(function (d) {
      d.forEach(function (x) { x.categoria = catOf(x.categoria); x.valor_total = +x.valor_total; x.valor_unitario = +x.valor_unitario; x.quantidade = +x.quantidade; x.desconto = +x.desconto; x.mk = mesKey(x.data); x.nota = x.data + "|" + x.mercado + "|" + (x.numero || ""); });
      return d;
    });
  }
  /* quando cada fonte foi lida e a "assinatura" do que veio (para a releitura saber se algo mudou) */
  var lidoEm = { notas: 0, online: 0, assNotas: "", assOnline: "" };
  function assinaturaNotas(d) { return JSON.stringify((d || []).map(function (x) { return [x.id, x.data, x.mercado, x.numero, x.produto, x.categoria, x.subcategoria || null, x.quantidade, x.unidade, x.valor_unitario, x.valor_total, x.desconto]; })); }
  function usarLinhas(d) { rows = d; lidoEm.notas = Date.now(); lidoEm.assNotas = assinaturaNotas(d); }
  function loadRows(force) {
    if (rows && !force) return Promise.resolve(rows);
    if (loadingRows && !force) return loadingRows;
    loadingRows = lerLinhas().then(function (d) { usarLinhas(d); loadingRows = null; return rows; }, function (e) { loadingRows = null; throw e; });
    return loadingRows;
  }

  /* ---------- casca: abas internas e sair ---------- */
  var VIEWS = [["central", "Central"], ["painel", "Painel do Mercado"], ["precos", "Preços"], ["consumo", "Consumo"], ["comparar", "Comparar"], ["alertas", "Alertas"], ["radar", "Radar"], ["notas", "Notas"], ["produtos", "Produtos"], ["importar", "Adicionar nota"], ["categoria", "Categoria"], ["produto", "Produto"], ["estabelecimento", "Estabelecimento"], ["area", "Área de consumo"], ["categorias", "Gestão de categorias"], ["resumo", "Resumo"], ["porcategoria", "Categorias"], ["comparames", "Comparar com o mês anterior"], ["integridade", "Conferir integridade"]];   /* rotas válidas; os rótulos da navegação ficam em ABAS e menuMais */
  /* navegação (07/12/2026, pedido do dono): 4 abas fixas + "⋯ Mais"; toda outra tela tem "‹ Voltar" (volta à tela anterior da Central, ou ao Resumo) */
  var ABAS = [["resumo", "Resumo", { resumo: 1, comparames: 1 }], ["porcategoria", "Categorias", { porcategoria: 1, categoria: 1 }], ["precos", "Produtos", { precos: 1, produto: 1 }], ["notas", "Notas", { notas: 1 }]];
  var HIST = [];
  function voltar() { HIST.pop(); var ant = HIST.pop() || "#mercado/resumo"; if (location.hash === ant) { var p = ant.split("/"); drawApp(p[1], p.slice(2).join("/") || undefined); } else location.hash = ant; }
  function menuMais(v, arg) {
    var N = NU(), itens = [["central", "Análise detalhada"]], d = h("details", { class: "mk-mais" }), lista = h("div", { class: "mk-mais-lista" });
    if (ehProprietario()) {
      var cfg = areaCfg(), R = N.arResumo(centralDados().compras, cfg, {}), qtd = {}; R.areas.forEach(function (a) { qtd[a.id] = a.itens; });
      cfg.areas.forEach(function (a) { if (qtd[a.id]) itens.push(["area/" + a.id, "Área: " + a.nome]); });
      if (R.semArea.itens) itens.push(["area/nao-classificados", "Não classificados (" + R.semArea.itens + ")"]);
    }
    itens.push(["consumo", "Consumo"], ["comparar", "Comparar períodos"], ["produtos", "Organizar produtos (renomear e juntar)"]);
    if (ehDono()) { var n = alContar(); itens.push(["alertas", "Alertas" + (n ? " (" + n + ")" : "")], ["radar", "Radar de preços"]); }
    if (ehProprietario()) itens.push(["categorias", "⚙ Gestão de categorias"]);
    itens.push(["integridade", "Conferir repetidas e inconsistências"]);
    var atual = v + (v === "area" ? "/" + arg : ""), ativo = itens.some(function (x) { return x[0] === atual; }) || v === "estabelecimento" || v === "importar" || v === "painel";
    d.appendChild(h("summary", { "aria-current": ativo ? "page" : null }, "⋯ Mais"));
    itens.forEach(function (x) { lista.appendChild(h("a", { href: "#mercado/" + x[0], "aria-current": x[0] === atual ? "page" : null, text: x[1] })); });
    d.appendChild(lista); return d;
  }
  function drawApp(sub, arg) {
    if (sub === "painel" && ehProprietario()) { sub = "area"; arg = "mercado"; }   /* o Painel do Mercado é a área Mercado (docs/central-areas.md, Lote A) */
    /* categoria, produto e estabelecimento são da casa também desde 12/11/2026 (pedido do dono); o Radar, desde 16/11/2026 */
    var v = VIEWS.some(function (x) { return x[0] === sub && (x[0] !== "radar" || ehDono()) && ((x[0] !== "area" && x[0] !== "categorias") || ehProprietario()); }) ? sub : (rows.length || (onl && onl.length) ? "resumo" : "importar");
    var aqui = "#mercado/" + v + (arg ? "/" + arg : "");
    if (HIST[HIST.length - 1] !== aqui) { HIST.push(aqui); if (HIST.length > 30) HIST.shift(); }
    /* redesenhar não pode pular a rolagem: senão o 2º clique cai em outro quadro */
    var y = window.scrollY, r = root(); r.innerHTML = "";
    var nav1 = h("nav", { class: "mk-nav", "aria-label": "Central de Compras" });
    ABAS.forEach(function (x) { nav1.appendChild(h("a", { href: "#mercado/" + x[0], "aria-current": x[2][v] ? "page" : null, text: x[1] })); });
    nav1.appendChild(menuMais(v, arg));
    var add = h("a", { class: "mkadd", href: "#fiscal" }, h("span", { "aria-hidden": "true", text: "+" }), " Adicionar nota"),   /* a leitura de nota que funciona é a da Central Fiscal (XML, PDF ou foto; "Estou de acordo" lança no Mercado) */
      addPed = h("a", { class: "mkadd", href: "#alimentacao/novo" }, h("span", { "aria-hidden": "true", text: "+" }), " Adicionar pedido");
    var out = h("button", { type: "button", class: "ghostbtn", text: "Sair" });
    out.onclick = function () { sb.auth.signOut().then(function () { location.reload(); }); };
    var cab = h("div", { class: "mk-cab" }, h("div", { class: "mk-tit" }, h("div", null, h("h1", { text: "Central de Compras" }), h("span", { class: "sub", text: user.email })), out), h("div", { class: "mk-acoes" }, add, addPed));
    r.appendChild(cab); r.appendChild(nav1);
    if (!ABAS.some(function (x) { return x[0] === v; })) { var vb = h("button", { type: "button", class: "ghostbtn mk-voltar", text: "‹ Voltar" }); vb.onclick = voltar; r.appendChild(vb); }
    var body = h("div", { class: "stack" }); r.appendChild(body);
    PN.rota = v; PN.arg = arg;
    if (v === "area" || v === "central") { var na = v === "area" ? String(arg || "") : ""; PN.area = na; PN.cab = true; if (PN.areaAnt !== na) { PN.areaAnt = na; CU.estab = ""; CU.cat = ""; st.pick = null; st.kpi = null; st.kpiNota = null; } }
    else if (v === "painel") { PN.area = "mercado"; PN.cab = false; }
    /* sem notas do Mercado, as páginas de mercado ainda abrem quando há pedidos online (elas usam as compras unificadas da Central) */
    if (!rows.length && v !== "importar" && v !== "radar" && v !== "central" && v !== "resumo" && !(onl && onl.length && (v === "resumo" || v === "porcategoria" || v === "categoria" || v === "produto" || v === "estabelecimento" || v === "area" || v === "categorias"))) {
      body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty" }, "Ainda não há compras na sua conta. ", h("a", { class: "link", href: "#mercado/importar", text: "Importe o seu Excel" }), " para começar.")));
      return;
    }
    ({ resumo: viewResumo, porcategoria: viewPorCategoria, comparames: viewCompararMes, central: viewCentral, painel: viewPainel, precos: viewPrecos, consumo: viewConsumo, comparar: viewComparar, alertas: viewAlertas, radar: viewRadar, notas: viewNotas, produtos: viewProdutos, importar: viewImportar,
      area: function (b) { viewPainel(b); }, categorias: viewCategorias, integridade: viewIntegridade,
      categoria: function (b) { viewCategoria(b, arg); }, produto: function (b) { viewProduto(b, arg); }, estabelecimento: function (b) { viewEstabelecimento(b, arg); } })[v](body);
    window.scrollTo(0, y);
  }

  /* ---------- Painel ---------- */
  function semCidade(n) { return String(n || "").replace(/\s*\(.*\)$/, ""); }
  /* MOTOR ÚNICO DE PAINEL (docs/central-areas.md, "Lote A"): o Painel do Mercado é o molde de todas as áreas e da Central.
     PN.area: "mercado" | outra área | "nao-classificados" | "" (Central: todas). A fonte são as compras unificadas (notas + pedidos online, sem duplicar) reduzidas aos itens da área
     e transformadas em linhas no formato das linhas do Mercado (NUCLEO.cmLinhas). PN.cab liga o cabeçalho da área, os filtros e os períodos 12 meses e Tudo (telas de área e Central). */
  var PN = { area: "mercado", cab: false, rota: "painel", arg: "" }, pnMemo = { k: null, d: null };
  function pnReal() { return PN.area === "nao-classificados" ? "" : PN.area; }
  function pnDados() {
    var N = NU(), D = centralDados(), cfg = areaCfg(), todas = PN.area === "" && PN.cab, chave = [PN.area, PN.cab, CU.canal, CU.estab, CU.cat];
    if (pnMemo.d && pnMemo.d.D === D && pnMemo.d.cfg === cfg && pnMemo.k === JSON.stringify(chave)) return pnMemo.d;
    var base = todas ? D.compras : N.arCompras(D.compras, pnReal(), cfg), f = { canal: PN.cab ? CU.canal : "", estab: PN.cab ? CU.estab : "", categoria: PN.cab ? CU.cat : "" };
    var lista = base;
    if (f.canal || f.estab) lista = lista.filter(function (c) { return (!f.canal || c.canal === f.canal) && (!f.estab || c.estabelecimento === f.estab); });
    var linhas = N.cmFiltrar(N.cmLinhas(lista), { categoria: f.categoria }), porId = {};
    base.forEach(function (c) { porId[c.id] = c; });
    pnMemo.k = JSON.stringify(chave); pnMemo.d = { D: D, cfg: cfg, base: base, lista: lista, linhas: linhas, porId: porId }; return pnMemo.d;
  }
  function linhasPainel() { return pnDados().linhas; }
  /* a compra (unificada, reduzida à área) de uma linha: usada para abrir o detalhe com a conta, o canal e o link da nota ou do pedido */
  function compraDeLinha(x) { return pnDados().porId[x.compra || x.nota] || null; }
  function repinta() { drawApp(PN.rota, PN.arg); }
  /* filtros do motor nas telas de área e na Central: canal, estabelecimento e categoria (combinam entre si e com o período); só mostram o que existe na área */
  function filtrosPainel() {
    var N = NU(), base = pnDados().base, cx = h("div", { class: "cufiltros" }), sc = h("div", { class: "seg", role: "group", "aria-label": "Canal" });
    function refaz() { st.pick = null; st.kpiNota = null; repinta(); }
    [["", "Todas"], ["presencial", "Presenciais"], ["online", "Online"]].forEach(function (x) { var b = h("button", { type: "button", "aria-pressed": String(CU.canal === x[0]), text: x[1] }); b.onclick = function () { CU.canal = x[0]; refaz(); }; sc.appendChild(b); });
    function seletor(rot, atual, opcoes, grava) { var sl = h("select", { "aria-label": rot, class: "cusel" }, h("option", { value: "", text: rot }), opcoes.map(function (o) { return h("option", { value: o, text: o }); })); sl.value = atual; sl.onchange = function () { grava(sl.value); refaz(); }; return sl; }
    cx.appendChild(sc); cx.appendChild(seletor("Todos os estabelecimentos", CU.estab, N.cuEstabelecimentos(base), function (v) { CU.estab = v; })); cx.appendChild(seletor("Todas as categorias", CU.cat, N.cuCategorias(base), function (v) { CU.cat = v; }));
    var fr = h("div"); fr.appendChild(cx);
    if (CU.canal || CU.estab || CU.cat) { var lim = h("button", { type: "button", class: "ghostbtn", text: "Limpar filtros" }); lim.onclick = function () { CU.canal = ""; CU.estab = ""; CU.cat = ""; refaz(); }; fr.appendChild(h("div", { class: "vfil" }, lim)); }
    return fr;
  }
  /* o período do motor: no Painel e nas áreas, um mês (st.mes); nas telas de área e na Central também "12m" e "tudo" (CU.per, compartilhado com as páginas de categoria, produto e estabelecimento) */
  function rotPer() { return PN.cab && (CU.per === "12m" || CU.per === "tudo") ? (CU.per === "12m" ? "12 meses" : "todo o histórico") : MESES[+st.mes.slice(5) - 1]; }
  function viewPainel(body) {
    if (PN.cab && onl === null) { aguardarOnline(body, PN.rota, PN.arg); return; }
    var N0 = NU();
    if (PN.cab) {
      var cfg0 = areaCfg(), real0 = pnReal();
      if (PN.area !== "" && real0 && !cfg0.ids[real0]) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty" }, "Essa área não existe. Volte para a ", h("a", { class: "link", href: "#mercado/central", text: "Central" }), " ou veja a ", h("a", { class: "link", href: "#mercado/categorias", text: "Gestão de categorias" }), "."))); return; }
      if (PN.area !== "") {
        var cats0 = real0 ? Object.keys(cfg0.assoc).filter(function (k) { return cfg0.assoc[k] === real0; }).map(function (k) { return cfg0.nomes[k]; }) : [];
        body.appendChild(h("div", { class: "panel mk-areacab" }, h("span", { class: "kl", text: "Área de consumo" }), h("h2", { text: real0 ? N0.arNomeArea(cfg0, real0) : "Não classificados" }),
          h("p", { class: "sub", text: real0 ? "Só os itens destas categorias: " + (cats0.join(", ") || "nenhuma categoria associada") + ". Frete, taxas e descontos gerais de pedidos ficam só na Central." : "Itens cuja categoria ainda não tem área. Eles já entram no total da Central; associe cada categoria a uma área para vê-los num painel." }),
          h("a", { class: "link", href: "#mercado/categorias", text: "Gerenciar categorias e áreas ›" })));
      }
      if (onlAviso) body.appendChild(h("div", { class: "panel" }, h("p", { class: "sub", role: "status", text: onlAviso })));
    }
    if (!linhasPainel().length && !(PN.cab && (CU.canal || CU.estab || CU.cat))) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty" }, PN.cab ? (PN.area === "" ? "Ainda não há compras. " : "Nenhuma compra nesta área ainda. ") : "Nenhum item da área Mercado ainda. ", PN.cab && PN.area === "" ? h("a", { class: "link", href: "#fiscal", text: "Adicione uma nota" }) : h("a", { class: "link", href: "#mercado/categorias", text: "Veja a Gestão de categorias" })))); return; }
    var meses = Object.keys(groupBy(linhasPainel(), function (x) { return x.mk; })).sort();
    if (PN.cab && /^\d{4}-\d{2}$/.test(CU.per) && meses.indexOf(CU.per) >= 0) st.mes = CU.per;
    if (!st.mes || meses.indexOf(st.mes) < 0) st.mes = meses[meses.length - 1];
    var perMes = !PN.cab || !(CU.per === "12m" || CU.per === "tudo");
    var NU0 = NU(), pRange = perMes ? null : NU0.cuPeriodo(CU.per, hojeLocal());
    var doMes = linhasPainel().filter(function (x) { return perMes ? x.mk === st.mes : (!pRange.de || x.data >= pRange.de) && (!pRange.ate || x.data <= pRange.ate); });
    var i = meses.indexOf(st.mes);
    var total = sum(doMes, function (x) { return x.valor_total; });
    var notasMes = groupBy(doMes, function (x) { return x.nota; }), notas = Object.keys(notasMes).length;
    var desc = sum(doMes, function (x) { return x.desconto || 0; });
    if (st.pick && st.pick.mes !== st.mes) st.pick = null;
    /* comparação com o MESMO PERÍODO do mês anterior (hoje dia 8 → dia 1 a 8 do mês passado), em R$, % e quantidades */
    var fPer = perMes ? { de: st.mes + "-01", ate: st.mes + "-31" } : { de: pRange.de, ate: pRange.ate };
    var Nn = NU(), P = Nn.mkcMesmoDia(st.mes, hojeLocal()), nomeAnt = MESES[+P.mesAnterior.slice(5) - 1];
    var rc = perMes ? Nn.mkcResumo(Nn.mkcFiltrar(doMes, P.atual), []) : Nn.mkcResumo(doMes, []), rp = perMes ? Nn.mkcResumo(Nn.mkcFiltrar(linhasPainel(), P.anterior), []) : Nn.mkcResumo([], []);
    var rotAnt = P.anteriorInteiro ? "o mês inteiro de " + nomeAnt : "1 a " + P.diaAnterior + " de " + nomeAnt;
    function difTxt(a, b, fmt, pct) { var d = Math.round((a - b) * 100) / 100; return (d > 0 ? "▲ +" : d < 0 ? "▼ −" : "= ") + fmt(Math.abs(d)) + (pct && b > 0 && d !== 0 ? " (" + PCT.format(Math.abs(d) / b) + ")" : ""); }

    body.appendChild(ultimaCompra());   /* a última compra no topo (pedido do dono, 21/11/2026): acesso rápido, sem rolar a tela */
    var finLugar = h("div"); body.appendChild(finLugar);   /* Finanças (RAC Tech, 05/12/2026): preenchido abaixo, só na aba Central com um mês escolhido */
    var seg = h("div", { class: "seg mkmeses", role: "group", "aria-label": "Mês" });
    meses.slice(-12).forEach(function (k) {
      var b = h("button", { type: "button", "aria-pressed": k === st.mes ? "true" : "false", text: mesCurto(k) });
      b.onclick = function () { st.mes = k; if (PN.cab) CU.per = k; st.kpiNota = null; repinta(); };
      seg.appendChild(b);
    });
    if (PN.cab) [["12m", "12 meses"], ["tudo", "Tudo"]].forEach(function (x) { var b = h("button", { type: "button", "aria-pressed": String(CU.per === x[0]), text: x[1] }); b.onclick = function () { CU.per = x[0]; st.pick = null; st.kpiNota = null; repinta(); }; seg.appendChild(b); });
    var exP = blocoExportar(function () { return Nn.mkxPainel(linhasPainel(), st.mes, { hoje: hojeLocal() }); });

    /* compras do mês por mercado (quantas e quanto), usadas no número de compras e no quadro "Por mercado" */
    var porMercado = Object.entries(groupBy(Object.values(notasMes).map(function (l) { return l[0]; }), function (x) { return estabDe(x); }))
      .map(function (e) { var its = doMes.filter(function (x) { return estabDe(x) === e[0]; }); return { m: e[0], n: e[1].length, t: sum(its, function (x) { return x.valor_total; }) }; })
      .sort(function (a, b) { return b.t - a.t; });

    var gNota = !perMes ? "" : i === 0 && !rp.itens ? "primeiro mês registrado" : !rp.itens ? "sem compras em " + rotAnt : difTxt(rc.total, rp.total, money, true) + " vs " + rotAnt + " (" + money(rp.total) + ")";
    var gCls = i === 0 && !rp.itens || !rp.itens ? "" : rc.total > rp.total ? "up" : rc.total < rp.total ? "down" : "";
    /* Central (sem filtro de categoria): o gasto é o valor pago das compras, com os ajustes dos pedidos (frete, taxas, desconto geral) que não pertencem a nenhuma área; as áreas somam só os itens */
    var central = PN.cab && PN.area === "" && !CU.cat, gastoTot = total, ajCentral = 0;
    if (central) {
      var listaC = Nn.cuFiltrar(pnDados().base, { de: fPer.de, ate: fPer.ate, canal: CU.canal, estab: CU.estab }), resC = Nn.cuResumo(listaC); gastoTot = resC.total; ajCentral = resC.ajustes;
      if (perMes) { var cmpC = Nn.cuComparar(pnDados().base, { canal: CU.canal, estab: CU.estab }, st.mes, hojeLocal());
        gNota = cmpC.anterior.compras ? difTxt(cmpC.atual.total, cmpC.anterior.total, money, true) + " vs " + rotAnt + " (" + money(cmpC.anterior.total) + ")" : i === 0 ? "primeiro mês registrado" : "sem compras em " + rotAnt;
        gCls = cmpC.anterior.compras ? (cmpC.dif > 0 ? "up" : cmpC.dif < 0 ? "down" : "") : ""; }
    }
    /* Finanças (RAC Tech) na Central com um mês escolhido: o bloco absorve os números do mês (gasto, compras, itens) e as categorias, sem repetir nada abaixo (pedido do dono, 05/12/2026) */
    var fin = central && perMes;
    function cmpLinha(a, b, un1, unN) { return (P.anteriorInteiro ? "Em " + nomeAnt + " (mês inteiro)" : "Até o dia " + P.diaAnterior + " de " + nomeAnt) + ": " + b + " " + (b === 1 ? un1 : unN) + " · " + difTxt(a, b, String, false); }
    /* os quadros do topo abrem o detalhe: os três do mês mostram as compras do mês; o total mostra mês a mês */
    /* abre e fecha no lugar, sem redesenhar a página: redesenhar mexia na rolagem e o 2º clique caía em outro quadro */
    var kdet = h("div"), finDet = h("div"), kbtns = [];
    function mostrarKpi() {
      kbtns.forEach(function (x) { x[0].setAttribute("aria-pressed", String(st.kpi === x[1])); });
      kdet.innerHTML = ""; finDet.innerHTML = "";
      if (st.kpi === "mes") { var cdm = (fin ? finDet : kdet).appendChild(comprasDoMes(notasMes, total, function () { st.kpi = null; mostrarKpi(); }));
        /* chegou pelo total do Resumo: rola até a lista das compras que formam o número */
        if (st.kpiRolar) { st.kpiRolar = false; setTimeout(function () { if (cdm && cdm.scrollIntoView) cdm.scrollIntoView({ block: "start", behavior: "smooth" }); }, 60); } }
      if (st.kpi === "total") kdet.appendChild(totalPorMes(meses, function () { st.kpi = null; mostrarKpi(); }));
    }
    function abrir(qual) { return function () { st.kpi = st.kpi === qual ? null : qual; st.kpiNota = null; mostrarKpi(); }; }
    var kCompras = kpi(perMes ? "Compras no mês" : "Compras no período", String(notas), notas ? "média de " + money(total / notas) + " por compra" : "", "", abrir("mes"), st.kpi === "mes");
    if (perMes) kCompras.appendChild(h("span", { class: "kn", text: cmpLinha(rc.compras, rp.compras, "compra", "compras") }));
    kCompras.appendChild(h("div", { class: "kmerc" }, porMercado.map(function (x) { return h("span", { text: semCidade(x.m).split(" ")[0] + " " + x.n }); })));
    var kItens = kpi("Itens comprados", String(doMes.length), desc ? money(desc) + " em descontos" : "sem descontos registrados", "", abrir("mes"), st.kpi === "mes");
    if (perMes) kItens.appendChild(h("span", { class: "kn", text: cmpLinha(rc.itens, rp.itens, "item", "itens") }));
    var kCanal = null, kGasto = kpi(perMes ? "Gasto em " + mesNome(st.mes) : CU.per === "12m" ? "Gasto nos últimos 12 meses" : "Gasto em todo o histórico", money(gastoTot), gNota, gCls, abrir("mes"), st.kpi === "mes");
    if (ajCentral) kGasto.appendChild(h("span", { class: "kn", text: "inclui " + sinalMoney(ajCentral) + " de frete, taxas e descontos gerais dos pedidos" }));
    if (PN.cab) {
      var cn = { presencial: { n: 0, t: 0 }, online: { n: 0, t: 0 } };
      if (central) { cn.presencial = { n: resC.porCanal.presencial.n, t: resC.porCanal.presencial.total }; cn.online = { n: resC.porCanal.online.n, t: resC.porCanal.online.total }; }
      else { var vis = {}; doMes.forEach(function (x) { var k = x.canal === "online" ? "online" : "presencial", q = cn[k]; if (!vis[x.nota]) { vis[x.nota] = 1; q.n++; } q.t = Math.round((q.t + x.valor_total) * 100) / 100; }); }
      kCanal = h("div", { class: "panel kpi" }, h("span", { class: "kl", text: "Por canal" }), h("b", { class: "kv", text: money(cn.presencial.t + cn.online.t) }), h("span", { class: "kn", text: "Presencial " + money(cn.presencial.t) + " (" + cn.presencial.n + ")" }), h("span", { class: "kn", text: "Online " + money(cn.online.t) + " (" + cn.online.n + ")" })); }
    var kTotal = kpi("Total desde " + mesNome(meses[0]).split(" ")[0], money(sum(linhasPainel(), function (x) { return x.valor_total; })), meses.length + (meses.length === 1 ? " mês" : " meses"), "", abrir("total"), st.kpi === "total");
    if (fin) {
      var semAnt = !(cmpC && cmpC.anterior.compras);
      finLugar.appendChild(painelFinancas({ meses: meses, lista: listaC, res: resC, cmp: cmpC, rotAnt: rotAnt, doMes: doMes, abrirMes: abrir("mes"), kbtns: kbtns, det: finDet,
        nota: semAnt ? gNota : "vs " + rotAnt + ": " + money(cmpC.anterior.total), aj: ajCentral,
        compras: { n: notas, sub: notas ? "média de " + money(total / notas) + " por compra" : "nenhuma compra", cmp: cmpLinha(rc.compras, rp.compras, "compra", "compras"), merc: porMercado },
        itens: { n: doMes.length, sub: desc ? money(desc) + " em descontos" : "sem descontos registrados", cmp: cmpLinha(rc.itens, rp.itens, "item", "itens") } }));
      kbtns.push([kTotal, "total"]);
    } else [[kGasto, "mes"], [kCompras, "mes"], [kItens, "mes"], [kTotal, "total"]].forEach(function (x) { kbtns.push(x); });
    body.appendChild(h("div", { class: "kpis" + (PN.cab ? " cukpis" : "") + (fin ? " cukpis--fin" : "") }, fin ? null : kGasto, fin ? null : kCompras, fin ? null : kItens, kTotal, kCanal));
    body.appendChild(kdet); mostrarKpi();
    body.appendChild(seg);   /* período e filtros ficam logo abaixo dos números (lote F, 21/11/2026) */
    if (PN.cab) body.appendChild(filtrosPainel());
    body.appendChild(exP.el); exP.atualizar();
    if (PN.cab && CU.cat) body.appendChild(h("p", { class: "sub", text: "Com categoria escolhida, valem só os itens dela: frete, taxas e descontos gerais do pedido não são divididos entre categorias." }));
    if (PN.cab && PN.area === "" && !CU.cat) body.appendChild(painelAreas(pnDados().base, { de: fPer.de, ate: fPer.ate, canal: CU.canal, estab: CU.estab }));


    /* linha 1: onde foram as compras + mês a mês */
    var g1 = h("div", { class: "mkgrid" });
    var pmk = panel("Por mercado", "Clique num mercado para ver as compras de " + rotPer());
    pmk.appendChild(hbars(porMercado.map(function (x) { return [x.m, x.t, semCidade(x.m), x.n + (x.n === 1 ? " compra" : " compras")]; }), total, "mercado"));
    /* o detalhe abre logo abaixo do quadro clicado, na mesma coluna */
    g1.appendChild(h("div", { class: "mkcol" }, pmk, st.pick && st.pick.tipo === "mercado" ? detalhe(doMes) : null));
    var porMes = meses.map(function (k) { return [k, central ? sum(pnDados().lista.filter(function (c) { return c.mes === k; }), function (c) { return c.valor; }) : sum(linhasPainel().filter(function (x) { return x.mk === k; }), function (x) { return x.valor_total; })]; });
    var pm = panel("Mês a mês", "Clique numa coluna para ver o mês");
    pm.appendChild(vbars(porMes.slice(-12), st.mes));
    g1.appendChild(pm);
    body.appendChild(g1);

    /* linha 2: categorias + produtos que mais pesaram */
    var g2 = h("div", { class: "mkgrid" });
    var porCat = Object.entries(groupBy(doMes, function (x) { return x.categoria; })).map(function (e) { return [e[0], sum(e[1], function (x) { return x.valor_total; })]; }).sort(function (a, b) { return b[1] - a[1]; });
    if (!fin) {   /* na Central com Finanças, as categorias (com o detalhe) já estão no bloco do topo */
      var pc = panel("Por categoria", "Clique numa categoria para ver os itens");
      pc.appendChild(hbars(porCat, total, "categoria"));
      g2.appendChild(h("div", { class: "mkcol" }, pc, st.pick && st.pick.tipo === "categoria" ? detalhe(doMes) : null));
    }
    var porProd = agruparProdutos(doMes).slice(0, 10);
    var pp = panel("O que mais pesou", "Os 10 produtos com maior gasto no mês. Clique para ver o histórico de preço.");
    pp.appendChild(listaProdutos(porProd));
    if (!fin) body.appendChild(g2);
    body.appendChild(recolhido("O que mais pesou", pp, true));
    if (PN.cab) {   /* análises das telas de área e da Central: onde se compra e as oportunidades de economia */
      body.appendChild(recolhido("Explorar por categoria e estabelecimento", painelExplorar(Nn.cuFiltrar(pnDados().base, { de: fPer.de, ate: fPer.ate, canal: CU.canal })))); body.appendChild(recolhido("Oportunidades de economia", painelOportunidades(pnDados().base), true));
      body.appendChild(recolhido("Preços que mais mudaram", painelVariacaoPreco(linhasPainel()), true));
      var dcmp = h("details", { class: "mknota mk-cmpdet" }, h("summary", null, h("span", { class: "mkn" }, h("b", { text: "Comparar períodos" }), h("span", { class: "sub", text: " · dois períodos livres, nesta área" }))));
      var cmpBox = h("div", { class: "stack" }); viewComparar(cmpBox, linhasPainel(), "cmp:" + PN.area, repinta); dcmp.appendChild(cmpBox); body.appendChild(dcmp);
      if (PN.area === "") blocosCentral(body, { de: fPer.de, ate: fPer.ate, canal: CU.canal, estab: CU.estab });
    }
    /* voltando do gráfico de um produto: volta para o mesmo ponto do painel */
    if (st.voltarY != null) { var y = st.voltarY; st.voltarY = null; setTimeout(function () { window.scrollTo(0, y); }, 0); }
  }
  var hojeFixo = null;
  /* data de hoje no fuso do aparelho (o toISOString viraria o dia às 21h no Brasil) */
  function hojeLocal() { if (hojeFixo) return hojeFixo; var d = new Date(), p = function (n) { return n < 10 ? "0" + n : "" + n; }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function agruparProdutos(l) {
    return Object.entries(groupBy(l, function (x) { return NU().mkcChaveProd(x); })).map(function (e) {
      return { p: e[1][0].produto, k: e[0], t: sum(e[1], function (x) { return x.valor_total; }), q: sum(e[1], function (x) { return x.quantidade; }), n: e[1].length, u: e[1][0].unidade, c: e[1][0].categoria };
    }).sort(function (a, b) { return b.t - a.t; });
  }
  /* Lista de produtos (nome, quantidade e total) que quebra linha em vez de cortar; cada um abre o histórico de preço */
  function listaProdutos(l) {
    return h("div", { class: "plst" }, l.map(function (x) {
      var b = h("button", { type: "button", class: "plr", "data-cat": NU().catDe({ categoria: x.c }), title: "Ver o histórico de preço de " + x.p },
        h("span", { class: "pln" }, h("b", { text: x.p }), h("span", { class: "sub", text: x.c })),
        h("span", { class: "plq", text: fmtQtd(x.q, x.u) }),
        h("span", { class: "plt", text: money(x.t) }));
      b.onclick = function () { st.voltarY = window.scrollY; location.hash = linkProd(x.p); };
      return b;
    }));
  }
  /* Finanças (RAC Tech, 05/12/2026, decisão do dono: a composição do protótipo "Finanças" mora na aba Central, para o dono e para a Fernanda):
     o mês com ‹ ›, o gasto do mês com a comparação e o acumulado dia a dia, e as categorias. As contas são as da Central (cuFiltrar/cuResumo, NUCLEO.fin*). */
  var FIN_SETA = { esq: "m15 18-6-6 6-6", dir: "m9 18 6-6-6-6" };
  function painelFinancas(o) {
    var Nn = NU(), mes = st.mes, k = o.meses.indexOf(mes), nome = mesNome(mes), R = o.res;
    function seta(d, rot) {
      var b = h("button", { type: "button", class: "rtp-icobtn", "aria-label": rot, title: rot });
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + FIN_SETA[d < 0 ? "esq" : "dir"] + '"/></svg>';
      var nk = o.meses[k + d]; if (!nk) b.disabled = true;
      b.onclick = function () { if (!nk) return; st.mes = nk; CU.per = nk; st.kpiNota = null; st.pick = null; repinta(); };
      return b;
    }
    var cab = h("div", { class: "rtp-cartao rtp-mes fin-mes", role: "group", "aria-label": "Mês" }, seta(-1, "Mês anterior"), h("b", { "aria-live": "polite", text: nome.charAt(0).toUpperCase() + nome.slice(1) }), seta(1, "Próximo mês"));
    var pct = o.cmp && o.cmp.anterior.compras && o.cmp.pct != null ? o.cmp.pct : null;   /* o selo diz o %, a linha de baixo diz com o quê e quanto foi (sem repetir o %) */
    var selo = pct == null ? null : h("span", { class: "rtp-badge " + (pct <= 0 ? "rtp-badge--ok" : "rtp-badge--erro"), title: "Comparado com " + o.rotAnt, text: (pct < 0 ? "▼ " : pct > 0 ? "▲ " : "= ") + PCT.format(Math.abs(pct)) + " vs. mês anterior" });
    var serie = Nn.finAcumulado(o.lista, mes, hojeLocal());
    function area() {
      if (serie.length < 2) return h("p", { class: "sub", text: serie.length ? "O acumulado aparece a partir do segundo dia do mês." : "Este mês ainda não começou." });
      var w = 300, hh = 100, n = serie.length, mx = Math.max.apply(null, serie.map(function (x) { return x.acum; })) * 1.1 || 1,
        pts = serie.map(function (x, j) { return [j * (w / (n - 1)), hh - (x.acum / mx) * hh]; }),
        linha = pts.map(function (p, j) { return (j ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" "), box = h("div", { class: "rtp-area fin-area" });
      box.innerHTML = '<svg viewBox="0 0 ' + w + " " + hh + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="rtp-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="rtp-stop-a"/><stop offset="1" class="rtp-stop-b"/></linearGradient></defs><path class="rtp-area-f" d="' + linha + " L" + w + " " + hh + " L0 " + hh + ' Z"/><path class="rtp-area-l" d="' + linha + '"/></svg>';
      var passo = Math.max(1, Math.ceil(n / 8));   /* no máximo ~8 pontos de toque (alvos de 44 px sem se cobrirem) */
      pts.forEach(function (p, j) {
        if (j % passo && j !== n - 1) return;
        var x = serie[j], b = h("button", { type: "button", class: "rtp-ponto" + (j === n - 1 ? " fim" : ""), style: "left:" + (p[0] / w * 100) + "%;top:" + (p[1] / hh * 100) + "%", "aria-label": "Até o dia " + x.dia + ": " + money(x.acum) });
        if (window.racDica) window.racDica.ligar(b, function () { return ["Até o dia " + x.dia + " de " + nome, money(x.acum) + " acumulado"]; });
        box.appendChild(b);
      });
      var eixo = [0, Math.round((n - 1) / 3), Math.round(2 * (n - 1) / 3), n - 1].map(function (j) { return h("span", { text: String(serie[j].dia) }); });
      return h("div", { class: "fin-graf" }, box, h("div", { class: "rtp-eixo", "aria-hidden": "true" }, eixo));
    }
    /* o gasto, as compras e os itens abrem as compras do mês logo abaixo do bloco (o que os quadros de números faziam antes) */
    function botao(cls, rot, filhos) {
      var b = h("button", { type: "button", class: cls, "aria-pressed": String(st.kpi === "mes"), title: rot }, filhos);
      b.onclick = o.abrirMes; o.kbtns.push([b, "mes"]); return b;
    }
    var C = o.compras, I = o.itens;
    var gasto = h("section", { class: "rtp-cartao rtp-c7", "aria-label": "Gastos do mês" },
      botao("fin-tot", "Ver as compras de " + nome, [h("span", { class: "rtp-rot", text: "Gasto em " + nome }),
        h("span", { class: "fin-totv" }, h("span", { class: "rtp-num", text: money(R.total) }), selo),
        h("span", { class: "sub", text: o.nota }), o.aj ? h("span", { class: "sub", text: "inclui " + sinalMoney(o.aj) + " de frete, taxas e descontos gerais dos pedidos" }) : null]),
      area(),
      h("div", { class: "rtp-dois" },
        botao("rtp-mini fin-mini", "Ver as compras de " + nome, [h("span", { class: "rtp-rot", text: "Compras no mês" }), h("b", { class: "rtp-num-m", text: String(C.n) }), h("span", { class: "sub", text: C.sub }), h("span", { class: "sub", text: C.cmp }),
          C.merc.length ? h("span", { class: "sub fin-merc", text: C.merc.map(function (x) { return semCidade(x.m).split(" ")[0] + " " + x.n; }).join(" · ") }) : null]),
        botao("rtp-mini fin-mini", "Ver as compras de " + nome, [h("span", { class: "rtp-rot", text: "Itens comprados" }), h("b", { class: "rtp-num-m", text: String(I.n) }), h("span", { class: "sub", text: I.sub }), h("span", { class: "sub", text: I.cmp })])));
    /* as categorias: as 4 maiores e "Outros"; tocar numa abre os itens dela; "Outros" mostra todas (o quadro "Por categoria" de antes não se repete mais abaixo) */
    var cats = Nn.finCategorias(R.porCategoria, st.finTodas ? 999 : 5), lista = h("div", { class: "fin-cats" });
    cats.forEach(function (c) {
      var ico = c.cat && window.RACcat ? RACcat.deMeta({ categoria: c.cat }) : h("span", { class: "rac-cat-ico", "data-cat": "neutro", "aria-hidden": "true", text: "…" });
      var on = !!(c.cat && st.pick && st.pick.tipo === "categoria" && st.pick.valor === c.cat);
      var b = h("button", { type: "button", class: "rtp-cat fin-cat" + (on ? " on" : ""), "aria-pressed": c.cat ? String(on) : null, "aria-expanded": c.cat ? null : "false",
          title: c.cat ? "Ver os itens de " + c.nome : "Ver as " + c.n + " outras categorias" },
        h("span", { class: "rtp-cat-cab" }, ico, h("b", { text: c.nome + (c.cat ? "" : " (" + c.n + ")") }), h("span", { text: c.pct + "% · " + money(c.total) })),
        h("span", { class: "rtp-trilho", role: "img", "aria-label": c.nome + ": " + c.pct + "%" }, h("i", { style: "width:" + c.pct + "%" })));
      b.onclick = c.cat ? function () { st.pick = on ? null : { tipo: "categoria", valor: c.cat, mes: st.mes }; repinta(); } : function () { st.finTodas = true; repinta(); };
      lista.appendChild(b);
    });
    var menos = null;
    if (st.finTodas && R.porCategoria.length > 5) { menos = h("button", { type: "button", class: "rtp-link fin-menos", text: "Mostrar só as maiores" }); menos.onclick = function () { st.finTodas = false; repinta(); }; }
    var porCat = h("section", { class: "rtp-cartao rtp-c5", "aria-label": "Por categoria" }, h("h3", { text: "Por categoria" }),
      cats.length ? lista : h("p", { class: "empty", text: "Sem categorias neste mês." }), menos);
    return h("div", { class: "fin" }, cab, h("div", { class: "rtp-grade" }, gasto, porCat), o.det, st.pick && st.pick.tipo === "categoria" && st.pick.mes === st.mes ? detalhe(o.doMes) : null);
  }
  /* Quadro com a compra mais recente: mercado, data, total e todos os itens do mais caro para o mais barato */
  /* as 3 últimas compras em linhas curtas (a mais recente em destaque); tocar numa linha abre os itens (pedido do dono, 21/11/2026) */
  function ultimaCompra() {
    var porNota = groupBy(linhasPainel(), function (x) { return x.nota; });
    var lista = Object.values(porNota).sort(function (a, b) { return b[0].data.localeCompare(a[0].data) || (b[0].id < a[0].id ? -1 : 1); }).slice(0, 3);
    var p = h("div", { class: "panel mk-ult" });
    if (!lista.length) return p;
    p.appendChild(h("h2", { text: "Últimas compras" }));
    lista.forEach(function (l, n) {
      var f = l[0], tot = sum(l, function (x) { return x.valor_total; });
      var b = h("button", { type: "button", class: "kbloco mk-ultlin" + (n === 0 ? " destaque" : "") + (window.RACcat ? " mk-ultlin--ico" : ""), "aria-expanded": "false" },
        window.RACcat ? RACcat.deMeta({ categoria: "compras" }) : null, h("span", { class: "kbd", text: dataBR(f.data) }), h("b", { class: "kbm", text: semCidade(estabDe(f)) }), h("b", { class: "kbt", text: money(tot) }),
        h("span", { class: "sub", text: l.length + (l.length === 1 ? " item" : " itens") + (f.forma_pagamento ? " · " + f.forma_pagamento : "") }));
      var itens = listaProdutos(agruparProdutos(l)); itens.hidden = true;
      b.onclick = function () { var abre = itens.hidden; itens.hidden = !abre; b.setAttribute("aria-expanded", String(abre)); };
      p.appendChild(b); p.appendChild(itens);
    });
    return p;
  }
  /* bloco de análise recolhido (só o título; tocar abre), como a abertura de uma nota; "unico" esconde o título repetido do quadro de dentro */
  function recolhido(titulo, el, unico) {
    var d = h("details", { class: "mknota mk-rec" + (unico ? " mk-rec-um" : "") }, h("summary", null, h("span", { class: "mkn" }, h("b", { text: titulo })), h("span")));
    d.appendChild(el); return d;
  }
  /* produtos cujo preço pago mais mudou (primeira → última compra, mesma unidade), só com 2 compras ou mais; cada um abre a página do produto */
  function painelVariacaoPreco(linhas) {
    var N = NU(), lista = N.mkcPrecos(linhas).filter(function (x) { return x.varTotal != null && x.compras.length > 1; }).sort(function (a, b) { return Math.abs(b.varTotal) - Math.abs(a.varTotal) || (a.nome < b.nome ? -1 : 1); }).slice(0, 8);
    var p = panel("Preços que mais mudaram", "Preço unitário pago: primeira compra × última, na mesma unidade (kg, L, un). Toque num produto para ver o histórico e onde ficou mais barato.");
    if (!lista.length) { p.appendChild(h("p", { class: "empty", text: "Ainda não há produto comprado mais de uma vez com preço diferente." })); return p; }
    p.appendChild(h("div", { class: "plst" }, lista.map(function (x) {
      return h("a", { class: "plr", href: linkProd(x.nome), title: "Ver " + x.nome },
        h("span", { class: "pln" }, h("b", { text: x.nome }), h("span", { class: "sub", text: money(x.pri.valor_unitario) + " → " + money(x.ult.valor_unitario) + " · " + x.compras.length + " compras · " + unRot(x.unidade) })),
        h("span", { class: "plt " + (x.varTotal > 0 ? "up" : x.varTotal < 0 ? "down" : ""), text: (x.varTotal > 0 ? "▲ +" : x.varTotal < 0 ? "▼ −" : "= ") + PCT.format(Math.abs(x.varTotal)) }));
    })));
    return p;
  }
  /* Detalhe aberto ao clicar numa barra de mercado ou de categoria */
  function detalhe(doMes) {
    var k = st.pick, mesTxt = rotPer();
    var fechar = h("button", { type: "button", class: "ghostbtn", text: "Fechar" });
    fechar.onclick = function () { st.pick = null; repinta(); };
    var p = h("div", { class: "panel mkdet" });
    if (k.tipo === "categoria") {
      var its = doMes.filter(function (x) { return x.categoria === k.valor; });
      p.appendChild(h("div", { class: "ulhead" }, h("div", null, h("h2", { text: k.valor + " em " + mesTxt }), h("p", { class: "sub", text: its.length + " itens · " + money(sum(its, function (x) { return x.valor_total; })) })), fechar));
      p.appendChild(listaProdutos(agruparProdutos(its)));
      p.appendChild(h("p", null, h("a", { class: "mkadd", href: linkCat(k.valor), text: "Abrir a categoria (produtos, preços e comparação) ›" })));
    } else {
      p.appendChild(h("p", null, h("a", { class: "mkadd", href: linkEst(k.valor), text: "Abrir o estabelecimento (produtos, preços e comparação) ›" })));
      var lm = doMes.filter(function (x) { return estabDe(x) === k.valor; });
      var compras = Object.values(groupBy(lm, function (x) { return x.nota; })).sort(function (a, b) { return b[0].data.localeCompare(a[0].data); });
      p.appendChild(h("div", { class: "ulhead" }, h("div", null, h("h2", { text: semCidade(k.valor) + " em " + mesTxt }), h("p", { class: "sub", text: compras.length + (compras.length === 1 ? " compra" : " compras") + " · " + money(sum(lm, function (x) { return x.valor_total; })) })), fechar));
      compras.forEach(function (l) {
        var d = h("details", { class: "mknota" },
          h("summary", null, h("span", { class: "when", text: dataBR(l[0].data) }), h("span", { class: "mkn" }, h("span", { class: "sub", text: l.length + " itens" })), h("b", { class: "mkt", text: money(sum(l, function (x) { return x.valor_total; })) })),
          listaProdutos(agruparProdutos(l)));
        p.appendChild(d);
      });
    }
    return p;
  }
  function kpi(label, value, note, cls, onclick, ativo) {
    var k = h(onclick ? "button" : "div", { class: "panel kpi" + (onclick ? " kbtn" : ""), type: onclick ? "button" : null, "aria-pressed": onclick ? String(!!ativo) : null },
      h("span", { class: "kl", text: label }), h("b", { class: "kv", text: value }), note ? h("span", { class: "kn " + (cls || ""), text: note }) : null);
    if (onclick) k.onclick = onclick;
    return k;
  }
  /* Detalhe dos quadros do mês: cada compra num bloco (data, mercado, itens, desconto, total); clicar no bloco mostra os itens */
  function comprasDoMes(notasMes, total, aoFechar) {
    var mesTxt = rotPer();
    var compras = Object.values(notasMes).sort(function (a, b) { return b[0].data.localeCompare(a[0].data) || (b[0].id < a[0].id ? -1 : 1); });
    var fechar = h("button", { type: "button", class: "ghostbtn", text: "Fechar" });
    fechar.onclick = function () { st.kpiNota = null; aoFechar(); };
    var p = h("div", { class: "panel mkdet" });
    p.appendChild(h("div", { class: "ulhead" }, h("div", null, h("h2", { text: "Compras de " + mesTxt }), h("p", { class: "sub", text: compras.length + (compras.length === 1 ? " compra" : " compras") + " · " + money(total) + " · clique numa compra para ver os itens" })), fechar));
    var grade = h("div", { class: "kblocos" }), itens = h("div"), blocos = [];
    /* mostra os itens da compra escolhida logo abaixo dos blocos, sem redesenhar */
    function mostrarItens() {
      blocos.forEach(function (x) { x[0].setAttribute("aria-pressed", String(x[1] === st.kpiNota)); });
      itens.innerHTML = "";
      var aberta = compras.filter(function (l) { return l[0].nota === st.kpiNota; })[0];
      if (!aberta) return;
      itens.appendChild(h("h3", { class: "dayh", text: semCidade(estabDe(aberta[0])) + " · " + dataBR(aberta[0].data) + emissorTxt(aberta[0]) }));
      var cp = compraDeLinha(aberta[0]);
      if (cp) itens.appendChild(detalheCompra(cp)); else itens.appendChild(listaProdutos(agruparProdutos(aberta)));
    }
    compras.forEach(function (l) {
      var f = l[0], tot = sum(l, function (x) { return x.valor_total; }), dsc = sum(l, function (x) { return x.desconto || 0; });
      var b = h("button", { type: "button", class: "kbloco", "aria-pressed": "false" },
        h("span", { class: "kbd", text: dataBR(f.data) }),
        h("b", { class: "kbm", text: semCidade(estabDe(f)) }),
        emissorTxt(f) ? h("span", { class: "sub", text: emissorTxt(f).slice(3) }) : null,
        h("b", { class: "kbt", text: money(tot) }),
        h("span", { class: "sub", text: l.length + (l.length === 1 ? " item" : " itens") + (dsc ? " · " + money(dsc) + " de desconto" : "") + (f.forma_pagamento ? " · " + f.forma_pagamento : "") }));
      b.onclick = function () { st.kpiNota = st.kpiNota === f.nota ? null : f.nota; mostrarItens(); };
      blocos.push([b, f.nota]);
      grade.appendChild(b);
    });
    p.appendChild(grade); p.appendChild(itens); mostrarItens();
    return p;
  }
  /* Detalhe do total acumulado: um bloco por mês; clicar leva ao painel daquele mês já com as compras abertas */
  function totalPorMes(meses, aoFechar) {
    var fechar = h("button", { type: "button", class: "ghostbtn", text: "Fechar" });
    fechar.onclick = aoFechar;
    var p = h("div", { class: "panel mkdet" });
    p.appendChild(h("div", { class: "ulhead" }, h("div", null, h("h2", { text: "Mês a mês desde " + mesNome(meses[0]) }), h("p", { class: "sub", text: "Clique num mês para ver as compras dele" })), fechar));
    var grade = h("div", { class: "kblocos" });
    meses.slice().reverse().forEach(function (k) {
      var l = linhasPainel().filter(function (x) { return x.mk === k; }), n = Object.keys(groupBy(l, function (x) { return x.nota; })).length, t = sum(l, function (x) { return x.valor_total; });
      var b = h("button", { type: "button", class: "kbloco", "aria-pressed": String(k === st.mes) },
        h("b", { class: "kbm", text: mesNome(k) }),
        h("b", { class: "kbt", text: money(t) }),
        h("span", { class: "sub", text: n + (n === 1 ? " compra" : " compras") + " · " + l.length + " itens · média de " + money(n ? t / n : 0) }));
      b.onclick = function () { st.mes = k; st.kpi = "mes"; st.kpiNota = null; repinta(); };
      grade.appendChild(b);
    });
    p.appendChild(grade);
    return p;
  }
  function fmtQtd(q, u) { return u === "kg" ? q.toLocaleString("pt-BR", { maximumFractionDigits: 3 }) + " kg" : Math.round(q * 1000) / 1000 + (u === "l" ? " L" : " un"); }
  /* Barras horizontais de uma série só: rótulo, barra proporcional ao maior valor, valor e % do total.
     Cada barra é um botão: abre o detalhe daquele mercado/categoria no mês (clicar de novo fecha). */
  function hbars(list, total, tipo) {
    var max = Math.max.apply(null, list.map(function (x) { return x[1]; }).concat([1]));
    return h("div", { class: "hbars" }, list.map(function (x) {
      var on = st.pick && st.pick.tipo === tipo && st.pick.valor === x[0];
      var b = h("button", { type: "button", class: "hb" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", title: (x[2] || x[0]) + ": " + money(x[1]) + " (" + PCT.format(x[1] / (total || 1)) + ")" },
        h("span", { class: "hbl" }, x[2] || x[0], x[3] ? h("small", { text: x[3] }) : null),
        h("span", { class: "hbt" }, h("span", { class: "hbf", style: "width:" + (x[1] / max * 100).toFixed(1) + "%" })),
        h("span", { class: "hbv" }, money(x[1]), h("small", { text: " " + PCT.format(x[1] / (total || 1)) })));
      b.onclick = function () { st.pick = on ? null : { tipo: tipo, valor: x[0], mes: st.mes }; repinta(); };
      if (window.racDica) window.racDica.ligar(b, function () { return [x[2] || x[0], money(x[1]) + " · " + PCT.format(x[1] / (total || 1)) + " do mês" + (x[3] ? " · " + x[3] : "")]; });
      return b;
    }));
  }

  /* Colunas por mês; o mês escolhido fica destacado e cada coluna mostra o valor ao passar o mouse */
  function vbars(list, sel) {
    var max = Math.max.apply(null, list.map(function (x) { return x[1]; }).concat([1]));
    return h("div", { class: "vbars" }, list.map(function (x) {
      return h("button", { type: "button", class: "vb" + (x[0] === sel ? " on" : ""), title: mesNome(x[0]) + ": " + money(x[1]), "aria-label": mesNome(x[0]) + ": " + money(x[1]) },
        h("span", { class: "vbv", text: Math.round(x[1]).toLocaleString("pt-BR") }),
        h("span", { class: "vbt" }, h("span", { class: "vbf", style: "height:" + Math.max(2, x[1] / max * 100).toFixed(1) + "%" })),
        h("span", { class: "vbl", text: mesCurto(x[0]) }));
    }).map(function (b, i) { b.onclick = function () { st.mes = list[i][0]; if (PN.cab) CU.per = list[i][0]; st.pick = null; st.kpiNota = null; repinta(); };
      if (window.racDica) window.racDica.ligar(b, function () { return [mesNome(list[i][0]), money(list[i][1]) + " gastos"]; }); return b; }));
  }
  function tabela(cols, linhas, nf) {
    return h("div", { class: "tblwrap" }, h("table", { class: "tbl" },
      h("thead", null, h("tr", null, cols.map(function (c, i) { return h("th", { class: i >= nf ? "num" : "", text: c }); }))),
      h("tbody", null, linhas.map(function (r) { return h("tr", null, r.map(function (c, i) { return h("td", { class: i >= nf ? "num" : "" }, c); })); }))));
  }

  /* ---------- Exportar CSV (docs/mercado-exportar.md) ----------
     O relatório é montado em NUCLEO.mkx* a partir das linhas já carregadas e dos filtros ativos da aba; aqui só ficam o botão e o download (nada vai para a rede). */
  var salvarArquivo = function (nome, texto) {
    var url = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" })), a = h("a", { href: url, download: nome }), lugar = document.body || document.documentElement;
    lugar.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
  };
  /* gerar() devolve o resultado de um NUCLEO.mkx*. O texto ao lado do botão diz qual relatório sai (e quantos itens), ou que não há dados. */
  function blocoExportar(gerar) {
    var btn = h("button", { type: "button", class: "ghostbtn", text: "⬇ Exportar CSV" }), info = h("span", { class: "sub", role: "status" });
    var el = h("div", { class: "vfil mkexp" }, btn, info);
    function frase(r) { return r.ok ? "Vai exportar: " + r.descricao + "." : r.aviso; }
    btn.onclick = function () {
      var r = gerar();
      if (!r.ok) { info.textContent = r.aviso; return; }
      salvarArquivo(r.nome, r.csv);
      info.textContent = "Arquivo gerado: " + r.nome + " (" + r.linhas + (r.linhas === 1 ? " linha" : " linhas") + " de dados).";
    };
    return { el: el, atualizar: function () { info.textContent = frase(gerar()); } };
  }

  /* ---------- Preços: histórico por produto ---------- */
  /* rs: as compras consideradas (todas, ou só as de um mês) */
  /* uma linha por produto E unidade (NUCLEO.mkcPrecos, a mesma identidade da aba Consumo): Arroz kg e Arroz un nunca se misturam */
  function unRot(u) { return u === "kg" ? "kg" : u === "l" ? "L" : u === "un" ? "un" : u; }
  /* Preços, Consumo e Comparar (lote D): as linhas da área escolhida no seletor (st.areaT; "" = todas as áreas), da fonte unificada (notas, pedidos online e delivery) */
  var rtMemo = { D: null, cfg: null, a: null, out: null };
  function rowsT() {
    var N = NU(), D = centralDados(), cfg = areaCfg(), a = st.areaT || "";
    if (rtMemo.D === D && rtMemo.cfg === cfg && rtMemo.a === a) return rtMemo.out;
    var base = a ? N.arCompras(D.compras, a === "nao-classificados" ? "" : a, cfg) : D.compras;
    rtMemo = { D: D, cfg: cfg, a: a, out: N.cmLinhas(base) }; return rtMemo.out;
  }
  function seletorAreaTela() {
    var cfg = areaCfg(), R = NU().arResumo(centralDados().compras, cfg, {}), itens = {}, seg = h("div", { class: "seg mkareasel", role: "group", "aria-label": "Área de consumo" });
    R.areas.forEach(function (a) { itens[a.id] = a.itens; });
    [["", "Todas as áreas"]].concat(cfg.areas.filter(function (a) { return !(a.ocultaVazia && !itens[a.id]); }).map(function (a) { return [a.id, a.nome]; })).forEach(function (x) {
      var b = h("button", { type: "button", "aria-pressed": String((st.areaT || "") === x[0]), text: x[1] });
      b.onclick = function () { st.areaT = x[0]; st.pmes = ""; st.prod = null; st.c = null; st.cmp = null; repinta(); };
      seg.appendChild(b);
    });
    return seg;
  }
  function produtos(rs) {
    return NU().mkcPrecos(rs || rowsT()).map(function (p) {
      return { chave: p.chave, nome: p.nome, cat: p.categoria, u: p.unidade, compras: p.compras, ult: p.ult, pri: p.pri, varTotal: p.varTotal, varUlt: p.varUlt, min: p.min, max: p.max, mercados: p.mercados, gasto: p.gasto, qtd: p.qtd };
    });
  }
  /* Ordenação da lista: clicando no cabeçalho (como no Excel) ou pelos atalhos do seletor. d: 1 = menor para maior, -1 = maior para menor */
  var ATALHOS = [["alta", "Mais subiram", "var", -1], ["baixa", "Mais baixaram", "var", 1], ["gasto", "Mais gasto", "gasto", -1], ["compras", "Mais comprados", "compras", -1], ["nome", "Nome (A a Z)", "nome", 1]];
  var COLS = [["nome", "Produto"], ["un", "Unidade"], ["ult", "Último preço"], ["min", "Menor preço"], ["var", "Variação"], ["compras", "Compras"], ["gasto", "Total gasto"]];
  function valorCol(p, k) { return k === "un" ? p.u : k === "ult" ? p.ult.valor_unitario : k === "pri" ? p.pri.valor_unitario : k === "min" ? p.min : k === "var" ? (p.compras.length > 1 ? p.varTotal : null) : k === "compras" ? p.compras.length : k === "gasto" ? p.gasto : p.nome; }
  /* menor preço já pago; passando o mouse mostra quando e onde */
  function menorPreco(p) {
    var x = p.compras.filter(function (c) { return c.valor_unitario === p.min; }).sort(function (a, b) { return b.data.localeCompare(a.data); })[0];
    return h("span", { title: x ? dataBR(x.data) + " · " + x.mercado.replace(/\s*\(.*\)$/, "") : null, text: precoTxt(p.min, p.u) });
  }
  function viewPrecos(body) {
    body.appendChild(seletorAreaTela());
    if (!rowsT().length) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Nenhuma compra nesta área ainda." }))); return; }
    /* "all" é sempre o histórico inteiro (gráfico); a lista usa o período escolhido */
    var all = produtos(), meses = Object.keys(groupBy(rowsT(), function (x) { return x.mk; })).sort().reverse();
    if (st.pmes && meses.indexOf(st.pmes) < 0) st.pmes = "";
    var top = h("div", { class: "panel" },
      h("h2", { text: "Preços ao longo do tempo" }),
      h("p", { class: "sub", text: "Preço por unidade (ou por kg) em cada compra. Clique num produto para ver o gráfico e onde saiu mais barato." }),
      h("div", { class: "vfil" }, h("a", { class: "ghostbtn", href: "#mercado/produtos", text: "Organizar produtos (renomear e juntar) ›" })));
    var tools = h("div", { class: "vfil" });
    var q = h("input", { type: "search", placeholder: "Buscar produto", "aria-label": "Buscar produto", value: st.q, autocomplete: "off" });
    var sort = h("select", { "aria-label": "Ordenar" },
      [["", "Pela coluna escolhida"]].concat(ATALHOS).map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
    function marcarAtalho() { var a = ATALHOS.filter(function (o) { return o[2] === st.ord.k && o[3] === st.ord.d; })[0]; sort.value = a ? a[0] : ""; sort.options[0].hidden = !!a; }
    marcarAtalho();
    var per = h("select", { "aria-label": "Período" }, h("option", { value: "", text: "Desde o início" }),
      meses.map(function (k) { return h("option", { value: k, selected: st.pmes === k ? "" : null, text: mesNome(k).charAt(0).toUpperCase() + mesNome(k).slice(1) }); }));
    tools.appendChild(q); tools.appendChild(per); tools.appendChild(sort); top.appendChild(tools);
    var exPr = blocoExportar(function () { return NU().mkxPrecos(rowsT(), { mes: st.pmes, q: st.q }, { hoje: hojeLocal() }); });
    top.appendChild(exPr.el);
    body.appendChild(top);
    var detail = h("div"); body.appendChild(detail);
    var list = h("div", { class: "panel" }); body.appendChild(list);
    function draw() {
      var nq = norm(st.q), base = st.pmes ? produtos(rowsT().filter(function (x) { return x.mk === st.pmes; })) : all;
      var l = base.filter(function (p) { return !nq || norm(p.nome + " " + p.cat).indexOf(nq) >= 0; });
      var k = st.ord.k, d = st.ord.d;
      /* quem não tem valor (variação de produto comprado uma vez só) fica sempre no fim */
      l.sort(function (a, b) {
        var x = valorCol(a, k), y = valorCol(b, k);
        if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
        return (typeof x === "string" ? x.localeCompare(y) : x - y) * d || a.nome.localeCompare(b.nome) || a.u.localeCompare(b.u);
      });
      list.innerHTML = "";
      list.appendChild(h("p", { class: "sub", text: l.length + (l.length === 1 ? " produto" : " produtos") + (!l.length ? "" : " · " + money(sum(l, function (p) { return p.gasto; })) + " gastos" + (nq ? " nesses produtos" : "") + (st.pmes ? " em " + mesNome(st.pmes) : " desde " + dataBR(l.reduce(function (m, p) { return p.pri.data < m ? p.pri.data : m; }, "9999-12-31")))) }));
      var tb = tabela(COLS.map(function (c) { return c[0] === "gasto" && st.pmes ? "Gasto no mês" : c[1]; }), l.map(function (p) {
        var b = h("button", { type: "button", class: "mkprod", text: p.nome }); b.onclick = function () { st.prod = p.chave; st.voltar = false; st.voltarY = null; showProd(); window.scrollTo({ top: 0, behavior: "smooth" }); };
        return [h("span", null, b, h("span", { class: "sub", text: " · " + p.cat })), h("span", { text: unRot(p.u) }), precoTxt(p.ult.valor_unitario, p.u), menorPreco(p), varTag(p.compras.length > 1 ? p.varTotal : null), String(p.compras.length), h("b", { text: money(p.gasto) })];
      }), 2);
      /* cabeçalhos clicáveis: 1º clique do menor para o maior (nome de A a Z), o 2º inverte */
      tb.querySelectorAll("th").forEach(function (th, i) {
        var c = COLS[i][0], ativo = c === k;
        th.classList.add("ordcol"); if (ativo) th.classList.add("on");
        th.setAttribute("aria-sort", ativo ? (d === 1 ? "ascending" : "descending") : "none");
        th.tabIndex = 0; th.title = "Ordenar por " + th.textContent.toLowerCase() +
          (c === "var" ? ". Variação do 1º ao último preço " + (st.pmes ? "de " + mesNome(st.pmes) : "desde a primeira compra") : "");
        th.appendChild(h("span", { class: "ordseta", "aria-hidden": "true", text: ativo ? (d === 1 ? " ▲" : " ▼") : " ↕" }));
        function ordenar() { st.ord = { k: c, d: ativo ? -d : 1 }; marcarAtalho(); draw(); }
        th.onclick = ordenar; th.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ordenar(); } };
      });
      tb.classList.add("tblprec");
      list.appendChild(tb);
      exPr.atualizar();
    }
    function showProd() {
      detail.innerHTML = "";
      /* st.prod é nome+unidade; quem chega só com o nome (ex.: atalho antigo) vê a unidade com mais compras */
      var cand = all.filter(function (x) { return x.chave === st.prod; });
      if (!cand.length) cand = all.filter(function (x) { return x.nome === st.prod; }).sort(function (a, b) { return b.compras.length - a.compras.length; });
      var p = cand[0];
      if (!p) return;
      var d = panel(p.nome + " · " + unRot(p.u), p.cat + " · " + p.compras.length + (p.compras.length === 1 ? " compra" : " compras") + " · preço " + (p.u === "kg" ? "por kg" : p.u === "l" ? "por litro" : p.u === "un" ? "por unidade" : "por " + p.u) + " (outras unidades deste produto têm histórico próprio)");
      d.appendChild(h("div", { class: "kgasto" },
        kLig(h("div", null, h("span", { class: "kl", text: "Total gasto desde " + dataBR(p.pri.data) }), h("b", { class: "kv", text: money(p.gasto) })), "grafico"),
        kLig(h("div", null, h("span", { class: "kl", text: "Quantidade comprada" }), h("b", { class: "kv", text: fmtQtd(p.qtd, p.u) })), "grafico"),
        kLig(h("div", null, h("span", { class: "kl", text: "Média por compra" }), h("b", { class: "kv", text: money(p.gasto / p.compras.length) })), "grafico"),
        st.pmes ? kLig(h("div", null, h("span", { class: "kl", text: "Gasto em " + mesNome(st.pmes) }), h("b", { class: "kv", text: money(sum(p.compras.filter(function (x) { return x.mk === st.pmes; }), function (x) { return x.valor_total; })) })), "grafico") : null));
      d.appendChild(lineChart(p));
      var porMerc = Object.entries(groupBy(p.compras, function (x) { return x.mercado; })).map(function (e) {
        var l = e[1].slice().sort(function (a, b) { return a.data.localeCompare(b.data); }), u = l[l.length - 1];
        return [e[0].replace(/\s*\(.*\)$/, ""), Math.min.apply(null, l.map(function (x) { return x.valor_unitario; })), u.valor_unitario, dataBR(u.data)];
      }).sort(function (a, b) { return a[2] - b[2]; });
      if (porMerc.length > 1) {
        d.appendChild(h("h3", { class: "dayh", text: "Onde saiu mais barato" }));
        d.appendChild(tabela(["Mercado", "Menor preço", "Último preço", "Última compra"], porMerc.map(function (m) { return [m[0], money(m[1]), money(m[2]), m[3]]; }), 1));
      }
      /* quem veio do painel volta para o painel ao fechar */
      var fechar = h("button", { type: "button", class: "ghostbtn", text: st.voltar ? "Fechar e voltar ao painel" : "Fechar gráfico" });
      fechar.onclick = function () {
        st.prod = null; detail.innerHTML = "";
        if (st.voltar) { st.voltar = false; location.hash = "#mercado/painel"; } else st.voltarY = null;
      };
      d.appendChild(h("div", { class: "vfoot" }, fechar));
      detail.appendChild(d);
    }
    /* pesquisar fecha o gráfico aberto (ex.: o que veio do painel) para a lista ficar logo abaixo da busca */
    q.addEventListener("input", function () {
      st.q = q.value;
      if (st.prod) { st.prod = null; st.voltar = false; st.voltarY = null; detail.innerHTML = ""; }
      draw();
    });
    sort.addEventListener("change", function () { var a = ATALHOS.filter(function (o) { return o[0] === sort.value; })[0]; if (a) { st.ord = { k: a[2], d: a[3] }; marcarAtalho(); draw(); } });
    per.addEventListener("change", function () { st.pmes = per.value; draw(); showProd(); });
    draw(); showProd();
  }
  function varTag(v) {
    if (v === null) return h("span", { class: "sub", text: "—" });
    var cls = v > 0.005 ? "up" : v < -0.005 ? "down" : "flat";
    return h("span", { class: "vt " + cls, text: (v > 0.005 ? "▲ " : v < -0.005 ? "▼ " : "= ") + PCT.format(Math.abs(v)) });
  }
  /* Linha do preço unitário no tempo: uma série, eixo de valores em R$, pontos com o valor e o mercado no hover */
  function lineChart(p) {
    return graficoLinha(p.compras.map(function (x) {
      return { data: x.data, v: x.valor_unitario, det: precoTxt(x.valor_unitario, p.u) + " · " + x.mercado.replace(/\s*\(.*\)$/, ""), aria: x.mercado };
    }), { fmt: money, aria: "Preço de " + p.nome + " ao longo do tempo" });
  }
  /* Gráfico de linha usado no site todo (preços do Mercado, peso do Eddie e da Olivia):
     pts = [{ data: "AAAA-MM-DD", v: número, det: texto do balão }], o.fmt formata os valores do eixo e do último ponto.
     Balão com o dia em negrito ao passar o mouse; tocar/clicar deixa o balão fixo. */
  function graficoLinha(lista, o) {
    var W = 640, H = 240, L = 58, R = 16, T = 16, B = 30;
    var pts = lista.map(function (x) { return { t: new Date(x.data + "T12:00:00").getTime(), v: x.v, x: x }; });
    var t0 = pts[0].t, t1 = pts[pts.length - 1].t; if (t1 === t0) { t0 -= 86400000 * 3; t1 += 86400000 * 3; }
    var vmin = Math.min.apply(null, pts.map(function (q) { return q.v; })), vmax = Math.max.apply(null, pts.map(function (q) { return q.v; }));
    var pad = (vmax - vmin) * 0.15 || vmax * 0.1 || 1; vmin = Math.max(0, vmin - pad); vmax = vmax + pad;
    function X(t) { return L + (t - t0) / (t1 - t0) * (W - L - R); }
    function Y(v) { return T + (1 - (v - vmin) / (vmax - vmin)) * (H - T - B); }
    var NS = "http://www.w3.org/2000/svg";
    function s(tag, a, txt) { var e = document.createElementNS(NS, tag); Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); }); if (txt) e.textContent = txt; return e; }
    var svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "lchart", role: "img", "aria-label": o.aria || "" });
    for (var g = 0; g <= 3; g++) {
      var v = vmin + (vmax - vmin) * g / 3, y = Y(v);
      svg.appendChild(s("line", { x1: L, x2: W - R, y1: y, y2: y, class: "lgrid" }));
      svg.appendChild(s("text", { x: L - 8, y: y + 4, "text-anchor": "end", class: "lax" }, o.fmt(v)));
    }
    /* mais de um ano de dados: marca o início de cada ano no eixo; senão, a primeira e a última data */
    var a0 = new Date(t0).getFullYear(), a1 = new Date(t1).getFullYear();
    if (t1 - t0 > 400 * 86400000) {
      for (var a = a0 + 1; a <= a1; a++) {
        var xa = X(new Date(a + "-01-01T12:00:00").getTime());
        svg.appendChild(s("line", { x1: xa, x2: xa, y1: T, y2: H - B, class: "lgrid lano" }));
        svg.appendChild(s("text", { x: xa, y: H - 8, "text-anchor": "middle", class: "lax" }, String(a)));
      }
    } else {
      svg.appendChild(s("text", { x: L, y: H - 8, class: "lax" }, dataBR(lista[0].data)));
      svg.appendChild(s("text", { x: W - R, y: H - 8, "text-anchor": "end", class: "lax" }, dataBR(lista[lista.length - 1].data)));
    }
    if (pts.length > 1) svg.appendChild(s("polyline", { points: pts.map(function (q) { return X(q.t).toFixed(1) + "," + Y(q.v).toFixed(1); }).join(" "), class: "lline" }));
    /* balão com o dia e o detalhe: aparece ao passar o mouse e fica fixo ao tocar/clicar */
    var wrap = h("div", { class: "lwrap" }, svg), dica = h("div", { class: "ldica", hidden: true }), fixo = null;
    wrap.appendChild(dica);
    function mostrar(q, c) {
      dica.innerHTML = "";
      dica.appendChild(h("b", { text: dataBR(q.x.data) }));
      dica.appendChild(h("span", { text: q.x.det || o.fmt(q.v) }));
      dica.hidden = false;
      var rw = wrap.getBoundingClientRect(), rc = c.getBoundingClientRect();
      var x = rc.left + rc.width / 2 - rw.left + wrap.scrollLeft, y = rc.top - rw.top;
      dica.style.left = Math.max(4, Math.min(x - dica.offsetWidth / 2, wrap.scrollWidth - dica.offsetWidth - 4)) + "px";
      dica.style.top = (y - dica.offsetHeight - 10 < 0 ? y + rc.height + 10 : y - dica.offsetHeight - 10) + "px";
    }
    function esconder() { if (fixo) mostrar(fixo.q, fixo.c); else dica.hidden = true; }
    pts.forEach(function (q, i) {
      var c = s("circle", { cx: X(q.t), cy: Y(q.v), r: 5, class: "lpt" });
      /* área de toque maior que a bolinha, para o dedo acertar no celular */
      var alvo = s("circle", { cx: X(q.t), cy: Y(q.v), r: 16, class: "lhit", tabindex: 0, role: "button", "aria-label": dataBR(q.x.data) + ", " + (q.x.det || o.fmt(q.v)) });
      alvo.addEventListener("mouseenter", function () { c.classList.add("on"); mostrar(q, c); });
      alvo.addEventListener("mouseleave", function () { if (!fixo || fixo.c !== c) c.classList.remove("on"); esconder(); });
      alvo.addEventListener("click", function (e) {
        e.stopPropagation();
        if (fixo) fixo.c.classList.remove("on");
        if (fixo && fixo.c === c) { fixo = null; dica.hidden = true; return; }
        fixo = { q: q, c: c }; c.classList.add("on"); mostrar(q, c);
      });
      alvo.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alvo.dispatchEvent(new MouseEvent("click")); } });
      svg.appendChild(c);
      if (i === pts.length - 1) svg.appendChild(s("text", { x: Math.min(X(q.t), W - R - 4), y: Y(q.v) - 12, "text-anchor": "end", class: "llab" }, o.fmt(q.v)));
      svg.appendChild(alvo);
    });
    /* tocar fora das bolinhas solta o balão */
    svg.addEventListener("click", function () { if (fixo) { fixo.c.classList.remove("on"); fixo = null; dica.hidden = true; } });
    return wrap;
  }

  /* ---------- Consumo: categoria → produtos → histórico de preços (docs/mercado-consumo.md) ----------
     Os números vêm de NUCLEO.mkc* (puro, testado) sobre as linhas reais da view "compras". Um filtro só (período, categoria, mercado, produto) vale para a tela toda. */
  function precoTxt(v, u) { return money(v) + (u === "kg" ? "/kg" : u === "l" ? "/L" : ""); }
  function qtdUn(q) { return Object.keys(q).map(function (u) { return fmtQtd(q[u], u); }).join(" + "); }
  function viewConsumo(body) {
    body.appendChild(seletorAreaTela());
    if (!rowsT().length) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Nenhuma compra nesta área ainda." }))); return; }
    var N = NU(), c = st.c = st.c || { per: "tudo", categoria: "", mercado: "", produto: "", ord: "gasto", prod: null, todos: false };
    var hoje = new Date().toISOString().slice(0, 10);
    var meses = Object.keys(groupBy(rowsT(), function (x) { return x.mk; })).sort().reverse();
    var mercs = Object.keys(groupBy(rowsT(), function (x) { return x.mercado; })).sort();
    var cats = st.areaT ? [] : N.MK_CATEGORIAS.slice(); rowsT().forEach(function (x) { var k = catOf(x.categoria); if (cats.indexOf(k) < 0) cats.push(k); });
    if (/^\d{4}-\d{2}$/.test(c.per) && meses.indexOf(c.per) < 0) c.per = "tudo";
    var top = panel("Consumo e histórico de preços", "Escolha o período, a categoria e o mercado. Tudo abaixo (totais, produtos e preços) usa os mesmos filtros, só com as compras que existem.");
    var seg = h("div", { class: "seg mkmeses", role: "group", "aria-label": "Período" }), segB = [];
    [["tudo", "Tudo"], ["3m", "3 meses"], ["6m", "6 meses"], ["12m", "12 meses"]].forEach(function (p) {
      var b = h("button", { type: "button", text: p[1] }); b.onclick = function () { c.per = p[0]; c.prod = null; mes.value = ""; draw(); }; segB.push([b, p[0]]); seg.appendChild(b);
    });
    var mes = h("select", { "aria-label": "Mês específico" }, h("option", { value: "", text: "Mês específico" }),
      meses.map(function (k) { return h("option", { value: k, selected: c.per === k ? "" : null, text: mesNome(k).charAt(0).toUpperCase() + mesNome(k).slice(1) }); }));
    mes.onchange = function () { c.per = mes.value || "tudo"; c.prod = null; draw(); };
    var selCat = h("select", { "aria-label": "Categoria" }, h("option", { value: "", text: "Todas as categorias" }),
      cats.map(function (k) { return h("option", { value: k, selected: c.categoria === k ? "" : null, text: k }); }));
    selCat.onchange = function () { c.categoria = selCat.value; c.prod = null; draw(); };
    var selMerc = h("select", { "aria-label": "Mercado" }, h("option", { value: "", text: "Todos os mercados" }),
      mercs.map(function (m) { return h("option", { value: m, selected: c.mercado === m ? "" : null, text: semCidade(m) }); }));
    selMerc.onchange = function () { c.mercado = selMerc.value; c.prod = null; draw(); };
    var busca = h("input", { type: "search", placeholder: "Buscar produto", "aria-label": "Buscar produto", value: c.produto, autocomplete: "off" });
    busca.addEventListener("input", function () { c.produto = busca.value; c.prod = null; draw(); });
    var limpar = h("button", { type: "button", class: "ghostbtn", text: "Limpar filtros" });
    limpar.onclick = function () { st.c = null; drawApp("consumo"); };
    top.appendChild(seg); top.appendChild(h("div", { class: "vfil" }, mes, selCat, selMerc, busca, limpar));
    /* exporta exatamente o que os filtros acima selecionam (mesmo período, categoria, mercado e busca) */
    var exC = blocoExportar(function () { var pr = N.mkcPeriodo(c.per, hoje); return N.mkxConsumo(rowsT(), { de: pr.de, ate: pr.ate, categoria: c.categoria, mercado: c.mercado, produto: c.produto }, { hoje: hojeLocal(), ord: c.ord }); });
    top.appendChild(exC.el);
    body.appendChild(top);
    var out = h("div", { class: "stack" }); body.appendChild(out);

    function draw() {
      segB.forEach(function (x) { x[0].setAttribute("aria-pressed", String(c.per === x[1])); });
      selCat.value = c.categoria; selMerc.value = c.mercado; mes.value = /^\d{4}-\d{2}$/.test(c.per) ? c.per : "";
      var pr = N.mkcPeriodo(c.per, hoje), f = { de: pr.de, ate: pr.ate, categoria: c.categoria, mercado: c.mercado, produto: c.produto };
      var base = N.mkcFiltrar(rowsT(), f, { categoria: 1 }), sel = N.mkcFiltrar(rowsT(), f), R = N.mkcResumo(sel, base);
      out.innerHTML = ""; exC.atualizar();
      var rotPer = c.per === "tudo" ? "em todo o histórico" : /^\d/.test(c.per) && c.per.length === 7 ? "em " + mesNome(c.per) : "nos últimos " + parseInt(c.per, 10) + " meses";
      out.appendChild(h("div", { class: "kpis" },
        kpi((c.categoria || "Mercado") + " · gasto", money(R.total), rotPer),
        kpi("Participação", c.categoria ? PCT.format(R.pct) : "100%", c.categoria ? "do gasto do período (" + money(R.base) + ")" : "todas as categorias"),
        kpi("Produtos diferentes", String(R.produtos), R.itens + (R.itens === 1 ? " item" : " itens") + " comprados"),
        kpi("Compras", String(R.compras), R.compras ? "média de " + money(R.total / R.compras) + " por compra" : "")));
      if (!sel.length) {
        out.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: c.categoria ? "Sem compras em " + c.categoria + " com esses filtros." : "Nenhuma compra com esses filtros." })));
      }
      /* categorias do período (sem o filtro de categoria, para dar para trocar) */
      var cs = N.mkcCategorias(base);
      if (cs.linhas.length) {
        var pc = panel("Por categoria", "Clique numa categoria para ver os produtos dela. Clique de novo para voltar a todas.");
        var max = Math.max.apply(null, cs.linhas.map(function (x) { return x.total; }).concat([1]));
        pc.appendChild(h("div", { class: "hbars" }, cs.linhas.map(function (x) {
          var on = c.categoria === x.categoria;
          var b = h("button", { type: "button", class: "hb" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", title: x.categoria + ": " + money(x.total) + " (" + PCT.format(x.pct) + ")" },
            h("span", { class: "hbl" }, x.categoria, h("small", { text: x.produtos + (x.produtos === 1 ? " produto" : " produtos") })),
            h("span", { class: "hbt" }, h("span", { class: "hbf", style: "width:" + (x.total / max * 100).toFixed(1) + "%" })),
            h("span", { class: "hbv" }, money(x.total), h("small", { text: " " + PCT.format(x.pct) })));
          b.onclick = function () { c.categoria = on ? "" : x.categoria; c.prod = null; c.todos = false; draw(); };
          if (window.racDica) window.racDica.ligar(b, function () { return [x.categoria, money(x.total) + " · " + PCT.format(x.pct) + " do período · " + x.produtos + (x.produtos === 1 ? " produto" : " produtos") + " · " + x.compras + (x.compras === 1 ? " compra" : " compras")]; });
          return b;
        })));
        out.appendChild(pc);
      }
      if (!sel.length) return;
      /* produtos da seleção */
      var ps = N.mkcProdutos(sel, c.ord), lim = c.todos ? ps.length : 40;
      var pp = panel(c.categoria || "Todos os produtos", ps.length + (ps.length === 1 ? " produto" : " produtos") + " · " + money(R.total) + " " + rotPer + ". Clique num produto para ver compras e preços.");
      var ord = h("select", { "aria-label": "Ordenar produtos" }, [["gasto", "Maior gasto"], ["frequencia", "Mais comprados"], ["nome", "Nome (A a Z)"]].map(function (o) { return h("option", { value: o[0], selected: c.ord === o[0] ? "" : null, text: o[1] }); }));
      ord.onchange = function () { c.ord = ord.value; draw(); };
      pp.appendChild(h("div", { class: "vfil" }, ord));
      pp.appendChild(h("div", { class: "plst" }, ps.slice(0, lim).map(function (x) {
        var b = h("button", { type: "button", class: "plr" + (c.prod === x.nome ? " on" : ""), title: "Ver compras e preços de " + x.nome },
          h("span", { class: "pln" }, h("b", { text: x.nome }), h("span", { class: "sub", text: (c.categoria ? "" : x.categoria + " · ") + x.compras + (x.compras === 1 ? " compra" : " compras") + (x.freqDias ? " · a cada ~" + x.freqDias + " dias" : "") })),
          h("span", { class: "plq", text: qtdUn(x.qtd) }), h("span", { class: "plt", text: money(x.total) }));
        b.onclick = function () { c.prod = c.prod === x.nome ? null : x.nome; draw(); window.scrollTo({ top: 0, behavior: "smooth" }); };
        return b;
      })));
      if (ps.length > lim) { var mais = h("button", { type: "button", class: "ghostbtn", text: "Mostrar todos (" + ps.length + ")" }); mais.onclick = function () { c.todos = true; draw(); }; pp.appendChild(h("div", { class: "vfil" }, mais)); }
      /* o detalhe abre antes da lista: não precisa rolar */
      if (c.prod) { var det = detalheProduto(N, c, f); if (det) out.appendChild(det); }
      out.appendChild(pp);
      var pm = N.mkcPorMes(sel);
      if (pm.length > 1) {
        var tm = panel("Mês a mês neste filtro", "Só meses em que houve compra.");
        tm.appendChild(tabela(["Mês", "Gasto", "Compras", "Itens", "Quantidade"], pm.slice().reverse().slice(0, 24).map(function (m) { return [mesNome(m.mes), money(m.total), String(m.compras), String(m.itens), qtdUn(m.qtd)]; }), 1));
        out.appendChild(tm);
      }
    }
    draw();
  }
  /* Detalhe de um produto: um bloco por unidade de medida (nunca mistura kg com un), com último preço, variação, menor/maior, média ponderada,
     evolução, comparação entre mercados e o histórico de compras. Usa período e mercado do filtro. */
  function detalheProduto(N, c, f) {
    var rp = N.mkcFiltrar(rowsT(), f, { categoria: 1, produto: 1 }).filter(function (x) { return x.produto === c.prod; });
    var d = N.mkcProduto(rp);
    var fechar = h("button", { type: "button", class: "ghostbtn", text: "Fechar" });
    fechar.onclick = function () { c.prod = null; drawApp("consumo"); };
    var p = h("div", { class: "panel mkdet" });
    if (!d) { p.appendChild(h("p", { class: "empty", text: "Sem compras de " + c.prod + " com esses filtros." })); p.appendChild(fechar); return p; }
    p.appendChild(h("div", { class: "ulhead" }, h("div", null, h("h2", { text: d.nome }), h("p", { class: "sub", text: d.categoria + " · " + d.compras + (d.compras === 1 ? " compra" : " compras") + " · " + money(d.total) + " · " + d.mercados.map(semCidade).join(", ") })), fechar));
    if (d.unidades.length > 1) p.appendChild(h("p", { class: "qrwarn", text: "Este produto foi comprado em mais de uma unidade de medida. Os preços ficam separados por unidade, sem misturar." }));
    d.unidades.forEach(function (u) {
      var nomeU = u.unidade === "kg" ? "por kg" : u.unidade === "l" ? "por litro" : "por unidade";
      p.appendChild(h("h3", { class: "dayh", text: "Preço " + nomeU + " · " + u.compras + (u.compras === 1 ? " compra" : " compras") }));
      /* preço: os números levam ao gráfico da unidade; quantidade e total abrem o histórico de compras (22/12/2026) */
      var verHist = function () { if (hist) hist.open = true; return hist; };
      function kv(l, v, s, ir) { return kLig(h("div", null, h("span", { class: "kl", text: l }), h("b", { class: "kv", text: v }), s ? h("span", { class: "sub", text: s }) : null), ir || "grafico"); }
      function onde(x) { return x ? dataBR(x.data) + " · " + semCidade(x.mercado) : ""; }
      p.appendChild(h("div", { class: "kgasto" },
        kv("Último preço", precoTxt(u.ultimo.preco, u.unidade), onde(u.ultimo)),
        kLig(h("div", null, h("span", { class: "kl", text: "Contra a compra anterior" }), u.suficiente ? h("b", { class: "kv" }, varTag(u.variacaoUltimo)) : h("b", { class: "kv", text: "—" }),
          h("span", { class: "sub", text: u.suficiente ? "era " + precoTxt(u.anterior.preco, u.unidade) + " em " + dataBR(u.anterior.data) : "só 1 compra: sem comparação" })), verHist),
        kv("Menor preço", precoTxt(u.menor.preco, u.unidade), onde(u.menor)),
        kv("Maior preço", precoTxt(u.maior.preco, u.unidade), onde(u.maior)),
        kv("Preço médio", u.precoMedio === null ? "—" : precoTxt(u.precoMedio, u.unidade), "média ponderada pela quantidade"),
        kv("Quantidade comprada", fmtQtd(u.qtd, u.unidade), null, verHist),
        kv("Total gasto", money(u.total), "já com os descontos", verHist)));
      if (u.suficiente) {
        p.appendChild(graficoLinha(u.serie.map(function (x) { return { data: x.data, v: x.v, det: precoTxt(x.v, u.unidade) + " · " + semCidade(x.mercado) }; }), { fmt: money, aria: "Preço de " + d.nome + " " + nomeU + " ao longo do tempo" }));
      } else p.appendChild(h("p", { class: "sub", text: "Há uma compra só nesta unidade: ainda não dá para mostrar a evolução do preço." }));
      if (u.mercados.length > 1) {
        p.appendChild(h("h3", { class: "dayh", text: "Comparação entre mercados (" + nomeU + ")" }));
        p.appendChild(tabela(["Mercado", "Compras", "Último preço", "Menor", "Médio", "Última compra"], u.mercados.map(function (m, i) {
          return [semCidade(m.mercado) + (i === 0 ? " · mais barato no último preço" : ""), String(m.compras), precoTxt(m.ultimo, u.unidade), precoTxt(m.menor, u.unidade), m.medio === null ? "—" : precoTxt(m.medio, u.unidade), dataBR(m.data)];
        }), 1));
      }
      var hist = h("details", { class: "mknota" }, h("summary", null, h("span", { class: "mkn" }, h("b", { text: "Histórico de compras" }), h("span", { class: "sub", text: " · " + u.historico.length })), h("span", { class: "mkt" })),
        tabela(["Data", "Mercado", "Qtd", "Unit.", "Total"], u.historico.slice().reverse().map(function (x) { return [dataBR(x.data), semCidade(x.mercado), fmtQtd(x.quantidade, x.unidade), precoTxt(x.unitario, x.unidade), money(x.total)]; }), 2));
      p.appendChild(hist);
    });
    return p;
  }

  /* ---------- Comparar períodos (docs/mercado-comparar.md) ----------
     A = período analisado, B = período de comparação (a base). Contas em NUCLEO.mkcComparar (puro); aqui só desenha. Só lê as linhas já carregadas. */
  var LEITURA = { ambos: "preço e quantidade", preco: "preço", quantidade: "quantidade", misto: "efeitos opostos", estavel: "estável", so_a: "só no período A", so_b: "só no período B" };
  function sinalMoney(v) { return (v > 0 ? "+" : "") + money(v); }
  function pctTxt(m) { return m.pct == null ? "—" : (m.pct > 0 ? "+" : "") + PCT.format(m.pct); }
  /* variação como o site já faz (▲/▼); sem base não inventa percentual */
  function varMetric(m) {
    if (m.pct != null) return varTag(m.pct);
    var t = m.estado === "novo" ? "novo (sem base)" : m.estado === "sumiu" ? "sem compras em A" : "—";
    return h("span", { class: "sub", text: t });
  }
  function estadoGasto(m) {
    return m.estado === "subiu" ? "▲ gastou mais" : m.estado === "caiu" ? "▼ gastou menos" : m.estado === "novo" ? "sem compras no período B: sem base para variação" :
      m.estado === "sumiu" ? "sem compras no período A" : m.estado === "zero" ? "sem compras nos dois períodos" : "= igual";
  }
  /* tabela ordenável pelo cabeçalho (como em Preços): cols = [{ t, v: item → número/texto/null, c: item → célula }]; ord = { k, d } (k < 0 mantém a ordem dada) */
  function tabelaOrd(cols, itens, ord, repintar, lim) {
    var l = itens.slice(), k = ord.k, d = ord.d;
    if (k >= 0) l.sort(function (a, b) {
      var x = cols[k].v(a), y = cols[k].v(b);
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
      return (typeof x === "string" ? x.localeCompare(y) : x - y) * d;
    });
    if (lim) l = l.slice(0, lim);
    var tb = tabela(cols.map(function (c) { return c.t; }), l.map(function (it) { return cols.map(function (c) { return c.c(it); }); }), 1);
    tb.querySelectorAll("th").forEach(function (th, i) {
      var ativo = i === k;
      th.classList.add("ordcol"); if (ativo) th.classList.add("on");
      th.setAttribute("aria-sort", ativo ? (d === 1 ? "ascending" : "descending") : "none");
      th.tabIndex = 0; th.title = "Ordenar por " + cols[i].t.toLowerCase();
      th.appendChild(h("span", { class: "ordseta", "aria-hidden": "true", text: ativo ? (d === 1 ? " ▲" : " ▼") : " ↕" }));
      function ordenar() { ord.k = i; ord.d = ativo ? -d : 1; repintar(); }
      th.onclick = ordenar; th.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ordenar(); } };
    });
    return tb;
  }
  function viewComparar(body, src, chave, refaz) {
    if (!src) { body.appendChild(seletorAreaTela()); if (!rowsT().length) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Nenhuma compra nesta área ainda." }))); return; } }
    var RW = src || rowsT(), CH = chave || "cmp";   /* src/chave/refaz: o mesmo comparador dentro de um painel de área (Lote A) usa as linhas e o estado da área */
    var N = NU(), hoje = new Date().toISOString().slice(0, 10);
    function novo(id) { var a = N.mkcAtalho(id, hoje); return { atalho: id, a: a.a, b: a.b, categoria: "", mercado: "", produto: "", lista: "todos", prod: null, ordP: { k: -1, d: -1 }, ordM: { k: -1, d: -1 }, todos: false }; }
    var c = st[CH] = st[CH] || novo("mes");
    var mercs = Object.keys(groupBy(RW, function (x) { return x.mercado; })).sort();
    var cats = src || st.areaT ? [] : N.MK_CATEGORIAS.slice(); RW.forEach(function (x) { var k = catOf(x.categoria); if (cats.indexOf(k) < 0) cats.push(k); });
    var top = panel("Comparar períodos", "A é o período analisado e B é o de comparação (a base). Diferença = A − B; variação = (A − B) ÷ B. Os mesmos filtros valem para os dois.");
    var selA = h("select", { "aria-label": "Atalho de períodos" }, [["mes", "Este mês × mês anterior"], ["30d", "Últimos 30 dias × 30 dias anteriores"], ["3m", "Últimos 3 meses × 3 meses anteriores"], ["6m", "Últimos 6 meses × 6 meses anteriores"], ["custom", "Escolha personalizada"]]
      .map(function (o) { return h("option", { value: o[0], selected: c.atalho === o[0] ? "" : null, text: o[1] }); }));
    function data(rot, p, k) {
      var i = h("input", { type: "date", value: p[k], "aria-label": rot });
      i.addEventListener("change", function () { p[k] = i.value; c.atalho = "custom"; c.prod = null; draw(); });
      return i;
    }
    var da = [data("Período A: data inicial", c.a, "de"), data("Período A: data final", c.a, "ate")], db = [data("Período B: data inicial", c.b, "de"), data("Período B: data final", c.b, "ate")];
    selA.onchange = function () {
      if (selA.value === "custom") { c.atalho = "custom"; draw(); return; }
      var a = N.mkcAtalho(selA.value, hoje); c.atalho = selA.value; c.a = a.a; c.b = a.b; c.prod = null; draw();
    };
    var selCat = h("select", { "aria-label": "Categoria" }, h("option", { value: "", text: "Todas as categorias" }), cats.map(function (k) { return h("option", { value: k, selected: c.categoria === k ? "" : null, text: k }); }));
    selCat.onchange = function () { c.categoria = selCat.value; c.prod = null; draw(); };
    var selMerc = h("select", { "aria-label": "Mercado" }, h("option", { value: "", text: "Todos os mercados" }), mercs.map(function (m) { return h("option", { value: m, selected: c.mercado === m ? "" : null, text: semCidade(m) }); }));
    selMerc.onchange = function () { c.mercado = selMerc.value; c.prod = null; draw(); };
    var busca = h("input", { type: "search", placeholder: "Buscar produto", "aria-label": "Buscar produto", value: c.produto, autocomplete: "off" });
    busca.addEventListener("input", function () { c.produto = busca.value; c.prod = null; draw(); });
    var limpar = h("button", { type: "button", class: "ghostbtn", text: "Limpar filtros" });
    limpar.onclick = function () { st[CH] = null; if (refaz) refaz(); else drawApp("comparar"); };
    top.appendChild(h("div", { class: "vfil" }, selA));
    top.appendChild(h("div", { class: "vfil" }, h("span", { class: "sub", text: "Período A" }), da[0], h("span", { class: "sub", text: "até" }), da[1]));
    top.appendChild(h("div", { class: "vfil" }, h("span", { class: "sub", text: "Período B" }), db[0], h("span", { class: "sub", text: "até" }), db[1]));
    top.appendChild(h("div", { class: "vfil" }, selCat, selMerc, busca, limpar));
    /* exporta os períodos A e B, os filtros e a lista de produtos escolhida abaixo */
    var exCm = blocoExportar(function () { return N.mkxComparar(RW, c.a, c.b, { categoria: c.categoria, mercado: c.mercado, produto: c.produto }, { hoje: hojeLocal(), lista: c.lista }); });
    top.appendChild(exCm.el);
    body.appendChild(top);
    var out = h("div", { class: "stack" }); body.appendChild(out);

    function draw() {
      selA.value = c.atalho; selCat.value = c.categoria; selMerc.value = c.mercado;
      da[0].value = c.a.de; da[1].value = c.a.ate; db[0].value = c.b.de; db[1].value = c.b.ate;
      out.innerHTML = ""; exCm.atualizar();
      var f = { categoria: c.categoria, mercado: c.mercado, produto: c.produto, soPresentes: !!src || !!st.areaT };   /* na área só as categorias que têm compras */
      var r = N.mkcComparar(RW, c.a, c.b, f);
      if (!r.ok) { out.appendChild(h("div", { class: "panel" }, h("p", { class: "qrwarn", text: r.erro }))); return; }
      var G = r.geral, rotA = dataBR(r.a.de) + " a " + dataBR(r.a.ate) + " · " + r.a.dias + (r.a.dias === 1 ? " dia" : " dias"), rotB = dataBR(r.b.de) + " a " + dataBR(r.b.ate) + " · " + r.b.dias + (r.b.dias === 1 ? " dia" : " dias");
      var avisos = h("div");
      if (r.sobrepoe) avisos.appendChild(h("p", { class: "qrwarn", text: "Os períodos A e B se sobrepõem: as compras das datas em comum entram nos dois." }));
      if (r.a.dias !== r.b.dias) avisos.appendChild(h("p", { class: "sub", text: "Os períodos têm durações diferentes (A: " + r.a.dias + " dias, B: " + r.b.dias + " dias). Olhe também o gasto por dia." }));
      if (c.categoria || c.mercado || c.produto) avisos.appendChild(h("p", { class: "sub", text: "Filtros nos dois períodos:" + (c.categoria ? " categoria " + c.categoria + ";" : "") + (c.mercado ? " mercado " + semCidade(c.mercado) + ";" : "") + (c.produto ? " produto “" + c.produto + "”;" : "") }));
      out.appendChild(avisos);
      out.appendChild(h("div", { class: "kpis" },
        kpi("Gasto no período A", money(G.total.a), rotA),
        kpi("Gasto no período B", money(G.total.b), rotB),
        kpi("Diferença (A − B)", G.total.dif == null ? "—" : sinalMoney(G.total.dif), estadoGasto(G.total), G.total.estado === "subiu" ? "up" : G.total.estado === "caiu" ? "down" : ""),
        kpi("Variação", pctTxt(G.total), G.total.pct == null ? "sem base para percentual" : "sobre o gasto do período B", G.total.estado === "subiu" ? "up" : G.total.estado === "caiu" ? "down" : "")));
      /* quadro geral */
      var linhasG = [["Total gasto", G.total, money], ["Gasto por dia", G.porDia, money], ["Compras", G.compras, String], ["Itens comprados", G.itens, String], ["Produtos diferentes", G.produtos, String], ["Gasto médio por compra", G.ticket, money]]
        .concat(G.qtd.map(function (q) { return ["Quantidade (" + unRot(q.unidade) + ")", q.m, function (v) { return fmtQtd(v, q.unidade); }]; }));
      var pg = panel("Comparação geral", "Quantidades ficam separadas por unidade (kg, L, un): nunca somadas entre si.");
      pg.appendChild(tabela(["Indicador", "Período A", "Período B", "Diferença", "Variação"], linhasG.map(function (x) {
        var m = x[1], fm = x[2];
        return [x[0], m.a == null ? "—" : fm(m.a), m.b == null ? "—" : fm(m.b), m.dif == null ? "—" : (m.dif > 0 ? "+" : "") + (fm === money ? money(m.dif) : fm(m.dif)), varMetric(m)];
      }), 1));
      out.appendChild(pg);
      /* categorias: barras lado a lado (A em destaque, B em cinza), clicáveis */
      var comCompra = r.categorias.filter(function (x) { return x.m.a > 0 || x.m.b > 0; }), sem = r.categorias.filter(function (x) { return !x.m.a && !x.m.b; });
      var pc = panel("Por categoria", "Barra de cima: período A. Barra de baixo (cinza): período B. Clique numa categoria para ver só ela, com os produtos; clique de novo para voltar.");
      if (comCompra.length) {
        var max = Math.max.apply(null, comCompra.map(function (x) { return Math.max(x.m.a, x.m.b); }).concat([1]));
        pc.appendChild(h("div", { class: "hbars" }, comCompra.map(function (x) {
          var on = c.categoria === x.categoria;
          var b = h("button", { type: "button", class: "hb cmp" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", title: x.categoria + ": A " + money(x.m.a) + " · B " + money(x.m.b) },
            h("span", { class: "hbl" }, x.categoria, h("small", { text: "A " + PCT.format(x.partA) + " · B " + PCT.format(x.partB) + " do gasto" })),
            h("span", { class: "cmpt" }, h("span", { class: "hbt" }, h("span", { class: "hbf", style: "width:" + (x.m.a / max * 100).toFixed(1) + "%" })), h("span", { class: "hbt" }, h("span", { class: "hbf b", style: "width:" + (x.m.b / max * 100).toFixed(1) + "%" }))),
            h("span", { class: "hbv" }, "A " + money(x.m.a), h("small", { text: " · B " + money(x.m.b) }), h("small", { class: "vt " + (x.m.dif > 0 ? "up" : x.m.dif < 0 ? "down" : "flat"), text: " · " + (x.m.pct == null ? estadoGasto(x.m).split(":")[0] : (x.m.pct > 0 ? "▲ " : x.m.pct < 0 ? "▼ " : "= ") + PCT.format(Math.abs(x.m.pct))) })));
          b.onclick = function () { c.categoria = on ? "" : x.categoria; c.prod = null; c.todos = false; draw(); };
          if (window.racDica) window.racDica.ligar(b, function () { return [x.categoria, "A " + money(x.m.a) + " (" + PCT.format(x.partA) + ") · B " + money(x.m.b) + " (" + PCT.format(x.partB) + ") · diferença " + sinalMoney(x.m.dif || 0) + " · " + pctTxt(x.m)]; });
          return b;
        })));
      } else pc.appendChild(h("p", { class: "empty", text: "Nenhuma compra nos dois períodos com esses filtros." }));
      if (sem.length) pc.appendChild(h("p", { class: "sub", text: "Sem compras nos dois períodos: " + sem.map(function (x) { return x.categoria; }).join(", ") + "." }));
      out.appendChild(pc);

      /* detalhe de um produto (nome + unidade) */
      if (c.prod) { var det = detalheComparar(N, c, r, f); if (det) out.appendChild(det); }

      /* produtos */
      var rk = N.mkcCompRank(r.produtos, 1000);
      var LISTAS = [["todos", "Todos (maior diferença de gasto primeiro)", r.produtos], ["aumento", "Maior aumento de gasto", rk.maiorAumentoGasto], ["reducao", "Maior redução de gasto", rk.maiorReducaoGasto],
        ["qtdmais", "Aumento de quantidade", rk.aumentoQtd], ["qtdmenos", "Redução de quantidade", rk.reducaoQtd], ["precomais", "Preço unitário subiu", rk.precoSubiu], ["precomenos", "Preço unitário caiu", rk.precoCaiu],
        ["soa", "Só no período A", rk.soA], ["sob", "Só no período B", rk.soB]];
      var lista = LISTAS.filter(function (x) { return x[0] === c.lista; })[0] || LISTAS[0];
      var pp = panel("Produtos", "Cada linha é um produto numa unidade. Gasto, quantidade e preço unitário são lidos separadamente: gastar mais pode ser só comprar mais.");
      var selL = h("select", { "aria-label": "Lista de produtos" }, LISTAS.map(function (x) { return h("option", { value: x[0], selected: x[0] === lista[0] ? "" : null, text: x[1] + " (" + x[2].length + ")" }); }));
      selL.onchange = function () { c.lista = selL.value; c.ordP = { k: -1, d: -1 }; c.todos = false; draw(); };
      pp.appendChild(h("div", { class: "vfil" }, selL));
      var holder = h("div"); pp.appendChild(holder);
      var COLS = [
        { t: "Produto", v: function (x) { return x.nome; }, c: function (x) { var b = h("button", { type: "button", class: "mkprod", text: x.nome }); b.onclick = function () { c.prod = c.prod === x.chave ? null : x.chave; draw(); window.scrollTo({ top: 0, behavior: "smooth" }); }; return h("span", null, b, h("span", { class: "sub", text: " · " + unRot(x.unidade) + " · " + x.categoria })); } },
        { t: "Gasto A", v: function (x) { return x.gasto.a; }, c: function (x) { return x.a ? money(x.a.total) : "—"; } },
        { t: "Gasto B", v: function (x) { return x.gasto.b; }, c: function (x) { return x.b ? money(x.b.total) : "—"; } },
        { t: "Dif. gasto", v: function (x) { return x.gasto.dif; }, c: function (x) { return h("span", { class: "vt " + (x.gasto.dif > 0 ? "up" : x.gasto.dif < 0 ? "down" : "flat"), text: sinalMoney(x.gasto.dif) + (x.gasto.pct != null ? " (" + pctTxt(x.gasto) + ")" : "") }); } },
        { t: "Qtd A", v: function (x) { return x.a ? x.a.qtd : null; }, c: function (x) { return x.a ? fmtQtd(x.a.qtd, x.unidade) : "—"; } },
        { t: "Qtd B", v: function (x) { return x.b ? x.b.qtd : null; }, c: function (x) { return x.b ? fmtQtd(x.b.qtd, x.unidade) : "—"; } },
        { t: "Var. qtd", v: function (x) { return x.estado === "ambos" ? x.qtd.pct : null; }, c: function (x) { return x.estado === "ambos" ? varMetric(x.qtd) : h("span", { class: "sub", text: "—" }); } },
        { t: "Preço A", v: function (x) { return x.a && x.a.preco != null ? x.a.preco : null; }, c: function (x) { return x.a && x.a.preco != null ? precoTxt(x.a.preco, x.unidade) : "—"; } },
        { t: "Preço B", v: function (x) { return x.b && x.b.preco != null ? x.b.preco : null; }, c: function (x) { return x.b && x.b.preco != null ? precoTxt(x.b.preco, x.unidade) : "—"; } },
        { t: "Var. preço", v: function (x) { return x.preco ? x.preco.pct : null; }, c: function (x) { return x.preco ? varMetric(x.preco) : h("span", { class: "sub", title: "preço só é comparado com compra nos dois períodos", text: "—" }); } },
        { t: "Explicação", v: function (x) { return LEITURA[x.leitura]; }, c: function (x) { return LEITURA[x.leitura]; } }];
      function pintarP() {
        holder.innerHTML = "";
        var itens = lista[2];
        if (!itens.length) { holder.appendChild(h("p", { class: "empty", text: "Nenhum produto nesta lista com esses filtros." })); return; }
        var lim = c.todos ? itens.length : 40;
        holder.appendChild(tabelaOrd(COLS, itens, c.ordP, pintarP, lim));
        if (itens.length > lim) { var mais = h("button", { type: "button", class: "ghostbtn", text: "Mostrar todos (" + itens.length + ")" }); mais.onclick = function () { c.todos = true; pintarP(); }; holder.appendChild(h("div", { class: "vfil" }, mais)); }
      }
      pintarP();
      out.appendChild(pp);

      /* estabelecimentos */
      var pe = panel("Estabelecimentos", "Gasto e participação de cada mercado. Gasto maior não quer dizer preço maior (produtos e quantidades mudam); para comparar preço use o produto, na lista acima.");
      var holderM = h("div"); pe.appendChild(holderM);
      var COLM = [
        { t: "Mercado", v: function (x) { return semCidade(x.mercado); }, c: function (x) { var b = h("button", { type: "button", class: "mkprod", title: "Filtrar a página por este mercado", text: semCidade(x.mercado) }); b.onclick = function () { c.mercado = c.mercado === x.mercado ? "" : x.mercado; c.prod = null; draw(); }; return b; } },
        { t: "Gasto A", v: function (x) { return x.m.a; }, c: function (x) { return money(x.m.a); } },
        { t: "Gasto B", v: function (x) { return x.m.b; }, c: function (x) { return money(x.m.b); } },
        { t: "Diferença", v: function (x) { return x.m.dif; }, c: function (x) { return h("span", { class: "vt " + (x.m.dif > 0 ? "up" : x.m.dif < 0 ? "down" : "flat"), text: sinalMoney(x.m.dif) }); } },
        { t: "Variação", v: function (x) { return x.m.pct; }, c: function (x) { return varMetric(x.m); } },
        { t: "Part. A", v: function (x) { return x.partA; }, c: function (x) { return PCT.format(x.partA); } },
        { t: "Part. B", v: function (x) { return x.partB; }, c: function (x) { return PCT.format(x.partB); } },
        { t: "Mudança de part.", v: function (x) { return x.dPart; }, c: function (x) { return (x.dPart > 0 ? "+" : "") + (x.dPart * 100).toFixed(1).replace(".", ",") + " p.p."; } },
        { t: "Compras A/B", v: function (x) { return x.comprasA; }, c: function (x) { return x.comprasA + " / " + x.comprasB; } },
        { t: "Produtos A/B", v: function (x) { return x.produtosA; }, c: function (x) { return x.produtosA + " / " + x.produtosB; } }];
      function pintarM() { holderM.innerHTML = ""; holderM.appendChild(tabelaOrd(COLM, r.mercados, c.ordM, pintarM)); }
      if (r.mercados.length) { pintarM(); out.appendChild(pe); }
    }
    draw();
  }
  /* Detalhe de um produto (nome + unidade) nos dois períodos, lado a lado. Reaproveita NUCLEO.mkcProduto em cada período. */
  function detalheComparar(N, c, r, f) {
    var item = r.produtos.filter(function (x) { return x.chave === c.prod; })[0];
    var fechar = h("button", { type: "button", class: "ghostbtn", text: "Fechar" });
    fechar.onclick = function () { c.prod = null; drawApp("comparar"); };
    var p = h("div", { class: "panel mkdet" });
    if (!item) { p.appendChild(h("p", { class: "empty", text: "Este produto não aparece com os filtros atuais." })); p.appendChild(fechar); return p; }
    function bloco(per) {
      var l = N.mkcFiltrar(rowsT(), { de: per.de, ate: per.ate, mercado: f.mercado }, { categoria: 1, produto: 1 }).filter(function (x) { return N.mkcChaveProd(x) === item.chave; });
      var d = N.mkcProduto(l);
      return d ? d.unidades.filter(function (u) { return u.unidade === item.unidade; })[0] || null : null;
    }
    var A = bloco(c.a), B = bloco(c.b), un = item.unidade;
    p.appendChild(h("div", { class: "ulhead" }, h("div", null, h("h2", { text: item.nome + " · " + unRot(un) }), h("p", { class: "sub", text: item.categoria + " · explicação do gasto: " + LEITURA[item.leitura] })), fechar));
    function ponto(u, k) { return u && u[k] ? precoTxt(u[k].preco, un) + " · " + dataBR(u[k].data) + " · " + semCidade(u[k].mercado) : "—"; }
    var linhas = [
      ["Gasto total", A ? money(A.total) : "—", B ? money(B.total) : "—", sinalMoney(item.gasto.dif) + (item.gasto.pct != null ? " (" + pctTxt(item.gasto) + ")" : "")],
      ["Quantidade", A ? fmtQtd(A.qtd, un) : "—", B ? fmtQtd(B.qtd, un) : "—", item.estado === "ambos" ? pctTxt(item.qtd) : "—"],
      ["Compras", A ? String(A.compras) : "—", B ? String(B.compras) : "—", ""],
      ["Preço médio (ponderado)", A && A.precoMedio != null ? precoTxt(A.precoMedio, un) : "—", B && B.precoMedio != null ? precoTxt(B.precoMedio, un) : "—", item.preco ? pctTxt(item.preco) : "sem preço comparável"],
      ["Menor preço", ponto(A, "menor"), ponto(B, "menor"), ""], ["Maior preço", ponto(A, "maior"), ponto(B, "maior"), ""], ["Último preço no período", ponto(A, "ultimo"), ponto(B, "ultimo"), ""]];
    p.appendChild(tabela(["", "Período A", "Período B", "Variação"], linhas, 1));
    if (!item.preco) p.appendChild(h("p", { class: "sub", text: "O preço só é comparado quando o produto foi comprado nos dois períodos, na mesma unidade (" + unRot(un) + ")." }));
    function onde(u) { return u ? u.mercados.map(function (x) { return semCidade(x.mercado) + " (" + x.compras + (x.compras === 1 ? " compra" : " compras") + (x.medio != null ? ", médio " + precoTxt(x.medio, un) : "") + ")"; }).join("; ") : "sem compras"; }
    p.appendChild(h("p", { class: "sub", text: "Onde comprou em A: " + onde(A) }));
    p.appendChild(h("p", { class: "sub", text: "Onde comprou em B: " + onde(B) }));
    return p;
  }

  /* ---------- Alertas de preço (docs/mercado-alertas.md) ----------
     Regras fixas em NUCLEO.mkal* (sem IA). Configurações, limites e o que já foi lido ficam em PESSOAL["mercado-alertas"] (tabela pessoal: linha do dono, compartilhada com a casa pela política "casa compartilha" da 057, com a trava MFA e no backup).
     Só o dono vê esta aba. Não há envio por Web Push neste lote (docs/mercado-alertas.md). */
  /* Radar, alertas de preço, junção e canal da nota: do dono e da casa (Fernanda), desde 16/11/2026. O nome ficou por compatibilidade. */
  function ehDono() { return typeof isDonoOuCasa === "function" && isDonoOuCasa(); }
  function alLer() {
    var raw = (typeof PESSOAL !== "undefined" && PESSOAL && PESSOAL["mercado-alertas"]) || {};
    return { cfg: NU().mkalConfig(raw.cfg), estado: { lidos: Array.isArray(raw.estado && raw.estado.lidos) ? raw.estado.lidos : [] } };
  }
  function alGravar(cfg, estado, pronto) {
    if (typeof pessoalGravar !== "function") { if (pronto) pronto("Não consegui guardar agora."); return; }
    pessoalGravar("mercado-alertas", { v: 1, cfg: cfg, estado: estado }, pronto);
  }
  /* grava e redesenha na hora (PESSOAL já mudou); se a conta recusar depois, a mensagem aparece na próxima tela */
  function alPersistir(cfg, estado, ok) {
    st.alMsg = ok || "";
    alGravar(cfg, estado, function (erro) { if (erro) { st.alMsg = erro; drawApp("alertas"); } });
    drawApp("alertas");
  }
  function alContar() {
    if (!ehDono() || !rows) return 0;
    var L = alLer(), N = NU(), hoje = hojeLocal();
    return N.mkalClassificar(N.mkalGerar(rows, L.cfg), L.estado, hoje, L.cfg).resumo.novos;
  }
  /* Aba Alertas como painel: visão geral compacta (indicadores clicáveis por tipo) → lista do tipo → detalhe do alerta → ajustes.
     Só muda a apresentação: as regras (mkalGerar), a leitura (mkalClassificar/mkalMarcarLido) e a gravação (alPersistir → pessoal) são as mesmas.
     A vista atual fica em st.al.vista e sobrevive a marcar como lido (o app redesenha a tela). */
  /* Radar de Preços (docs/radar.md): dono e casa; o módulo js/radar.js carrega quando a aba abre e desenha o próprio corpo */
  function viewRadar(body) {
    if (!ehDono()) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Entre na sua conta para usar o Radar de Preços." }))); return; }
    body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Carregando o Radar…" })));
    var alvo = h("div", { class: "stack" }), ok = function () { body.innerHTML = ""; body.appendChild(alvo); return window.rtMontar(alvo, sb, user); };
    (window.precisa ? window.precisa(["radar"]) : Promise.reject(new Error("módulos indisponíveis"))).then(ok).catch(function (e) {
      body.innerHTML = ""; body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Não consegui abrir o Radar: " + (e && e.message ? e.message : e) })));
    });
  }
  function viewAlertas(body) {
    var N = NU(), hoje = hojeLocal(), iconeDe = {}, rotuloDe = {};
    N.MKAL_TIPOS.forEach(function (t) { rotuloDe[t[0]] = t[1]; iconeDe[t[0]] = t[2]; });
    if (!ehDono()) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Entre na sua conta para ver os alertas de preço." }))); return; }
    var L = alLer(), cfg = L.cfg, estado = L.estado;
    var cl = N.mkalClassificar(N.mkalGerar(rows, cfg), estado, hoje, cfg), R = cl.resumo;
    /* só os tipos ligados entram nas listas e nas contagens (como antes) */
    var todos = cl.alertas.filter(function (a) { return cfg.tipos[a.tipo].on; });
    var c = st.al = st.al || {}; c.vista = c.vista || "painel"; c.tipo = c.tipo || ""; c.anteriores = !!c.anteriores;
    if (c.vista === "produto" && !todos.some(function (a) { return a.id === c.sel; })) c.vista = c.volta === "lista" ? "lista" : "painel";
    var out = h("div", { class: "stack" }); body.appendChild(out);
    function ir(vista, extra) { c.vista = vista; Object.keys(extra || {}).forEach(function (k) { c[k] = extra[k]; }); pintar(); window.scrollTo(0, 0); }
    function unTxt(a) { return a.unidade === "kg" ? "/kg" : a.unidade === "l" ? "/L" : a.unidade === "un" ? "/un" : "/" + a.unidade; }
    function salvarLidos(ids) { alPersistir(cfg, N.mkalMarcarLido(estado, ids), ""); }
    function tipoRot() { return c.tipo ? iconeDe[c.tipo] + " " + rotuloDe[c.tipo] : "Todos os alertas"; }
    function voltar(rot, fn) { var b = h("button", { type: "button", class: "ghostbtn", text: rot }); b.onclick = fn; return b; }
    /* uma linha compacta do alerta: ponto de novo/lido, produto e unidade, onde e quando, preços e variação */
    function linha(a, comTipo) {
      var su = unTxt(a), precos = a.tipo === "limite" ? "limite " + money(a.anterior) + su + " · pago " + money(a.atual) + su
        : a.tipo === "melhor" ? semCidade(a.mercado) + " " + money(a.atual) + su + " × " + semCidade(a.refMercado) + " " + money(a.anterior) + su : money(a.anterior) + su + " → " + money(a.atual) + su;
      var b = h("button", { type: "button", class: "alrow t-" + a.tipo + (a.novo ? " novo" : " lido"), title: rotuloDe[a.tipo] + ": " + a.nome, "aria-label": (a.novo ? "Novo: " : a.lido ? "Lido: " : "Anterior: ") + rotuloDe[a.tipo] + ", " + a.nome },
        h("span", { class: "aldot", "aria-hidden": "true" }),
        h("span", { class: "alt" }, h("b", { text: a.nome + " · " + (a.unidade === "l" ? "L" : a.unidade) }),
          h("span", { class: "sub", text: (c.tipo && c.vista === "lista" && !comTipo ? "" : iconeDe[a.tipo] + " " + rotuloDe[a.tipo] + " · ") + semCidade(a.mercado) + " · " + dataBR(a.data) + (a.novo ? " · novo" : a.lido ? " · lido" : "") })),
        h("span", { class: "alp" }, a.pct != null ? varTag(a.pct) : null, h("span", { class: "sub", text: precos })));
      b.onclick = function () { ir("produto", { sel: a.id, volta: c.vista === "painel" ? "painel" : "lista" }); };
      return b;
    }
    function vPainel() {
      var novos = todos.filter(function (a) { return a.novo; }), resto = todos.length - novos.length;
      var top = panel("Alertas de preço", "Regras fixas, sem IA, sobre as compras registradas no RAC. “Menor preço” é o menor registrado aqui, não o do mercado. Toque num tipo para ver os alertas dele.");
      var bar = h("div", { class: "vfil" });
      var aj = h("button", { type: "button", class: "ghostbtn", text: "⚙ Ajustes" }); aj.onclick = function () { ir("ajustes", { volta: "painel" }); }; bar.appendChild(aj);
      if (novos.length) { var tl = h("button", { type: "button", class: "ghostbtn", text: "Marcar todos como lidos" }); tl.onclick = function () { salvarLidos(novos.map(function (a) { return a.id; })); }; bar.appendChild(tl); }
      top.appendChild(bar);
      var exA = blocoExportar(function () { return N.mkxAlertas(todos, { dono: ehDono(), hoje: hojeLocal(), tipo: "", filtro: "todos os tipos ligados (novos, lidos e anteriores)" }); });
      top.appendChild(exA.el); exA.atualizar();
      /* indicadores: novos + um por tipo (o "menor no período" só aparece se estiver ligado) */
      var tipos = N.MKAL_TIPOS.filter(function (t) { return t[0] !== "minimo_periodo" || cfg.tipos.minimo_periodo.on; });
      var grade = h("div", { class: "alkpis", role: "group", "aria-label": "Alertas por tipo" });
      var tn = h("button", { type: "button", class: "altile novos", "aria-label": "Novos: " + R.novos + ". Ver todos os alertas" },
        h("span", { class: "alic", "aria-hidden": "true", text: "●" }), h("span", { class: "alnm", text: "Novos" }), h("b", { class: "alnum", text: String(R.novos) }), h("span", { class: "alsub", text: (resto ? resto + " lidos ou anteriores · " : "") + "ver todos ›" }));
      tn.onclick = function () { ir("lista", { tipo: "" }); }; grade.appendChild(tn);
      tipos.forEach(function (t) {
        var on = cfg.tipos[t[0]].on, nNovos = R.porTipo[t[0]] || 0, nTot = cl.alertas.filter(function (a) { return a.tipo === t[0]; }).length;
        var b = h("button", { type: "button", class: "altile t-" + t[0] + (on ? "" : " off"), "aria-label": t[1] + ": " + (on ? nNovos + " novos" : "desligado") },
          h("span", { class: "alic", "aria-hidden": "true", text: t[2] }), h("span", { class: "alnm", text: t[1] }), h("b", { class: "alnum", text: on ? String(nNovos) : "—" }),
          h("span", { class: "alsub", text: on ? (nTot ? nTot + " no total · ver ›" : "nenhum ainda") : "desligado · ajustar ›" }));
        b.onclick = function () { on ? ir("lista", { tipo: t[0] }) : ir("ajustes", { volta: "painel" }); };
        grade.appendChild(b);
      });
      top.appendChild(grade); out.appendChild(top);
      var rec = h("div", { class: "panel" }, h("h2", { text: "Novos mais recentes" }));
      if (!novos.length) rec.appendChild(h("p", { class: "empty", text: todos.length ? "Nada novo. Os alertas anteriores estão em cada tipo." : "Nenhum alerta com as regras de hoje." }));
      novos.slice(0, 5).forEach(function (a) { rec.appendChild(linha(a, true)); });
      if (novos.length > 5) { var vm = h("button", { type: "button", class: "ghostbtn", text: "Ver os " + novos.length + " novos" }); vm.onclick = function () { ir("lista", { tipo: "" }); }; rec.appendChild(h("div", { class: "vfil" }, vm)); }
      out.appendChild(rec);
    }
    function vLista() {
      var base = todos.filter(function (a) { return !c.tipo || a.tipo === c.tipo; }), novos = base.filter(function (a) { return a.novo; }), resto = base.filter(function (a) { return !a.novo; });
      var p = panel(tipoRot(), novos.length + (novos.length === 1 ? " novo" : " novos") + " · " + base.length + (base.length === 1 ? " alerta" : " alertas") + " no total");
      p.appendChild(h("div", { class: "vfil" }, voltar("← Painel", function () { ir("painel"); })));
      var segT = h("div", { class: "seg mkmeses", role: "group", "aria-label": "Tipo de alerta" });
      [["", "Todos"]].concat(N.MKAL_TIPOS.filter(function (t) { return cfg.tipos[t[0]].on; }).map(function (t) { return [t[0], t[2] + " " + t[1].split(" ")[0]]; })).forEach(function (x) {
        var b = h("button", { type: "button", text: x[1], "aria-pressed": String(c.tipo === x[0]), title: x[0] ? rotuloDe[x[0]] : "Todos os tipos" }); b.onclick = function () { ir("lista", { tipo: x[0] }); }; segT.appendChild(b);
      });
      p.appendChild(segT);
      var mostrar = h("label", { class: "sub" }, h("input", { type: "checkbox", "aria-label": "Mostrar lidos e anteriores", checked: c.anteriores ? "" : null }), " Mostrar lidos e anteriores");
      achar1(mostrar).onchange = function () { c.anteriores = achar1(mostrar).checked; pintar(); };
      var f = h("div", { class: "vfil" }, mostrar);
      if (novos.length) { var tl = h("button", { type: "button", class: "ghostbtn", text: c.tipo ? "Marcar todos deste tipo como lidos" : "Marcar todos como lidos" }); tl.onclick = function () { salvarLidos(novos.map(function (a) { return a.id; })); }; f.appendChild(tl); }
      p.appendChild(f);
      /* exporta o grupo aberto: o tipo escolhido, só os novos (ou também os lidos e anteriores, se a caixa estiver marcada) */
      var exL = blocoExportar(function () { return N.mkxAlertas(base.filter(function (a) { return a.novo || c.anteriores; }), { dono: ehDono(), hoje: hojeLocal(), tipo: c.tipo, filtro: (c.tipo ? rotuloDe[c.tipo] : "todos os tipos ligados") + (c.anteriores ? " (novos, lidos e anteriores)" : " (só os novos)") }); });
      p.appendChild(exL.el); exL.atualizar(); out.appendChild(p);
      var l = h("div", { class: "panel" });
      if (!novos.length) l.appendChild(h("p", { class: "empty", text: base.length ? "Nenhum alerta novo neste grupo. Use “Mostrar lidos e anteriores” para ver o resto." : "Nenhum alerta com as regras de hoje." }));
      novos.forEach(function (a) { l.appendChild(linha(a)); });
      if (c.anteriores && resto.length) {
        l.appendChild(h("h3", { class: "dayh", text: "Lidos e anteriores (" + resto.length + ")" }));
        resto.slice(0, 60).forEach(function (a) { l.appendChild(linha(a)); });
        if (resto.length > 60) l.appendChild(h("p", { class: "sub", text: "Mostrando os 60 mais recentes de " + resto.length + "." }));
      }
      out.appendChild(l);
    }
    function vProduto() {
      var a = todos.filter(function (x) { return x.id === c.sel; })[0], su = unTxt(a), un = a.unidade === "l" ? "L" : a.unidade;
      var p = panel(iconeDe[a.tipo] + " " + a.nome + " · " + un, rotuloDe[a.tipo] + " · " + dataBR(a.data) + " · " + semCidade(a.mercado) + (a.novo ? " · novo" : a.lido ? " · lido" : " · anterior"));
      p.appendChild(h("div", { class: "vfil" }, voltar("← Painel", function () { ir("painel"); }), c.volta === "lista" ? voltar("← " + tipoRot(), function () { ir("lista"); }) : null));
      p.appendChild(h("h3", { class: "dayh", text: "Por que gerou este alerta" })); p.appendChild(h("p", { text: a.motivo }));
      p.appendChild(h("h3", { class: "dayh", text: "Comparação de preços" }));
      var cmp = a.tipo === "limite" ? [["Seu limite", money(a.anterior) + su, "—"], ["Preço pago", money(a.atual) + su, dataBR(a.data) + " · " + semCidade(a.mercado)]]
        : a.tipo === "melhor" ? [["Onde você comprou", money(a.anterior) + su, dataBR(a.refData) + " · " + semCidade(a.refMercado)], ["Mais barato em", money(a.atual) + su, dataBR(a.dataEncontrado) + " · " + semCidade(a.mercado)]]
        : [["Antes", money(a.anterior) + su, (a.refData ? dataBR(a.refData) : "—") + (a.refMercado ? " · " + semCidade(a.refMercado) : "")], ["Agora", money(a.atual) + su, dataBR(a.data) + " · " + semCidade(a.mercado)]];
      p.appendChild(tabela(["", "Preço", "Quando e onde"], cmp.concat([["Variação", a.pct != null ? varTag(a.pct) : "—", ""], ["Diferença", a.anterior != null ? sinalMoney(Math.round((a.atual - a.anterior) * 100) / 100) + su : "—", ""]]), 1));
      p.appendChild(h("h3", { class: "dayh", text: "Compra que originou" }));
      p.appendChild(h("p", { class: "sub", text: dataBR(a.data) + " · " + semCidade(a.mercado) + " · " + a.nome + " (" + un + ") a " + money(a.atual) + su + " · categoria " + a.categoria }));
      var f = h("div", { class: "vfil" }), ver = h("button", { type: "button", text: "Ver histórico do produto" });
      ver.onclick = function () { st.prod = a.chave; st.q = ""; st.voltar = false; st.voltarY = null; location.hash = "#mercado/precos"; };
      f.appendChild(ver);
      if (!a.lido) { var lido = h("button", { type: "button", class: "ghostbtn", text: "Marcar como lido" }); lido.onclick = function () { salvarLidos([a.id]); }; f.appendChild(lido); }
      p.appendChild(f); out.appendChild(p);
      var outros = todos.filter(function (x) { return x.chave === a.chave && x.id !== a.id; });
      if (outros.length) { var po = h("div", { class: "panel" }, h("h2", { text: "Outros alertas deste produto (" + outros.length + ")" })); outros.slice(0, 8).forEach(function (x) { po.appendChild(linha(x, true)); }); out.appendChild(po); }
    }
    function vAjustes() {
      out.appendChild(h("div", { class: "vfil" }, voltar("← Painel", function () { ir("painel"); })));
      out.appendChild(ajustesAlertas(N, cfg, estado, msg));
    }
    var msg = h("p", { class: "sub", role: "status", text: st.alMsg || "" }); st.alMsg = "";
    function pintar() { out.innerHTML = ""; ({ painel: vPainel, lista: vLista, produto: vProduto, ajustes: vAjustes })[c.vista](); out.appendChild(msg); }
    pintar();
  }
  function achar1(label) { return label.children[0]; }
  /* Ajustes: ligar/desligar cada tipo, percentuais, janelas, limites por produto e unidade (editar = salvar de novo; remover) */
  function ajustesAlertas(N, cfg, estado, msg) {
    var d = panel("Ajustes dos alertas", "Ligue ou desligue cada tipo, mude os percentuais e as janelas e cadastre limites por produto e unidade."), box = h("div", { class: "stack" }); d.appendChild(box);
    var T = cfg.tipos, ins = {};
    function linha(chave, rot, extra) {
      var on = h("input", { type: "checkbox", "aria-label": "Ativar: " + rot, checked: T[chave].on ? "" : null }); ins[chave] = { on: on };
      var l = h("label", { class: "sub" }, on, " " + rot); var row = h("div", { class: "vfil" }, l);
      (extra || []).forEach(function (x) { var i = h("input", { type: "number", min: x.min, step: x.step, value: String(x.v), "aria-label": rot + ": " + x.rot, inputmode: "decimal" }); ins[chave][x.k] = i; row.appendChild(h("span", { class: "sub", text: x.rot })); row.appendChild(i); });
      box.appendChild(row);
    }
    linha("aumento", "Aumento de preço", [{ k: "pct", rot: "a partir de (%)", v: Math.round(T.aumento.pct * 1000) / 10, min: 1, step: 1 }]);
    linha("queda", "Queda de preço", [{ k: "pct", rot: "a partir de (%)", v: Math.round(T.queda.pct * 1000) / 10, min: 1, step: 1 }]);
    linha("minimo", "Menor preço histórico");
    linha("minimo_periodo", "Menor preço no período", [{ k: "dias", rot: "janela (dias)", v: T.minimo_periodo.dias, min: 7, step: 1 }]);
    linha("melhor", "Melhor preço em outro mercado", [{ k: "pct", rot: "diferença mínima (%)", v: Math.round(T.melhor.pct * 1000) / 10, min: 1, step: 1 }, { k: "dias", rot: "registros a até (dias)", v: T.melhor.dias, min: 7, step: 1 }]);
    linha("limite", "Limite de preço definido por mim");
    /* resumo semanal por notificação (domingo, 6h): só contagens, só para o dono; quem manda é a rotina diária do servidor, que só envia aos domingos (docs/mercado-alertas.md) */
    var pushOn = h("input", { type: "checkbox", "aria-label": "Receber o resumo semanal por notificação (domingo, 6h)", checked: cfg.push.on ? "" : null });
    box.appendChild(h("div", { class: "vfil" }, h("label", { class: "sub" }, pushOn, " Receber o resumo semanal por notificação (domingo, 6h, só contagens)")));
    var nd = h("input", { type: "number", min: 7, step: 1, value: String(cfg.novosDias), "aria-label": "Considerar novos os alertas dos últimos (dias)", inputmode: "numeric" });
    box.appendChild(h("div", { class: "vfil" }, h("span", { class: "sub", text: "Considerar novos os alertas dos últimos (dias)" }), nd));
    var salvar = h("button", { type: "button", text: "Salvar ajustes" });
    salvar.onclick = function () {
      function pct(k) { return +ins[k].pct.value / 100; }
      var novo = N.mkalConfig({ tipos: {
        aumento: { on: ins.aumento.on.checked, pct: pct("aumento") }, queda: { on: ins.queda.on.checked, pct: pct("queda") }, minimo: { on: ins.minimo.on.checked },
        minimo_periodo: { on: ins.minimo_periodo.on.checked, dias: +ins.minimo_periodo.dias.value }, melhor: { on: ins.melhor.on.checked, pct: pct("melhor"), dias: +ins.melhor.dias.value }, limite: { on: ins.limite.on.checked } },
        novosDias: +nd.value, limites: cfg.limites, push: { on: pushOn.checked } });
      alPersistir(novo, estado, "Ajustes salvos.");
    };
    box.appendChild(h("div", { class: "vfil" }, salvar));
    /* limites por produto e unidade */
    box.appendChild(h("h3", { class: "dayh", text: "Limites de preço por produto" }));
    box.appendChild(h("p", { class: "sub", text: "Gera alerta quando uma compra registrada tiver preço igual ou menor que o limite. Vale para o produto naquela unidade." }));
    if (cfg.limites.length) box.appendChild(tabela(["Produto", "Unidade", "Limite", ""], cfg.limites.map(function (l) {
      var rem = h("button", { type: "button", class: "ghostbtn", text: "Remover", "aria-label": "Remover limite de " + l.nome });
      rem.onclick = function () { alPersistir(N.mkalLimiteRemover(cfg, l.chave), estado, "Limite removido."); };
      return [l.nome, l.unidade === "l" ? "L" : l.unidade, money(l.max), rem];
    }), 2));
    else box.appendChild(h("p", { class: "sub", text: "Nenhum limite cadastrado." }));
    var opc = N.mkalOpcoes(rows);
    var sel = h("select", { "aria-label": "Produto do limite" }, h("option", { value: "", text: "Escolha o produto" }), opc.map(function (o) { return h("option", { value: o.chave, text: o.nome + " · " + (o.unidade === "l" ? "L" : o.unidade) }); }));
    var max = h("input", { type: "number", min: "0", step: "0.01", placeholder: "Limite (R$)", "aria-label": "Limite de preço (R$)", inputmode: "decimal" });
    var add = h("button", { type: "button", text: "Salvar limite" });
    add.onclick = function () {
      var o = opc.filter(function (x) { return x.chave === sel.value; })[0];
      var r = N.mkalLimiteSalvar(cfg, { nome: o ? o.nome : "", unidade: o ? o.unidade : "", max: +max.value });
      if (r.erro) { msg.textContent = r.erro; return; }
      alPersistir(r.cfg, estado, "Limite salvo.");
    };
    box.appendChild(h("div", { class: "vfil" }, sel, max, add));
    box.appendChild(h("p", { class: "sub", text: "Os ajustes e o que você já leu ficam na sua conta, só visíveis para você." }));
    return d;
  }

  /* ---------- Notas ---------- */
  /* ---------- Editar nome e categoria na própria página do produto (sem ir à aba Produtos) ----------
     Nota do Mercado: grava em produtos (nome e categoria valem para todas as compras do produto, como na aba Produtos).
     Pedido online: o nome vira uma junção (PESSOAL["mercado-equivalencias"]) e a categoria fica no campo "categorias" da mesma chave; o pedido gravado, os valores e as datas não mudam. */
  function editarProduto(nome, rp, catAtual, resumo, naLista) {
    var N = NU(), box = h("details", { class: "mknota" }), msg = h("p", { class: "sub", role: "status" });
    box.appendChild(h("summary", null, resumo || h("span", { class: "mkn" }, h("b", { text: "✎ Editar nome e categoria" }))));
    var porId = {}; (rows || []).forEach(function (r) { porId[r.id] = r; });
    var notas = rp.filter(function (x) { return x.fonte === "nota"; }).map(function (x) { return porId[x.item_id]; }).filter(Boolean);
    var idsProd = {}; notas.forEach(function (r) { if (r.produto_id) idsProd[r.produto_id] = 1; });
    var ids = Object.keys(idsProd), semProd = notas.filter(function (r) { return !r.produto_id; });
    var origens = {}; rp.forEach(function (x) { if (x.fonte === "online") origens[x.nome_original || x.produto] = 1; });
    var temOnline = Object.keys(origens).length > 0, outras = rp.some(function (x) { return x.fonte !== "nota" && x.fonte !== "online"; });
    function terminar(novoNome) {
      return loadRows(true).then(function () { cuMemo = null; if (naLista) drawApp("produtos", ""); else if (novoNome) location.hash = linkProd(novoNome); else drawApp("produto", encodeURIComponent(nome)); });
    }
    var nomeI = h("input", { type: "text", value: nome, maxlength: "160", "aria-label": "Nome do produto", autocomplete: "off" });
    var salvarN = h("button", { type: "button", class: "ghostbtn pri", text: "Salvar nome" });
    salvarN.onclick = function () {
      var novo = nomeI.value.replace(/\s+/g, " ").trim();
      if (!novo || novo === nome) { msg.textContent = novo ? "O nome é o mesmo." : "Escreva o novo nome."; return; }
      if (novo.length > 160) { msg.textContent = "O nome passa de 160 letras."; return; }
      var on = null;
      if (temOnline) { on = N.cmRenomearOn(equivLer(), equivCatLer(), Object.keys(origens), nome, novo); if (!on.ok) { msg.textContent = on.erro; return; } }
      salvarN.disabled = true; msg.textContent = "Salvando…";
      var passo = ids.length ? Promise.resolve(sb.from("produtos").update({ nome: novo }).in("id", ids)).then(ok) : Promise.resolve();
      passo.then(function () { if (on) gravarEquiv(on.mapa, msg, function () {}, on.categorias); return terminar(novo); })
        .catch(function (e) { salvarN.disabled = false; msg.textContent = /duplicate|unique/i.test(e.message) ? "Já existe um produto com esse nome. Para juntar os dois, use a aba Produtos (Juntar selecionados)." : "Não consegui salvar: " + e.message; });
    };
    var opts = categoriasTodas(rp);
    if (opts.indexOf(catAtual) < 0) opts.push(catAtual);
    var selC = h("select", { "aria-label": "Categoria do produto" }, opts.map(function (c) { return h("option", { value: c, selected: c === catAtual ? "" : null, text: c }); }));
    var salvarC = h("button", { type: "button", class: "ghostbtn pri", text: "Salvar categoria" });
    salvarC.onclick = function () {
      var cat = selC.value;
      if (cat === catAtual) { msg.textContent = "A categoria é a mesma."; return; }
      var v = N.mkClasseValida(cat, "", (rows || []).map(function (x) { return x.mercado; }));
      if (!v.ok) { msg.textContent = v.erro; return; }
      salvarC.disabled = true; msg.textContent = "Salvando…";
      var passo = Promise.resolve();
      if (ids.length) {
        var campos = { categoria: v.categoria }; if (mig046 !== false) campos.subcategoria = null;
        passo = Promise.resolve(sb.from("produtos").update(campos).in("id", ids)).then(ok).then(function () { return mig046 === false ? null : Promise.resolve(sb.from("itens").update({ categoria_item: null, subcategoria: null }).in("produto_id", ids)).then(ok); });
      }
      if (semProd.length) passo = passo.then(function () { return mig046 === false ? Promise.reject(new Error("Há itens sem produto cadastrado; para mudar só eles é preciso aplicar a migration 046.")) : Promise.resolve(sb.from("itens").update({ categoria_item: v.categoria, subcategoria: null }).in("id", semProd.map(function (r) { return r.id; }))).then(ok); });
      passo.then(function () {
        if (temOnline) { var c = N.cmCategoriaOnDefinir(equivCatLer(), nome, v.categoria); if (!c.ok) throw new Error(c.erro); gravarEquiv(equivLer(), msg, function () {}, c.categorias); }
        return terminar(null);
      }).catch(function (e) { salvarC.disabled = false; msg.textContent = "Não consegui salvar: " + e.message; });
    };
    box.appendChild(h("p", { class: "sub", text: "Muda só o nome e a categoria na Central (todas as compras deste produto). Valores, datas e quantidades não mudam." + (outras ? " Itens de delivery não mudam aqui." : "") }));
    box.appendChild(h("label", null, "Nome", nomeI)); box.appendChild(h("div", { class: "vfil" }, salvarN));
    box.appendChild(h("label", null, "Categoria", selC)); box.appendChild(h("div", { class: "vfil" }, salvarC));
    box.appendChild(msg);
    return box;
  }
  /* Reclassificar um item (docs/mercado-classificacao.md): muda SÓ a classificação; valor, quantidade, data, nota e mercado não são tocados.
     escopo "item": categoria_item/subcategoria do próprio item (precisa da migration 046); escopo "produto": produtos.categoria (e subcategoria, se a 046 existir) para todas as compras do produto. */
  function salvarClasse(item, escopo, cat, sub) {
    var v = NU().mkClasseValida(cat, sub, rows.map(function (x) { return x.mercado; }));
    if (!v.ok) return Promise.reject(new Error(v.erro));
    var q;
    if (escopo === "item") {
      if (mig046 === false) return Promise.reject(new Error("Para mudar só este item é preciso aplicar a migration 046 (veja docs/mercado-classificacao.md)."));
      q = sb.from("itens").update({ categoria_item: v.categoria, subcategoria: v.subcategoria }).eq("id", item.id);
    } else {
      if (!item.produto_id) return Promise.reject(new Error("Este item não tem produto cadastrado; use “só este item”."));
      var campos = { categoria: v.categoria }; if (mig046 !== false) campos.subcategoria = v.subcategoria;
      q = Promise.resolve(sb.from("produtos").update(campos).eq("id", item.produto_id)).then(ok).then(function () {
        /* se este item tinha uma classificação só dele, ela esconderia a escolha para o produto: limpa */
        return mig046 === false ? null : sb.from("itens").update({ categoria_item: null, subcategoria: null }).eq("id", item.id);
      });
    }
    return Promise.resolve(q).then(function (r) { return r && r.error ? ok(r) : r; }).then(function () { return loadRows(true); });
  }
  function formClasse(item, depois) {
    var N = NU(), opts = categoriasTodas(), atual = item.categoria;
    var selC = h("select", { "aria-label": "Categoria" }, opts.map(function (k) { return h("option", { value: k, text: k }); }), h("option", { value: "__outra", text: "Outra (digitar)…" }));
    selC.value = opts.indexOf(atual) >= 0 ? atual : "__outra";
    var outra = h("input", { type: "text", placeholder: "Nome da categoria", maxlength: "40", "aria-label": "Nova categoria", value: opts.indexOf(atual) >= 0 ? "" : atual });
    var subI = h("input", { type: "text", placeholder: "Subcategoria (opcional)", maxlength: "40", "aria-label": "Subcategoria", value: item.subcategoria || "", list: "mk-sub-" + item.id });
    var dl = h("datalist", { id: "mk-sub-" + item.id });
    function sugerir() { dl.innerHTML = ""; var c = selC.value === "__outra" ? outra.value : selC.value; N.mkSubOpcoes(c, rows).forEach(function (s) { dl.appendChild(h("option", { value: s })); }); outra.hidden = selC.value !== "__outra"; }
    selC.onchange = sugerir; outra.oninput = sugerir; sugerir();
    var temProd = !!item.produto_id;
    var escopoSel = h("select", { "aria-label": "Aplicar a" },
      h("option", { value: "item", text: "Só este item" + (mig046 === false ? " (precisa da migration 046)" : "") }),
      temProd ? h("option", { value: "produto", text: "Todas as compras deste produto" }) : null);
    escopoSel.value = mig046 === false && temProd ? "produto" : "item";
    /* nome do produto (12/12/2026, pedido do dono: renomear já vendo a nota): troca o nome do PRODUTO ligado ao item, o mesmo de "Organizar produtos";
       o texto da nota fiscal (descricao) não muda e continua visível. A classificação só grava se mudou (renomear não fixa categoria no item). */
    var nomeAtual = item.produto || item.descricao, nomeI = h("input", { type: "text", maxlength: "120", "aria-label": "Nome do produto", value: nomeAtual, autocomplete: "off" });
    if (!item.produto_id) nomeI.disabled = true;
    var msg = h("p", { class: "sub mkmsg", role: "status" }), salvar = h("button", { type: "button", class: "ghostbtn pri", text: "Salvar" }), canc = h("button", { type: "button", class: "ghostbtn", text: "Cancelar" });
    salvar.onclick = function () {
      var r = NU().mkNomeEdicao(nomeI.value, nomeAtual, !!item.produto_id), cat = selC.value === "__outra" ? outra.value : selC.value;
      if (!r.ok) { msg.textContent = r.erro; if (nomeI.focus) nomeI.focus(); return; }
      var mudouClasse = cat !== atual || String(subI.value || "").trim() !== String(item.subcategoria || "") || escopoSel.value === "produto";
      if (!r.mudou && !mudouClasse) { depois(false); return; }
      salvar.disabled = true; msg.textContent = "Salvando…";
      var pNome = r.mudou ? Promise.resolve(sb.from("produtos").update({ nome: r.nome }).eq("id", item.produto_id)).then(ok) : Promise.resolve();
      pNome.then(function () { return mudouClasse ? salvarClasse(item, escopoSel.value, cat, subI.value) : null; }).then(function () { depois(true); }, function (e) {
        salvar.disabled = false;
        msg.textContent = /duplicate|unique/i.test(e && e.message || "") ? "Já existe um produto chamado “" + r.nome + "”. Para juntar os dois, use Organizar produtos (renomear e juntar)." : (e && e.message || "Não consegui salvar.");
      });
    };
    canc.onclick = function () { depois(false); };
    return h("div", { class: "mkclasse" }, h("b", { text: item.descricao }),
      h("p", { class: "sub", text: "Comprado em " + semCidade(item.mercado) + " · o estabelecimento não muda a categoria." }),
      h("label", null, "Nome do produto", nomeI), h("p", { class: "sub", text: item.produto_id ? "Vale para todas as compras deste produto. Na nota fiscal continua “" + item.descricao + "”." : "Este item não tem produto ligado; o nome não pode ser trocado aqui." }),
      h("label", null, "Categoria", selC), outra, h("label", null, "Subcategoria", subI), dl, h("label", null, "Aplicar a", escopoSel), h("div", { class: "vfil" }, salvar, canc), msg);
  }
  function viewNotas(body) {
    var g = Object.values(groupBy(rows, function (x) { return x.nota; })).map(function (l) {
      return { data: l[0].data, mercado: l[0].mercado, numero: l[0].numero, pag: l[0].forma_pagamento, itens: l, total: sum(l, function (x) { return x.valor_total; }) };
    }).sort(function (a, b) { return b.data.localeCompare(a.data); });
    var p = panel("Notas", g.length + " compras registradas no Mercado. Os pedidos online ficam em Compras online.");
    p.appendChild(h("div", { class: "vfil" }, h("a", { class: "mkadd", href: "#fiscal" }, h("span", { "aria-hidden": "true", text: "+" }), " Adicionar nota"), h("a", { class: "ghostbtn", href: "#compras", text: "Compras online ›" })));
    g.forEach(function (n) {
      /* chegou por um item (página do produto, da categoria ou do estabelecimento): a nota abre pelo topo, com o item em destaque logo abaixo do cabeçalho e marcado na lista */
      var aberta = st.notaAberta === n.data + "|" + n.mercado + "|" + (n.numero || ""), alvo = aberta && st.notaItem ? n.itens.filter(function (x) { return x.id === st.notaItem; })[0] || null : null, alvoBox = null, topo = null;
      if (alvo) {
        var irItem = h("button", { type: "button", class: "ghostbtn", text: "Ver o item na lista da nota ↓" });
        irItem.onclick = function () { if (alvoBox && alvoBox.scrollIntoView) alvoBox.scrollIntoView({ block: "center", behavior: "smooth" }); };
        topo = h("div", { class: "mkalvotopo", role: "status" }, h("span", { class: "sub", text: "Você abriu esta nota pelo item:" }), h("b", { text: alvo.descricao }),
          h("span", { class: "sub", text: fmtQtd(alvo.quantidade, alvo.unidade) + " × " + money(alvo.valor_unitario) + " = " + money(alvo.valor_total) + " · " + alvo.categoria }), h("div", { class: "vfil" }, irItem));
      }
      var d = h("details", { class: "mknota", open: aberta ? "open" : null },
        h("summary", null, h("span", { class: "when", text: dataBR(n.data) }), h("span", { class: "mkn" }, h("b", { text: semCidade(estabDe(n.itens[0])) }), h("span", { class: "sub", text: emissorTxt(n.itens[0]) + " · " + n.itens.length + " itens" + (n.numero ? " · NF " + n.numero.replace(/^0+/, "") : "") })), h("b", { class: "mkt", text: money(n.total) })),
        topo,
        h("div", { class: "mkitens" }, n.itens.map(function (x) {
          var cx = h("div");
          var nomeIt = x.produto || x.descricao, edit = h("button", { type: "button", class: "ghostbtn", "aria-label": "Editar o nome e a classificação de " + nomeIt, text: "Editar" });
          edit.onclick = function () { cx.innerHTML = ""; cx.appendChild(formClasse(x, function (mudou) { if (mudou) { st.notaAberta = n.data + "|" + n.mercado + "|" + (n.numero || ""); drawApp("notas"); } else cx.innerHTML = ""; })); };
          var box = h("div", { class: "mkitem" + (x === alvo ? " mkalvo" : "") }, h("div", { class: "mkitlinha" }, h("span", { class: "grow" }, h("b", { text: nomeIt }), nomeIt !== x.descricao ? h("span", { class: "sub mknf", text: "Na nota: " + x.descricao }) : null, h("span", { class: "sub", text: fmtQtd(x.quantidade, x.unidade) + " × " + money(x.valor_unitario) })),
            h("span", { class: "end" }, h("b", { text: money(x.valor_total) }), h("span", { class: "vp", text: x.categoria + (x.subcategoria ? " › " + x.subcategoria : "") }))), h("div", { class: "vfil" }, edit), cx);
          if (x === alvo) alvoBox = box;
          return box;
        })),
        n.pag ? h("p", { class: "sub", text: "Pagamento: " + n.pag }) : null, canalNota(n.data + "|" + n.mercado + "|" + (n.numero || ""), function () { st.notaAberta = n.data + "|" + n.mercado + "|" + (n.numero || ""); drawApp("notas"); }), botaoApagar(n.itens, function () { drawApp("notas"); }));
      p.appendChild(d);
    });
    body.appendChild(p);
    /* rola até o TOPO da nota aberta (cabeçalho com data, loja e NF), não até o meio da lista de itens */
    if (st.notaAlvo) { st.notaAlvo = false; setTimeout(function () { var ab = p.querySelector && p.querySelector("details[open]"); if (ab && ab.scrollIntoView) ab.scrollIntoView({ block: "start" }); }, 30); }
  }

  /* ---------- Categoria e Produto: o que foi pago × o que a internet oferece (docs/central-radar.md) ----------
     Só o dono vê estas duas visões (a experiência da casa não muda). Compras = o que foi PAGO e está registrado; ofertas = anúncios vistos no Radar (nunca viram compra nem preço verificado sozinhos). */
  function arg2nome(a) { try { return decodeURIComponent(String(a || "")); } catch (e) { return String(a || ""); } }
  function linkCat(nome) { return "#mercado/categoria/" + encodeURIComponent(nome); }
  function linkProd(nome) { return "#mercado/produto/" + encodeURIComponent(nome); }
  /* abre a COMPRA (nota) onde um valor foi registrado: a tela Notas com aquela nota aberta e rolada até ela */
  function abrirNota(chave, item) { st.notaAberta = chave; st.notaAlvo = true; st.notaItem = item || null; if (location.hash !== "#mercado/notas") location.hash = "#mercado/notas"; else drawApp("notas"); }
  function trilha(partes) {
    var t = h("nav", { class: "mk-trilha", "aria-label": "Onde você está" });
    partes.forEach(function (x, i) { if (i) t.appendChild(h("span", { "aria-hidden": "true", text: " › " })); t.appendChild(x.href ? h("a", { class: "link", href: x.href, text: x.txt }) : h("span", { text: x.txt, "aria-current": "page" })); });
    return t;
  }
  function vinculosAtuais() { return NU().pcVinculos(typeof PESSOAL !== "undefined" && PESSOAL ? PESSOAL["radar-vinculos"] : null); }
  function gravarVinculos(v, depois) {
    if (typeof pessoalGravar === "function") pessoalGravar("radar-vinculos", v, function (erro) { if (!erro && typeof PESSOAL !== "undefined" && PESSOAL) PESSOAL["radar-vinculos"] = v; depois(erro); });
    else { if (typeof PESSOAL !== "undefined" && PESSOAL) PESSOAL["radar-vinculos"] = v; depois(null); }
  }
  /* ---------- Navegação de mercado (docs/central-compras.md, "Navegação de mercado") ----------
     Categoria → produtos → preços; estabelecimento → compras, produtos e comparação. Os números vêm de NUCLEO.cm* sobre as MESMAS compras da aba Central
     (notas do Mercado + pedidos online que contam, sem duplicidade): o total de uma página bate com a barra da Central no mesmo período e canal. Só leitura.
     O dono e a casa veem as páginas (a casa desde 12/11/2026, a pedido do dono); as ofertas do Radar e a junção de produtos são do dono e da casa desde 16/11/2026. */
  var CM = { ord: "gasto", ordE: "gasto", histTodas: false, opoTodas: false };
  function linkEst(nome) { return "#mercado/estabelecimento/" + encodeURIComponent(nome); }
  function cmUn(u) { return u === "kg" ? "/kg" : u === "l" ? "/L" : u === "un" ? "/un" : "/" + u; }
  /* período e canal são os da Central (CU.per e CU.canal, compartilhados entre a Central e as páginas); sem escolha, os últimos 12 meses */
  function cmPer() { return CU.per || "12m"; }
  function cmFim(per) { return /^\d{4}-\d{2}$/.test(per) ? per : hojeLocal().slice(0, 7); }
  function cmRotPer(per) { return /^\d{4}-\d{2}$/.test(per) ? "em " + mesNome(per) : per === "tudo" ? "em todo o histórico" : "nos últimos 12 meses"; }
  function cmVarTxt(v) { return v == null ? "" : (v > 0.005 ? "▲ +" : v < -0.005 ? "▼ −" : "= ") + PCT.format(Math.abs(v)) + " desde a compra anterior"; }
  function cmBase() { var N = NU(), all = centralDados().compras, per = cmPer(); return { all: all, per: per, lista: N.cuFiltrar(all, Object.assign({}, N.cuPeriodo(per, hojeLocal()), { canal: CU.canal })) }; }
  /* página aberta antes de as compras online chegarem: espera e redesenha, como a Central */
  function aguardarOnline(body, sub, arg) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Carregando as compras…" }))); loadOnline().then(function () { drawApp(sub, arg); }); }
  /* abre a COMPRA de uma linha: nota do Mercado → tela Notas com a nota aberta; pedido online → a Central com o pedido aberto (itens, frete, taxas e a conta) */
  function abrirCompraCentral(id, data) {
    Object.assign(CU, { per: String(data).slice(0, 7), canal: "", estab: "", cat: "" }); st.mes = String(data).slice(0, 7); st.kpi = "mes"; st.kpiNota = id; st.pick = null; PN.areaAnt = "";
    if (location.hash !== "#mercado/central") location.hash = "#mercado/central"; else drawApp("central");
  }
  function abrirLinha(x) { if (x.abre) abrirNota(x.abre, x.item_id); else abrirCompraCentral(x.compra, x.data); }
  function linkCompra(a, x) { a.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); abrirLinha(x); }; return a; }
  function hrefCompra(x) { return x && !x.abre ? "#mercado/central" : "#mercado/notas"; }
  /* a linha (compra) de um ponto de preço de mkcProduto: mesma data, estabelecimento, unidade e preço */
  function linhaDoPonto(linhas, un, p) { return p ? linhas.filter(function (x) { return x.data === p.data && x.mercado === p.mercado && x.unidade === un && Math.abs((+x.valor_unitario || 0) - p.preco) < 0.005; })[0] || null : null; }
  /* período e canal das páginas (os mesmos botões da Central; a escolha vale também para a Central) */
  function cmFiltros(all, redesenhar) {
    var meses = Object.keys(groupBy(all, function (x) { return x.mes; })).sort(), per = cmPer(), ult = meses.slice(-6);
    if (/^\d{4}-\d{2}$/.test(per) && ult.indexOf(per) < 0) ult.unshift(per);
    var seg = h("div", { class: "seg mkmeses", role: "group", "aria-label": "Período" });
    ult.forEach(function (k) { var b = h("button", { type: "button", "aria-pressed": String(per === k), text: mesCurto(k) }); b.onclick = function () { CU.per = k; redesenhar(); }; seg.appendChild(b); });
    [["12m", "12 meses"], ["tudo", "Tudo"]].forEach(function (x) { var b = h("button", { type: "button", "aria-pressed": String(per === x[0]), text: x[1] }); b.onclick = function () { CU.per = x[0]; redesenhar(); }; seg.appendChild(b); });
    var sc = h("div", { class: "seg", role: "group", "aria-label": "Canal" });
    [["", "Todas"], ["presencial", "Presenciais"], ["online", "Online"]].forEach(function (x) { var b = h("button", { type: "button", "aria-pressed": String(CU.canal === x[0]), text: x[1] }); b.onclick = function () { CU.canal = x[0]; redesenhar(); }; sc.appendChild(b); });
    return h("div", null, seg, h("div", { class: "cufiltros" }, sc));
  }
  /* colunas por mês (gasto), com valor e mês fixos em cada coluna e a dica padrão; mês sem compra fica desligado (nada é preenchido) */
  function cmVbars(meses, sel, aoClicar, rotulo) {
    var max = Math.max.apply(null, meses.map(function (x) { return x.total; }).concat([1]));
    var el = h("div", { class: "vbars cmvbars" }, meses.map(function (x) {
      var b = h("button", { type: "button", class: "vb" + (x.mes === sel ? " on" : ""), "aria-pressed": String(x.mes === sel), disabled: x.compras ? null : "", "aria-label": mesNome(x.mes) + ": " + money(x.total) },
        h("span", { class: "vbv", text: Math.round(x.total).toLocaleString("pt-BR") }),
        h("span", { class: "vbt" }, h("span", { class: "vbf", style: "height:" + Math.max(2, x.total / max * 100).toFixed(1) + "%" })),
        h("span", { class: "vbl", text: mesCurto(x.mes) }));
      if (x.compras) b.onclick = function () { aoClicar(x.mes); };
      if (window.racDica) window.racDica.ligar(b, function () { return [mesNome(x.mes), money(x.total) + " " + rotulo + " · " + x.compras + (x.compras === 1 ? " compra" : " compras")]; });
      return b;
    }));
    /* no celular as colunas rolam para o lado: começa mostrando os meses mais recentes */
    setTimeout(function () { if (el.scrollWidth > el.clientWidth) el.scrollLeft = el.scrollWidth; }, 0);
    return el;
  }
  /* barras que LEVAM a uma página (estabelecimento ou categoria): valor e rótulo fixos e a dica padrão */
  function cmBarrasNav(lista, total, href, rotulo) {
    var max = Math.max.apply(null, lista.map(function (x) { return x.total; }).concat([1]));
    return h("div", { class: "hbars" }, lista.map(function (x) {
      var a = h("a", { class: "hb" + (x.on ? " on" : ""), href: href(x.nome), title: x.nome + ": " + money(x.total), "aria-current": x.on ? "page" : null },
        h("span", { class: "hbl" }, x.nome, h("small", { text: x.sub })),
        h("span", { class: "hbt" }, h("span", { class: "hbf", style: "width:" + (x.total / max * 100).toFixed(1) + "%" })),
        h("span", { class: "hbv" }, money(x.total), h("small", { text: " " + PCT.format(x.total / (total || 1)) })));
      if (window.racDica) window.racDica.ligar(a, function () { return [x.nome, money(x.total) + " · " + PCT.format(x.total / (total || 1)) + " " + rotulo + " · " + x.sub]; });
      return a;
    }));
  }
  function cmKpi(l, v, s) { return h("div", { class: "mkkpi" }, h("span", { class: "kl", text: l }), h("b", { class: "kv", text: v }), s ? h("span", { class: "sub", text: s }) : null); }
  function cmQtd(q) { return Object.keys(q || {}).map(function (u) { return fmtQtd(q[u], u); }).join(" + "); }
  function cmOrdem(atual, grava, redesenhar) {
    var s = h("select", { "aria-label": "Ordenar produtos" }, [["gasto", "Maior gasto"], ["compras", "Mais comprados"], ["alta", "Maior alta de preço"], ["baixa", "Maior queda de preço"], ["nome", "Nome (A a Z)"]].map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
    s.value = atual; s.onchange = function () { grava(s.value); redesenhar(); }; return h("div", { class: "vfil" }, s);
  }
  /* entrada da navegação, na Central: categorias e estabelecimentos do período e canal escolhidos */
  function painelExplorar(lista) {
    var X = NU().cmExplorar(lista), per = cmPer(), fr = h("div", { class: "stack" });
    var p = panel("Explorar por categoria", "Abra uma categoria para ver os produtos, quanto gastou em cada um, os preços pagos e onde comprou (" + cmRotPer(per).replace(/^em /, "") + (CU.canal ? ", " + (CU.canal === "online" ? "online" : "presencial") : "") + "). Os filtros de estabelecimento e categoria acima não valem aqui.");
    if (!X.categorias.length) p.appendChild(h("p", { class: "empty", text: "Nenhuma compra no período." }));
    else p.appendChild(h("div", { class: "mkcats" }, X.categorias.map(function (c) {
      return h("a", { class: "mkcat" + (window.RACcat ? " mkcat--ico" : ""), href: linkCat(c.nome) }, window.RACcat ? RACcat.deMeta({ categoria: c.nome }) : null, h("b", { text: c.nome }), h("span", { class: "sub", text: c.produtos + (c.produtos === 1 ? " produto" : " produtos") + " · " + money(c.total) }));
    })));
    fr.appendChild(p);
    if (X.estabelecimentos.length) {
      var e = panel("Explorar por estabelecimento", "Cada loja com as compras, os produtos que você leva lá e a comparação de preços com os outros lugares.");
      e.appendChild(h("div", { class: "mkcats" }, X.estabelecimentos.map(function (x) {
        return h("a", { class: "mkcat" + (window.RACcat ? " mkcat--ico" : ""), href: linkEst(x.nome) }, window.RACcat ? RACcat.deMeta({ categoria: "compras" }) : null, h("b", { text: x.nome }), h("span", { class: "sub", text: x.compras + (x.compras === 1 ? " compra" : " compras") + " · " + x.produtos + (x.produtos === 1 ? " produto" : " produtos") + " · " + money(x.total) }));
      })));
      fr.appendChild(e);
    }
    return fr;
  }
  /* oportunidades de economia: o mesmo produto, na mesma unidade, saiu mais barato em outro estabelecimento nos últimos 12 meses */
  function painelOportunidades(all) {
    var N = NU(), O = N.cmOportunidades(N.cmLinhas(N.cuFiltrar(all, Object.assign({}, N.cuPeriodo("12m", hojeLocal()), { canal: CU.canal }))));
    var tot = O.reduce(function (s, x) { return s + x.economia; }, 0);
    var p = panel("Oportunidades de economia", "Últimos 12 meses" + (CU.canal ? " (" + (CU.canal === "online" ? "online" : "presencial") + ")" : "") + ": produtos que você comprou em mais de um lugar por preços diferentes. A economia é uma ESTIMATIVA com os preços que você já pagou: as mesmas quantidades pelo preço médio do lugar mais barato. Não considera promoção, validade, marca ou deslocamento.");
    if (!O.length) { p.appendChild(h("p", { class: "empty", text: "Nenhuma diferença relevante: nenhum produto comprado em dois lugares com preço médio pelo menos 3% diferente e economia de R$ 1 ou mais." })); return p; }
    p.appendChild(h("p", { class: "sub", role: "status", text: O.length + (O.length === 1 ? " produto" : " produtos") + " · até " + money(tot) + " de diferença estimada no período." }));
    var lim = CM.opoTodas ? O.length : 6;
    p.appendChild(h("div", { class: "plst" }, O.slice(0, lim).map(function (o) {
      var c = o.caros[0], u = cmUn(o.unidade);
      return h("a", { class: "plr", href: linkProd(o.produto), title: "Abrir " + o.produto },
        h("span", { class: "pln" }, h("b", { text: o.produto }), h("span", { class: "sub", text: "Mais barato em " + o.barato.nome + " (média " + money(o.barato.medio) + u + "); em " + c.nome + " você pagou " + money(c.medio) + u + " (+" + PCT.format(c.pct) + ")" + (o.caros.length > 1 ? " e em mais " + (o.caros.length - 1) + " lugar(es)" : "") })),
        h("span", { class: "plq", text: o.categoria }), h("span", { class: "plt", text: money(o.economia) }));
    })));
    if (O.length > 6) { var b = h("button", { type: "button", class: "ghostbtn", text: CM.opoTodas ? "Mostrar só as 6 maiores" : "Ver todas (" + O.length + ")" }); b.onclick = function () { CM.opoTodas = !CM.opoTodas; recentral(); }; p.appendChild(h("div", { class: "vfil" }, b)); }
    return p;
  }
  /* ---------- Categoria: os produtos da categoria (gasto, quantidade, preço médio, último, menor e maior pago), onde se comprou e a evolução ---------- */
  function viewCategoria(body, arg) {
    if (onl === null) { aguardarOnline(body, "categoria", arg); return; }
    var N = NU(), nome = arg2nome(arg), B = cmBase(), lin = N.cmLinhas(B.lista), c = N.cmCategoria(lin, nome, CM.ord), R = N.cuResumo(B.lista), redes = function () { drawApp("categoria", arg); };
    body.appendChild(trilha([{ txt: "Resumo", href: "#mercado/resumo" }, { txt: "Categorias", href: "#mercado/porcategoria" }, { txt: c.categoria }]));
    body.appendChild(cmFiltros(B.all, redes));
    var totItens = R.total - R.ajustes;
    var p = panel(c.categoria, c.produtos.length ? c.produtos.length + (c.produtos.length === 1 ? " produto" : " produtos") + " · " + c.compras + (c.compras === 1 ? " compra" : " compras") + " · " + money(c.total) + " gastos " + cmRotPer(B.per) + ". Abra um produto para ver o histórico de preços pagos" + (ehDono() ? " e as ofertas encontradas" : "") + "."
      : "Nenhuma compra registrada nesta categoria " + cmRotPer(B.per) + ".");
    if (c.grupo) p.appendChild(h("p", { class: "sub", text: "Grupo: " + N.CU_GRUPOS[c.categoria].join(", ") + "." }));
    if (!c.produtos.length) {
      if (B.per !== "tudo") { var tudo = h("button", { type: "button", class: "ghostbtn", text: "Ver todo o histórico" }); tudo.onclick = function () { CU.per = "tudo"; redes(); }; p.appendChild(h("div", { class: "vfil" }, tudo)); }
      body.appendChild(p); return;
    }
    p.appendChild(h("div", { class: "mkkpis" },
      cmKpi("Gasto na categoria", money(c.total), PCT.format(totItens > 0 ? c.total / totItens : 0) + " do gasto em produtos " + cmRotPer(B.per)),
      cmKpi("Produtos diferentes", String(c.produtos.length), c.itens + (c.itens === 1 ? " item comprado" : " itens comprados")),
      cmKpi("Compras", String(c.compras), c.compras ? "média de " + money(c.total / c.compras) + " por compra nesta categoria" : ""),
      cmKpi("Estabelecimentos", String(c.estabelecimentos.length), c.estabelecimentos.length ? "mais gasto em " + c.estabelecimentos[0].nome : "")));
    p.appendChild(cmOrdem(CM.ord, function (v) { CM.ord = v; }, redes));
    var lista = h("div", { class: "mkpcs" }), selos = {}, porProd = groupBy(lin, function (x) { return x.produto; });
    c.produtos.forEach(function (x) {
      var un = cmUn(x.unidade), ls = porProd[x.nome] || [], lu = linhaDoPonto(ls, x.unidade, x.ultimo), lm = linhaDoPonto(ls, x.unidade, x.menor), lM = linhaDoPonto(ls, x.unidade, x.maior);
      var selo = ehDono() ? h("p", { class: "mkoferta sub", text: "Ofertas: conferindo…" }) : null;   /* ofertas do Radar: dono e casa */
      if (selo) selos[N.pcChave(x.nome)] = selo;
      var ult = h("a", { class: "mkpc-pago mk-linkcompra", href: hrefCompra(lu), title: "Abrir a compra do último preço pago" }, h("span", { class: "sub", text: "Último preço pago " }), h("b", { text: money(x.ultimo.preco) + un }), h("span", { class: "sub", text: " em " + dataBR(x.ultimo.data) + (x.ultimo.mercado ? " · " + x.ultimo.mercado : "") + " ›" }));
      if (lu) linkCompra(ult, lu);
      var faixa = h("p", { class: "sub" });
      if (x.menor) faixa.appendChild(lm ? linkCompra(h("a", { class: "mk-linkcompra mk-inline", href: hrefCompra(lm), title: "Abrir a compra do menor preço pago" }, "Menor pago " + money(x.menor.preco) + un + " ›"), lm) : document.createTextNode("Menor pago " + money(x.menor.preco) + un));
      if (x.maior && x.compras > 1) { faixa.appendChild(document.createTextNode(" · ")); faixa.appendChild(lM ? linkCompra(h("a", { class: "mk-linkcompra mk-inline", href: hrefCompra(lM), title: "Abrir a compra do maior preço pago" }, "Maior pago " + money(x.maior.preco) + un + " ›"), lM) : document.createTextNode("Maior pago " + money(x.maior.preco) + un)); }
      faixa.appendChild(document.createTextNode(" · " + x.compras + (x.compras === 1 ? " compra" : " compras")));
      lista.appendChild(h("article", { class: "mkpc" },
        h("a", { class: "mkpc-nome", href: linkProd(x.nome), text: x.nome }),
        h("p", { class: "sub" }, h("b", { text: "Gasto " + money(x.total) }), " · " + cmQtd(x.qtd) + (x.medio != null ? " · preço médio " + money(x.medio) + un : "") + (x.estabelecimentos > 1 ? " · em " + x.estabelecimentos + " lugares" : "") + (x.sub ? " · " + x.sub : "") + (c.grupo ? " · " + x.categoria : "")),
        ult, faixa, x.variacao != null ? h("p", { class: "sub" }, varTag(x.variacao), " desde a compra anterior") : null, selo));
    });
    p.appendChild(lista); body.appendChild(p);
    /* onde se comprou esta categoria (leva à página de cada estabelecimento) e a evolução mês a mês */
    var g = h("div", { class: "mkgrid" });
    var pe = panel("Onde você compra " + c.categoria, "Gasto nesta categoria em cada estabelecimento " + cmRotPer(B.per) + ". Toque para abrir o estabelecimento.");
    pe.appendChild(cmBarrasNav(c.estabelecimentos.map(function (e) { return { nome: e.nome, total: e.total, sub: e.produtos + (e.produtos === 1 ? " produto" : " produtos") + " · " + e.compras + (e.compras === 1 ? " compra" : " compras") }; }), c.total, linkEst, "da categoria"));
    g.appendChild(pe); body.appendChild(g);
    var E = N.cmPorMes(B.all, { canal: CU.canal, categoria: c.categoria }, cmFim(B.per), 12);
    var pm = panel("Evolução de " + c.categoria, "Gasto nesta categoria nos 12 meses até " + mesNome(cmFim(B.per)) + "." + (E.media != null ? " Média de " + money(E.media) + " por mês desde " + mesNome(E.desde) + "." : ""));
    pm.appendChild(cmVbars(E.meses, /^\d{4}-\d{2}$/.test(B.per) ? B.per : null, function (m) { CU.per = m; redes(); }, "na categoria"));
    body.appendChild(pm);
    if (!ehDono()) return;
    /* ofertas dos produtos já vinculados ao Radar: uma consulta só (leitura), sem gastar busca */
    var vinc = vinculosAtuais(), ids = []; c.produtos.forEach(function (x) { var id = vinc[N.pcChave(x.nome)]; if (id && ids.indexOf(id) < 0) ids.push(id); });
    c.produtos.forEach(function (x) { if (!vinc[N.pcChave(x.nome)]) selos[N.pcChave(x.nome)].textContent = "Sem vínculo com o Radar: abra o produto para vincular e ver ofertas."; });
    if (!ids.length) return;
    Promise.resolve(sb.from("radar_candidatos").select("item_id,tipo_oferta,preco,preco_por_medida,base_medida,decisao,pai_externo,loja").in("item_id", ids).limit(3000)).then(function (r) {
      if (r && r.error) throw r.error;
      var por = groupBy(r.data || [], function (x) { return x.item_id; });
      c.produtos.forEach(function (x) {
        var id = vinc[N.pcChave(x.nome)]; if (!id) return;
        var s = N.pcResumoOfertas(por[id] || []), el = selos[N.pcChave(x.nome)], bases = Object.keys(s.melhorPorBase);
        el.textContent = !s.total ? "Radar: nenhuma oferta pesquisada ainda." : s.doProduto + (s.doProduto === 1 ? " oferta do produto" : " ofertas do produto") + (s.relacionadas ? " · " + s.relacionadas + " relacionada(s)" : "") +
          (bases.length ? " · melhor " + money(s.melhorPorBase[bases[0]].valor) + " por " + bases[0] : "") + (s.acompanhando ? " · " + s.acompanhando + " acompanhando" : "") + " (preço visto na internet, não confirmado)";
      });
    }).catch(function () { c.produtos.forEach(function (x) { var el = selos[N.pcChave(x.nome)]; if (el && /conferindo/.test(el.textContent)) el.textContent = "Não consegui ler as ofertas agora."; }); });
  }
  /* ---------- Estabelecimento: compras, categorias, produtos e comparação com os outros lugares ---------- */
  function viewEstabelecimento(body, arg) {
    if (onl === null) { aguardarOnline(body, "estabelecimento", arg); return; }
    var N = NU(), nome = arg2nome(arg), B = cmBase(), E = N.cmEstabelecimento(B.lista, nome, CM.ordE), redes = function () { drawApp("estabelecimento", arg); };
    body.appendChild(trilha([{ txt: "Resumo", href: "#mercado/resumo" }, { txt: "Estabelecimentos" }, { txt: nome }]));
    body.appendChild(cmFiltros(B.all, redes));
    var p = panel(nome, E.compras ? E.compras + (E.compras === 1 ? " compra" : " compras") + " · " + money(E.total) + " " + cmRotPer(B.per) + (E.canais.online && E.canais.presencial ? " (presenciais e online)" : E.canais.online ? " (online)" : " (presenciais)") + "." : "Nenhuma compra neste estabelecimento " + cmRotPer(B.per) + ".");
    if (E.emissores.length) p.appendChild(h("p", { class: "sub", text: "Emissor fiscal das notas: " + E.emissores.join("; ") + "." }));
    if (!E.compras) {
      if (B.per !== "tudo") { var tudo = h("button", { type: "button", class: "ghostbtn", text: "Ver todo o histórico" }); tudo.onclick = function () { CU.per = "tudo"; redes(); }; p.appendChild(h("div", { class: "vfil" }, tudo)); }
      body.appendChild(p); return;
    }
    p.appendChild(h("div", { class: "mkkpis" },
      cmKpi("Gasto aqui", money(E.total), PCT.format(E.pct) + " de tudo o que você gastou " + cmRotPer(B.per) + (E.posicao ? " · " + E.posicao + "º lugar" : "")),
      cmKpi("Compras", String(E.compras), E.ticket != null ? "média de " + money(E.ticket) + " por compra" : ""),
      cmKpi("Produtos", String(E.produtos.length), E.itens + (E.itens === 1 ? " item comprado" : " itens comprados")),
      cmKpi("Última compra", dataBR(E.ultima), E.primeira !== E.ultima ? "primeira no período: " + dataBR(E.primeira) : "")));
    if (E.ajustes) p.appendChild(h("p", { class: "sub", text: "Produtos " + money(E.produtosValor) + " + ajustes dos pedidos (frete, taxas e descontos gerais) " + sinalMoney(E.ajustes) + " = " + money(E.total) + "." }));
    body.appendChild(p);
    /* compras: cada uma abre a nota (Mercado) ou o pedido (online) */
    var ph = panel("Compras " + cmRotPer(B.per), "Toque numa compra para ver os itens e os valores.");
    var lim = CM.histTodas ? E.historico.length : 10;
    ph.appendChild(h("div", { class: "plst" }, E.historico.slice(0, lim).map(function (x) {
      var a = h("a", { class: "plr mk-linkcompra", href: hrefCompra({ abre: x.abre }), title: "Abrir a compra de " + dataBR(x.data) },
        h("span", { class: "pln" }, h("b", { text: dataBR(x.data) }), h("span", { class: "sub", text: (x.canal === "online" ? "Online" : "Presencial") + (x.categorias.length ? " · " + x.categorias.join(", ") : "") })),
        h("span", { class: "plq", text: x.itens + (x.itens === 1 ? " item" : " itens") }), h("span", { class: "plt", text: money(x.valor) }));
      a.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); if (x.abre) abrirNota(x.abre); else abrirCompraCentral(x.id, x.data); };
      return a;
    })));
    if (E.historico.length > 10) { var mh = h("button", { type: "button", class: "ghostbtn", text: CM.histTodas ? "Mostrar só as 10 últimas" : "Ver todas (" + E.historico.length + ")" }); mh.onclick = function () { CM.histTodas = !CM.histTodas; redes(); }; ph.appendChild(h("div", { class: "vfil" }, mh)); }
    /* categorias compradas aqui (levam à página da categoria) e a evolução mês a mês */
    var g = h("div", { class: "mkgrid" });
    var pc = panel("Categorias", "O que você compra aqui " + cmRotPer(B.per) + " (só os produtos; frete e taxas ficam fora). Toque para abrir a categoria.");
    pc.appendChild(cmBarrasNav(E.categorias.map(function (k) { return { nome: k.nome, total: k.total, sub: k.produtos + (k.produtos === 1 ? " produto" : " produtos") }; }), E.produtosValor, linkCat, "dos produtos daqui"));
    var EV = N.cmPorMes(B.all, { canal: CU.canal, estab: nome }, cmFim(B.per), 12);
    var pm = panel("Evolução em " + nome, "Gasto aqui nos 12 meses até " + mesNome(cmFim(B.per)) + "." + (EV.media != null ? " Média de " + money(EV.media) + " por mês desde " + mesNome(EV.desde) + "." : ""));
    pm.appendChild(cmVbars(EV.meses, /^\d{4}-\d{2}$/.test(B.per) ? B.per : null, function (m) { CU.per = m; redes(); }, "aqui"));
    g.appendChild(h("div", { class: "mkcol" }, ph)); g.appendChild(h("div", { class: "mkcol" }, pc)); body.appendChild(g); body.appendChild(pm);
    /* produtos comprados aqui */
    var pp = panel("Produtos comprados aqui", E.produtos.length + (E.produtos.length === 1 ? " produto" : " produtos") + " " + cmRotPer(B.per) + ". Toque num produto para ver o histórico de preços em todos os lugares.");
    pp.appendChild(cmOrdem(CM.ordE, function (v) { CM.ordE = v; }, redes));
    pp.appendChild(h("div", { class: "plst" }, E.produtos.slice(0, 80).map(function (x) {
      var un = cmUn(x.unidade);
      return h("a", { class: "plr", href: linkProd(x.nome), title: "Abrir " + x.nome },
        h("span", { class: "pln" }, h("b", { text: x.nome }), h("span", { class: "sub", text: x.categoria + " · " + x.compras + (x.compras === 1 ? " compra" : " compras") + " · último " + money(x.ultimo.preco) + un + (x.medio != null && x.compras > 1 ? " · médio " + money(x.medio) + un : "") + (x.variacao != null ? " · " + cmVarTxt(x.variacao) : "") })),
        h("span", { class: "plq", text: cmQtd(x.qtd) }), h("span", { class: "plt", text: money(x.total) }));
    })));
    if (E.produtos.length > 80) pp.appendChild(h("p", { class: "sub", text: "Mostrando 80 de " + E.produtos.length + " (na ordem escolhida)." }));
    body.appendChild(pp);
    /* comparação com os outros estabelecimentos: participação no gasto e o preço médio dos mesmos produtos */
    var pr = panel("Comparação com outros estabelecimentos", "Quanto cada lugar pesa no seu gasto " + cmRotPer(B.per) + " e, para os produtos que você comprou aqui e em outro lugar, o preço médio daqui contra o menor preço médio de outro lugar (mesma unidade, mesmo período).");
    pr.appendChild(cmBarrasNav(E.ranking.slice(0, 12).map(function (r) { return { nome: r.nome, total: r.total, on: r.nome === nome, sub: r.compras + (r.compras === 1 ? " compra" : " compras") }; }), E.geral, linkEst, "do total"));
    var C = N.cmComparar(N.cmLinhas(B.lista), nome);
    if (!C.produtos.length) pr.appendChild(h("p", { class: "sub", text: "Nenhum produto daqui foi comprado também em outro lugar neste período: não há preço para comparar." }));
    else {
      pr.appendChild(h("p", { class: "sub", role: "status", text: "Dos " + C.produtos.length + " produtos comprados aqui e em outro lugar: " + C.contagem.mais_barato_aqui + " mais baratos aqui, " + C.contagem.mais_caro_aqui + " mais caros aqui e " + C.contagem.igual + " praticamente iguais (diferença menor que 2%)." }));
      pr.appendChild(h("div", { class: "plst" }, C.produtos.slice(0, 40).map(function (x) {
        var un = cmUn(x.unidade);
        return h("a", { class: "plr", href: linkProd(x.produto), title: "Abrir " + x.produto + " (preço em todos os lugares)" },
          h("span", { class: "pln" }, h("b", { text: x.produto }), h("span", { class: "sub", text: "Aqui " + money(x.aqui.medio) + un + " · menor médio em outro lugar: " + money(x.melhor.medio) + un + " (" + x.melhor.nome + ")" })),
          h("span", { class: "plq", text: x.leitura === "igual" ? "igual" : x.leitura === "mais_barato_aqui" ? "mais barato aqui" : "mais caro aqui" }), x.leitura === "igual" ? h("span", { class: "vt flat", text: "=" }) : varTag(x.pct));
      })));
      if (C.produtos.length > 40) pr.appendChild(h("p", { class: "sub", text: "Mostrando os 40 com maior diferença." }));
    }
    body.appendChild(pr);
  }
  /* ---------- Produto: o que foi pago (todas as lojas e as duas fontes, todo o histórico), evolução do preço, onde comprou e as ofertas do Radar ---------- */
  function viewProduto(body, arg) {
    if (onl === null) { aguardarOnline(body, "produto", arg); return; }
    var N = NU(), nome = arg2nome(arg), rp = N.cmLinhas(centralDados().compras).filter(function (x) { return x.produto === nome; }), d = rp.length ? N.mkcProduto(rp) : null;
    if (!d) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty" }, "Produto não encontrado nas suas compras. ", h("a", { class: "link", href: "#mercado/central", text: "Voltar à Central" })))); return; }
    var b0 = d.unidades[0], un = cmUn;
    body.appendChild(trilha([{ txt: "Resumo", href: "#mercado/resumo" }, { txt: d.categoria || "Outros", href: linkCat(d.categoria || "Outros") }, { txt: d.nome }]));
    /* 1) cabeçalho e o que foi PAGO */
    var nOn = rp.filter(function (x) { return x.fonte === "online"; }), chOn = nOn.length ? nOn[nOn.length - 1].chave_online : null;
    var cab = panel(d.nome, d.categoria + " · " + d.compras + (d.compras === 1 ? " compra" : " compras") + " · " + money(d.total) + " gastos no total · " + (d.mercados.length === 1 ? "comprado em " + d.mercados[0] : "comprado em " + d.mercados.length + " lugares") + ".");
    if (ehDono()) cab.appendChild(editarProduto(nome, rp, d.categoria));
    /* cada valor leva à COMPRA onde foi registrado (nota em Notas; pedido online na Central); média e contagem não vêm de uma compra só: levam ao histórico logo abaixo */
    var histEl = null;
    var kpiCompra = function (rotulo, valor, detalhe, linha) {
      if (!linha) return h("div", { class: "mkkpi" }, h("span", { class: "kl", text: rotulo }), h("b", { class: "kv", text: valor }), h("span", { class: "sub", text: detalhe }));
      var a = h("a", { class: "mkkpi mkkpi-link", href: hrefCompra(linha), title: "Abrir a compra de " + dataBR(linha.data) + " (" + linha.mercado + ")" }, h("span", { class: "kl", text: rotulo }), h("b", { class: "kv", text: valor }), h("span", { class: "sub", text: detalhe }), h("span", { class: "kgo", text: "Ver a compra ›" }));
      return linkCompra(a, linha);
    };
    var kpiHist = function (rotulo, valor, detalhe) {
      var a = h("a", { class: "mkkpi mkkpi-link", href: "#mercado/produto", title: "Ver as compras abaixo" }, h("span", { class: "kl", text: rotulo }), h("b", { class: "kv", text: valor }), h("span", { class: "sub", text: detalhe }), h("span", { class: "kgo", text: "Ver as compras ›" }));
      a.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); if (histEl && histEl.scrollIntoView) histEl.scrollIntoView({ block: "start", behavior: "smooth" }); }; return a;
    };
    var pt = function (p) { return p ? dataBR(p.data) + (p.mercado ? " · " + p.mercado : "") : ""; };
    d.unidades.forEach(function (u) {
      var lu = rp.filter(function (x) { return x.unidade === u.unidade; });
      if (d.unidades.length > 1) cab.appendChild(h("h3", { text: "Por " + (u.unidade === "un" ? "unidade" : u.unidade) }));
      cab.appendChild(h("div", { class: "mkkpis" },
        kpiCompra("Último pago", money(u.ultimo.preco) + un(u.unidade), pt(u.ultimo), linhaDoPonto(lu, u.unidade, u.ultimo)),
        kpiCompra("Menor pago", u.menor ? money(u.menor.preco) + un(u.unidade) : "—", pt(u.menor), linhaDoPonto(lu, u.unidade, u.menor)),
        kpiCompra("Maior pago", u.maior ? money(u.maior.preco) + un(u.unidade) : "—", pt(u.maior), linhaDoPonto(lu, u.unidade, u.maior)),
        kpiHist("Preço médio", u.precoMedio != null ? money(u.precoMedio) + un(u.unidade) : "—", u.suficiente ? "média ponderada pela quantidade" : "só 1 compra"),
        kpiHist("Compras", String(u.compras), fmtQtd(u.qtd, u.unidade) + " no total")));
      if (u.suficiente) {
        var pri = u.serie[0], ul = u.serie[u.serie.length - 1];
        cab.appendChild(h("p", { class: "sub" }, varTag(u.variacaoUltimo), " desde a compra anterior (" + money(u.anterior.preco) + " → " + money(u.ultimo.preco) + ") · ", varTag(pri.v > 0 ? (ul.v - pri.v) / pri.v : null), " desde a primeira (" + dataBR(pri.data) + ", " + money(pri.v) + ")"));
        /* evolução do preço pago: um ponto por compra, com o estabelecimento no balão */
        cab.appendChild(graficoLinha(u.serie.map(function (x) { return { data: x.data, v: x.v, det: money(x.v) + un(u.unidade) + " · " + x.mercado }; }), { fmt: money, aria: "Preço pago de " + d.nome + " por " + u.unidade + " ao longo do tempo" }));
      }
      /* onde comprou: preço médio por estabelecimento (mesma unidade), o mais barato em destaque */
      var por = N.cmPorEstab(lu);
      if (por.length > 1 && por[0].medio > 0) {
        cab.appendChild(h("h3", { class: "dayh", text: "Onde você comprou" + (d.unidades.length > 1 ? " (por " + u.unidade + ")" : "") }));
        cab.appendChild(tabela(["Onde", "Preço médio", "Último pago", "vs. mais barato"], por.map(function (e, i) {
          return [h("span", null, h("a", { class: "link", href: linkEst(e.nome), text: (i === 0 ? "★ " : "") + e.nome }), h("small", { class: "sub", text: " · " + e.compras + (e.compras === 1 ? " compra" : " compras") + (e.menor != null ? " · menor " + money(e.menor) : "") })),
            money(e.medio) + un(u.unidade), money(e.ultimo.preco) + " · " + dataBR(e.ultimo.data), i === 0 ? h("span", { class: "vt down", text: "mais barato" }) : varTag((e.medio - por[0].medio) / por[0].medio)];
        }), 1));
      } else if (por.length === 1) cab.appendChild(h("p", { class: "sub" }, "Comprado só em ", h("a", { class: "link", href: linkEst(por[0].nome), text: por[0].nome }), " (por " + u.unidade + "): ainda não há outro lugar para comparar."));
    });
    if (nOn.length) cab.appendChild(h("p", { class: "sub" }, "Inclui " + nOn.length + (nOn.length === 1 ? " compra online" : " compras online") + " (o preço é o valor do item ÷ quantidade; frete e taxas do pedido não entram)." + (chOn ? " " : ""), chOn ? h("a", { class: "link", href: "#compras/produto/" + encodeURIComponent(chOn) + "/produtos", text: "Ver em Compras online" }) : null));
    body.appendChild(cab);
    var hist = panel("O que você pagou", "Compras registradas deste produto (preço unitário e total). Toque numa compra para abrir a nota ou o pedido. É o histórico de verdade: nada daqui vem da internet.");
    histEl = hist;
    var linhas = rp.slice().sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
    var tabelaHist = function (l) {
      return h("div", { class: "plst" }, l.map(function (x) {
        var a = h("a", { class: "plr mk-linkcompra", href: hrefCompra(x), title: "Abrir a compra de " + dataBR(x.data) },
          h("span", { class: "pln" }, h("b", { text: dataBR(x.data) }), h("span", { class: "sub", text: x.mercado + (x.fonte === "online" ? " · online" : "") + (x.nome_original ? " · no pedido: " + x.nome_original : "") })), h("span", { class: "plq", text: fmtQtd(+x.quantidade || 0, x.unidade) + " × " + money(x.valor_unitario) }), h("span", { class: "plt", text: money(x.valor_total) }));
        return linkCompra(a, x);
      }));
    };
    hist.appendChild(tabelaHist(linhas.slice(0, 12)));
    if (linhas.length > 12) { var mais = h("details", { class: "rtnovo" }, h("summary", { text: "Ver as outras " + (linhas.length - 12) + " compras" })); mais.appendChild(tabelaHist(linhas.slice(12))); hist.appendChild(mais); }
    body.appendChild(hist);
    if (ehDono()) body.appendChild(painelJuntar(nome, rp, arg));
    /* 2) registrar uma compra: sempre pelo fluxo normal (nota ou pedido), nunca a partir de um anúncio. Fica DEPOIS das ofertas (o dono vê o que a internet oferece antes de decidir comprar). */
    var reg = panel("Comprou? Registre a compra", "O preço de um anúncio só entra no histórico depois que a compra for registrada pelo fluxo normal da Central de Compras (nota ou pedido). Nada é gravado automaticamente a partir das ofertas.");
    reg.appendChild(h("p", null, h("a", { class: "mkadd", href: "#fiscal", text: "Registrar compra (adicionar nota)" })));
    /* 3) ofertas da internet (Radar): dono e casa; separadas do que foi pago, acima do registro de compra */
    if (!ehDono()) { body.appendChild(reg); return; }
    var box = h("div", { class: "stack mkradarbox" }); body.appendChild(box); body.appendChild(reg);
    var pago = b0 && b0.ultimo ? { unitario: b0.ultimo.preco, unidade: b0.unidade, data: b0.ultimo.data } : null;
    function recarregar() { drawApp("produto", arg); }
    box.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Carregando as ofertas do Radar…" })));
    Promise.resolve(sb.from("radar_itens").select("id,nome,marca,apresentacao,ativo,origem").order("nome").limit(500)).then(function (r) {
      if (r && r.error) throw r.error;
      var itens = r.data || [], item = N.pcItemDe(typeof PESSOAL !== "undefined" && PESSOAL ? PESSOAL["radar-vinculos"] : null, nome, itens);
      box.innerHTML = "";
      if (item) {
        var topo = panel("Radar de Preços", "Produto do Radar vinculado: " + item.nome + (item.marca ? " · " + item.marca : "") + (item.ativo === false ? " (arquivado)" : "") + ".");
        var des = h("button", { type: "button", class: "ghostbtn", text: "Desvincular" });
        des.onclick = function () { gravarVinculos(N.pcDesvincular(typeof PESSOAL !== "undefined" && PESSOAL ? PESSOAL["radar-vinculos"] : null, nome), function () { recarregar(); }); };
        topo.appendChild(h("p", null, des)); box.appendChild(topo);
        var alvo = h("div", { class: "stack" }); box.appendChild(alvo);
        (window.precisa ? window.precisa(["radar"]) : Promise.reject(new Error("módulos indisponíveis"))).then(function () { return window.rtMontarOfertas(alvo, sb, user, item.id, pago); })
          .catch(function (e) { alvo.innerHTML = ""; alvo.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Não consegui abrir as ofertas: " + (e && e.message ? e.message : e) }))); });
        return;
      }
      var p = panel("Ofertas na internet", "Este produto ainda não está ligado ao Radar. Ligue-o a um produto monitorado (ou crie um) para ver os anúncios encontrados, kits, combos e outros tamanhos, lado a lado com o que você pagou. Preço de anúncio nunca é preço pago.");
      var msg = h("p", { class: "sub", role: "status" });
      var vincular = function (id) { var res = N.pcVincular(typeof PESSOAL !== "undefined" && PESSOAL ? PESSOAL["radar-vinculos"] : null, nome, id); if (res.erro) { msg.textContent = res.erro; return; } msg.textContent = "Vinculando…"; gravarVinculos(res.vinculos, function (erro) { if (erro) msg.textContent = erro; else recarregar(); }); };
      var sug = N.pcSugerirItens(nome, itens);
      if (sug.length) {
        p.appendChild(h("h3", { text: "Parecidos no Radar" }));
        sug.forEach(function (x) { var b = h("button", { type: "button", class: "ghostbtn pri", text: "Vincular a “" + x.item.nome + "”" }); b.onclick = function () { vincular(x.item.id); }; p.appendChild(h("div", { class: "rtlinha" }, h("span", { text: x.item.nome + (x.item.marca ? " · " + x.item.marca : "") + " (" + x.pontos + "% parecido)" }), b)); });
      }
      if (itens.length) {
        var sel = h("select", { "aria-label": "Produto do Radar" }, h("option", { value: "", text: "Escolher outro produto do Radar" }), itens.map(function (i) { return h("option", { value: i.id, text: i.nome + (i.marca ? " · " + i.marca : "") }); }));
        var ok = h("button", { type: "button", class: "ghostbtn", text: "Vincular" }); ok.onclick = function () { vincular(sel.value); };
        p.appendChild(h("div", { class: "vfil" }, sel, ok));
      }
      var novo = h("button", { type: "button", class: "ghostbtn pri", text: "Monitorar este produto no Radar" });
      novo.onclick = function () {
        novo.disabled = true; msg.textContent = "Criando o produto no Radar…";
        Promise.resolve(sb.from("radar_itens").insert({ nome: nome.slice(0, 160), origem: "comprado" }).select("id").single()).then(function (r2) { if (r2.error || !r2.data) throw (r2.error || new Error("sem resposta")); vincular(r2.data.id); })
          .catch(function (e) { novo.disabled = false; msg.textContent = "Não consegui criar o produto no Radar: " + (e && e.message ? e.message : e); });
      };
      p.appendChild(h("p", null, novo)); p.appendChild(msg); box.appendChild(p);
    }).catch(function (e) { box.innerHTML = ""; box.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Não consegui ler o Radar agora (" + (e && e.message ? e.message : e) + ")." }))); });
  }
  /* ---------- Juntar produtos com nomes diferentes (pedido online × nota do Mercado; docs/central-compras.md, "Juntar produtos") ----------
     Só o dono. O sistema só SUGERE (NUCLEO.cmSugerirJuncoes); juntar e separar gravam só PESSOAL["mercado-equivalencias"]: o pedido gravado, os valores e a categoria não mudam. */
  function gravarEquiv(mapa, msg, depois, cats, dist) {
    if (typeof pessoalGravar !== "function") { msg.textContent = "Não consegui guardar agora."; return; }
    var v = { v: 1, itens: mapa }; cats = cats || equivCatLer(); if (Object.keys(cats).length) v.categorias = cats;
    dist = dist || equivDistLer(); if (dist.length) v.distintos = dist;   /* "Não são iguais" da fila de repetidos: preservado em toda gravação */
    pessoalGravar("mercado-equivalencias", v, function (erro) { if (erro) msg.textContent = erro; });
    if (typeof PESSOAL !== "undefined" && PESSOAL) PESSOAL["mercado-equivalencias"] = v;
    cuMemo = null; depois();
  }
  function juntarProduto(origem, destino, msg, depois) { var r = NU().cmJuntar(equivLer(), origem, destino); if (!r.ok) { msg.textContent = r.erro; return; } gravarEquiv(r.mapa, msg, depois); }
  function separarProduto(origem, msg, depois) { gravarEquiv(NU().cmSeparar(equivLer(), origem), msg, depois); }
  function botaoAcao(txt, pri, f) { var b = h("button", { type: "button", class: "ghostbtn" + (pri ? " pri" : ""), text: txt }); b.onclick = function () { b.disabled = true; f(); }; return b; }
  /* na página do produto: separar o que foi juntado, juntar este produto (só de pedido online) a outro, ou trazer para cá um pedido online parecido */
  function painelJuntar(nome, rp, arg) {
    var N = NU(), lin = N.cmLinhas(centralDados().compras), sug = N.cmSugerirJuncoes(lin), msg = h("p", { class: "sub", role: "status" }), aqui = function () { drawApp("produto", arg); };
    var p = panel("Mesmo produto com outro nome", "Junte o produto que aparece com nomes diferentes na nota do Mercado e no pedido online (ou em dois pedidos). Só muda o nome na Central: o pedido gravado, os valores e a categoria não mudam, e dá para separar quando quiser.");
    var orig = {}; rp.forEach(function (x) { if (x.nome_original) orig[x.nome_original] = 1; });
    Object.keys(orig).forEach(function (o) { p.appendChild(h("div", { class: "rtlinha" }, h("span", { text: "Inclui o pedido online registrado como “" + o + "”" }), botaoAcao("Separar", false, function () { separarProduto(o, msg, aqui); }))); });
    var soOnline = rp.every(function (x) { return x.fonte === "online"; }) && !Object.keys(orig).length;
    if (soOnline) {
      var meu = sug.filter(function (s) { return s.origem === nome; })[0];
      if (meu) { p.appendChild(h("h3", { text: "Parecidos" })); meu.candidatos.forEach(function (c) { p.appendChild(h("div", { class: "rtlinha" }, h("span", { text: c.nome + " (" + (c.fonte === "nota" ? "Mercado" : "online") + ", " + c.compras + (c.compras === 1 ? " compra" : " compras") + ", " + c.pontos + "% parecido)" }), botaoAcao("Juntar a “" + c.nome + "”", true, function () { juntarProduto(nome, c.nome, msg, function () { location.hash = linkProd(c.nome); }); }))); }); }
      var outros = Object.keys(groupBy(lin, function (x) { return x.produto; })).filter(function (n) { return n !== nome; }).sort(function (a, b) { return a.localeCompare(b); });
      if (outros.length) {
        var sel = h("select", { "aria-label": "Juntar a outro produto" }, h("option", { value: "", text: "Juntar a outro produto…" }), outros.map(function (n) { return h("option", { value: n, text: n }); }));
        var ok = h("button", { type: "button", class: "ghostbtn", text: "Juntar" }); ok.onclick = function () { var d = sel.value; if (!d) { msg.textContent = "Escolha o produto."; return; } juntarProduto(nome, d, msg, function () { location.hash = linkProd(d); }); };
        p.appendChild(h("div", { class: "vfil" }, sel, ok));
      }
    } else {
      var vem = sug.filter(function (s) { return s.candidatos.some(function (c) { return c.nome === nome; }); });
      if (vem.length) { p.appendChild(h("h3", { text: "Pedidos online parecidos" })); vem.forEach(function (s) { p.appendChild(h("div", { class: "rtlinha" }, h("span", { text: "“" + s.origem + "” (" + s.compras + (s.compras === 1 ? " pedido" : " pedidos") + ")" }), botaoAcao("Juntar a este", true, function () { juntarProduto(s.origem, nome, msg, aqui); }))); }); }
      else if (!Object.keys(orig).length) p.appendChild(h("p", { class: "sub", text: "Nenhum pedido online com nome parecido. Para juntar dois produtos do Mercado, use a aba Produtos." }));
    }
    p.appendChild(msg);
    return p;
  }
  /* "Não são iguais" lembrados na conta (mesma chave PESSOAL, campo "distintos"; dono e casa) */
  function equivDistLer() { return NU().cmDistintos(typeof PESSOAL !== "undefined" && PESSOAL ? PESSOAL["mercado-equivalencias"] : null); }
  /* botão do Design System que se desliga no toque (evita juntar duas vezes) */
  function botaoRk(tipo, txt, f) { var b = h("button", { type: "button", class: "rac-btn rac-btn--" + tipo, text: txt }); b.onclick = function () { b.disabled = true; f(); }; return b; }
  function seloRep(tipo, txt) { return h("span", { class: "rac-selo rac-selo--" + tipo }, h("span", { "aria-hidden": "true", text: tipo === "ok" ? "✓" : "⚠" }), txt); }
  /* aviso flutuante (a pessoa pode estar no meio da lista, longe da linha de status do topo) */
  function avisoRep(txt) {
    if (!txt || typeof document === "undefined" || !document.body) return;
    var t = h("div", { class: "wk-toast rep-toast", role: "status", text: txt }); document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3500);
  }
  /* na aba Produtos: as junções de pedido online já feitas (para separar), num quadro recolhido. As sugestões ficam na fila "Possíveis repetidos". */
  function painelJuncoes(depois) {
    var feitos = [], msg = h("p", { class: "rac-t-sec", role: "status" });
    NU().cmLinhas(centralDados().compras).forEach(function (x) { if (x.nome_original && !feitos.some(function (f) { return f[0] === x.nome_original; })) feitos.push([x.nome_original, x.produto]); });
    if (!feitos.length) return null;
    var corpo = h("div", { class: "rac-recolher-corpo" }, h("p", { class: "rac-t-sec", text: "O pedido gravado não muda: só o nome na Central. Separar desfaz a junção." }));
    feitos.forEach(function (f) { corpo.appendChild(h("div", { class: "rep-feito" }, h("span", { text: "“" + f[0] + "” → " + f[1] }), botaoRk("sec", "Separar", function () { separarProduto(f[0], msg, depois); }))); });
    corpo.appendChild(msg);
    return h("details", { class: "rac-recolher rep-feitos" }, h("summary", null, h("span", { text: "Pedidos online juntados (" + feitos.length + ")" })), corpo);
  }
  /* ---------- Produtos: renomear, juntar repetidos e trocar categoria ----------
     Fila "Possíveis repetidos" (NUCLEO.ccrParecidos: notas do Mercado e produtos só de pedido online), confirmação antes de juntar e barra fixa de seleção
     (docs/central-compras.md, "Fila de possíveis repetidos"). Nota × nota junta no banco (sem volta); pedido online junta em PESSOAL (dá para separar). */
  function viewProdutos(body) {
    var p = panel("Produtos", "Junte nomes diferentes do mesmo produto para o histórico de preços ficar num lugar só. A categoria escolhida aqui vale para todas as compras do produto.");
    var tools = h("div", { class: "vfil" });
    var q = h("input", { type: "search", placeholder: "Buscar produto", "aria-label": "Buscar produto", autocomplete: "off" });
    tools.appendChild(q); p.appendChild(tools);
    var info = h("p", { class: "sub", role: "status" }); p.appendChild(info);
    var list = h("div", { class: "mkplist" }); p.appendChild(list);
    var barra = h("div", { class: "rep-barra", hidden: "", role: "region", "aria-label": "Produtos selecionados" }); p.appendChild(barra);
    var filaBox = h("div"), feitosBox = h("div");
    body.appendChild(filaBox); body.appendChild(feitosBox); body.appendChild(p);
    var prods = [], sel = {};
    var cats = listaCats(rows);
    var stats = groupBy(rows, function (x) { return x.produto_id || ""; });
    function carregar() {
      info.textContent = "Carregando…";
      return sb.from("produtos").select("id,nome,categoria,unidade").order("nome").then(ok).then(function (d) {
        d.forEach(function (x) { x.categoria = catOf(x.categoria); }); prods = d; cats = listaCats(rows.concat(d)); info.textContent = d.length + " produtos"; draw(true);
      }).catch(function (e) { info.textContent = "Não consegui carregar os produtos: " + e.message; });
    }
    function salvar(promessa, okMsg) {
      info.textContent = "Salvando…";
      return promessa.then(ok).then(function () { info.textContent = okMsg; avisoRep(okMsg); return loadRows(true); })
        .then(function () { stats = groupBy(rows, function (x) { return x.produto_id || ""; }); return carregar(); })
        .catch(function (e) { info.textContent = /duplicate|unique/i.test(e.message) ? "Já existe um produto com esse nome. Para juntar os dois, marque ambos e toque em Juntar." : "Não consegui salvar: " + e.message; avisoRep(info.textContent); draw(true); });
    }
    /* todos os produtos da aba: notas (tabela produtos) e os que só existem em pedidos online (dono e casa) */
    function itens() {
      var out = prods.map(function (x) { return { k: "n:" + x.id, fonte: "nota", id: x.id, nome: x.nome, categoria: x.categoria, compras: (stats[x.id] || []).length }; });
      if (!ehDono() || onl === null) return out;
      var N = NU(), g = groupBy(N.cmLinhas(centralDados().compras), function (x) { return x.produto; }), temNota = {};
      prods.forEach(function (x) { temNota[N.mkChave(x.nome)] = 1; });   /* mesmo nome de um produto da nota (mesmo sem compra lida): já é o mesmo produto na Central */
      Object.keys(g).sort(function (a, b) { return a.localeCompare(b); }).forEach(function (n) {
        var r = g[n]; if (!r.every(function (x) { return x.fonte === "online"; }) || temNota[N.mkChave(n)]) return;
        var d = N.mkcProduto(r), o = {}; r.forEach(function (x) { o[x.nome_original || x.produto] = 1; });
        out.push({ k: "o:" + n, fonte: "online", nome: n, categoria: d ? d.categoria : "Outros", compras: r.length, origens: Object.keys(o), d: d, linhas: r });
      });
      return out;
    }
    function selecionados() { return itens().filter(function (x) { return sel[x.k]; }); }
    function caixa(x) {
      var cb = h("input", { type: "checkbox", "aria-label": "Selecionar " + x.nome, checked: sel[x.k] ? "" : null });
      cb.onchange = function () { if (cb.checked) sel[x.k] = 1; else delete sel[x.k]; atualizarBarra(); };
      return cb;
    }
    function draw(tudo) {
      var nq = norm(q.value); cats = listaCats(rows.concat(prods));
      list.innerHTML = "";
      prods.filter(function (x) { return !nq || norm(x.nome + " " + x.categoria).indexOf(nq) >= 0; }).forEach(function (x) {
        var compras = stats[x.id] || [];
        var nome = h("input", { type: "text", value: x.nome, "aria-label": "Nome do produto", class: "mkpname" });
        nome.onchange = function () { var v = nome.value.trim(); if (!v || v === x.nome) { nome.value = x.nome; return; } salvar(sb.from("produtos").update({ nome: v }).eq("id", x.id), "Nome atualizado."); };
        var cat = h("select", { "aria-label": "Categoria" }, cats.concat(cats.indexOf(x.categoria) < 0 ? [x.categoria] : []).map(function (c) { return h("option", { value: c, selected: c === x.categoria ? "" : null, text: c }); }));
        cat.onchange = function () { salvar(sb.from("produtos").update({ categoria: cat.value }).eq("id", x.id), "Categoria atualizada."); };
        /* dono, produto com compras: o NOME abre a página do produto e "Renomear" é um botão à parte (a casa segue editando o nome direto, como sempre) */
        var celNome = nome;
        if (ehDono() && compras.length) {
          celNome = h("div", { class: "mkpcel" });
          var ver = h("a", { class: "mkplink", href: linkProd(x.nome), title: "Abrir a página do produto", text: x.nome });
          var ren = h("button", { type: "button", class: "ghostbtn mkpren", "aria-label": "Renomear " + x.nome, text: "Renomear" });
          ren.onclick = function () {
            celNome.innerHTML = "";
            var okb = h("button", { type: "button", class: "ghostbtn pri mkpren", text: "Salvar" }), no = h("button", { type: "button", class: "ghostbtn mkpren", text: "Cancelar" });
            nome.onchange = null; nome.value = x.nome;
            var gravar = function () { var v = nome.value.trim(); if (!v || v === x.nome) { draw(false); return; } salvar(sb.from("produtos").update({ nome: v }).eq("id", x.id), "Nome atualizado."); };
            okb.onclick = gravar; no.onclick = function () { draw(false); };
            nome.onkeydown = function (e) { if (e && e.key === "Enter") gravar(); else if (e && e.key === "Escape") draw(false); };
            celNome.appendChild(nome); celNome.appendChild(okb); celNome.appendChild(no); if (nome.focus) nome.focus();
          };
          celNome.appendChild(ver); celNome.appendChild(ren);
        }
        list.appendChild(h("div", { class: "mkprow" }, caixa({ k: "n:" + x.id, nome: x.nome }), celNome, cat,
          h("span", { class: "sub", text: compras.length + (compras.length === 1 ? " compra" : " compras") + (compras.length ? " · " + money(compras[compras.length - 1].valor_unitario) + (x.unidade === "kg" ? "/kg" : "") : "") })));
      });
      linhasOnline(nq);
      atualizarBarra();
      if (tudo) { desenharFila(); feitosBox.innerHTML = ""; if (ehDono() && onl !== null) { var pj = painelJuncoes(function () { draw(true); }); if (pj) feitosBox.appendChild(pj); } }
    }
    /* fila de pares prováveis: 5 por vez (os certos primeiro, os "talvez" depois); some quando não há nada pendente */
    function desenharFila() {
      filaBox.innerHTML = "";
      var N = NU(), dist = equivDistLer(), pares = N.ccrParecidos(itens(), dist);
      if (!pares.length) return;
      var msg = h("p", { class: "rac-t-sec", role: "status" }), lista = h("div", { class: "rep-lista" });
      var lado = function (x) { return h("div", { class: "rep-lado" }, h("b", { text: x.nome }), h("span", { class: "rac-t-legenda", text: x.compras + (x.compras === 1 ? " compra" : " compras") + " · " + x.categoria + (x.fonte === "online" ? " · pedido online" : "") })); };
      pares.slice(0, st.repTodos ? pares.length : 5).forEach(function (pr) {
        var nao = botaoRk("sec", "Não são iguais", function () { gravarEquiv(equivLer(), msg, desenharFila, equivCatLer(), N.cmDistinguir(dist, pr.a.nome, pr.b.nome)); });
        var jun = h("button", { type: "button", class: "rac-btn rac-btn--pri", text: "Juntar" }); jun.onclick = function () { abrirFolha([pr.a, pr.b]); };
        lista.appendChild(h("div", { class: "rep-par" },
          h("div", { class: "rep-nomes" }, lado(pr.a), h("span", { class: "rep-x", "aria-hidden": "true", text: "×" }), lado(pr.b)),
          h("div", { class: "rep-pe" }, seloRep(pr.talvez ? "aviso" : "ok", pr.talvez ? "Talvez" : "Provável"), h("span", { class: "rac-t-legenda", text: pr.motivo }), h("span", { class: "rep-acoes" }, nao, jun))));
      });
      var card = h("section", { class: "rac-card rep-fila", "aria-label": "Possíveis repetidos" },
        h("div", { class: "rac-card-cab" }, h("h3", { class: "rac-t-cartao", text: "Possíveis repetidos · " + pares.length })),
        h("p", { class: "rac-t-sec", style: "margin:0", text: "Nomes que parecem o mesmo produto (palavra cortada, abreviação, unidade escrita de outro jeito). Confira cada par: juntar deixa o histórico de preços num lugar só." }),
        lista);
      if (pares.length > 5) { var vt = h("button", { type: "button", class: "rac-btn rac-btn--ter", text: st.repTodos ? "Mostrar só 5" : "Ver todos (" + pares.length + ")" }); vt.onclick = function () { st.repTodos = !st.repTodos; desenharFila(); }; card.appendChild(h("div", null, vt)); }
      card.appendChild(msg);
      filaBox.appendChild(card);
    }
    /* barra fixa (rodapé): aparece com 2 ou mais marcados; a pessoa não precisa subir até o topo */
    function atualizarBarra() {
      var l = selecionados(), n = l.length; barra.innerHTML = ""; barra.hidden = n < 2; if (n < 2) return;
      var j = h("button", { type: "button", class: "rac-btn rac-btn--pri", text: "Juntar" }), lp = h("button", { type: "button", class: "rac-btn rac-btn--ter", text: "Limpar" });
      j.onclick = function () { abrirFolha(selecionados()); }; lp.onclick = function () { sel = {}; draw(false); };
      barra.appendChild(h("span", { class: "rep-barra-n", text: n + " selecionados" })); barra.appendChild(lp); barra.appendChild(j);
    }
    /* confirmação: os produtos com as compras de cada um, o nome que fica (o mais completo, editável) e a categoria (a que não for "Outros") */
    function abrirFolha(l) {
      var N = NU(), melhor = l[0], cobj = { categoria: l[0].categoria, compras: l[0].compras };
      l.slice(1).forEach(function (x) { if (N.ccrNomeFinal(melhor, x) === x.nome) melhor = x; cobj = { categoria: N.ccrCategoriaFinal(cobj, x), compras: Math.max(cobj.compras, x.compras) }; });
      var notas = l.filter(function (x) { return x.fonte === "nota"; }), opts = cats.concat(cats.indexOf(cobj.categoria) < 0 ? [cobj.categoria] : []);
      var nome = h("input", { type: "text", class: "rac-campo-entrada", id: "rep-nome", value: melhor.nome, maxlength: "120", autocomplete: "off" });
      var cat = h("select", { class: "rac-campo-entrada", id: "rep-cat" }, opts.map(function (c) { return h("option", { value: c, selected: c === cobj.categoria ? "" : null, text: c }); }));
      var erro = h("p", { class: "rep-erro", role: "alert" }), sim = h("button", { type: "button", class: "rac-btn rac-btn--pri", text: "Juntar" }), nao = h("button", { type: "button", class: "rac-btn rac-btn--sec", text: "Cancelar" });
      var fundo = h("div", { class: "capfundo rep-fundo", role: "presentation" }), folha = h("div", { class: "capfolha panel rep-folha", role: "dialog", "aria-modal": "true", "aria-label": "Juntar produtos" });
      folha.appendChild(h("div", { class: "caph" }, h("b", { text: "Juntar " + l.length + " produtos em um só" })));
      folha.appendChild(h("ul", { class: "rep-quais" }, l.map(function (x) { return h("li", null, h("b", { text: x.nome }), h("span", { class: "rac-t-legenda", text: x.compras + (x.compras === 1 ? " compra" : " compras") + " · " + x.categoria + (x.fonte === "online" ? " · pedido online" : "") })); })));
      folha.appendChild(h("div", { class: "rac-campo" }, h("label", { class: "rac-campo-rotulo", "for": "rep-nome", text: "Nome que fica" }), nome));
      folha.appendChild(h("div", { class: "rac-campo" }, h("label", { class: "rac-campo-rotulo", "for": "rep-cat", text: "Categoria" }), cat));
      folha.appendChild(h("p", { class: "rac-t-sec", text: notas.length >= 2 ? "As compras de todos passam para um produto só. Isso não pode ser desfeito." : "O pedido online não muda: só o nome na Central. Dá para separar depois." }));
      folha.appendChild(erro); folha.appendChild(h("div", { class: "rep-folha-acoes" }, nao, sim));
      fundo.appendChild(folha); document.body.appendChild(fundo);
      function tecla(e) { if (e.key === "Escape") fechar(); }
      function fechar() { if (document.removeEventListener) document.removeEventListener("keydown", tecla, true); if (fundo.parentNode) fundo.parentNode.removeChild(fundo); }
      if (document.addEventListener) document.addEventListener("keydown", tecla, true);
      fundo.onclick = function (e) { if (e && e.target === fundo) fechar(); };
      nao.onclick = fechar;
      sim.onclick = function () { executar(l, nome.value, cat.value, function (t) { erro.textContent = t; }, fechar); };
      if (nome.focus) setTimeout(function () { try { nome.focus(); } catch (e) { } }, 30);
      return { fundo: fundo, nome: nome, cat: cat, sim: sim, nao: nao, erro: erro };
    }
    function executar(l, final, cat, aviso, fechar) {
      var N = NU(), f = String(final || "").replace(/\s+/g, " ").trim(), notas = l.filter(function (x) { return x.fonte === "nota"; }), onls = l.filter(function (x) { return x.fonte === "online"; });
      if (!f) { aviso("Escreva o nome que fica."); return; }
      var conflito = prods.filter(function (x) { return x.nome === f && !notas.some(function (y) { return y.id === x.id; }); })[0];
      if (conflito) { aviso("Já existe outro produto chamado “" + f + "”. Junte ele também (marque os três)."); return; }
      var origens = []; onls.forEach(function (o) { origens = origens.concat(o.origens || [o.nome]); });
      var pes = N.cmJuntarVarios(equivLer(), equivCatLer(), { antigos: l.map(function (x) { return x.nome; }), origens: origens, final: f, categoria: onls.length ? cat : "" });
      if (!pes.ok) { aviso(pes.erro); return; }
      var mudou = JSON.stringify(pes.mapa) !== JSON.stringify(equivLer()) || JSON.stringify(pes.categorias) !== JSON.stringify(equivCatLer());
      var feito = l.length + " produtos juntados em “" + f + "”.";
      var gravarPes = function () { if (mudou) gravarEquiv(pes.mapa, info, function () { }, pes.categorias); };
      fechar(); l.forEach(function (x) { delete sel[x.k]; });
      if (!notas.length) { gravarPes(); info.textContent = feito; avisoRep(feito); draw(true); return; }
      var alvo = notas.slice().sort(function (a, b) { return b.compras - a.compras; })[0], outros = notas.filter(function (x) { return x.id !== alvo.id; }).map(function (x) { return x.id; });
      var passo = (outros.length ? sb.from("itens").update({ produto_id: alvo.id }).in("produto_id", outros).then(ok).then(function () { return sb.from("produtos").delete().in("id", outros).then(ok); }) : Promise.resolve())
        .then(function () { return sb.from("produtos").update({ nome: f, categoria: cat }).eq("id", alvo.id); }).then(ok)
        .then(function () { gravarPes(); return { data: null }; });
      salvar(passo, feito);
    }
    /* produtos que só existem em pedidos online não estão na tabela produtos: entram na mesma lista, com nome e categoria editáveis (junção e PESSOAL, sem tocar no pedido) */
    function linhasOnline(nq) {
      if (!ehDono()) return;
      if (onl === null) { loadOnline().then(function () { draw(true); }); return; }
      var N = NU(), n0 = 0;
      itens().filter(function (x) { return x.fonte === "online"; }).forEach(function (x) {
        var n = x.nome, d = x.d, catX = x.categoria; if (nq && norm(n + " " + catX).indexOf(nq) < 0) return;
        n0++;
        var nome = h("input", { type: "text", value: n, maxlength: "160", "aria-label": "Nome do produto", class: "mkpname" });
        nome.onchange = function () {
          var v = nome.value.replace(/\s+/g, " ").trim(); if (!v || v === n) { nome.value = n; return; }
          var on = N.cmRenomearOn(equivLer(), equivCatLer(), x.origens, n, v); if (!on.ok) { info.textContent = on.erro; nome.value = n; return; }
          info.textContent = "Salvando…"; gravarEquiv(on.mapa, info, function () { info.textContent = "Nome atualizado."; draw(true); }, on.categorias);
        };
        var opts = cats.concat(cats.indexOf(catX) < 0 ? [catX] : []);
        var cat = h("select", { "aria-label": "Categoria" }, opts.map(function (c) { return h("option", { value: c, selected: c === catX ? "" : null, text: c }); }));
        cat.onchange = function () {
          var v = N.mkClasseValida(cat.value, "", rows.map(function (y) { return y.mercado; })); if (!v.ok) { info.textContent = v.erro; return; }
          var c = N.cmCategoriaOnDefinir(equivCatLer(), n, v.categoria); if (!c.ok) { info.textContent = c.erro; return; }
          info.textContent = "Salvando…"; gravarEquiv(equivLer(), info, function () { info.textContent = "Categoria atualizada."; draw(true); }, c.categorias);
        };
        var ult = d && d.unidades[0] && d.unidades[0].ultimo ? " · " + money(d.unidades[0].ultimo.preco) : "";
        list.appendChild(h("div", { class: "mkprow" }, caixa(x), h("span", { class: "rep-online" }, nome, h("span", { class: "sub", text: "online" })), cat,
          h("span", { class: "sub" }, x.linhas.length + (x.linhas.length === 1 ? " compra" : " compras") + ult + " · ", h("a", { class: "link", href: linkProd(n), text: "abrir" }))));
      });
      if (n0) info.textContent = prods.length + " produtos + " + n0 + " só de pedidos online";
    }
    q.addEventListener("input", function () { draw(false); });
    carregar();
  }

  /* ---------- Nota pela foto do cupom ----------
     A Fazenda de SP não deixa robôs nem outros sites abrirem a nota, e ler a letra de matriz do cupom no navegador
     erra demais. Então a pessoa manda a foto para o Claude, cola a resposta aqui e confere.
     CPF e demais dados do consumidor são ignorados. */
  var ABREV = { refrig: "refrigerante", min: "mineral", fgo: "frango", frgo: "frango", ling: "linguica", tosc: "toscana", rep: "refil", liq: "liquido", cong: "congelado", choc: "chocolate", bisc: "biscoito", qj: "queijo", mus: "mussarela", mussar: "mussarela", pres: "presunto", sab: "sabonete", amac: "amaciante", deterg: "detergente", lav: "lava", pao: "pao", fr: "frances", trad: "tradicional", integ: "integral", desn: "desnatado", sach: "sache", bov: "bovino", sui: "suino", peit: "peito", file: "file", agua: "agua", cerv: "cerveja", lt: "lata" };
  function tokens(t) {
    /* "REFRIG.COCA COLA 200ML" -> refrigerante coca cola 200ml; o decimal (32,9g) vira "p" para não quebrar o número */
    return norm(t).replace(/(\d)[.,](\d)/g, "$1p$2").split(/[^a-z0-9]+/).map(function (w) { return ABREV[w] || w; })
      .filter(function (w) { return w && w.length > 1 && !/^(un|kg|de|da|do|com|c|s|e)$/.test(w); });
  }
  /* Nome legível e classificação do produto novo: a lógica pura fica em nucleo.js (NUCLEO.mkNome, mkClassificar, MK_CATEGORIAS; docs/mercado-classificacao.md) */
  function NU() { return window.RACnucleo; }
  function catOf(c) { return NU().mkCatOficial(c); }
  var CATS_OFICIAIS = function () { return NU().MK_CATEGORIAS.slice(); };
  /* categorias da lista: as oficiais + qualquer outra que o dono já tenha usado (sem repetir "Limpeza/Descartáveis") */
  /* lista única de categorias para todos os seletores (notas + pedidos online + áreas), igual em todas as telas */
  function categoriasTodas(extra) {
    var N = NU(), lin = (rows || []).concat(extra || []); if (onl !== null) lin = lin.concat(N.cmLinhas(centralDados().compras));
    return N.mkTodasCategorias(lin, ehProprietario() ? areaCfg().personalizadas || [] : []);
  }
  function listaCats(prods) { var l = categoriasTodas(); (prods || []).forEach(function (x) { var c = catOf(x.categoria); if (c && l.indexOf(c) < 0) l.push(c); }); return l; }


  /* Pedido que a pessoa cola no Claude junto com a foto; a resposta (JSON) é colada de volta aqui */
  /* itens em lista curta ([descrição, qtd, un, unitário, total, desconto]): resposta menor, que o app termina rápido e copia inteira */
  /* JSON que o app devolve nem sempre é perfeito: aspas curvas, vírgula decimal (22,68), vírgula sobrando no fim.
     Se mesmo assim não abrir, pega item por item ({...} com "descricao"). */

  /* Tabela em markdown (| Item | Qtd | Unit. | Total |): acha as colunas pelo cabeçalho, seja qual for a ordem.
     Linha "Desconto no item" vai para o item de cima. */
  /* Resposta "normal" do Claude ou do ChatGPT (tabela ou lista), quando a pessoa manda só a foto sem o pedido.
     Cada item tem "qtd un × preço" e, na mesma linha ou na seguinte, o total; a descrição vem antes. */


  /* "Apagar esta nota" (pede confirmação), no detalhe da compra no painel e em Notas */
  function botaoApagar(linhas, depois) {
    var apagar = h("button", { type: "button", class: "ghostbtn", text: "Apagar esta nota" }), sta = h("span", { class: "sub", role: "status" });
    apagar.onclick = function () {
      if (!confirm("Apagar a nota de " + money(sum(linhas, function (x) { return x.valor_total; })) + " do " + semCidade(linhas[0].mercado) + " em " + dataBR(linhas[0].data) + "? Os " + linhas.length + " itens saem das contas.")) return;
      apagar.disabled = true; sta.textContent = "Apagando…";
      apagarNota(linhas).then(function () { return loadRows(true); }).then(depois, function (e) { apagar.disabled = false; sta.textContent = "Não consegui apagar (" + e.message + ")."; });
    };
    return h("div", { class: "vfil" }, apagar, sta);
  }
  function apagarNota(linhas) {
    return sb.from("itens").select("nota_id").in("id", linhas.map(function (x) { return x.id; })).then(ok).then(function (l) {
      var ids = Object.keys(groupBy(l, function (x) { return x.nota_id; }));
      if (!ids.length) throw new Error("nota não encontrada");
      return sb.from("itens").delete().in("nota_id", ids).then(ok).then(function () { return sb.from("notas").delete().in("id", ids).then(ok); });
    });
  }



  /* ---------- Importar o Excel (aba "Compras") ---------- */
  function viewImportar(body) {
    body.appendChild(h("div", { class: "panel" }, h("h2", { text: "Lançar uma nota" }), h("p", { class: "sub", text: "A leitura de notas (XML, PDF ou foto) é feita na Central Fiscal: você confere e clica em “Estou de acordo”, e a compra é lançada no Mercado." }), h("div", { class: "vfil" }, h("a", { class: "mkadd", href: "#fiscal", text: "Abrir a Central Fiscal" }))));
    var p = panel("Importar planilha", "Use o seu controle_mercado.xlsx. Só a aba “Compras” é lida; notas que já estão na conta são puladas, então pode importar de novo sem duplicar.");
    var lab = h("label", { class: "filebtn", for: "mk-file", text: "Escolher o arquivo .xlsx" });
    var inp = h("input", { type: "file", id: "mk-file", accept: ".xlsx,.xls", hidden: "" });
    var out = h("div", { class: "mkimp" });
    p.appendChild(h("div", { class: "vfil" }, lab, inp));
    p.appendChild(out);
    body.appendChild(p);
    inp.addEventListener("change", function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      out.innerHTML = ""; out.appendChild(h("p", { class: "sub", text: "Lendo " + f.name + "…" }));
      loadScript(XLSX_JS).then(function () { return f.arrayBuffer(); }).then(function (buf) {
        var wb = window.XLSX.read(buf, { type: "array", cellDates: true });
        var ws = wb.Sheets["Compras"] || wb.Sheets[wb.SheetNames[0]];
        var linhas = window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
        return planejar(linhas);
      }).then(function (plano) { mostrarPlano(out, plano); inp.value = ""; })
        .catch(function (e) { out.innerHTML = ""; out.appendChild(h("p", { class: "sub", text: "Não consegui ler a planilha: " + (e.message || e) })); inp.value = ""; });
    });
  }
  function isoData(v) {
    if (v instanceof Date) return v.getFullYear() + "-" + String(v.getMonth() + 1).padStart(2, "0") + "-" + String(v.getDate()).padStart(2, "0");
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v || "").trim());
    return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : null;
  }
  function num(v) { if (typeof v === "number") return v; var s = String(v || "").replace(/[R$\s]/g, ""); if (/,\d{1,3}$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); return parseFloat(s) || 0; }
  function descontoDe(obs) {
    var t = String(obs || ""), m = /\(R\$\s?([\d.,]+)\s*total\)/i.exec(t) || /Desconto de R\$\s?([\d.,]+)/i.exec(t);
    return m ? num(m[1]) : 0;
  }
  /* Lê as linhas, agrupa por nota e descobre o que ainda não existe na conta */
  function planejar(linhas) {
    var head = (linhas[0] || []).map(function (x) { return norm(x).trim(); });
    function col(re) { for (var i = 0; i < head.length; i++) if (re.test(head[i])) return i; return -1; }
    var C = { data: col(/^data$/), merc: col(/^mercado/), nf: col(/nota/), cat: col(/^categoria/), item: col(/^item|descri/), qtd: col(/^quantidade|^qtd/), un: col(/^unidade|^unid/), vu: col(/unit/), vt: col(/total/), pag: col(/pagamento/), obs: col(/observ|^obs/) };
    if (C.data < 0 || C.merc < 0 || C.item < 0 || C.vt < 0) throw new Error("não achei as colunas Data, Mercado, Item e Valor Total");
    var itens = [];
    linhas.slice(1).forEach(function (r) {
      var d = isoData(r[C.data]); if (!d || !r[C.item]) return;
      var u = String(r[C.un] || "un").toLowerCase().trim(); if (u !== "kg" && u !== "l") u = "un";
      itens.push({ data: d, mercado: String(r[C.merc]).trim(), nf: r[C.nf] != null ? String(r[C.nf]).trim() : null, categoria: catOf(String(r[C.cat] || "Outros").trim()),
        item: String(r[C.item]).trim(), qtd: num(r[C.qtd]) || 1, un: u, vu: num(r[C.vu]), vt: num(r[C.vt]), pag: r[C.pag] ? String(r[C.pag]).trim() : null, obs: r[C.obs] ? String(r[C.obs]).trim() : null });
    });
    var notas = Object.values(groupBy(itens, function (x) { return x.data + "|" + x.mercado + "|" + (x.nf || ""); }));
    return Promise.all([sb.from("mercados").select("id,nome"), sb.from("notas").select("id,mercado_id,numero,data")]).then(function (r) {
      if (r[0].error) throw new Error(r[0].error.message); if (r[1].error) throw new Error(r[1].error.message);
      var mercs = {}; r[0].data.forEach(function (m) { mercs[m.nome] = m.id; });
      var existe = {}; r[1].data.forEach(function (n) { existe[n.mercado_id + "|" + (n.numero || "") + "|" + n.data] = 1; });
      var novas = notas.filter(function (l) { var id = mercs[l[0].mercado]; return !id || !existe[id + "|" + (l[0].nf || "") + "|" + l[0].data]; });
      return { itens: itens, notas: notas, novas: novas, mercs: mercs };
    });
  }
  function mostrarPlano(out, plano) {
    out.innerHTML = "";
    var nItens = sum(plano.novas, function (l) { return l.length; }), total = sum(plano.novas, function (l) { return sum(l, function (x) { return x.vt; }); });
    out.appendChild(h("p", null, h("b", { text: plano.notas.length + " notas " }), "na planilha (" + plano.itens.length + " itens). ",
      plano.novas.length ? h("b", { text: plano.novas.length + " novas" }) : "Nenhuma nova", plano.novas.length ? " para importar: " + nItens + " itens, " + money(total) + "." : ": tudo já está na sua conta."));
    if (!plano.novas.length) return;
    var b = h("button", { type: "button", text: "Importar " + plano.novas.length + " notas" });
    var st2 = h("p", { class: "sub", role: "status" });
    b.onclick = function () {
      b.disabled = true; st2.textContent = "Importando…";
      importar(plano, function (t) { st2.textContent = t; }).then(function (n) {
        st2.textContent = "Pronto: " + n + " notas importadas."; return loadRows(true);
      }).then(function () { setTimeout(function () { location.hash = "#mercado/painel"; }, 900); })
        .catch(function (e) { b.disabled = false; st2.textContent = "Parou com erro: " + (e.message || e) + ". O que já entrou fica salvo; pode tentar de novo que ele pula o que já existe."; });
    };
    out.appendChild(b); out.appendChild(st2);
  }
  function chunks(a, n) { var o = []; for (var i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; }
  function ok(r) { if (r.error) throw new Error(r.error.message); return r.data; }
  function importar(plano, status) {
    var novasMercs = Object.keys(groupBy(plano.novas.map(function (l) { return l[0]; }), function (x) { return x.mercado; })).filter(function (m) { return !plano.mercs[m]; });
    var p = Promise.resolve();
    if (novasMercs.length) p = p.then(function () {
      status("Cadastrando mercados…");
      return sb.from("mercados").insert(novasMercs.map(function (m) { var c = /\(([^)]+)\)\s*$/.exec(m); return { nome: m, cidade: c ? c[1] : null }; })).select("id,nome").then(ok)
        .then(function (d) { d.forEach(function (m) { plano.mercs[m.nome] = m.id; }); });
    });
    var prods = {};
    p = p.then(function () { return sb.from("produtos").select("id,nome").then(ok); }).then(function (d) {
      d.forEach(function (x) { prods[x.nome] = x.id; });
      var faltam = {}; plano.novas.forEach(function (l) { l.forEach(function (x) { if (!prods[x.item] && !faltam[x.item]) faltam[x.item] = { nome: x.item, categoria: x.categoria, unidade: x.un }; }); });
      var lista = Object.values(faltam);
      status("Cadastrando " + lista.length + " produtos…");
      return chunks(lista, 400).reduce(function (q, c) { return q.then(function () { return sb.from("produtos").insert(c).select("id,nome").then(ok).then(function (d2) { d2.forEach(function (x) { prods[x.nome] = x.id; }); }); }); }, Promise.resolve());
    });
    var feitas = 0;
    plano.novas.forEach(function (l) {
      p = p.then(function () {
        var f = l[0];
        status("Importando nota " + (feitas + 1) + " de " + plano.novas.length + "…");
        return sb.from("notas").insert({ mercado_id: plano.mercs[f.mercado], data: f.data, numero: f.nf, forma_pagamento: f.pag, total: Math.round(sum(l, function (x) { return x.vt; }) * 100) / 100, fonte: "excel" }).select("id").single().then(ok)
          .then(function (n) {
            return sb.from("itens").insert(l.map(function (x) { return { nota_id: n.id, produto_id: prods[x.item] || null, descricao: x.item, categoria: x.categoria, quantidade: x.qtd, unidade: x.un, valor_unitario: x.vu, valor_total: x.vt, desconto: descontoDe(x.obs), observacao: x.obs }; })).then(ok);
          }).then(function () { feitas++; });
      });
    });
    return p.then(function () { return feitas; });
  }

  /* ---------- Integridade (auditoria de 20/12/2026; migration 103; docs/central-compras.md, "Integridade") ----------
     Lê todo o histórico (só leitura), classifica no núcleo (NUCLEO.cintAuditar) e mostra o que conferir. Nada é apagado nem juntado sozinho:
     o dono ou a casa escolhe qual compra fica; a outra é ARQUIVADA pelo banco com cópia completa (compras_revisoes) e pode voltar em "Desfazer". */
  var INT = { rev: null, conf: null, msg: "" };
  function intData(d) { return d ? dataBR(String(d).slice(0, 10)) : "sem data"; }
  function intLer(t, cols, ord) {
    var out = [];
    function pag(de) { return Promise.resolve(sb.from(t).select(cols).order(ord || "id", { ascending: true }).range(de, de + 999)).then(function (r) {
      if (r.error) throw new Error(r.error.message); out = out.concat(r.data || []); return (r.data || []).length === 1000 ? pag(de + 1000) : out; }); }
    return pag(0);
  }
  function intDados() {
    var opc = function (p) { return p.then(null, function () { return null; }); };
    return Promise.all([intLer("notas", "id,data,numero,total,fonte,created_at,mercado_id,mercados(nome)"), intLer("itens", "id,nota_id,descricao,quantidade,valor_total,desconto"),
      opc(intLer("notas_fiscais", "id,numero,serie,modelo,chave,emitente_nome,emitente_cnpj,data_emissao,valor_total,valor_a_pagar,criado_em")), opc(intLer("notas_fiscais_entradas", "id,nota_id,estado,mercado_nota_id")),
      opc(intLer("notas_fiscais_docs", "id,nota_id,nome,tamanho")), opc(intLer("compras_online", "id,chave_nfe")), opc(intLer("compras_revisoes", "id,par,tipo,decisao,repetida_id,mantida_id,motivo,copia,decidido_em", "decidido_em"))])
      .then(function (r) {
        INT.rev = r[6];
        return { compras: r[0].map(function (n) { return { id: n.id, data: n.data, numero: n.numero, total: n.total, fonte: n.fonte, created_at: n.created_at, mercado_id: n.mercado_id, mercado: n.mercados && n.mercados.nome || "" }; }),
          itens: r[1], fiscais: r[2] || [], entradas: r[3] || [], docs: r[4] || [], online: r[5] || [], revisoes: r[6] || [], parcial: r.slice(2).some(function (x) { return x === null; }) };
      });
  }
  function intRpc(nome, args) { return Promise.resolve(sb.rpc(nome, args)).then(function (r) { if (r.error) throw new Error(r.error.message); return r.data; }); }
  function intDepois(body, msg) { INT.msg = msg; INT.conf = null; return loadRows(true).then(function () { cuMemo = null; drawApp("integridade"); }, function () { drawApp("integridade"); }); }
  function intFalhou(el, e) { var t = String(e && e.message || e || ""); el.textContent = /mfa|aal/i.test(t) ? "Confirme o código do app de segurança e tente de novo." : /compras_revisoes|function .* does not exist|schema cache/i.test(t) ? "A revisão ainda não está disponível no banco (migration 103)." : "Não consegui concluir: " + t.replace(/^[a-z_]+: /, "") + ". Nada foi alterado."; }
  function intCompra(c, outra, a, body, st0) {
    var linha = h("div", { class: "mk-int-compra" },
      h("div", { class: "mk-int-dados" }, h("b", { class: "rac-t-cartao", text: c.estabelecimento + " · " + money(c.total) }),
        h("span", { class: "rac-t-sec", text: intData(c.data) + (c.numero ? " · nota " + c.numero : " · sem número") + " · " + c.itens + (c.itens === 1 ? " item" : " itens") }),
        h("span", { class: "rac-t-legenda", text: "Registrada em " + (c.registrada ? intData(c.registrada) + " às " + c.registrada.slice(11, 16) : "—") + (c.fonte ? " · " + c.fonte : "") })));
    if (a.nivel !== "semelhante" || st0.abrir) {
      var conf = INT.conf === a.par + ":" + c.id, b = rkBtn(conf ? "perigo" : "sec", conf ? "Confirmar: manter esta e arquivar a de " + intData(outra.data) : "Manter esta");
      b.onclick = function () {
        if (!conf) { INT.conf = a.par + ":" + c.id; drawApp("integridade"); return; }
        b.disabled = true; b.setAttribute("aria-busy", "true"); b.textContent = "Arquivando…";
        intRpc("compras_repetida_arquivar", { p_repetida: outra.id, p_mantida: c.id, p_motivo: "Revisão de integridade: " + a.evidencias.join("; ") })
          .then(function () { return intDepois(body, "A compra de " + intData(outra.data) + " (" + money(outra.total) + ") foi arquivada e saiu dos totais. Dá para desfazer em “Decisões tomadas”."); },
            function (e) { b.disabled = false; b.removeAttribute("aria-busy"); b.textContent = "Manter esta"; intFalhou(st0.msg, e); });
      };
      linha.appendChild(b);
    }
    return linha;
  }
  function intAchado(a, body) {
    var tipo = { confirmada: "erro", provavel: "aviso", semelhante: "neutro", valores: "aviso", datas: "info", incompleta: "info" }[a.nivel], msg = h("p", { class: "rac-t-sec", role: "status" }), st0 = { msg: msg, abrir: false };
    var box = h("div", { class: "mk-int-achado" }, h("div", { class: "mk-int-cab" }, rkSelo(tipo, a.rotulo)), h("p", { class: "rac-t-texto", text: a.texto }));
    if (a.evidencias && a.evidencias.length) box.appendChild(h("ul", { class: "mk-int-ev" }, a.evidencias.map(function (t) { return h("li", { class: "rac-t-sec", text: t }); })));
    if (a.tipo === "compra_repetida") {
      box.appendChild(intCompra(a.compras[0], a.compras[1], a, body, st0)); box.appendChild(intCompra(a.compras[1], a.compras[0], a, body, st0));
      var leg = rkBtn("ter", a.nivel === "semelhante" ? "São compras diferentes (tirar da lista)" : "Não é repetida");
      leg.onclick = function () { leg.disabled = true; intRpc("compras_repetida_legitima", { p_a: a.compras[0].id, p_b: a.compras[1].id }).then(function () { return intDepois(body, "Marcadas como compras diferentes: o par saiu da lista."); }, function (e) { leg.disabled = false; intFalhou(msg, e); }); };
      box.appendChild(h("div", { class: "mk-int-acoes" }, leg));
    } else if (a.tipo === "nf_repetida") {
      a.fiscais.forEach(function (f) { box.appendChild(h("div", { class: "mk-int-compra" }, h("div", { class: "mk-int-dados" }, h("b", { class: "rac-t-cartao", text: (f.emitente || "Nota fiscal") + " · " + money(f.total) }),
        h("span", { class: "rac-t-sec", text: intData(f.data) + " · nota " + (f.numero || "—") + (f.no_mercado ? " · está no Mercado" : " · fora do Mercado") })))); });
      var acoes = h("div", { class: "mk-int-acoes" });
      if (a.pode_ligar) { var lg = rkBtn("sec", "Ligar à mesma compra"); lg.onclick = function () { lg.disabled = true; intRpc("compras_nf_repetida", { p_repetida: a.repetida, p_mantida: a.mantida }).then(function () { return intDepois(body, "A nota fiscal repetida agora aponta para a mesma compra; nada novo entrou nos totais."); }, function (e) { lg.disabled = false; intFalhou(msg, e); }); }; acoes.appendChild(lg); }
      var nl = rkBtn("ter", "Não é repetida"); nl.onclick = function () { nl.disabled = true; intRpc("compras_repetida_legitima", { p_a: a.fiscais[0].id, p_b: a.fiscais[1].id }).then(function () { return intDepois(body, "Marcadas como notas diferentes."); }, function (e) { nl.disabled = false; intFalhou(msg, e); }); };
      acoes.appendChild(nl); box.appendChild(acoes);
    } else if (a.compras) a.compras.forEach(function (c) { box.appendChild(h("div", { class: "mk-int-compra" }, h("div", { class: "mk-int-dados" }, h("b", { class: "rac-t-cartao", text: c.estabelecimento + " · " + money(c.total) }), h("span", { class: "rac-t-sec", text: intData(c.data) + (c.numero ? " · nota " + c.numero : "") })))); });
    else if (a.fiscais) a.fiscais.forEach(function (f) { box.appendChild(h("div", { class: "mk-int-compra" }, h("div", { class: "mk-int-dados" }, h("b", { class: "rac-t-cartao", text: (f.emitente || "Nota fiscal") + " · " + money(f.total) }), h("span", { class: "rac-t-sec", text: intData(f.data) + " · nota " + (f.numero || "—") })))); });
    box.appendChild(msg);
    return box;
  }
  function intDecisoes(body) {
    var l = (INT.rev || []).filter(function (r) { return r.decisao !== "desfeita"; });
    if (!l.length) return null;
    var lista = h("div", { class: "stack" });
    l.slice().reverse().forEach(function (r) {
      var n = r.copia && r.copia.nota, t = r.decisao === "arquivada" ? "Arquivada: compra de " + (n ? intData(n.data) + " · " + money(+n.total) : "—") : r.decisao === "ligada" ? "Nota fiscal repetida ligada à mesma compra" : "Marcadas como diferentes";
      var msg = h("span", { class: "rac-t-sec", role: "status" }), d = rkBtn("ter", "Desfazer");
      d.onclick = function () { d.disabled = true; intRpc("compras_revisao_desfazer", { p_id: r.id }).then(function () { return intDepois(body, r.decisao === "arquivada" ? "A compra voltou, com os mesmos itens, e conta de novo nos totais." : "Decisão desfeita: o caso voltou para a lista."); }, function (e) { d.disabled = false; intFalhou(msg, e); }); };
      lista.appendChild(h("div", { class: "mk-int-compra" }, h("div", { class: "mk-int-dados" }, h("b", { class: "rac-t-cartao", text: t }), h("span", { class: "rac-t-legenda", text: "Em " + intData(r.decidido_em) + (r.motivo ? " · " + r.motivo : "") }), msg), d));
    });
    return rkRecolher("Decisões tomadas", h("span", { class: "rac-t-sec", text: " (" + l.length + ")" }), lista);
  }
  function viewIntegridade(body) {
    if (typeof rkSecao !== "function") {   // o kit (Design System) carrega só quando esta tela abre
      body.appendChild(h("p", { class: "vfil", text: "Carregando…" }));
      if (typeof precisa === "function") precisa(["kit"]).then(function () { if (body.isConnected) drawApp("integridade"); }, function () { body.appendChild(h("p", { class: "vfil", text: "Não deu para abrir esta tela agora. Recarregue a página." })); });
      return;
    }
    var sec = h("div", { class: "stack" });
    body.appendChild(rkSecao("Integridade", "Compras repetidas e inconsistências", sec));
    if (INT.msg) { sec.appendChild(rkEstado("ok", INT.msg)); INT.msg = ""; }
    var esp = sec.appendChild(rkEstado("carregando", "Conferindo todo o histórico…"));
    intDados().then(function (d) {
      var A = NU().cintAuditar(d), K = A.contagem; esp.remove();
      sec.appendChild(h("div", { class: "mk-int-kpis" },
        rkKpi({ rotulo: "Compras analisadas", valor: A.analisados.compras, apoio: A.analisados.itens + " itens · " + A.analisados.fiscais + " notas fiscais" }),
        rkKpi({ rotulo: "A conferir", valor: A.a_conferir, alerta: A.a_conferir > 0, apoio: A.a_conferir ? "duplicidade confirmada ou provável" : "nenhuma duplicidade" }),
        rkKpi({ rotulo: "Contado duas vezes", valor: money(A.valor_em_duplicidade), alerta: A.valor_em_duplicidade > 0, apoio: "sai dos totais ao arquivar" })));
      if (d.parcial) sec.appendChild(rkAlerta("aviso", "Conferência parcial", "Parte das notas fiscais não carregou agora; as compras do Mercado foram conferidas."));
      if (!A.achados.length) sec.appendChild(rkEstado("ok", "Nada a conferir: nenhuma compra repetida e nenhum valor ou data inconsistente em " + A.analisados.compras + " compras."));
      NU().CINT_NIVEIS.forEach(function (nv) {
        var l = A.achados.filter(function (a) { return a.nivel === nv; }); if (!l.length) return;
        var corpo = h("div", { class: "stack" }); l.forEach(function (a) { corpo.appendChild(intAchado(a, body)); });
        sec.appendChild(nv === "semelhante" || nv === "datas" || nv === "incompleta" ? rkRecolher(NU().CINT_ROTULO[nv], h("span", { class: "rac-t-sec", text: " (" + l.length + ")" }), corpo) : rkCard(NU().CINT_ROTULO[nv] + " (" + l.length + ")", corpo));
      });
      var dc = intDecisoes(body); if (dc) sec.appendChild(dc);
      sec.appendChild(h("p", { class: "rac-t-legenda", text: "Repetida é a mesma nota contada duas vezes (mesmo número e valor no mesmo lugar, ou a mesma foto). Mesmo lugar, data e valor sozinhos não bastam: aparecem como “parecidas”. Arquivar guarda a cópia completa; nada é apagado de vez." }));
    }, function (e) { esp.remove(); sec.appendChild(rkEstado("erro", "Não consegui ler as compras agora (" + (e && e.message || e) + "). Nada foi alterado.", (function () { var b = rkBtn("sec", "Tentar de novo"); b.onclick = function () { drawApp("integridade"); }; return b; })())); });
  }
  /* Resumo: aviso discreto quando há a mesma nota contada duas vezes (mesmo estabelecimento, número e valor) nas compras já carregadas */
  function resAvisoRepetidas(body) {
    var R = NU().cintRepetidas(centralDados().compras, INT.rev || []); if (!R.n) return;
    var lugar = body.appendChild(h("div"));
    function pronto() { if (typeof rkAlerta !== "function" || !lugar.parentNode) return; lugar.appendChild(rkAlerta("aviso", R.n === 1 ? "Uma compra parece repetida" : R.n + " compras parecem repetidas", "A mesma nota aparece duas vezes e soma " + money(R.valor) + " a mais nos totais.", rkLink("sec", "Conferir", "#mercado/integridade"))); }
    if (typeof rkAlerta === "function") pronto(); else if (typeof precisa === "function") precisa(["kit"]).then(pronto, function () {});   // o kit (Design System) carrega sob demanda, sem mudar a rota
  }
  /* ---------- Central de Compras: visão unificada (docs/central-compras.md) ----------
     Junta as notas do Mercado (view compras) e os pedidos online (compras_online) SEM criar tabela nem regravar nada: as contas são as de NUCLEO.cu* (que usam
     a regra financeira de cada fonte). O canal de uma nota do Mercado informado pelo dono fica em PESSOAL["mercado-canais"] (tabela pessoal, sem migration). */
  var onl = null, ped = [], onlAviso = "", cuMemo = null;   /* ped = pedidos de delivery/restaurante (tabelas pedidos e pedido_itens), lidos junto com os pedidos online */
  var CU = { per: "", canal: "", estab: "", cat: "" };
  function recentral() { repinta(); }
  /* Áreas de consumo (docs/central-areas.md): dono e casa, com os mesmos poderes. A configuração mora em PESSOAL["mercado-areas"] (tabela pessoal, linha do dono; a Fernanda lê e grava a mesma, política da migration 064). */
  function ehProprietario() { return ehDono(); }   /* áreas e gestão: dono e casa, a mesma configuração (PESSOAL_CASA, migration 064) */
  var arMemo = { raw: undefined, cfg: null };
  function areaCfg() { var raw = (typeof PESSOAL !== "undefined" && PESSOAL && PESSOAL["mercado-areas"]) || null; if (!arMemo.cfg || arMemo.raw !== raw) arMemo = { raw: raw, cfg: NU().arConfig(raw) }; return arMemo.cfg; }
  function areaSalvar(cfg, aviso) {
    if (typeof pessoalGravar !== "function") { if (aviso) aviso.textContent = "Não consegui guardar agora."; return; }
    pessoalGravar("mercado-areas", NU().arRaw(cfg), function (erro) { if (erro && aviso) aviso.textContent = erro; });
  }
  /* pedidos online, só leitura, com os campos que a regra financeira precisa; se falhar, a Central segue só com o Mercado e avisa */
  function lerOnline() {
    var out = [], cols = "id,loja,numero,data,vendedor,status,subtotal,desconto,frete,taxas,total_pago,categoria,numero_nf,emitente,fora_das_contas,canal,natureza,historico,origem,compras_online_itens(ordem,descricao,qtd,unitario,total,desconto,categoria,natureza,total_linha,situacao)";
    function page(from) {
      return sb.from("compras_online").select(cols).order("data", { ascending: true }).order("id", { ascending: true }).range(from, from + 199).then(function (r) {
        if (r.error) throw new Error(r.error.message);
        out = out.concat(r.data || []);
        return (r.data || []).length === 200 ? page(from + 200) : out;
      });
    }
    return page(0).then(function (d) { return d.map(function (x) { return NU().coDeBanco(x); }); }).then(function (d) {
      return lerPedidos().then(function (p) { d.pedidos = p; return d; }, function (e) { d.pedidos = []; d.pedidosErro = e && e.message || String(e); return d; });
    });
  }
  /* pedidos de delivery e restaurante (só leitura): entram na Central como compras da área Delivery (NUCLEO.cuDeDelivery) */
  function lerPedidos() {
    var out = [], cols = "id,data,hora,estabelecimento,plataforma,modo,numero,pagamento,subtotal,taxa_entrega,taxa_servico,gorjeta,desconto_loja,desconto_plataforma,total_pago,pedido_itens(ordem,descricao,qtd,unitario,total,desconto)";
    function num(v) { return v == null || v === "" ? null : +v; }
    function page(from) {
      return sb.from("pedidos").select(cols).order("data", { ascending: true }).order("id", { ascending: true }).range(from, from + 199).then(function (r) {
        if (r.error) throw new Error(r.error.message);
        out = out.concat(r.data || []);
        return (r.data || []).length === 200 ? page(from + 200) : out;
      });
    }
    return page(0).then(function (d) {
      return d.map(function (r) {
        var o = {}; Object.keys(r).forEach(function (k) { o[k] = r[k]; });
        ["subtotal", "taxa_entrega", "taxa_servico", "gorjeta", "desconto_loja", "desconto_plataforma", "total_pago"].forEach(function (k) { o[k] = num(r[k]); });
        o.itens = (r.pedido_itens || []).slice().sort(function (a, b) { return a.ordem - b.ordem; }).map(function (i) { return { descricao: i.descricao, qtd: num(i.qtd), unitario: num(i.unitario), total: num(i.total), desconto: num(i.desconto) || 0 }; });
        delete o.pedido_itens; return o;
      });
    });
  }
  function assOnlineDe(d) { return JSON.stringify([d, d && d.pedidos || null]); }
  function usarOnline(d) { onl = d; ped = d && d.pedidos || []; onlAviso = d && d.pedidosErro ? "Os pedidos de delivery não carregaram agora (" + d.pedidosErro + "). Os números abaixo não os incluem." : ""; cuMemo = null; lidoEm.online = Date.now(); lidoEm.assOnline = assOnlineDe(d); }
  function loadOnline(force) {
    if (onl && !force) return Promise.resolve(onl);
    return lerOnline().then(function (d) { usarOnline(d); return onl; },
      function (e) { onl = []; onlAviso = "As compras online não carregaram agora (" + (e && e.message || e) + "). Os números abaixo são só do Mercado."; cuMemo = null; lidoEm.online = Date.now(); lidoEm.assOnline = ""; return onl; });
  }
  /* ---------- dados sempre frescos, sem esperar recarregar o site ----------
     1) A tela abre na hora com o que está na memória; se a leitura passou do prazo (pedidos online: 15 s; notas: 60 s), as fontes são lidas de novo em segundo plano
        e a tela só é redesenhada se algo mudou (mesma rolagem, mesmos filtros). Só nas telas de consulta: nunca em Adicionar nota, Notas ou Produtos (onde se edita).
     2) O botão ↻ do topo lê as duas fontes de novo na hora ("busca antes, troca depois": se uma leitura falhar, nada muda).
     3) Compras online avisa depois de gravar (esquecerOnline) e o Mercado relê as notas depois de salvar (loadRows(true)). */
  var RELER_MS = { notas: 60000, online: 15000 }, VISTAS_CONSULTA = { area: 1, central: 1, categoria: 1, produto: 1, estabelecimento: 1, painel: 1, precos: 1, consumo: 1, comparar: 1 }, VISTAS_UNIFICADAS = { area: 1, painel: 1, categorias: 1, central: 1, categoria: 1, produto: 1, estabelecimento: 1 };
  var relendo = null, atuLigado = false;
  function reler(sub, arg, agora) {
    var v = sub || "central";
    if (relendo || !rows || !VISTAS_CONSULTA[v]) return relendo;
    agora = agora || Date.now();
    var qN = agora - lidoEm.notas > RELER_MS.notas, qO = VISTAS_UNIFICADAS[v] && onl !== null && agora - lidoEm.online > RELER_MS.online;
    if (!qN && !qO) return null;
    var hash = location.hash, falhou = function () { return null; };
    relendo = Promise.all([qN ? lerLinhas().then(null, falhou) : null, qO ? lerOnline().then(null, falhou) : null]).then(function (r) {
      relendo = null;
      if (location.hash !== hash) return false;   /* a pessoa já foi para outra tela: a próxima abertura lê de novo */
      var mudou = false;
      if (r[0]) { var an = assinaturaNotas(r[0]); if (an !== lidoEm.assNotas) { mudou = true; usarLinhas(r[0]); } else lidoEm.notas = Date.now(); }
      if (r[1]) { var ao = assOnlineDe(r[1]); if (ao !== lidoEm.assOnline) { mudou = true; usarOnline(r[1]); } else lidoEm.online = Date.now(); }
      if (mudou) drawApp(sub, arg);
      return mudou;
    });
    return relendo;
  }
  /* liga o botão ↻ ao Mercado (as funções do botão ficam em js/app.js, que carrega depois deste arquivo) */
  function ligarAtualizar() {
    if (atuLigado || typeof atuModulo !== "function" || typeof atuLer !== "function") return; atuLigado = true;
    atuModulo("mercado", {
      buscar: function () { return Promise.all([atuLer(lerLinhas), atuLer(lerOnline)]).then(function (r) { return { notas: r[0], online: r[1] }; }); },
      antes: function () { var o = {}; if (rows) o.notas = { ok: true }; if (onl !== null) o.online = { ok: !onlAviso }; return o; },
      trocar: function (n) { usarLinhas(n.notas.v); usarOnline(n.online.v); },
      ocupado: function () { return /^#mercado\/importar/.test(location.hash) ? "a tela Adicionar nota (salve a nota ou saia dela antes de atualizar)" : ""; } });
  }
  var canCache = { raw: undefined, mapa: {}, ok: false };
  function canaisLer() { var raw = (typeof PESSOAL !== "undefined" && PESSOAL && PESSOAL["mercado-canais"]) || null; if (!canCache.ok || canCache.raw !== raw) canCache = { raw: raw, mapa: NU().cuCanaisValidos(raw), ok: true }; return canCache.mapa; }
  /* nome do estabelecimento para exibir no Painel do Mercado e em Notas: a plataforma quando o dono marcou a compra como online; o emissor da nota continua em x.mercado */
  function estabDe(x) { if (x.fonte) return x.estabelecimento; var c = canaisLer()[x.nota]; return c && c.canal === "online" && c.plataforma ? c.plataforma : x.mercado; }
  function emissorTxt(x) { if (x.fonte) return x.emissor && semCidade(x.emissor) !== semCidade(x.estabelecimento) ? " · emissor: " + semCidade(x.emissor) : ""; return estabDe(x) !== x.mercado ? " · emissor: " + semCidade(x.mercado) : ""; }
  /* junções de produto (pedido online × nota) decididas pelo dono: PESSOAL["mercado-equivalencias"] (a casa não tem PESSOAL: vê os nomes como estão nos pedidos) */
  function equivLer() { return NU().cmEquivalencias(typeof PESSOAL !== "undefined" && PESSOAL ? PESSOAL["mercado-equivalencias"] : null); }
  /* categoria escolhida para produtos de pedido online (mesma chave PESSOAL, campo "categorias"; sem migration) */
  function equivCatLer() { return NU().cmCategoriasOn(typeof PESSOAL !== "undefined" && PESSOAL ? PESSOAL["mercado-equivalencias"] : null); }
  function centralDados() {
    var canais = canaisLer(), eq = equivLer(), ec = equivCatLer(), k = JSON.stringify(canais) + "|" + JSON.stringify(eq) + "|" + JSON.stringify(ec);
    if (cuMemo && cuMemo.rows === rows && cuMemo.onl === onl && cuMemo.ped === ped && cuMemo.k === k) return cuMemo.d;
    var N = NU(), on = N.cuDeOnline(onl || []), dl = N.cuDeDelivery(ped), fora = {};
    [on.fora, dl.fora].forEach(function (f) { Object.keys(f || {}).forEach(function (c) { var x = fora[c] || (fora[c] = { n: 0, valor: 0 }); x.n += f[c].n; x.valor = Math.round((x.valor + f[c].valor) * 100) / 100; }); });
    var d = N.cuUnificar(N.cuDeNotas(rows || [], canais), { compras: on.compras.concat(dl.compras), fora: fora });
    if (Object.keys(eq).length || Object.keys(ec).length) d = Object.assign({}, d, { compras: N.cmAplicarEquivalencias(d.compras, eq, ec) });
    cuMemo = { rows: rows, onl: onl, ped: ped, k: k, d: d }; return d;
  }
  function canalTxt(c) { return c.canal === "online" ? "Online" + (c.plataforma && c.plataforma !== c.estabelecimento ? " · " + c.plataforma : "") : "Presencial"; }
  function canalNota(chave, depois) {
    /* dono e casa gravam (chave "mercado-canais" compartilhada pela 057) */
    var D = centralDados(), c = D.compras.filter(function (x) { return x.id === "nota:" + chave; })[0];
    var caixa = h("div", { class: "cucanal" });
    if (!c) return caixa;
    var txt = h("span", { class: "sub", text: "Canal de compra: " + (c.canal_informado ? canalTxt(c) : "Presencial (padrão, não informado)") + ". Emissor da nota: " + c.emissor + "." });
    caixa.appendChild(txt);
    if (!ehDono()) return caixa;
    var alt = h("button", { type: "button", class: "ghostbtn", text: "Alterar canal" }), form = h("div", { class: "mkclasse", hidden: "" });
    var selC = h("select", { "aria-label": "Canal de compra" }, h("option", { value: "presencial", text: "Presencial" }), h("option", { value: "online", text: "Online (internet)" }));
    var dl = h("datalist", { id: "cu-plat" }); NU().CU_PLATAFORMAS.forEach(function (p) { dl.appendChild(h("option", { value: p })); });
    var plat = h("input", { type: "text", list: "cu-plat", maxlength: "40", placeholder: "Plataforma (ex.: Mercado Livre)", "aria-label": "Plataforma da compra online" });
    var aviso = h("p", { class: "sub", role: "status" }), salvar = h("button", { type: "button", text: "Salvar canal" }), cancelar = h("button", { type: "button", class: "ghostbtn", text: "Cancelar" });
    selC.value = c.canal; plat.value = c.plataforma || "";
    function ajustar() { plat.hidden = selC.value !== "online"; }
    selC.onchange = ajustar; ajustar();
    alt.onclick = function () { form.hidden = !form.hidden; };
    cancelar.onclick = function () { form.hidden = true; };
    salvar.onclick = function () {
      var r = NU().cuCanalDefinir(canaisLer(), chave, selC.value, plat.value);
      if (!r.ok) { aviso.textContent = r.erro; return; }
      if (typeof pessoalGravar !== "function") { aviso.textContent = "Não consegui guardar agora."; return; }
      pessoalGravar("mercado-canais", { v: 1, notas: r.mapa }, function (erro) { if (erro) aviso.textContent = erro; });
      cuMemo = null; depois();
    };
    form.appendChild(h("p", { class: "sub", text: "Só o canal e a plataforma da compra. O estabelecimento da nota fiscal (emissor), os itens, os valores e a categoria não mudam." }));
    form.appendChild(selC); form.appendChild(plat); form.appendChild(dl); form.appendChild(h("div", { class: "vfil" }, salvar, cancelar)); form.appendChild(aviso);
    caixa.appendChild(h("div", { class: "vfil" }, alt)); caixa.appendChild(form);
    return caixa;
  }
  /* uma barra por estabelecimento/categoria: valor e rótulo fixos, clicável, com a dica padrão (racDica) */
  function cuBarras(list, total, tipo, ativo, aoClicar) {
    var max = Math.max.apply(null, list.map(function (x) { return x.total; }).concat([1]));
    return h("div", { class: "hbars" }, list.map(function (x) {
      var on = ativo === x.nome;
      var b = h("button", { type: "button", class: "hb" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", title: x.nome + ": " + money(x.total) + " (" + PCT.format(x.total / (total || 1)) + ")" },
        h("span", { class: "hbl" }, x.nome, h("small", { text: x.sub })),
        h("span", { class: "hbt" }, h("span", { class: "hbf", style: "width:" + (x.total / max * 100).toFixed(1) + "%" })),
        h("span", { class: "hbv" }, money(x.total), h("small", { text: " " + PCT.format(x.total / (total || 1)) })));
      b.onclick = function () { aoClicar(on ? null : x.nome); };
      if (window.racDica) window.racDica.ligar(b, function () { return [x.nome, money(x.total) + " · " + PCT.format(x.total / (total || 1)) + " do filtro · " + x.sub]; });
      return b;
    }));
  }
  /* ---------- Resumo e Categorias (07/12/2026, docs/central-compras.md "Resumo e destaques") ----------
     O Resumo responde de cara: quanto foi o mês (× o anterior até o mesmo dia), em que categorias e o que saiu do normal (NUCLEO.ccrDestaques, cada um leva à prova).
     Só leitura; as contas são do núcleo sobre as mesmas compras da Análise detalhada (notas + pedidos online, sem duplicar). */
  function resBase() {
    var N = NU(), D = centralDados(), cfg = areaCfg(), a = ehProprietario() ? st.areaR || "" : "";
    if (a && !cfg.ids[a]) a = st.areaR = "";
    var base = a ? N.arCompras(D.compras, a, cfg) : D.compras, meses = {};
    base.forEach(function (c) { if (c.mes) meses[c.mes] = 1; });
    var ms = Object.keys(meses).sort(), hj = hojeLocal().slice(0, 7);
    if (!st.resMes || ms.indexOf(st.resMes) < 0) st.resMes = ms.indexOf(hj) >= 0 ? hj : ms[ms.length - 1];
    return { N: N, base: base, linhas: N.cmLinhas(base), meses: ms, mes: st.resMes };
  }
  function resChips(redes) {
    if (!ehProprietario()) return null;
    var cfg = areaCfg(), R = NU().arResumo(centralDados().compras, cfg, {}), com = R.areas.filter(function (a) { return a.itens; });
    if (com.length < 2) return null;
    var seg = h("div", { class: "seg mkareasel", role: "group", "aria-label": "Área de consumo" });
    [{ id: "", nome: "Tudo" }].concat(com).forEach(function (a) { var b = h("button", { type: "button", "aria-pressed": String((st.areaR || "") === a.id), text: a.nome }); b.onclick = function () { st.areaR = a.id; redes(); }; seg.appendChild(b); });
    return seg;
  }
  function resMesNav(B, redes) {
    var i = B.meses.indexOf(B.mes), ant = h("button", { type: "button", class: "ghostbtn", "aria-label": "Mês anterior", text: "‹" }), prox = h("button", { type: "button", class: "ghostbtn", "aria-label": "Próximo mês", text: "›" });
    ant.disabled = i <= 0; prox.disabled = i >= B.meses.length - 1;
    ant.onclick = function () { st.resMes = B.meses[i - 1]; redes(); }; prox.onclick = function () { st.resMes = B.meses[i + 1]; redes(); };
    var t = mesNome(B.mes); return h("div", { class: "mk-mesnav" }, ant, h("b", { text: t.charAt(0).toUpperCase() + t.slice(1) }), prox);
  }
  /* uma linha por categoria: barra do mês e, mais clara, a do mês anterior (até o mesmo dia); toque abre a categoria naquele mês */
  function resCatBarras(lista, mes) {
    var max = Math.max.apply(null, lista.map(function (x) { return Math.max(x.atual, x.anterior); }).concat([1]));
    return h("div", { class: "hbars mk-catcmp" }, lista.map(function (x) {
      var b = h("button", { type: "button", class: "hb", title: x.categoria + ": " + money(x.atual) + " (antes " + money(x.anterior) + ")" },
        h("span", { class: "hbl" }, x.categoria, h("small", { text: "antes " + money(x.anterior) })),
        h("span", { class: "hbt" }, h("span", { class: "hbf", style: "width:" + (x.atual / max * 100).toFixed(1) + "%" }), h("span", { class: "hbf hbf-ant", style: "width:" + (x.anterior / max * 100).toFixed(1) + "%" })),
        h("span", { class: "hbv" }, money(x.atual), " ", varTag(x.pct)));
      b.onclick = function () { CU.per = mes; location.hash = linkCat(x.categoria); };
      if (window.racDica) window.racDica.ligar(b, function () { return [x.categoria, money(x.atual) + " agora · " + money(x.anterior) + " antes" + (x.pct != null ? " · " + (x.dif > 0 ? "+" : "") + PCT.format(x.pct) : "")]; });
      return b;
    }));
  }
  function resDestTexto(d, P) {
    var un = d.unidade ? cmUn(d.unidade) : "", tit, det, dm = function (iso) { return iso.slice(8, 10) + "/" + iso.slice(5, 7); };
    if (d.tipo === "categoria") { tit = d.categoria + " subiu " + PCT.format(d.pct); det = money(d.atual) + " contra " + money(d.anterior) + " no mesmo período de " + MESES[+P.mesAnterior.slice(5) - 1] + "." + (d.produtos.length ? " Puxado por " + d.produtos.join(" e ") + "." : ""); }
    else if (d.tipo === "acima_media") { tit = d.produto + ": pago " + PCT.format(d.pct) + " acima da sua média"; det = money(d.preco) + un + " em " + dm(d.data) + " (" + semCidade(d.estab) + "); média de " + money(d.media) + un + " nas " + d.n + " compras anteriores."; }
    else if (d.tipo === "mais_barato") { tit = d.produto + ": " + PCT.format(d.pct) + " mais barato em " + semCidade(d.outro.estab); det = money(d.outro.preco) + un + " lá em " + dm(d.outro.data) + " × " + money(d.preco) + un + " em " + semCidade(d.estab) + " em " + dm(d.data) + "."; }
    else { tit = "Pode estar acabando: " + d.produto; det = "Você compra a cada ~" + d.intervalo + " dias; a última compra foi há " + d.dias + " dias (" + dm(d.ultima) + ")."; }
    return [tit, det];
  }
  function resDestaque(d, mes, P) {
    var td = resDestTexto(d, P), a = h("a", { class: "mk-dest mk-dest-" + d.tipo, href: d.tipo === "categoria" ? linkCat(d.categoria) : linkProd(d.produto) }, h("b", { text: td[0] }), h("span", { class: "sub", text: td[1] }));
    if (d.tipo === "categoria") a.onclick = function () { CU.per = mes; };
    return a;
  }
  /* "Explicar o mês com IA" (opcional, a pedido, com confirmação): só os números já calculados vão (NUCLEO.ccrPacoteIA); a resposta fica só na tela, nada é gravado */
  function resIA(B, K, P, C, Ds, redes) {
    var chave = (st.areaR || "") + "|" + B.mes, S = st.resIA && st.resIA.chave === chave ? st.resIA : (st.resIA = { chave: chave }), caixa = h("div", { class: "panel mk-ia" });
    var mAnt = MESES[+P.mesAnterior.slice(5) - 1], fech = P.parcial ? NU().cuResumo(NU().cuFiltrar(B.base, NU().cuPeriodo(P.mesAnterior, hojeLocal()))).total : 0;
    var pac = NU().ccrPacoteIA({ mes: mesNome(B.mes), parcial: P.parcial, dia: P.dia, total: K.atual.total, compras: K.atual.compras, anterior: K.anterior.total, mesAnterior: mAnt, pct: K.pct, fechado: fech,
      categorias: C, destaques: Ds.slice(0, 6).map(function (d) { var t = resDestTexto(d, P); return t[0] + ". " + t[1]; }) });
    if (S.res) {
      caixa.appendChild(h("h2", { text: "✨ Leitura do mês pela IA" }));
      caixa.appendChild(h("p", { text: S.res.resumo }));
      if (S.res.pontos.length) caixa.appendChild(h("ul", { class: "mk-ia-pontos" }, S.res.pontos.map(function (x) { return h("li", { text: x.texto }); })));
      if (S.res.sugestao) caixa.appendChild(h("p", { class: "sub", text: "Sugestão: " + S.res.sugestao }));
      caixa.appendChild(h("p", { class: "sub", text: "Interpretação da IA sobre os números acima (não é fato novo e não altera nada). Custo estimado: " + (S.res.custo != null ? "US$ " + Number(S.res.custo).toFixed(4) : "veja Custos de IA") + "." }));
      return caixa;
    }
    if (S.estado === "carregando") { caixa.appendChild(h("p", { class: "sub", role: "status", text: "Pedindo a leitura do mês à IA…" })); return caixa; }
    if (S.estado) caixa.appendChild(h("p", { class: "sub", role: "status", text: S.estado }));
    if (!S.confirma) {
      var b = h("button", { type: "button", class: "ghostbtn", text: "✨ Explicar o mês com IA (opcional)" }); b.onclick = function () { S.confirma = true; S.estado = ""; redes(); };
      caixa.appendChild(h("div", { class: "vfil" }, b)); caixa.appendChild(h("p", { class: "sub", text: "Os números e destaques acima já funcionam sem IA." }));
      return caixa;
    }
    var sim = h("button", { type: "button", class: "ghostbtn pri", text: "Enviar " + pac.n + " números" }), nao = h("button", { type: "button", class: "ghostbtn", text: "Cancelar" });
    nao.onclick = function () { S.confirma = false; redes(); };
    sim.onclick = function () {
      S.estado = "carregando"; S.confirma = false; redes(); var ch;
      try { ch = Promise.resolve(racIA("compras", "compras.explicar", { texto: pac.texto, imagens: [] }, { data: hojeLocal() }, iaNovaChave())); }
      catch (e) { S.estado = "Falhou antes de enviar; nada saiu do navegador e nada foi cobrado."; redes(); return; }
      ch.then(function (x) {
        var r = x && x.resultado;
        if (x && x.ok && x.modo === "REAL" && r && !r._demo && r.resumo && Array.isArray(r.pontos)) { S.res = { resumo: r.resumo, pontos: r.pontos, sugestao: r.sugestao || "", custo: x.consumo && x.consumo.estimado_rac_usd }; S.estado = ""; }
        else S.estado = ((x && x.erro && x.erro.mensagem) || (x && x.mensagem) || "A IA não respondeu.") + " Os números continuam valendo; nada foi alterado.";
        redes();
      }, function (e) { S.estado = "Não consegui falar com a IA (" + String(e && e.message || e).slice(0, 100) + "). Se a chamada saiu, ela fica nos Custos de IA e não será repetida sozinha."; redes(); });
    };
    caixa.appendChild(h("p", { class: "sub", text: "Vai uma chamada paga e pequena (modelo econômico, dentro do limite mensal). Seguem só os totais, as categorias e os destaques deste mês. A resposta só aparece nesta tela." }));
    caixa.appendChild(h("div", { class: "vfil" }, sim, nao));
    return caixa;
  }
  /* abre a Análise detalhada (ou o painel da área escolhida) naquele mês, com a lista "Compras do mês" aberta: a origem do total */
  function resLinkMes() { var a = ehProprietario() ? st.areaR || "" : ""; return a ? "#mercado/area/" + a : "#mercado/central"; }
  function resAbrirMes(mes) {
    var a = ehProprietario() ? st.areaR || "" : "", alvo = resLinkMes();
    Object.assign(CU, { per: mes, canal: "", estab: "", cat: "" }); st.mes = mes; st.kpi = "mes"; st.kpiNota = null; st.pick = null; st.kpiRolar = true; PN.areaAnt = a;
    if (location.hash !== alvo) location.hash = alvo; else drawApp(a ? "area" : "central", a || undefined);
  }
  function viewResumo(body) {
    if (onl === null) { aguardarOnline(body, "resumo"); return; }
    var redes = function () { drawApp("resumo"); }, chips = resChips(redes), B = resBase(), N = B.N, hoje = hojeLocal();
    if (onlAviso) body.appendChild(h("div", { class: "panel" }, h("p", { class: "sub", role: "status", text: onlAviso })));
    if (chips) body.appendChild(chips);
    if (!B.meses.length) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty" }, "Ainda não há compras" + (st.areaR ? " nesta área" : "") + ". ", h("a", { class: "link", href: "#fiscal", text: "Adicione uma nota" })))); return; }
    var K = N.cuComparar(B.base, {}, B.mes, hoje), P = K.periodo, mAnt = MESES[+P.mesAnterior.slice(5) - 1];
    var cmp = K.anterior.total > 0 ? h("p", { class: "sub" }, varTag(K.pct), " " + (K.dif > 0 ? "+" : "") + money(K.dif) + " contra " + money(K.anterior.total) + (P.parcial ? " de 1 a " + P.diaAnterior + " de " + mAnt : " em " + mAnt)) : h("p", { class: "sub", text: "Sem compras em " + mAnt + " para comparar." });
    /* o quadro do total inteiro é um botão: abre as compras que formam o número (07/12/2026, pedido do dono) */
    var alvo = h("a", { class: "mk-res-alvo", href: resLinkMes(), "aria-label": "Ver as " + K.atual.compras + " compras de " + mesNome(B.mes) + " que somam " + money(K.atual.total) },
      h("span", { class: "kl", text: P.parcial ? "Gasto até hoje (dia " + P.dia + ")" : "Gasto no mês" }), h("b", { class: "mk-res-total", text: money(K.atual.total) }),
      h("p", { class: "sub", text: K.atual.compras + (K.atual.compras === 1 ? " compra · " : " compras · ") + K.atual.itens + (K.atual.itens === 1 ? " item" : " itens") + (K.atual.media != null ? " · média de " + money(K.atual.media) + " por compra" : "") }),
      h("span", { class: "mk-res-ver", text: "Ver as compras do mês ›" }));
    alvo.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); resAbrirMes(B.mes); };
    /* a comparação com o mês anterior também é um botão: abre as duas listas de compras lado a lado (mesmo período) */
    var cmpA = h("a", { class: "mk-res-cmp", href: "#mercado/comparames", "aria-label": "Comparar as compras de " + mesNome(B.mes) + " com as de " + mAnt + ", lado a lado" }, cmp, h("span", { class: "mk-res-ver", text: "Comparar lado a lado ›" }));
    var top = h("div", { class: "panel mk-res" }, resMesNav(B, redes), alvo, cmpA);
    if (P.parcial) { var fech = N.cuResumo(N.cuFiltrar(B.base, N.cuPeriodo(P.mesAnterior, hoje))).total;
      if (fech > 0) { var af = top.appendChild(h("a", { class: "mk-res-ant", href: resLinkMes(), text: mAnt.charAt(0).toUpperCase() + mAnt.slice(1) + " fechou em " + money(fech) + " ›" })); af.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); resAbrirMes(P.mesAnterior); }; } }
    body.appendChild(top);
    resAvisoRepetidas(body);
    /* o que saiu do normal: no máximo 3, o resto em "ver todos" */
    var Ds = N.ccrDestaques(B.linhas, B.mes, hoje), pd = panel("Destaques do mês", "Calculados sobre as suas compras. Toque para ver de onde vem cada número.");
    if (!Ds.length) pd.appendChild(h("p", { class: "empty", text: "Nada fora do normal em " + MESES[+B.mes.slice(5) - 1] + "." }));
    Ds.slice(0, st.resTodos ? Ds.length : 3).forEach(function (d) { pd.appendChild(resDestaque(d, B.mes, P)); });
    if (Ds.length > 3) { var vt = h("button", { type: "button", class: "ghostbtn", text: st.resTodos ? "Mostrar só os 3 principais" : "Ver todos os " + Ds.length + " destaques" }); vt.onclick = function () { st.resTodos = !st.resTodos; redes(); }; pd.appendChild(h("div", { class: "vfil" }, vt)); }
    body.appendChild(pd);
    var C = N.ccrCategorias(B.linhas, B.mes, hoje).lista;
    body.appendChild(resIA(B, K, P, C, Ds, redes));
    var pc = panel("Por categoria", P.parcial ? "Este mês × o mesmo período de " + mAnt + " (até o dia " + P.diaAnterior + "). Toque para ver os produtos." : "Este mês × " + mAnt + ". Toque para ver os produtos.");
    if (!C.length) pc.appendChild(h("p", { class: "empty", text: "Nenhum item no período." })); else pc.appendChild(resCatBarras(C.slice(0, 6), B.mes));
    if (C.length > 6) pc.appendChild(h("a", { class: "link", href: "#mercado/porcategoria", text: "Ver as " + C.length + " categorias ›" }));
    body.appendChild(pc);
    var E = K.atual.porEstab.slice(0, 5);
    if (E.length) { var pe = panel("Por mercado", "Onde foi o gasto do mês. Toque para ver as compras e os preços de cada lugar.");
      E.forEach(function (e) { var ae = pe.appendChild(h("a", { class: "mk-dest", href: linkEst(e.nome) }, h("b", { text: semCidade(e.nome) + " · " + money(e.total) }), h("span", { class: "sub", text: e.n + (e.n === 1 ? " compra" : " compras") + " · " + PCT.format(K.atual.total ? e.total / K.atual.total : 0) + " do mês" }))); ae.onclick = function () { CU.per = B.mes; }; });
      body.appendChild(pe); }
    body.appendChild(h("a", { class: "panel mk-dest", href: "#mercado/central" }, h("b", { text: "Análise detalhada ›" }), h("span", { class: "sub", text: "Gráficos do mês, canal, mês a mês, comparar períodos livres e a conferência dos totais." })));
    if (typeof PAPEL !== "undefined" && PAPEL === "casa" && typeof avisoSemanaCasa === "function") body.appendChild(avisoSemanaCasa());   /* o aviso de domingo da Fernanda (106) */
  }
  /* abre a compra de uma lista: nota do Mercado na tela Notas; pedido online ou delivery na Análise detalhada */
  function resAbrirCompra(c) { if (c.fonte === "nota") abrirNota(c.nota_abre || c.chave); else abrirCompraCentral(c.id, c.data); }
  /* este mês × o mesmo período do mês anterior, lado a lado (07/12/2026, pedido do dono): os totais são os do Resumo (NUCLEO.cuComparar) e cada linha abre a compra */
  function viewCompararMes(body) {
    if (onl === null) { aguardarOnline(body, "comparames"); return; }
    var redes = function () { drawApp("comparames"); }, chips = resChips(redes), B = resBase(), N = B.N, hoje = hojeLocal();
    if (chips) body.appendChild(chips);
    if (!B.meses.length) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Ainda não há compras para comparar." }))); return; }
    var K = N.cuComparar(B.base, {}, B.mes, hoje), P = K.periodo, mAnt = MESES[+P.mesAnterior.slice(5) - 1], mAtu = MESES[+B.mes.slice(5) - 1];
    var cap = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
    var rotA = P.parcial ? "1 a " + P.dia + " de " + mAtu : cap(mAtu) + " inteiro", rotB = P.parcial ? "1 a " + P.diaAnterior + " de " + mAnt : cap(mAnt) + " inteiro";
    var top = h("div", { class: "panel mk-res" }, resMesNav(B, redes),
      h("h2", { text: "Comparar com o mês anterior" }),
      h("p", { class: "sub", text: P.parcial ? "Mesmo período nos dois meses (até o dia " + P.dia + "), para a comparação ser justa." : "Os dois meses inteiros." }),
      h("p", { class: "mk-cmp2-dif" }, varTag(K.pct), " " + (K.dif > 0 ? "+" : "") + money(K.dif) + " (" + money(K.atual.total) + " × " + money(K.anterior.total) + ")"));
    body.appendChild(top);
    var lado = function (rot, R, per) {
      var lista = N.cuFiltrar(B.base, per).sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : (a.id < b.id ? 1 : -1); });
      var col = h("div", { class: "mk-cmp2-col" }, h("span", { class: "kl", text: rot }), h("b", { class: "mk-cmp2-tot", text: money(R.total) }),
        h("span", { class: "sub", text: R.compras + (R.compras === 1 ? " compra" : " compras") + (R.media != null ? " · média " + money(R.media) : "") }));
      if (!lista.length) col.appendChild(h("p", { class: "empty", text: "Nenhuma compra." }));
      lista.forEach(function (c) {
        var b = h("button", { type: "button", class: "mk-cmp2-lin", "aria-label": "Abrir a compra de " + dataBR(c.data) + " em " + semCidade(c.estabelecimento) + ", " + money(c.valor_f) },
          h("span", { class: "sub", text: dataBR(c.data).slice(0, 5) + (c.canal === "online" ? " · online" : "") }), h("b", { text: semCidade(c.estabelecimento) }), h("span", { class: "mk-cmp2-v", text: money(c.valor_f) }));
        b.onclick = function () { resAbrirCompra(c); };
        col.appendChild(b);
      });
      return col;
    };
    body.appendChild(h("div", { class: "panel mk-cmp2" }, lado(rotA, K.atual, P.atual), lado(rotB, K.anterior, P.anterior)));
    body.appendChild(h("p", { class: "sub", text: "Toque numa compra para ver os itens. Os totais são os mesmos do Resumo." }));
  }
  function viewPorCategoria(body) {
    if (onl === null) { aguardarOnline(body, "porcategoria"); return; }
    var redes = function () { drawApp("porcategoria"); }, chips = resChips(redes), B = resBase(), hoje = hojeLocal();
    if (chips) body.appendChild(chips);
    if (!B.meses.length) { body.appendChild(h("div", { class: "panel" }, h("p", { class: "empty", text: "Ainda não há compras." }))); return; }
    var R = B.N.ccrCategorias(B.linhas, B.mes, hoje), P = R.periodo, mAnt = MESES[+P.mesAnterior.slice(5) - 1], l = R.lista.slice();
    if (st.catOrd === "subiu") l.sort(function (a, b) { return b.dif - a.dif || b.atual - a.atual; });
    var seg = h("div", { class: "seg", role: "group", "aria-label": "Ordenar" });
    [["", "Maior gasto"], ["subiu", "Mais subiu"]].forEach(function (x) { var b = h("button", { type: "button", "aria-pressed": String((st.catOrd || "") === x[0]), text: x[1] }); b.onclick = function () { st.catOrd = x[0]; redes(); }; seg.appendChild(b); });
    var p = panel("Categorias", (P.parcial ? "Este mês × o mesmo período de " + mAnt + " (até o dia " + P.diaAnterior + ")." : "Este mês × " + mAnt + ".") + " Toque numa categoria para ver os produtos, os preços e os últimos 12 meses.");
    body.appendChild(h("div", { class: "panel mk-res" }, resMesNav(B, redes), seg));
    if (!l.length) p.appendChild(h("p", { class: "empty", text: "Nenhum item no período." })); else p.appendChild(resCatBarras(l, B.mes));
    p.appendChild(h("p", { class: "sub" }, "A categoria de cada produto muda na página dele (e vale para todo o histórico). ", ehProprietario() ? h("a", { class: "link", href: "#mercado/categorias", text: "Áreas de consumo ›" }) : null));
    body.appendChild(p);
  }
  /* Central = o motor único sem filtro de área (docs/central-areas.md, Lote A): mesmo painel do Mercado + "Por área" + conferência dos totais */
  function viewCentral(body) { PN.area = ""; PN.cab = true; PN.rota = "central"; PN.arg = ""; viewPainel(body); }
  /* blocos que só a Central tem: pedidos online com a mesma data e valor de uma nota (duplicidade possível) e o que não entra na soma (conferência dos totais) */
  function blocosCentral(body, f) {
    var N = NU(), D = centralDados(), R = N.cuResumo(N.cuFiltrar(pnDados().base, f));
    if (R.possiveisDuplicatas) body.appendChild(h("div", { class: "panel" }, h("p", { class: "sub", role: "status" }, "⚠ " + R.possiveisDuplicatas + (R.possiveisDuplicatas === 1 ? " pedido online tem" : " pedidos online têm") + " a mesma data e o mesmo valor de uma nota do Mercado. Os dois estão somados: se for a mesma compra, marque o pedido como “já contada em outro lugar” em ", h("a", { class: "link", href: "#compras", text: "Compras online" }), ".")));
    /* o que não entra na soma (transparência da conciliação) */
    var rot = { cancelada: "pedidos cancelados", fora_das_contas: "pedidos marcados como já contados em outro lugar", outro_modulo: "compras de supermercado ou combustível presenciais (ficam no Mercado e em Veículos)", pendente: "pedidos ainda pendentes (autorizados)", referencia_historica: "histórico físico da Amazon (só referência)", coberta_por_nota: "pedidos online já contados pela nota fiscal do Mercado (mesma compra)", sem_data: "sem data", sem_valor: "sem valor" };
    var fo = Object.keys(D.fora).filter(function (k) { return D.fora[k].n > 0; });
    var tot = h("details", { class: "mknota" }, h("summary", null, h("span", { class: "mkn" }, h("b", { text: "Conferência dos totais" }), h("span", { class: "sub", text: " · todo o histórico: " + money(D.totais.total) + " = Mercado " + money(D.totais.notas) + " + online " + money(D.totais.online) + (D.totais.delivery ? " + delivery " + money(D.totais.delivery) : "") })), h("span")));
    tot.appendChild(h("p", { class: "sub", text: "Cada fonte mantém o seu cálculo: o Mercado soma os itens das notas; o online usa o total pago do pedido (com desconto, frete e taxas). Nada é somado duas vezes." }));
    fo.forEach(function (k) { tot.appendChild(h("p", { class: "sub", text: "Fora da soma: " + D.fora[k].n + " " + (rot[k] || k) + " (" + money(D.fora[k].valor) + ")." })); });
    body.appendChild(tot);
  }
  /* Central: quanto cada área pesa no total. Σ áreas + não classificados + ajustes = total da Central (nada contado duas vezes) */
  function painelAreas(all, f) {
    var N = NU(), cfg = areaCfg(), R = N.arResumo(all, cfg, { de: f.de, ate: f.ate, canal: f.canal, estab: f.estab }), ids = {};
    var linhas = R.areas.filter(function (a) { return a.itens; }).map(function (a) { ids[a.nome] = a.id; return { nome: a.nome, total: a.total, sub: a.itens + (a.itens === 1 ? " item" : " itens") }; });
    if (R.semArea.itens) { ids["Não classificados"] = "nao-classificados"; linhas.push({ nome: "Não classificados", total: R.semArea.total, sub: R.semArea.itens + (R.semArea.itens === 1 ? " item" : " itens") }); }
    linhas.sort(function (a, b) { return b.total - a.total; });
    var p = panel("Por área de consumo", "A mesma compra pertence a uma só área, pela categoria do item. Toque numa área para abrir o painel dela.");
    if (!linhas.length) { p.appendChild(h("p", { class: "empty", text: "Nenhum item no período." })); return p; }
    p.appendChild(cuBarras(linhas, R.total, "area", null, function (v) { if (v) location.hash = "#mercado/area/" + ids[v]; }));
    if (R.ajustes) p.appendChild(h("p", { class: "sub", text: "Fora das áreas: " + sinalMoney(R.ajustes) + " de frete, taxas e descontos gerais dos pedidos (não são divididos entre as áreas)." }));
    p.appendChild(h("p", { class: "sub", text: "Total da Central no período: " + money(R.total) + " = áreas " + money(R.areas.reduce(function (s, a) { return s + a.total; }, 0)) + " + não classificados " + money(R.semArea.total) + (R.ajustes ? " + ajustes " + sinalMoney(R.ajustes) : "") + "." }));
    if (R.semArea.itens) p.appendChild(h("p", { class: "sub", role: "status" }, "⚠ " + R.semArea.categorias.length + (R.semArea.categorias.length === 1 ? " categoria sem área" : " categorias sem área") + " (" + R.semArea.categorias.slice(0, 4).map(function (c) { return c.categoria; }).join(", ") + (R.semArea.categorias.length > 4 ? "…" : "") + "). ", h("a", { class: "link", href: "#mercado/categorias", text: "Associar em Gestão de categorias ›" })));
    return p;
  }
  /* Gestão de categorias e áreas (só o dono). Grava só PESSOAL["mercado-areas"]: nota, pedido, item e valor nunca mudam. */
  function viewCategorias(body) {
    var N = NU(), cfg = areaCfg(), D = centralDados(), aviso = h("p", { class: "sub", role: "status" });
    function salvar(r) { if (!r.ok) { aviso.textContent = r.erro; return; } areaSalvar(r.cfg, aviso); drawApp("categorias"); }
    var lista = N.arCategorias(cfg, D.compras), sem = lista.filter(function (x) { return x.semArea && x.itens; });
    var topo = panel("Gestão de categorias", "Cada categoria pertence a uma área de consumo; cada área tem o seu painel e a Central soma todas. Mudar a área só muda em qual painel os itens aparecem: notas, pedidos, itens e valores não são alterados.");
    topo.appendChild(h("p", { class: "sub", text: "Categorias: " + lista.length + " · áreas: " + cfg.areas.length + " · categorias sem área (com itens): " + sem.length }));
    if (sem.length) topo.appendChild(h("p", { class: "sub", role: "status", text: "⚠ Sem área: " + sem.map(function (x) { return x.categoria + " (" + money(x.total) + ")"; }).join(", ") + ". Esses itens estão preservados e já somam na Central como “não classificados”; escolha a área de cada uma abaixo." }));
    topo.appendChild(aviso); body.appendChild(topo);
    var pl = panel("Categorias e áreas", "Escolha a área de cada categoria. As sem área vêm primeiro.");
    lista.forEach(function (x) {
      var sel = h("select", { "aria-label": "Área de " + x.categoria, class: "cusel" }, h("option", { value: "", text: "Sem área (não classificada)" }), cfg.areas.map(function (a) { return h("option", { value: a.id, text: a.nome }); }));
      sel.value = x.area; sel.onchange = function () { salvar(N.arAssociar(cfg, x.categoria, sel.value)); };
      var linha = h("div", { class: "mk-catrow" + (x.semArea ? " sem" : "") },
        h("div", { class: "mk-catnome" }, h("b", { text: x.categoria }), x.semArea ? h("span", { class: "cubadge on", text: "Sem área" }) : null, x.personalizada ? h("span", { class: "cubadge pr", text: "Sua categoria" }) : null,
          h("span", { class: "sub", text: (x.itens ? x.itens + (x.itens === 1 ? " item" : " itens") + " · " + money(x.total) : "nenhum item ainda") })),
        sel, h("span", { class: "sub", text: x.explicacao }));
      if (x.personalizada) { var rm = h("button", { type: "button", class: "ghostbtn", text: "Remover da lista" }); rm.onclick = function () { salvar(N.arCategoriaRemover(cfg, x.categoria)); }; linha.appendChild(rm); }
      pl.appendChild(linha);
    });
    body.appendChild(pl);
    var pc = panel("Nova categoria", "Para um tipo de compra que as categorias acima não cobrem. Os itens que já usam esse nome passam a somar na área escolhida.");
    var ic = h("input", { type: "text", maxlength: "40", placeholder: "Nome da categoria", "aria-label": "Nome da nova categoria" }), sc = h("select", { "aria-label": "Área da nova categoria", class: "cusel" }, h("option", { value: "", text: "Sem área (por enquanto)" }), cfg.areas.map(function (a) { return h("option", { value: a.id, text: a.nome }); }));
    var bc = h("button", { type: "button", class: "mkadd", text: "Criar categoria" }); bc.onclick = function () { salvar(N.arCategoriaCriar(cfg, ic.value, sc.value)); };
    pc.appendChild(h("div", { class: "mk-catform" }, ic, sc, bc)); body.appendChild(pc);
    var pa = panel("Áreas de consumo", "Cada área ganha o seu painel. Mercado, Automotivo, Farmácia e Bebê/Infantil já existem; crie outras quando precisar (sem mudar o código).");
    cfg.areas.forEach(function (a) {
      var n = lista.filter(function (x) { return x.area === a.id; }).length, linha = h("div", { class: "mk-catrow" }, h("div", { class: "mk-catnome" }, h("b", { text: a.nome }), a.propria ? h("span", { class: "cubadge pr", text: "Sua área" }) : null, h("span", { class: "sub", text: n + (n === 1 ? " categoria" : " categorias") })), h("a", { class: "link", href: "#mercado/area/" + a.id, text: "Abrir o painel ›" }));
      if (a.propria) { var rm = h("button", { type: "button", class: "ghostbtn", text: "Remover a área" }); rm.onclick = function () { salvar(N.arAreaRemover(cfg, a.id)); }; linha.appendChild(rm); }
      pa.appendChild(linha);
    });
    var ia = h("input", { type: "text", maxlength: "40", placeholder: "Nome da nova área", "aria-label": "Nome da nova área" }), ba = h("button", { type: "button", class: "mkadd", text: "Criar área" });
    ba.onclick = function () { salvar(N.arAreaCriar(cfg, ia.value)); }; pa.appendChild(h("div", { class: "mk-catform" }, ia, ba));
    pa.appendChild(h("p", { class: "sub", text: "Remover uma área que você criou não apaga nada: as categorias dela ficam sem área e os itens continuam na Central como não classificados." }));
    body.appendChild(pa);
  }
  function adc(pai, filho) { if (filho) pai.appendChild(filho); }
  function detalheCompra(c) {
    var p = h("div", { class: "panel mkdet cudet" });
    function kv(l, v) { return v ? h("p", { class: "sub" }, h("b", { text: l + ": " }), v) : null; }
    adc(p, kv("Canal", canalTxt(c))); adc(p, kv("Estabelecimento", c.estabelecimento));
    adc(p, kv("Emissor fiscal", c.emissor && c.emissor !== c.estabelecimento ? c.emissor : null)); adc(p, kv("Vendedor", c.vendedor && c.vendedor !== c.estabelecimento ? c.vendedor : null));
    adc(p, kv(c.fonte === "online" ? "Pedido" : "Nota", c.numero ? String(c.numero).replace(/^0+(?=.)/, "") : null)); adc(p, kv("Pagamento", c.pagamento));
    p.appendChild(h("div", { class: "plst" }, c.itens.map(function (i) {
      return h("div", { class: "plr" }, h("span", { class: "pln" }, h("b", { text: i.nome }), h("span", { class: "sub", text: i.categoria + (i.sub ? " › " + i.sub : "") + (i.nome_original ? " · no pedido: " + i.nome_original : "") })),
        h("span", { class: "plq", text: fmtQtd(i.qtd, i.unidade) }), h("span", { class: "plt", text: money(i.valor) }));
    })));
    /* a conta do pedido, linha a linha: itens + ajustes = valor pago (nada é rateado nem vira produto) */
    var soma = c.itens.reduce(function (s, i) { return s + i.valor; }, 0), a = c.aj;
    var linhas = [["Itens", soma]];
    if (a) { if (a.frete) linhas.push(["Frete", a.frete]); if (a.gorjeta) linhas.push(["Gorjeta", a.gorjeta]); if (a.taxas) linhas.push(["Taxas", a.taxas]); if (a.desconto_geral) linhas.push(["Desconto do pedido", a.desconto_geral]); if (a.outros) linhas.push(["Outros ajustes", a.outros]); }
    linhas.forEach(function (x) { p.appendChild(h("p", { class: "cuconta" }, h("span", { text: x[0] }), h("span", { text: x[0] === "Itens" ? money(x[1]) : sinalMoney(x[1]) }))); });
    p.appendChild(h("p", { class: "cuconta tot" }, h("b", { text: c.parcial ? "Soma dos itens desta área" : "Valor pago" }), h("b", { text: money(c.valor) })));
    if (c.parcial) p.appendChild(h("p", { class: "sub", text: "Esta compra tem itens de outras áreas (ou frete e taxas): o valor pago no total foi " + money(c.valor_compra) + ", somado na Central." }));
    if (!a && c.desconto) p.appendChild(h("p", { class: "sub", text: "Descontos já abatidos nos itens da nota: " + money(c.desconto) + "." }));
    if (c.possivel_duplicata) p.appendChild(h("p", { class: "sub", role: "status", text: "⚠ Mesma data e mesmo valor de uma nota do Mercado: confira se é a mesma compra (os dois estão somados)." }));
    if (c.fonte === "nota") {
      p.appendChild(canalNota(c.chave, function () { recentral(); }));
      var ab = h("button", { type: "button", class: "ghostbtn", text: "Abrir a nota em Notas (editar categorias)" }); ab.onclick = function () { st.notaAberta = c.chave; st.notaItem = null; location.hash = "#mercado/notas"; }; p.appendChild(h("div", { class: "vfil" }, ab));
    } else if (c.fonte === "delivery") p.appendChild(h("div", { class: "vfil" }, h("a", { class: "link", href: "#alimentacao/pedido/" + encodeURIComponent(c.chave), text: "Ver, editar ou apagar o pedido (conta completa e fotos)" })));
    else p.appendChild(h("div", { class: "vfil" }, h("a", { class: "link", href: "#compras/lista", text: "Abrir o pedido online (conta, documentos e anexos)" })));
    return p;
  }
  function svgCart() {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
    s.innerHTML = '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>';
    return s;
  }

  /* Resumo para a tela inicial: gasto e compras do mês atual e a última compra */
  function resumo() {
    return client().then(function () { return loadRows(); }).then(function (l) {
      var mk = new Date().toISOString().slice(0, 7), doMes = l.filter(function (x) { return x.mk === mk; });
      var notas = groupBy(l, function (x) { return x.nota; }), ult = Object.values(notas).sort(function (a, b) { return b[0].data.localeCompare(a[0].data); })[0];
      return { mes: mesNome(mk), total: sum(doMes, function (x) { return x.valor_total; }), compras: Object.keys(groupBy(doMes, function (x) { return x.nota; })).length,
        ultima: ult ? { mercado: String(ult[0].mercado).replace(/\s*\(.*\)$/, ""), data: dataBR(ult[0].data), total: sum(ult, function (x) { return x.valor_total; }), itens: ult.length } : null };
    });
  }
  /* O login do Mercado é o login do site todo: a página inteira usa o mesmo cliente (o único, criado em js/dados.js) */
  /* abre o histórico de preço de um produto (usado pelos Gastos da Olivia) */
  function verProduto(nome) { st.prod = nome; st.q = ""; st.voltar = false; st.voltarY = null; location.hash = "#mercado/precos"; }
  window.RACmercado = { render: render, client: client, resumo: resumo, money: money, grafico: graficoLinha, verProduto: verProduto,
    /* Compras online chama depois de gravar, anexar, marcar ou apagar um pedido: a Central lê os pedidos de novo na próxima vez que abrir */
    esquecerOnline: function () { onl = null; ped = []; cuMemo = null; lidoEm.online = 0; },
    /* Radar de Preços (Entrega 1, js/radar-precos.js): as linhas da Central (cmLinhas, com as junções do dono) como FONTE DE ENTRADA do Radar; só lê, nada grava */
    linhasCentral: function () { return client().then(function () { return loadRows(); }).then(function () { return loadOnline(); }).then(function () { return NU().cmLinhas(centralDados().compras); }); },
    /* só para os testes automáticos (tests/): leitura da resposta da nota pela foto */
    _teste: { drawApp: drawApp, viewCentral: viewCentral, viewResumo: viewResumo, viewPorCategoria: viewPorCategoria, viewCompararMes: viewCompararMes, HIST: HIST, voltar: voltar, viewCategorias: viewCategorias, areaCfg: areaCfg, linhasPainel: linhasPainel, rowsT: rowsT, PN: PN, CU: CU, CM: CM, reler: reler, lidoEm: lidoEm, ligarAtualizar: ligarAtualizar, usarOnline: function (l) { onl = l; ped = l && l.pedidos || []; onlAviso = ""; cuMemo = null; lidoEm.assOnline = assOnlineDe(l); }, centralDados: centralDados, viewNotas: viewNotas, trocarSb: function (x) { sb = x; }, salvarClasse: salvarClasse, formClasse: formClasse, mig: function (v) { mig046 = v; }, st: st, hoje: function (v) { hojeFixo = v; }, viewPainel: viewPainel, viewAlertas: viewAlertas, viewComparar: viewComparar, viewPrecos: viewPrecos, usar: function (r, u) { rows = r; lidoEm.assNotas = assinaturaNotas(r); if (u) user = u; }, viewConsumo: viewConsumo, salvar: function (f) { var a = salvarArquivo; if (f) salvarArquivo = f; return a; }, listaCats: listaCats } };
  /* apelidos de compatibilidade (Fase 2 · A1): RACmercado.url e .chave leem a camada de dados (js/dados.js) */
  ["url", "chave"].forEach(function (k) { Object.defineProperty(window.RACmercado, k, { enumerable: true, get: function () { return window.RACdados ? window.RACdados[k] : undefined; } }); });
})();
