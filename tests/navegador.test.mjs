// Teste de fumaça num navegador de verdade (Chromium, pelo Playwright): o site abre, mostra a tela de entrada,
// todos os módulos de js/ carregam e nada dá erro no console. Pega o que os testes de Node não veem
// (erro que só acontece no navegador, módulo que não carrega, biblioteca de CDN fora do ar).
// Roda no GitHub (testes.yml instala o Playwright); no computador, sem o Playwright instalado, é pulado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { semSri } from "./_sem_sri.mjs";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
let pw = null;
try { pw = await import("playwright"); } catch (_) { /* sem Playwright: pula */ }
const pular = !pw ? "Playwright não instalado (roda no GitHub)" : false;
/* no GitHub o Playwright tem que estar lá: se faltar, o teste falha em vez de ser pulado sem ninguém ver */
test("no GitHub, o navegador do teste está instalado", { skip: !process.env.CI }, () => assert.ok(pw, "Playwright não foi instalado no testes.yml"));
/* no computador, onde o Chromium do Playwright pode ser bloqueado pelo Windows: RAC_CHROMIUM=<caminho de um Chrome ou Edge> */
const abrirNavegador = () => pw.chromium.launch(process.env.RAC_CHROMIUM ? { executablePath: process.env.RAC_CHROMIUM } : {});
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json" };

test("o site abre no navegador, todos os módulos carregam e nada dá erro", { skip: pular, timeout: 90000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const nav = await abrirNavegador();
  try {
    const pag = await nav.newPage(), erros = [];
    pag.on("pageerror", (e) => erros.push("erro: " + e.message));
    /* falha de rede de sites de fora (CDN, APIs) não é defeito do site; erro do próprio site é */
    pag.on("console", (m) => { if (m.type() === "error" && (m.location().url || base).startsWith(base)) erros.push("console: " + m.text()); });
    await pag.goto(base + "/");
    await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    const mods = fs.readdirSync(path.join(raiz, "js")).filter((f) => f.endsWith(".js") && f !== "app.js").map((f) => f.slice(0, -3));
    const r = await pag.evaluate((l) => precisa(l).then(() => "ok", (e) => "falhou: " + e.message), mods);
    assert.equal(r, "ok", "todos os módulos de js/ carregam");
    await pag.waitForTimeout(1500);
    assert.deepEqual(erros, [], "nenhum erro no navegador");
  } finally {
    await nav.close();
    servidor.close();
  }
});

// Interface do RAC Intelligence na fase só de demonstração, num navegador de verdade. O teste não tem login: as respostas
// do servidor (DEMO) e do banco (só leitura) são simuladas dentro da página, só para conferir o que a tela faz com elas.
test("IA: DEMO só na prévia, REAL vai à conferência com o texto certo, e o Sistema não oferece trocar o modo", { skip: pular, timeout: 90000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const nav = await abrirNavegador();
  try {
    const pag = await nav.newPage(), erros = [];
    pag.on("pageerror", (e) => erros.push("erro: " + e.message));
    await pag.goto(base + "/");
    await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    const r = await pag.evaluate(async () => {
      const espera = (ms) => new Promise((ok) => setTimeout(ok, ms)), out = { ligada: iaLigada(), soDemo: typeof IA_SO_DEMO };
      let realChamado = false;
      SB = { functions: { invoke: () => Promise.resolve({ error: null, data: { ok: true, versao: 1, modo: "DEMO", estado: "demo", mensagem: "DEMONSTRAÇÃO", avisos: [],
        resultado: { veiculo: "moto", km: 0, litros: 1, total: 1, posto: "POSTO DEMONSTRAÇÃO", _demo: true } } }) } };
      const el = iaBotao({ modulo: "abastecimento", acao: "abastecimento.interpretar", texto: "x", real: () => { realChamado = true; } });
      document.body.appendChild(el);
      el.querySelector("input[type=text]").value = "1 litro a 1,00";
      el.querySelector("button").click();
      await espera(400);
      Object.assign(out, { previa: !!el.querySelector(".iaprevia"), botoesNaPrevia: el.querySelectorAll(".iaprevia button").length, realChamado, textoBotao: el.textContent });
      /* resposta REAL (simulada aqui, sem rede): vai para a conferência e o texto diz REAL */
      let realRecebido = null;
      SB = { functions: { invoke: () => Promise.resolve({ error: null, data: { ok: true, versao: 1, modo: "REAL", estado: "concluido", mensagem: "Confira os dados antes de salvar.", avisos: [],
        resultado: { veiculo: "moto", km: 18240, litros: 6.1, preco_litro: 6.29, total: 38.37, combustivel: "gasolina", posto: "", alertas: [] }, consumo: { mes: { percentual: 1, alerta: 0 } } } }) } };
      const el2 = iaBotao({ modulo: "abastecimento", acao: "abastecimento.interpretar", texto: "x", real: (res) => { realRecebido = res; } });
      document.body.appendChild(el2);
      el2.querySelector("input[type=text]").value = "6,1 litros a 6,29";
      el2.querySelector("button").click();
      await espera(400);
      Object.assign(out, { realKm: realRecebido && realRecebido.km, statusReal: el2.querySelector("[role=status]").textContent, previaReal: !!el2.querySelector(".iaprevia") });
      await precisa(["sistema"]);
      const tabela = (d) => { const q = { select: () => q, in: () => q, order: () => q, limit: () => q, eq: () => q, gte: () => q, range: () => q, maybeSingle: () => q, then: (ok, no) => Promise.resolve({ data: d, error: null, count: Array.isArray(d) ? d.length : null }).then(ok, no) }; return q; };
      const dados = { ia_config: { modo: "REAL", acoes_reais: ["abastecimento.interpretar"], acoes_reais_casa: [], limite_brl: 50, cambio_brl_usd: 6, margem_impostos: 0.12, margem_seguranca: 0.1 }, ia_precos: [], ia_uso: [], ia_cobranca: [] };
      SB = { rpc: () => Promise.resolve({ error: null, data: { mes: "2026-10-01", teto_usd: 6.696429, comprometido_usd: 0, estimado_usd: 0, reservado_aberto_usd: 0, por_modulo: {}, por_estado: {} } }), from: (t) => tabela(dados[t]) };
      PAPEL = "dono"; EU = { id: "teste" };
      const painel = sisIA(); document.body.appendChild(painel);
      await espera(400);
      /* conferência de uma incerta (dados de mentira): inválido não chama o banco; válido chama uma vez */
      const recs = [], antes = Date.now() - 30 * 60000;
      dados.ia_uso = [{ id: "teste-incerta", mes: "2026-10-01", criado_em: new Date(antes).toISOString(), enviado_em: new Date(antes).toISOString(), modulo: "abastecimento", acao: "abastecimento.interpretar", modelo: "claude-haiku-5-5", estado: "incerto", reservado_usd: 0.0026, erro_codigo: "tempo_esgotado" }];
      const rpcTotais = SB.rpc; SB.rpc = (n, a) => { if (n === "ia_reconciliar") { recs.push(a); return Promise.resolve({ error: null, data: false }); } return rpcTotais(n, a); };
      const painel2 = sisIA(); document.body.appendChild(painel2); await espera(400);
      const li = [...painel2.querySelectorAll("h3")].find((x) => /conferir/.test(x.textContent)).parentElement.querySelector("li");
      const botao = (t) => [...li.querySelectorAll("button")].find((b) => b.textContent === t);
      botao("Foi cobrada").click(); await espera(30);
      const campoVazio = li.querySelector("input").value === "";
      li.querySelector("input").value = "abc"; botao("Confirmar").click(); await espera(30);
      const recsInvalido = recs.length;
      li.querySelector("input").value = "0,0021"; botao("Confirmar").click(); await espera(100);
      Object.assign(out, { campoVazio, recsInvalido, recs, msgConf: li.querySelector("p.sub").textContent });
      /* custos por mês (dados de mentira): barras com racDica e mês sem cobrança "não conferido" */
      const custos = [...painel2.querySelectorAll("details")].find((x) => /Custos por mês/.test(x.querySelector("summary").textContent));
      const custosAntes = custos.querySelectorAll(".hbars .hb").length; custos.open = true; await espera(300);
      Object.assign(out, { custosAntes, barras: custos.querySelectorAll(".hbars .hb").length, custosTexto: custos.textContent });
      return Object.assign(out, { painel: painel.textContent, botoesPainel: [...painel.querySelectorAll("button")].map((b) => b.textContent) });
    });
    assert.equal(r.ligada, true); assert.equal(r.soDemo, "undefined", "sem marca de modo no site");
    assert.ok(r.previa, "a resposta DEMO aparece na prévia"); assert.equal(r.botoesNaPrevia, 0, "a prévia não tem botão (nem de salvar)");
    assert.equal(r.realChamado, false, "resposta DEMO nunca chega à conferência que salva");
    assert.match(r.textoBotao, /DEMONSTRAÇÃO: resposta simulada, nada foi cobrado nem salvo/);
    assert.equal(r.realKm, 18240, "a resposta REAL chega à conferência"); assert.equal(r.previaReal, false, "REAL não mostra a prévia de demonstração");
    assert.match(r.statusReal, /^REAL · lido pelo Claude/); assert.match(r.statusReal, /nada foi gravado ainda/);
    assert.match(r.painel, /não pode ser trocado pelo site/); assert.match(r.painel, /Limite do mês/); assert.match(r.painel, /Modo\s*REAL/);
    assert.match(r.painel, /Abastecimento REAL \(só o dono; a casa em DEMO\)/);
    assert.equal(r.campoVazio, true, "o valor da conferência começa vazio"); assert.equal(r.recsInvalido, 0, "valor inválido não vai ao banco");
    assert.deepEqual(r.recs, [{ p_id: "teste-incerta", p_cobrado: true, p_valor_usd: 0.0021 }]); assert.match(r.msgConf, /não pode mais ser conferida/);
    assert.equal(r.custosAntes, 0, "custos só carregam quando a seção é aberta"); assert.equal(r.barras, 2, "um mês: barra do RAC e barra do Console"); assert.match(r.custosTexto, /não conferido/); assert.match(r.painel, /Nota do mercado DEMO \(fixo nesta fase\)/);
    assert.ok(!r.botoesPainel.some((b) => /modo REAL|Voltar para DEMO/i.test(b)) && !/Ligar o modo REAL/.test(r.painel), "nenhum botão de trocar o modo: " + r.botoesPainel.join(", "));
    assert.deepEqual(erros, [], "nenhum erro no navegador");
  } finally {
    await nav.close();
    servidor.close();
  }
});

// Newsletter num navegador de verdade, na tela do iPhone (375 px), com as notícias FICTÍCIAS de tests/fixtures/newsletter
// (datas trazidas para agora). Sem login e sem rede de fora: o banco e a IA são simulados dentro da página.
// Confere: destaques, link original, fonte e hora, guardar, busca e filtros, prévia DEMO sem salvar, conferência REAL
// simulada (só o toque em Salvar grava, e a mesma edição não chama a IA de novo), sem rolagem lateral e sem internet.
// Com NL_PRINTS=<pasta>, guarda as telas (evidência visual).
test("Newsletter: 375 px, destaques com link original, guardar, busca, IA DEMO só na prévia, REAL só salva no toque e funciona sem internet", { skip: pular, timeout: 120000 }, async () => {
  const fixt = JSON.parse(fs.readFileSync(path.join(raiz, "tests/fixtures/newsletter/newsletter.json"), "utf8"));
  const desloc = Date.now() - 20 * 60e3 - Date.parse(fixt.coletado), mover = (iso) => iso && new Date(Date.parse(iso) + desloc).toISOString();
  const dadosNl = { ...fixt, coletado: mover(fixt.coletado), edicao: { ...fixt.edicao, data: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10) },
    grupos: fixt.grupos.map((g) => ({ ...g, d: mover(g.d), d0: mover(g.d0), itens: g.itens && g.itens.map((i) => ({ ...i, d: mover(i.d) })) })) };
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p === "/newsletter.json") { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(dadosNl)); return; }
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, ok));
  /* "localhost" para o service worker registrar (ele exige https ou localhost) */
  const base = `http://localhost:${servidor.address().port}`, prints = process.env.NL_PRINTS;
  const nav = await abrirNavegador();
  try {
    const ctx = await nav.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const pag = await ctx.newPage(), erros = [];
    pag.on("pageerror", (e) => erros.push("erro: " + e.message));
    pag.on("console", (m) => { if (m.type() === "error" && (m.location().url || base).startsWith(base)) erros.push("console: " + m.text()); });
    pag.on("dialog", (d) => d.dismiss());
    const foto = async (nome) => { if (prints) await pag.screenshot({ path: path.join(prints, nome + ".png"), fullPage: false }); };
    /* banco e IA de mentira, dentro da página (o site chama SB.from(...) e SB.functions.invoke) */
    const preparar = () => pag.evaluate(() => {
      const reg = (window.__nl = window.__nl || { chamadas: [], gravacoes: [], modo: "DEMO" });
      const tabela = (nome) => { const q = { _op: "select", select: () => q, eq: () => q, order: () => q, limit: () => q, range: () => q, gte: () => q, lte: () => q,
        maybeSingle: () => q, insert: (v) => { q._op = "insert"; reg.gravacoes.push({ nome, op: "insert", v }); return q; },
        update: (v) => { q._op = "update"; reg.gravacoes.push({ nome, op: "update", v }); return q; },
        upsert: (v, o) => { q._op = "upsert"; reg.gravacoes.push({ nome, op: "upsert", v, o }); return q; },
        then: (ok, no) => Promise.resolve({ data: q._op === "select" ? (nome === "pessoal" ? [] : null) : [{}], error: null }).then(ok, no) }; return q; };
      SB = { from: tabela, functions: { invoke: (n, o) => { const b = o.body, ids = [...b.entrada.texto.matchAll(/<grupo id="(g[0-9a-f]{10})"/g)].map((m) => m[1]);
        reg.chamadas.push(b);
        const resultado = { resumo_dia: (reg.modo === "DEMO" ? "DEMONSTRAÇÃO: " : "") + "Resumo de teste do dia.", destaques: ids.slice(0, 5).map((id, i) => ({ id, titulo: "Destaque " + (i + 1), resumo: "Resumo do destaque " + (i + 1) + ".", relevancia: "Teste." })), categorias: [] };
        if (reg.modo === "DEMO") resultado._demo = true;
        return Promise.resolve({ error: null, data: { ok: true, versao: 1, id: reg.modo === "DEMO" ? null : "uso-teste-1", modo: reg.modo, estado: reg.modo === "DEMO" ? "demo" : "concluido", mensagem: "", avisos: [], resultado,
          consumo: { modelo: reg.modo === "DEMO" ? "nenhum (demonstração)" : "claude-haiku-5-5", mes: { percentual: 1, alerta: 0 } } } }); } } };
      PAPEL = "dono"; EU = { id: "dono-teste" }; PESSOAL = {};
      document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true;
    });
    /* troca o endereço (o site redesenha pelo hashchange); se já estiver nele, redesenha direto */
    const abrir = async (hash) => { await pag.evaluate((h) => { if (location.hash === h) route(); else location.hash = h; }, hash); await pag.waitForTimeout(150); };
    const botaoIA = () => pag.evaluate(() => [...document.querySelectorAll("#newsletter-view button")].find((x) => /Resumir com IA/.test(x.textContent)).click());
    await pag.goto(base + "/");
    await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    await pag.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await pag.reload(); await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    await preparar();

    /* Hoje */
    await abrir("#newsletter");
    await pag.waitForSelector("#newsletter-view .nlcard", { timeout: 20000 });
    await foto("1-hoje");
    const hoje = await pag.evaluate(() => {
      const pd = [...document.querySelectorAll("#newsletter-view .panel")].find((p) => p.querySelector("h2")?.textContent === "Destaques");
      const cards = [...pd.querySelectorAll(".nlcard")];
      return { n: cards.length, links: cards.map((c) => c.querySelector(".nltit a")).map((a) => [a.href, a.target, a.rel]),
        metas: cards.map((c) => c.querySelector(".nlmeta").textContent), fontes: [...document.querySelectorAll("#newsletter-view .vp.hib")].map((x) => x.textContent),
        largura: document.documentElement.scrollWidth, tela: innerWidth, abas: [...document.querySelectorAll(".nltabs a")].map((a) => a.textContent),
        secoes: document.querySelectorAll("#newsletter-view details.nlsec").length, resumo: document.querySelector(".nlresumo").textContent,
        menu: !!document.querySelector('.side a.it[data-k="newsletter"]'), atual: document.querySelector(".nlatual").textContent };
    });
    assert.ok(hoje.n >= 5 && hoje.n <= 10, "destaques: " + hoje.n);
    for (const [href, alvo, rel] of hoje.links) { assert.match(href, /^https:\/\//); assert.equal(alvo, "_blank"); assert.match(rel, /noopener/); }
    for (const m of hoje.metas) assert.match(m, /^.+ · \d{2}\/\d{2} · \d{2}:\d{2}$/, "veículo, data e hora: " + m);
    assert.ok(hoje.fontes.some((t) => /^\d+ fontes$/.test(t)), "quantas fontes cobriram");
    assert.ok(hoje.largura <= hoje.tela, `sem rolagem lateral em 375 px (${hoje.largura} > ${hoje.tela})`);
    assert.deepEqual(hoje.abas, ["Hoje", "Buscar", "Guardadas", "Edições", "Semana", "Ajustes"]);
    assert.ok(hoje.secoes >= 7, "seções por categoria"); assert.match(hoje.resumo, /destaques em \d+ categorias/); assert.ok(hoje.menu, "item no menu");
    assert.match(hoje.atual, /12 de 14 fontes/);
    /* cabeçalho em 375 px: o título inteiro, sem passar por baixo de Voltar e Início (que ficam só com o ícone nesta página) */
    const cabecalho = () => pag.evaluate(() => {
      const r = (el) => el.getBoundingClientRect(), t = document.getElementById("ptitle"), v = document.getElementById("voltarbtn"), i = document.getElementById("homebtn");
      const vis = [v, i].filter((b) => !b.hidden && b.offsetParent !== null);   // Lote 3: no celular do dono o Início sai do cabeçalho (a barra inferior tem a Casa) e entra o ícone de busca
      return { titulo: t.textContent, cortado: t.scrollWidth > t.clientWidth + 1, direita: r(t).right, botoes: vis.map((b) => ({ esq: r(b).left, dir: r(b).right, texto: b.textContent.trim(), fonte: parseFloat(getComputedStyle(b).fontSize) })),
        largura: document.documentElement.scrollWidth };
    });
    const cab = await cabecalho();
    assert.equal(cab.titulo, "Newsletter"); assert.equal(cab.cortado, false, "título inteiro");
    assert.ok(cab.botoes.length >= 1, "o Voltar continua na tela (o Início sai no celular do dono: a barra inferior tem a Casa)");
    for (const b of cab.botoes) { assert.ok(b.esq >= cab.direita, `o botão ${b.texto} não cobre o título (${b.esq} < ${cab.direita})`); assert.ok(b.dir <= 375, "dentro da tela"); }
    assert.deepEqual(cab.botoes.map((b) => b.texto), ["Voltar"], "o nome do botão continua para leitores de tela");
    assert.ok(cab.largura <= 375);
    const grav = await pag.evaluate(() => window.__nl.gravacoes.filter((g) => g.nome === "newsletter_edicoes"));
    assert.equal(grav.length, 1); assert.equal(grav[0].op, "insert"); assert.equal(grav[0].v.origem, "regras", "a edição de regras do turno vai para o histórico");
    assert.ok(["manha", "tarde", "noite"].includes(grav[0].v.turno) && grav[0].v.conteudo.turno === grav[0].v.turno, "com o turno da edição");

    /* o ↻ do topo em 375 px: um toque de verdade atualiza a página; depois, com a hora da última atualização ao lado, o título continua
       inteiro, o ↻ tem 44 px e nada se sobrepõe (o ícone decorativo da página sai no celular) */
    const topo = () => pag.evaluate(() => {
      const R = (id) => document.getElementById(id).getBoundingClientRect(), t = document.getElementById("ptitle"), a = R("atubtn"), v = R("voltarbtn"), i = R("homebtn");
      return { titulo: t.textContent, cortado: t.scrollWidth > t.clientWidth + 1, reticencias: getComputedStyle(t).textOverflow, pico: getComputedStyle(document.getElementById("pico")).display,
        atu: { w: a.width, h: a.height, visivel: getComputedStyle(document.getElementById("atubtn")).display !== "none" }, hora: document.querySelector("#atubtn .atuh").textContent,
        ordem: R("ptitle").right <= v.left + 0.5 && v.right <= a.left + 0.5 && a.right <= (i.width ? i.left : innerWidth) + 0.5 && (i.width ? i.right : a.right) <= innerWidth, largura: document.documentElement.scrollWidth };
    });
    await pag.evaluate(() => { SB.rpc = () => ({ then: (ok, no) => Promise.resolve({ data: "pong", error: null }).then(ok, no) }); });
    await pag.click("#atubtn");
    await pag.waitForFunction(() => /^Atualizado às \d{2}:\d{2}\.$/.test(document.getElementById("atust").textContent), null, { timeout: 10000 });
    const depois = await topo();
    assert.equal(depois.titulo, "Newsletter"); assert.equal(depois.cortado, false, "título inteiro com a hora ao lado do ↻");
    assert.match(depois.hora, /^\d{2}:\d{2}$/, "a hora da última atualização aparece"); assert.equal(depois.pico, "none", "só o ícone decorativo sai");
    assert.ok(depois.atu.visivel && depois.atu.w >= 44 && depois.atu.h >= 44, `↻ visível com 44 px (${depois.atu.w}×${depois.atu.h})`);
    assert.ok(depois.ordem, "título, Voltar, ↻ e Início lado a lado, sem sobreposição e dentro da tela"); assert.ok(depois.largura <= 375, "sem rolagem lateral");
    /* as outras páginas ligadas ao botão, no mesmo cabeçalho (com Voltar e a hora): nada se sobrepõe; o título longo termina em reticências
       (antes da Etapa A ele passava por baixo dos botões); Newsletter, Olivia e Segurança cabem inteiros */
    const paginas = await pag.evaluate(() => ["alimentacao", "compras", "painel", "saude", "olivia", "seguranca", "newsletter"].map((k) => {
      sideMark(k, k); document.documentElement.setAttribute("data-sec", k); document.getElementById("voltarbtn").hidden = false; ATU.ultima[k] = Date.now(); atuBotao();
      const R = (id) => document.getElementById(id).getBoundingClientRect(), t = document.getElementById("ptitle"), a = R("atubtn"), v = R("voltarbtn"), i = R("homebtn");
      return { k, cortado: t.scrollWidth > t.clientWidth + 1, reticencias: getComputedStyle(t).textOverflow, atu: [a.width, a.height],
        ordem: R("ptitle").right <= v.left + 0.5 && v.right <= a.left + 0.5 && a.right <= (i.width ? i.left : innerWidth) + 0.5 && (i.width ? i.right : a.right) <= innerWidth, largura: document.documentElement.scrollWidth };
    }));
    for (const p of paginas) {
      assert.ok(p.ordem, p.k + ": nada se sobrepõe"); assert.ok(p.largura <= 375, p.k + ": sem rolagem lateral");
      assert.ok(p.atu[0] >= 44 && p.atu[1] >= 44, p.k + ": ↻ com 44 px"); assert.equal(p.reticencias, "ellipsis", p.k + ": título longo termina em reticências");
      if (["newsletter", "olivia", "seguranca"].includes(p.k)) assert.equal(p.cortado, false, p.k + ": título inteiro");
    }
    /* em 1024 px (barra lateral aberta) o mesmo cabeçalho, com a hora: nada se sobrepõe; só Compras e Saúde podem perder uns pixels em reticências */
    await pag.setViewportSize({ width: 1024, height: 768 });
    const largo = await pag.evaluate(() => ["alimentacao", "compras", "painel", "saude", "olivia", "seguranca", "newsletter"].map((k) => {
      sideMark(k, k); document.documentElement.setAttribute("data-sec", k); document.getElementById("voltarbtn").hidden = false; ATU.ultima[k] = Date.now(); atuBotao();
      const R = (id) => document.getElementById(id).getBoundingClientRect(), t = document.getElementById("ptitle"), a = R("atubtn"), v = R("voltarbtn"), i = R("homebtn");
      return { k, cortado: t.scrollWidth > t.clientWidth + 1, atu: [a.width, a.height], largura: document.documentElement.scrollWidth,
        ordem: R("ptitle").right <= v.left + 0.5 && v.right <= a.left + 0.5 && a.right <= (i.width ? i.left : innerWidth) + 0.5 && (i.width ? i.right : a.right) <= innerWidth };
    }));
    for (const p of largo) {
      assert.ok(p.ordem, "1024 px, " + p.k + ": nada se sobrepõe"); assert.ok(p.largura <= 1024, "1024 px, " + p.k + ": sem rolagem lateral");
      assert.ok(p.atu[0] >= 44 && p.atu[1] >= 44, "1024 px, " + p.k + ": ↻ com 44 px");
      if (!["compras", "saude"].includes(p.k)) assert.equal(p.cortado, false, "1024 px, " + p.k + ": título inteiro");
    }
    await pag.setViewportSize({ width: 375, height: 812 });
    await abrir("#newsletter");

    /* Guardar e tirar (PESSOAL.salvos) */
    const guard = await pag.evaluate(() => {
      const b = [...document.querySelectorAll("#newsletter-view .nlcard button")].find((x) => x.textContent === "Guardar");
      b.click(); const depois = { texto: b.textContent, salvos: JSON.parse(JSON.stringify(PESSOAL.salvos)) };
      b.click(); return { ...depois, fim: PESSOAL.salvos.length, texto2: b.textContent };
    });
    assert.equal(guard.texto, "✓ Guardada"); assert.equal(guard.salvos.length, 1); assert.equal(guard.salvos[0].tipo, "noticia");
    assert.match(guard.salvos[0].u, /^https:\/\//); assert.ok(guard.salvos[0].tema && guard.salvos[0].f);
    assert.equal(guard.fim, 0); assert.equal(guard.texto2, "Guardar");

    /* IA em DEMO: só prévia, sem botão de salvar e sem gravar */
    await botaoIA();
    await pag.waitForSelector(".nlprevia", { timeout: 5000 });
    await pag.evaluate(() => document.querySelector(".iabox").scrollIntoView());
    await foto("2-ia-demo");
    const demo = await pag.evaluate(() => ({ previa: document.querySelector(".nlprevia").textContent, botoes: [...document.querySelectorAll(".nlprevia button")].map((b) => b.textContent),
      status: document.querySelector(".iabox [role=status]").textContent, gravIa: window.__nl.gravacoes.filter((g) => g.v && g.v.origem === "ia").length, chave: window.__nl.chamadas[0].idempotencia }));
    assert.match(demo.previa, /DEMONSTRAÇÃO · resumo simulado/); assert.match(demo.previa, /Fontes usadas: /);
    assert.ok(!demo.botoes.includes("Salvar edição"), "DEMO não tem salvar"); assert.equal(demo.gravIa, 0);
    assert.match(demo.status, /^DEMONSTRAÇÃO: resumo simulado, nada foi cobrado nem salvo/);
    assert.match(demo.chave, /^nl-\d{4}-\d{2}-\d{2}-[0-9a-f]{8}$/, "chave da edição");

    /* REAL (simulado): prévia com Salvar; só o toque grava; tocar de novo não chama a IA */
    await pag.evaluate(() => { window.__nl.modo = "REAL"; });
    await botaoIA();
    await pag.waitForFunction(() => [...document.querySelectorAll(".nlprevia button")].some((b) => b.textContent === "Salvar edição"), null, { timeout: 5000 });
    await pag.evaluate(() => document.querySelector(".iabox").scrollIntoView());
    await foto("3-ia-real-conferencia");
    assert.equal(await pag.evaluate(() => window.__nl.gravacoes.filter((g) => g.v && g.v.origem === "ia").length), 0, "nada gravado antes do toque em Salvar");
    await pag.evaluate(() => [...document.querySelectorAll(".nlprevia button")].find((b) => b.textContent === "Salvar edição").click());
    await pag.waitForFunction(() => /Edição salva/.test(document.querySelector(".nlprevia").textContent), null, { timeout: 5000 });
    const real = await pag.evaluate(() => { const g = window.__nl.gravacoes.find((x) => x.v && x.v.origem === "ia"), ch = window.__nl.chamadas;
      return { tabela: g.nome, op: g.op, uso: g.v.ia_uso_id, chave: g.v.chave, chamada: ch[ch.length - 1].idempotencia, modelo: g.v.modelo, o: g.o, n: ch.length, links: g.v.conteudo.destaques.map((d) => d.u) }; });
    assert.equal(real.tabela, "newsletter_edicoes"); assert.equal(real.op, "upsert"); assert.equal(real.uso, "uso-teste-1");
    assert.equal(real.chave, real.chamada, "a chave salva é a da chamada (o banco confere em ia_uso)"); assert.equal(real.modelo, "claude-haiku-5-5");
    assert.deepEqual(real.o, { onConflict: "dono,data,turno" }); assert.ok(real.links.every((u) => /^https:\/\//.test(u)));
    await botaoIA();
    assert.equal(await pag.evaluate(() => window.__nl.chamadas.length), real.n, "a mesma edição não chama a IA de novo (resultado guardado no aparelho)");

    /* Busca e filtros */
    await abrir("#newsletter/busca");
    await pag.waitForSelector("#newsletter-view input[type=search]");
    await pag.fill("#newsletter-view input[type=search]", "bicicletas");
    await pag.waitForFunction(() => /^1 notícia$/.test(document.querySelector("#newsletter-view [role=status]").textContent), null, { timeout: 5000 });
    await foto("4-busca");
    const status = () => pag.evaluate(() => document.querySelector("#newsletter-view [role=status]").textContent);
    await pag.selectOption("#newsletter-view select[aria-label=Tipo]", "opiniao");
    assert.match(await status(), /Nada encontrado/, "bicicletas + opinião: nada");
    await pag.fill("#newsletter-view input[type=search]", "");
    await pag.waitForFunction(() => document.querySelector("#newsletter-view [role=status]").textContent === "2 notícias", null, { timeout: 5000 }).catch(() => {});
    assert.equal(await status(), "2 notícias", "só as opiniões");
    assert.ok(await pag.evaluate(() => document.documentElement.scrollWidth <= 375));

    /* Ajustes */
    await abrir("#newsletter/ajustes"); await pag.waitForSelector(".nlpesos select");
    await foto("5-ajustes");
    assert.equal(await pag.evaluate(() => document.querySelectorAll(".nlpesos select").length), 8);
    assert.ok(await pag.evaluate(() => document.documentElement.scrollWidth <= 375));

    /* desde o ↻ (Etapa A), as outras páginas têm o mesmo cabeçalho no celular: Voltar e Início só com o ícone, o nome continua no botão
       para leitores de tela, e nenhum cobre o título */
    await abrir("#estudos"); await pag.waitForTimeout(200);
    const outra = await cabecalho();
    assert.ok(outra.botoes.length >= 1, "Voltar ou Início na tela: " + JSON.stringify(outra.botoes));
    for (const b of outra.botoes) {
      assert.ok(["Voltar", "Início"].includes(b.texto), "o nome continua para leitores de tela: " + b.texto); assert.equal(b.fonte, 0, b.texto + " só com o ícone");
      assert.ok(b.esq >= outra.direita && b.dir <= 375, `${b.texto} não cobre o título e fica na tela`);
    }

    /* Início: cartão com os destaques */
    await abrir("#inicio");
    await pag.waitForFunction(() => { const p = [...document.querySelectorAll(".hgrid .panel")].find((x) => x.querySelector("h2")?.textContent === "Newsletter"); return p && p.querySelectorAll(".wl li").length >= 1; }, null, { timeout: 10000 });

    /* sem internet: a página e a edição abrem do que o service worker guardou */
    await ctx.setOffline(true);
    await pag.reload(); await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    await preparar();
    await abrir("#newsletter");
    await pag.waitForSelector("#newsletter-view .nlcard", { timeout: 20000 });
    await foto("6-sem-internet");
    const off = await pag.evaluate(() => ({ online: navigator.onLine, atual: document.querySelector(".nlatual").textContent, n: document.querySelectorAll("#newsletter-view .nlcard").length }));
    assert.equal(off.online, false); assert.match(off.atual, /sem internet: esta é a edição guardada neste aparelho/); assert.ok(off.n >= 5);
    await ctx.setOffline(false);
    /* falha de rede de serviços de fora (ESPN, MLB, tempo: o Início abre os cartões deles) não é defeito do site */
    assert.deepEqual(erros.filter((e) => !/Failed to load resource|ERR_INTERNET_DISCONNECTED|net::|Access to fetch at 'https:\/\/(?!localhost)/.test(e)), [], "nenhum erro no navegador");
  } finally {
    await nav.close();
    servidor.close();
  }
});

// Central de Segurança num iPhone (375 px), sem login: o banco e o Auth são simulados dentro da página.
// Confere os quadros, o backup em JSON sem segredos, a prévia da restauração sem gravar nada, a gravação só depois
// do confirm (e só com insert), o cadastro do app autenticador e o código pedido no login.
test("Segurança: 375 px, backup sem segredos, restauração com prévia e confirmação, MFA e o código no login", { skip: pular, timeout: 90000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const nav = await abrirNavegador();
  try {
    const ctx = await nav.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const pag = await ctx.newPage(), erros = [], dialogos = [];
    pag.on("pageerror", (e) => erros.push("erro: " + e.message));
    pag.on("console", (m) => { if (m.type() === "error" && (m.location().url || base).startsWith(base)) erros.push("console: " + m.text()); });
    pag.on("dialog", (d) => { dialogos.push(d.message()); d.accept(); });
    await pag.goto(base + "/");
    await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    await pag.evaluate(() => {
      const reg = (window.__seg = { gravacoes: [], mfa: [], baixados: [], fatores: [],
        banco: { lista: [{ id: "l1", user_id: "dono-teste", item: "Arroz", feito: false }, { id: "l2", user_id: "dono-teste", item: "Café", feito: false }],
          pessoal: [{ user_id: "dono-teste", chave: "mba", valor: { a: 1 } }, { user_id: "dono-teste", chave: "atalho", valor: { hash: "segredo" } }] } });
      const tabela = (nome) => { const q = { _op: "select", select: () => q, eq: () => q, order: () => q, limit: () => q, range: () => q, maybeSingle: () => Promise.resolve({ data: null, error: null }),
        insert: (v) => { q._op = "insert"; reg.gravacoes.push({ nome, op: "insert", v }); return q; },
        upsert: (v) => { q._op = "upsert"; reg.gravacoes.push({ nome, op: "upsert", v }); return q; },
        then: (ok, no) => Promise.resolve(q._op === "select" ? { data: (reg.banco[nome] || []).map((x) => ({ ...x })), error: null } : { data: null, error: null }).then(ok, no) }; return q; };
      SB = { from: tabela, rpc: () => Promise.resolve({ data: { aal: "aal1", fatores: 0, sem_rls: [], anon_le: [], sem_trava_mfa: [], cofres_publicos: [], funcoes_abertas: [], conferido: new Date().toISOString() }, error: null }),
        auth: { mfa: { listFactors: () => Promise.resolve({ data: { all: reg.fatores, totp: reg.fatores } }),
          getAuthenticatorAssuranceLevel: () => Promise.resolve({ data: { currentLevel: "aal1", nextLevel: reg.fatores.length ? "aal2" : "aal1" } }),
          enroll: (o) => { reg.mfa.push(["enroll", o]); return Promise.resolve({ data: { id: "f1", totp: { qr_code: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'/>", secret: "JBSWY3DPEHPK3PXP" } } }); },
          challengeAndVerify: (o) => { reg.mfa.push(["verify", o]); reg.fatores = [{ id: o.factorId, factor_type: "totp", status: "verified", friendly_name: "Celular 1", created_at: new Date().toISOString() }]; return Promise.resolve({ data: {}, error: null }); },
          unenroll: (o) => { reg.mfa.push(["unenroll", o]); return Promise.resolve({ data: {}, error: null }); } } },
        storage: { from: () => ({ list: () => Promise.resolve({ data: [{ name: "2026-10-25.json", metadata: { size: 52000 } }], error: null }) }) } };
      PAPEL = "dono"; EU = { id: "dono-teste", email: "teste@exemplo.invalid" }; PESSOAL = {};
      document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true;
      location.hash = "#seguranca";
    });
    await pag.waitForSelector("#seguranca-view h3", { timeout: 20000 });
    const paineis = await pag.evaluate(() => [...document.querySelectorAll("#seguranca-view h3.rac-t-cartao")].map((x) => x.textContent));
    assert.deepEqual(paineis, ["Entrar com Face ID", "Verificação em duas etapas", "Cópia no Google Drive", "Cópia fora do RAC", "Backup e exportação", "Restaurar um backup", "Backups no servidor", "Proteção da conta", "Registro de segurança", "Auditoria", "Se perder o acesso"]);
    const largura = await pag.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(largura <= 375, "sem rolagem para o lado no iPhone (" + largura + " px)");

    /* backup em JSON: formato 2, sem a chave dos atalhos */
    await pag.evaluate(() => { baixarArquivo = (b, n) => { __seg.baixados.push({ n, b }); }; [...document.querySelectorAll("#seguranca-view button")].find((b) => /Baixar backup \(JSON\)/.test(b.textContent)).click(); });
    await pag.waitForFunction(() => __seg.baixados.length === 1, null, { timeout: 5000 });
    const bk = await pag.evaluate(async () => ({ nome: __seg.baixados[0].n, txt: await __seg.baixados[0].b.text() }));
    const j = JSON.parse(bk.txt);
    assert.match(bk.nome, /^rac-backup-\d{4}-\d{2}-\d{2}\.json$/);
    assert.equal(j.formato, "rac-backup"); assert.deepEqual(j.tabelas.pessoal.map((r) => r.chave), ["mba"]); assert.ok(!/segredo/.test(bk.txt));
    assert.match(j.resumo.lista.sha256, /^[0-9a-f]{64}$/);

    /* restauração: o Arroz sumiu e o Café mudou. A prévia não grava nada; depois do confirm, só o insert do Arroz */
    await pag.evaluate(() => { __seg.banco.lista = [{ id: "l2", user_id: "dono-teste", item: "Café", feito: true }]; __seg.gravacoes.length = 0; });
    await pag.setInputFiles('#seguranca-view input[accept*=".zip"]', { name: "backup.json", mimeType: "application/json", buffer: Buffer.from(bk.txt) });
    await pag.waitForSelector(".segprev table", { timeout: 5000 });
    const prev = await pag.evaluate(() => ({ txt: document.querySelector(".segprev").innerText, n: __seg.gravacoes.length,
      botao: [...document.querySelectorAll(".segprev button")].map((b) => b.textContent) }));
    assert.equal(prev.n, 0, "a prévia não grava nada");
    assert.match(prev.txt, /estrutura e assinaturas conferidas/); assert.ok(prev.botao.includes("Gravar 1 linha"));
    await pag.evaluate(() => { document.querySelector(".segprev input[type=checkbox]").click(); [...document.querySelectorAll(".segprev button")].find((b) => /^Gravar/.test(b.textContent)).click(); });
    await pag.waitForFunction(() => /Restaurado/.test(document.querySelector(".segprev [role=status]").textContent), null, { timeout: 5000 });
    const grav = await pag.evaluate(() => __seg.gravacoes.map((g) => [g.nome, g.op, Array.isArray(g.v) ? g.v.map((x) => x.id) : g.v.tipo]));
    assert.ok(dialogos.some((d) => /nada é apagado/.test(d) && /nenhuma linha de hoje é alterada/.test(d)), "pediu confirmação");
    assert.deepEqual(grav, [["lista", "insert", ["l1"]], ["seguranca_eventos", "insert", "restauracao"]]);

    /* MFA: cadastrar o app (QR code + código) e, no login, o código antes de entrar */
    await pag.evaluate(() => renderSeguranca());
    await pag.waitForSelector("#seguranca-view h3");
    await pag.evaluate(() => [...document.querySelectorAll("#seguranca-view button")].find((b) => /Ativar a verificação/.test(b.textContent)).click());
    await pag.waitForSelector(".segqr img");
    await pag.fill("#seguranca-view form.iabox input", "123456");
    await pag.evaluate(() => document.querySelector("#seguranca-view form.iabox").requestSubmit());
    await pag.waitForFunction(() => __seg.fatores.length === 1, null, { timeout: 5000 });
    const login = await pag.evaluate(async () => { const precisa = await mfaPrecisa(); entrar = () => { window.__entrou = true; }; mfaPedir(); return precisa; });
    assert.equal(login, true, "com app cadastrado, a sessão só com senha precisa do código");
    await pag.fill(".mfabox input", "654321"); await pag.evaluate(() => document.querySelector(".mfabox").requestSubmit());
    await pag.waitForFunction(() => window.__entrou === true, null, { timeout: 5000 });
    const mfa = await pag.evaluate(() => __seg.mfa.map((x) => x[0]));
    assert.deepEqual(mfa, ["enroll", "verify", "verify"], "nunca remove fator sozinho");
    assert.deepEqual(erros, [], "nenhum erro no navegador");
  } finally {
    await nav.close();
    servidor.close();
  }
});

// Face ID (passkey) num iPhone simulado: o botão no login entra pelo mesmo caminho da senha, e na Central cada conta
// vê, cadastra e remove só as suas passkeys. O servidor do Supabase é simulado (a cerimônia real exige o domínio do site).
test("Face ID: entrar com passkey no login, cadastrar, listar e remover na Central (375 px)", { skip: pular, timeout: 90000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const nav = await abrirNavegador();
  try {
    const ctx = await nav.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const pag = await ctx.newPage(), erros = [], dialogos = [];
    pag.on("pageerror", (e) => erros.push("erro: " + e.message));
    pag.on("console", (m) => { if (m.type() === "error" && (m.location().url || base).startsWith(base)) erros.push("console: " + m.text()); });
    pag.on("dialog", (d) => { dialogos.push(d.message()); d.accept(); });
    await pag.goto(base + "/");
    await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    const login = await pag.evaluate(() => ({ botao: !document.getElementById("gate-passkey").hidden, senha: !!document.getElementById("gate-pw") }));
    assert.deepEqual(login, { botao: true, senha: true }, "o Chromium tem passkey: botão aparece, e a senha continua");
    /* login: o botão chama signInWithPasskey e segue pelo entrar() de sempre */
    await pag.evaluate(() => {
      const reg = (window.__pk = { chamadas: [], lista: [{ id: "p1", friendly_name: "iPhone · 30/10/2026", created_at: "2026-10-30T12:00:00Z", last_used_at: "2026-10-31T09:00:00Z" }] });
      const auth = { signInWithPasskey: () => { reg.chamadas.push("signIn"); return Promise.resolve({ data: { session: {} }, error: null }); },
        registerPasskey: () => { reg.chamadas.push("register"); reg.lista.push({ id: "p2", friendly_name: "iCloud Keychain", created_at: new Date().toISOString() }); return Promise.resolve({ data: { id: "p2" }, error: null }); },
        passkey: { list: () => Promise.resolve({ data: reg.lista.map((x) => ({ ...x })), error: null }),
          update: (o) => { reg.chamadas.push("update " + o.passkeyId + " " + o.friendlyName.split(" ·")[0]); return Promise.resolve({ data: {}, error: null }); },
          delete: (o) => { reg.chamadas.push("delete " + o.passkeyId); reg.lista = reg.lista.filter((x) => x.id !== o.passkeyId); return Promise.resolve({ data: {}, error: null }); } },
        mfa: { listFactors: () => Promise.resolve({ data: { all: [], totp: [] } }), getAuthenticatorAssuranceLevel: () => Promise.resolve({ data: { currentLevel: "aal1", nextLevel: "aal1" } }) } };
      const tabela = () => { const q = { select: () => q, order: () => q, limit: () => q, range: () => q, insert: () => q, then: (ok, no) => Promise.resolve({ data: [], error: null }).then(ok, no) }; return q; };
      window.__sbFalso = { auth, from: tabela, rpc: () => Promise.resolve({ data: null, error: { message: "Could not find the function" } }), storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }) }) } };
      window.RACdados.cliente = () => Promise.resolve(window.__sbFalso);   // o cliente único do site (js/dados.js, Fase 2 · A1)
      entrar = () => { reg.chamadas.push("entrar"); };
    });
    await pag.click("#gate-passkey");
    await pag.waitForFunction(() => __pk.chamadas.includes("entrar"), null, { timeout: 5000 });
    assert.deepEqual(await pag.evaluate(() => __pk.chamadas), ["signIn", "entrar"]);
    /* Central de quem é da casa: vê o Face ID e cadastra o seu */
    await pag.evaluate(() => { __pk.chamadas.length = 0; SB = __sbFalso; PAPEL = "casa"; EU = { id: "membro-teste", email: "casa@exemplo.invalid" }; PESSOAL = {};
      document.documentElement.classList.add("logado", "casa"); document.getElementById("gate").hidden = true; location.hash = "#seguranca"; });
    await pag.waitForSelector("#seguranca-view h3", { timeout: 20000 });
    const tela = await pag.evaluate(() => { const p = [...document.querySelectorAll("#seguranca-view .rac-card")].find((x) => (x.querySelector("h3") || {}).textContent === "Entrar com Face ID");
      return { paineis: [...document.querySelectorAll("#seguranca-view h3.rac-t-cartao")].map((x) => x.textContent), itens: [...p.querySelectorAll("li b")].map((b) => b.textContent),
        largura: document.documentElement.scrollWidth }; });
    assert.deepEqual(tela.paineis, ["Proteção da conta", "Entrar com Face ID", "Verificação em duas etapas", "Se perder o acesso"]);   // 096: a casa não recebe notificações (o painel da Entrega 5 saiu)
    assert.deepEqual(tela.itens, ["iPhone · 30/10/2026"]); assert.ok(tela.largura <= 375);
    await pag.evaluate(() => [...document.querySelectorAll("#seguranca-view button")].find((b) => b.textContent === "Cadastrar o Face ID deste aparelho").click());
    await pag.waitForFunction(() => __pk.chamadas.some((c) => c.startsWith("update")), null, { timeout: 5000 });
    await pag.waitForFunction(() => [...document.querySelectorAll("#seguranca-view li b")].some((b) => b.textContent === "iCloud Keychain"), null, { timeout: 6000 });
    /* remover pede confirmação e só mexe na passkey escolhida */
    await pag.evaluate(() => { const li = [...document.querySelectorAll("#seguranca-view li")].find((x) => /iPhone · 30\/10/.test(x.textContent)); li.querySelector("button").click(); });
    await pag.waitForFunction(() => __pk.chamadas.some((c) => c.startsWith("delete")), null, { timeout: 5000 });
    const ch = await pag.evaluate(() => __pk.chamadas);
    assert.equal(ch[0], "register"); assert.match(ch[1], /^update p2 (iPhone|Android|Windows|Mac|iPad|Este aparelho)$/); assert.equal(ch[2], "delete p1");
    assert.ok(dialogos.some((d) => /Remover “iPhone · 30\/10\/2026”/.test(d) && /senha continua valendo/.test(d)));
    assert.deepEqual(erros, [], "nenhum erro no navegador");
  } finally {
    await nav.close();
    servidor.close();
  }
});

// Painel de Produtividade num iPhone (375 px), com dados de teste simulados dentro da página (o banco não é tocado).
// Confere as quatro abas, a fonte e o período em todo quadro, rótulo fixo em toda coluna, a lata de fórmula que não conta duas vezes,
// os estados vazios e o orçamento, que só grava no botão Salvar.
test("Painel de Produtividade: 375 px, quatro abas, fontes, sem contar em dobro, vazios claros e orçamento só no Salvar", { skip: pular, timeout: 120000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const nav = await abrirNavegador();
  try {
    const ctx = await nav.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const pag = await ctx.newPage(), erros = [];
    pag.on("pageerror", (e) => erros.push("erro: " + e.message));
    pag.on("console", (m) => { if (m.type() === "error" && (m.location().url || base).startsWith(base)) erros.push("console: " + m.text()); });
    await pag.goto(base + "/");
    await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    await pag.evaluate(() => precisa(["painel"]));
    await pag.evaluate(() => {
      const hoje = hojeISO(), d = (n) => maisDias(hoje, -n), ant = maisDias(hoje.slice(0, 8) + "01", -10);
      const reg = (window.__pn = { gravacoes: [], banco: {
        compras: [{ data: d(1), categoria: "Mercearia", valor_total: 100, mercado: "Mercado A", numero: "1" }, { data: d(1), categoria: "Bebê", valor_total: 189.9, mercado: "Mercado A", numero: "1" },
          { data: ant, categoria: "Mercearia", valor_total: 80, mercado: "Mercado B", numero: "2" }],
        registros: [{ id: "r1", quem: "olivia", tipo: "outro", data: d(0), titulo: "Lata 7 aberta", dados: { custo: 189.9, compra: { id: "x" } }, criado_em: d(0) },
          { id: "r2", quem: "civic", tipo: "abastecimento", data: d(2), titulo: "Etanol", dados: { custo: 200, km: 104300 }, criado_em: d(2) }],
        lista: [{ id: "t1", item: "Trocar lâmpada", feito: true, feito_em: d(1) + "T10:00:00Z", criado: d(3) }, { id: "t2", item: "Ligar no banco", feito: false, feito_em: null, criado: d(3) }],
        orcamentos: [],
        garmin_dia: [{ data: d(1), dados: { passos: 9000, sono: { total: 25200, nota: 80 } }, atualizado: d(1) }, { data: d(2), dados: { passos: 11000 }, atualizado: d(2) }],
        garmin_ativ: [{ id: 1, inicio: d(1) + "T07:00:00", tipo: "running", dados: { distancia: 5000, duracao: 1800, nome: "Corrida" } }, { id: 2, inicio: d(9) + "T07:00:00", tipo: "walking", dados: { distancia: 3000, duracao: 2400 } }] } });
      const tabela = (nome) => { const q = { _op: "select", select: () => q, eq: (c, v) => { q._eq = [c, v]; return q; }, gte: () => q, lte: () => q, lt: () => q, in: () => q, order: () => q, limit: () => q, range: () => q, maybeSingle: () => q,
        upsert: (v, o) => { q._op = "upsert"; reg.gravacoes.push({ nome, v, o }); return q; }, insert: (v) => { q._op = "insert"; return q; }, delete: () => { q._op = "delete"; return q; },
        then: (ok, no) => Promise.resolve({ data: q._op === "select" ? (reg.banco[nome] || []).filter((r) => !q._eq || r[q._eq[0]] === q._eq[1] || nome === "lista" && q._eq[0] === "tipo").map((x) => ({ ...x })) : [], error: null }).then(ok, no) }; return q; };
      SB = { from: tabela, storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }) }) }, rpc: () => Promise.resolve({ data: null, error: null }) };
      PAPEL = "dono"; EU = { id: "dono-teste", email: "teste@exemplo.invalid" };
      PESSOAL = { exercicios: { "kaggle-py": d(4) }, sqlFeitos: { "1": d(5) }, perfilCarreira: { skills: ["sql", "powerbi"] }, projetos: [{ id: "p1", t: "Painel de vendas", atualizado: d(6) }],
        mba: { disciplinas: [{ id: "est", n: "Estatística", status: "andamento", roteiro: [{ k: "a", t: "Testes de hipótese" }, { k: "b", t: "Regressão" }], exercicios: [{ n: 1 }] }],
          aulas: [{ id: "a1", data: d(10), hora: "19:00" }, { id: "a2", data: maisDias(hoje, 20), hora: "19:00" }] },
        mbaFeito: { "est:a": d(3) } };
      document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true;
    });
    const abrir = async (hash) => { await pag.evaluate((h) => { if (location.hash === h) route(); else location.hash = h; }, hash); await pag.waitForFunction(() => document.querySelectorAll("#painel-view .panel").length >= 2 && !/Carregando/.test(document.querySelector("#painel-view").innerText), null, { timeout: 15000 }); await pag.waitForTimeout(200); };
    const estado = () => pag.evaluate(() => {
      const ps = [...document.querySelectorAll("#painel-view .panel")].slice(1);
      return { titulos: ps.map((p) => p.querySelector("h2")?.textContent), semFonte: ps.filter((p) => !p.querySelector(".pnfonte")).map((p) => p.querySelector("h2")?.textContent),
        colunasSemRotulo: [...document.querySelectorAll("#painel-view .vb")].filter((b) => !b.querySelector(".vbv")?.textContent || !b.querySelector(".vbl b")?.textContent).length,
        colunas: document.querySelectorAll("#painel-view .vb").length, largura: document.documentElement.scrollWidth,
        texto: document.querySelector("#painel-view").innerText };
    });
    for (const [hash, titulos] of [["#painel", ["Este mês", "Evolução mensal", "Comparação entre períodos", "Pendências e compromissos"]],
      ["#painel/financas", ["Indicadores de controle", "Gastos por mês", "Evolução das compras", "Categorias de despesas"]],
      ["#painel/saude", ["Frequência e consistência", "Evolução das atividades", "Histórico das métricas"]],
      ["#painel/estudos", ["MBA", "Evolução do aprendizado", "Competências", "Projetos e tarefas"]]]) {
      await abrir(hash);
      const e = await estado();
      for (const t of titulos) assert.ok(e.titulos.includes(t), `${hash}: falta o quadro ${t} (${e.titulos.join(", ")})`);
      assert.deepEqual(e.semFonte, [], `${hash}: todo quadro diz a fonte`);
      assert.ok(e.colunas > 0 && e.colunasSemRotulo === 0, `${hash}: toda coluna com valor e rótulo fixos`);
      assert.ok(e.largura <= 375, `${hash}: sem rolagem lateral (${e.largura} px)`);
      if (hash === "#painel/financas") {
        /* a lata (R$ 189,90) já está no Mercado: no período entram Mercado 369,90 (100 + 189,90 + 80) e Veículos 200, e não Olivia */
        assert.match(e.texto, /Mercado[\s\S]*R\$\s?369,90/); assert.match(e.texto, /Veículos[\s\S]*R\$\s?200,00/); assert.ok(!(await pag.evaluate(() => [...document.querySelectorAll("#painel-view .hbl")].some((x) => /Olivia/.test(x.textContent)))), "a lata não conta duas vezes (nenhuma barra da Olivia)");
        assert.match(e.texto, /Nenhum orçamento cadastrado ainda/);
      }
      if (hash === "#painel/estudos") { assert.match(e.texto, /Estatística/); assert.match(e.texto, /SQL/); assert.match(e.texto, /Painel de vendas/); }
    }
    /* toque numa coluna: o cartão destacado (racDica) aparece com o mês */
    await abrir("#painel/financas");
    await pag.evaluate(() => [...document.querySelectorAll("#painel-view .vb")].pop().click());
    const dica = await pag.evaluate(() => { const d = document.querySelector(".racdica"); return d && !d.hidden ? d.textContent : ""; });
    assert.match(dica, / de 20\d\d/);
    /* orçamento: abrir o ajuste não grava; Salvar grava só o que foi digitado */
    await pag.evaluate(() => document.querySelector("#painel-view details.famvals summary").click());
    assert.equal(await pag.evaluate(() => __pn.gravacoes.length), 0);
    await pag.fill('#painel-view input[aria-label="Orçamento de Mercearia"]', "400");
    await pag.evaluate(() => [...document.querySelectorAll("#painel-view button")].find((b) => b.textContent === "Salvar orçamentos").click());
    await pag.waitForFunction(() => __pn.gravacoes.length === 1, null, { timeout: 5000 });
    const g = await pag.evaluate(() => __pn.gravacoes[0]);
    assert.deepEqual(g, { nome: "orcamentos", v: [{ categoria: "Mercearia", valor: 400 }], o: { onConflict: "user_id,categoria" } });
    /* sem dado nenhum, os quadros avisam em vez de mostrar zero inventado */
    await pag.evaluate(() => { for (const k of Object.keys(__pn.banco)) __pn.banco[k] = []; PAINEL.cache = {}; SAUDE.dias = null; PESSOAL = {}; });
    await abrir("#painel/saude");
    assert.match((await estado()).texto, /Nenhum dado do relógio Garmin no período/);
    await abrir("#painel/financas");
    assert.match((await estado()).texto, /Nenhum gasto registrado no período/);
    assert.deepEqual(erros, [], "nenhum erro no navegador");
  } finally {
    await nav.close();
    servidor.close();
  }
});

// Veículos (docs/veiculos.md; decisões do dono de 14/12/2026): o fluxo de abastecimento no iPhone (375 px), com banco de mentira dentro da página.
// Nada vai à produção: o registro da NMax é a fixture de teste. Confere obrigatórios (veículo, data, combustível, litros, total), preço calculado,
// km e tanque opcionais, toque duplo, repetido forte e fraco ("Salvar mesmo assim"), Apagar, Informar km, edição, sem internet, o topo com o
// gráfico, a IA escondida sem leitura real e, com leitura real, preenchendo só o vazio sem gravar; a Fernanda (casa) usando e o Painel.
test("Veículos: 375 px, obrigatórios, preço calculado, km e tanque opcionais, toque duplo, repetidos, apagar, informar km, edição, sem internet, topo, IA real só preenche, casa e Painel", { skip: pular, timeout: 180000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`, prints = process.env.AB_PRINTS;
  const FX = JSON.parse(fs.readFileSync(path.join(raiz, "tests/fixtures/veiculos/nmax-2026-10-31.json"), "utf8")).registro;
  const nav = await abrirNavegador();
  try {
    const ctx = await nav.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const pag = await ctx.newPage(), erros = [];
    pag.on("pageerror", (e) => erros.push("erro: " + e.message));
    pag.on("console", (m) => { if (m.type() === "error" && (m.location().url || base).startsWith(base)) erros.push("console: " + m.text()); });
    const foto = async (nome) => { if (prints) await pag.screenshot({ path: path.join(prints, nome + ".png"), fullPage: true }); };
    await pag.goto(base + "/");
    await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    await pag.evaluate(() => precisa(["familia", "painel"]));
    await pag.evaluate(() => {
      const hoje = hojeISO(), d = (n) => maisDias(hoje, -n);
      const B = (window.__ab = { gravacoes: [], envios: [], ia: [], banco: {
        registros: [{ id: "km1", quem: "moto", tipo: "outro", data: d(3), titulo: "Quilometragem", dados: { km: 18172 }, arquivos: [], criado_em: d(3) + "T10:00:00Z" },
          { id: "c-ant1", quem: "civic", tipo: "abastecimento", data: d(40), titulo: "Etanol", valor: "Posto A", dados: { km: 103900, litros: 38, precoLitro: 4.2, custo: 159.6, combustivel: "etanol" }, arquivos: [], criado_em: d(40) + "T10:00:00Z" },
          { id: "c-ant2", quem: "civic", tipo: "abastecimento", data: d(20), titulo: "Etanol", valor: "Posto A", dados: { km: 104308, litros: 36, precoLitro: 4.3, custo: 154.8, combustivel: "etanol" }, arquivos: [], criado_em: d(20) + "T10:00:00Z" },
          { id: "c-rev", quem: "civic", tipo: "revisao", data: d(15), titulo: "Revisão", dados: { custo: 650, km: 104400 }, arquivos: [], criado_em: d(15) + "T10:00:00Z" }],
        compras: [], lista: [], orcamentos: [], garmin_dia: [], garmin_ativ: [] } });
      const casa = (r, f) => f.every(([c, v]) => r[c] === v);
      const tabela = (nome) => { const q = { _op: "select", _f: [], _single: false,
        select: () => q, eq: (c, v) => { q._f.push([c, v]); return q; }, order: () => q, gte: () => q, lte: () => q, lt: () => q, in: () => q, limit: () => q, range: () => q, or: () => q,
        single: () => { q._single = true; return q; }, maybeSingle: () => { q._single = true; return q; },
        insert: (v) => { q._op = "insert"; q._v = v; return q; }, update: (v) => { q._op = "update"; q._v = v; return q; }, upsert: (v) => { q._op = "upsert"; q._v = v; return q; }, delete: () => { q._op = "delete"; return q; },
        then: (ok, no) => { const T = (B.banco[nome] = B.banco[nome] || []); let data = null, error = null;
          if (q._op === "select") data = T.filter((r) => casa(r, q._f)).map((x) => JSON.parse(JSON.stringify(x)));
          else if (q._op === "insert") { if (q._v.id && T.some((r) => r.id === q._v.id)) error = { code: "23505", message: "duplicate key value" };
            else { const r = { arquivos: [], criado_em: new Date().toISOString(), ...JSON.parse(JSON.stringify(q._v)) }; if (!r.id) r.id = "novo-" + T.length; T.push(r); B.gravacoes.push({ op: "insert", nome, v: q._v }); data = [r]; } }
          else if (q._op === "update") { const rs = T.filter((r) => casa(r, q._f)); rs.forEach((r) => Object.assign(r, JSON.parse(JSON.stringify(q._v)))); B.gravacoes.push({ op: "update", nome, f: q._f, v: q._v }); data = rs; }
          else if (q._op === "delete") { B.banco[nome] = T.filter((r) => !casa(r, q._f)); B.gravacoes.push({ op: "delete", nome, f: q._f }); data = []; }
          else { B.gravacoes.push({ op: q._op, nome }); data = []; }
          if (q._single && data) data = data[0] || null;
          return Promise.resolve({ data, error }).then(ok, no); } }; return q; };
      /* o servidor de IA de mentira responde o que o teste puser em B.iaResp (DEMO por padrão) e guarda o que o site pediu (o site nunca pede o modo) */
      SB = { from: tabela, rpc: () => Promise.resolve({ data: null, error: null }),
        storage: { from: () => ({ upload: (p) => { B.envios.push(p); return Promise.resolve({ data: { path: p }, error: null }); }, createSignedUrls: (ps) => Promise.resolve({ data: ps.map((p) => ({ path: p, signedUrl: "data:image/png;base64,iVBORw0KGgo=" })), error: null }), remove: () => Promise.resolve({ data: [], error: null }), list: () => Promise.resolve({ data: [], error: null }) }) },
        functions: { invoke: (nome, o) => { B.ia.push({ nome, corpo: JSON.parse(JSON.stringify((o && o.body) || {})) }); return Promise.resolve({ error: null, data: B.iaResp || { ok: true, versao: 1, modo: "DEMO", estado: "demo", mensagem: "DEMONSTRAÇÃO", avisos: [], resultado: { veiculo: "moto", data: null, km: 0, litros: 1, preco_litro: 1, total: 1, combustivel: "gasolina", posto: "POSTO DEMONSTRAÇÃO", alertas: [], _demo: true } } }); } } };
      PAPEL = "dono"; EU = { id: "dono-teste", email: "teste@exemplo.invalid" }; DONO = "dono-teste"; PESSOAL = {};
      try { localStorage.removeItem("rac-veic"); } catch (e) {}
      document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true;
    });
    const ir = async (hash, sel) => { await pag.evaluate((h) => { if (location.hash === h) route(); else location.hash = h; }, hash); await pag.waitForSelector(sel, { timeout: 15000 }); await pag.waitForTimeout(250); };
    const largura = () => pag.evaluate(() => document.documentElement.scrollWidth);
    const botao = (txt) => pag.evaluate((t) => { const b = [...document.querySelectorAll("#veiculos-view button")].find((x) => x.textContent.trim() === t && !x.closest("[hidden]") && !x.hidden); if (!b) throw new Error("sem o botão " + t); b.click(); }, txt);
    const temBotao = (txt) => pag.evaluate((t) => [...document.querySelectorAll("#veiculos-view button")].some((x) => x.textContent.trim() === t && !x.closest("[hidden]") && !x.hidden), txt);
    const status = () => pag.evaluate(() => [...document.querySelectorAll("#veiculos-view .abconf > p[role=status]")].pop().textContent);
    const faltaTxt = () => pag.evaluate(() => document.querySelector("#veiculos-view .abconf .abfalta").textContent);
    const salvarDesligado = () => pag.evaluate(() => [...document.querySelectorAll("#veiculos-view .abconf button")].find((x) => /^Salvar (abastecimento|alterações)$/.test(x.textContent)).disabled);
    const conf = (rot) => pag.locator("#veiculos-view .abconf").getByLabel(rot, { exact: true });
    const maisDetalhes = () => pag.evaluate(() => { const d = document.querySelector("#veiculos-view .abconf details.rac-recolher"); d.open = true; });
    const preencher = async (v) => { for (const [k, x] of Object.entries(v)) { if (/^(Preço por litro|Forma de pagamento|Posto|Hora|Observações)/.test(k)) await maisDetalhes(); await conf(k).fill(x); } };
    const valores = () => pag.evaluate(() => [...document.querySelectorAll("#veiculos-view .abconf input:not([type=file]):not([type=date]):not([type=hidden]), #veiculos-view .abconf textarea")].map((i) => i.value));
    const ins = () => pag.evaluate(() => __ab.gravacoes.filter((g) => g.op === "insert"));
    const grav = () => pag.evaluate(() => __ab.gravacoes.length);
    const ultima = () => pag.evaluate(() => __ab.gravacoes[__ab.gravacoes.length - 1]);
    const linha = (id) => `#veiculos-view .abhist li[data-reg="${id}"]`;
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
    const ontem = await pag.evaluate(() => maisDias(hojeISO(), -1)), hoje = await pag.evaluate(() => hojeISO());
    const nmax = { "Data": ontem, "Quilometragem (opcional)": "18181", "Litros": "4,581", "Total pago (R$)": "29,27", "Preço por litro (R$)": "6,39", "Forma de pagamento": FX.dados.pagamento, "Posto": FX.valor };

    /* 1. moto sem abastecimento: o topo mostra o estado vazio; formulário novo com a data de hoje, nenhum número preenchido, Salvar desligado */
    await ir("#veiculos/moto", "#veiculos-view .famhead");
    assert.match(await pag.evaluate(() => document.querySelector("#veiculos-view .veictopo").innerText), /Nenhum abastecimento ainda/);
    await botao("Abastecer");
    await pag.waitForSelector("#veiculos-view .abconf");
    assert.ok((await valores()).every((v) => v === ""), "nenhum número vem preenchido");
    assert.equal(await conf("Data").inputValue(), hoje, "data de hoje");
    assert.equal(await conf("Combustível").inputValue(), "", "sem histórico, o combustível fica para escolher");
    assert.equal(await pag.evaluate(() => document.querySelector('#veiculos-view .abveic .rac-chip[aria-pressed="true"]').textContent), "Moto", "o veículo da tela");
    assert.equal(await salvarDesligado(), true);
    assert.match(await faltaTxt(), /combustível/i); assert.match(await faltaTxt(), /litros/); assert.match(await faltaTxt(), /total/);
    /* sem leitura real configurada: o botão de IA não aparece e não há texto de demonstração */
    await pag.waitForTimeout(200);
    assert.equal(await temBotao("Ler as fotos com IA"), false, "IA escondida sem leitura real");
    assert.ok(!/DEMONSTRAÇÃO|Colar a resposta/.test(await pag.evaluate(() => document.querySelector("#veiculos-view").innerText)));
    assert.ok((await largura()) <= 375, "formulário sem rolagem lateral");
    /* 2. só o mínimo: litros, total e combustível; o preço aparece como conta (sem ser gravado); fotos não apagam o que foi digitado */
    await preencher({ "Litros": "4,581", "Total pago (R$)": "29,27" });
    await conf("Combustível").selectOption("gasolina comum");
    assert.equal(await salvarDesligado(), false, "km, tanque e fotos são opcionais"); assert.match(await faltaTxt(), /Pronto para salvar/);
    assert.match(await pag.evaluate(() => document.querySelector("#veiculos-view .abpreco").textContent), /R\$ 6,389 \(total ÷ litros\)/);
    assert.match(await pag.evaluate(() => document.querySelector("#veiculos-view .abaviso").textContent), /Sem a quilometragem/);
    await pag.setInputFiles('#veiculos-view input[aria-label="Fotos do abastecimento"]', [{ name: "painel.png", mimeType: "image/png", buffer: png }, { name: "bomba.png", mimeType: "image/png", buffer: png }]);
    assert.equal(await conf("Litros").inputValue(), "4,581", "escolher as fotos não apaga"); assert.equal(await conf("Total pago (R$)").inputValue(), "29,27");
    for (const [campo, valor, motivo] of [["Litros", "0", /litros/], ["Total pago (R$)", "", /total/]]) {
      await conf(campo).fill(valor);
      assert.equal(await salvarDesligado(), true, `${campo}=${valor} desliga o Salvar`); assert.match(await faltaTxt(), motivo);
      await conf(campo).fill(campo === "Litros" ? "4,581" : "29,27");
    }
    /* 3. completa como a fixture (km, tanque, preço da bomba, pagamento e posto em Mais detalhes) e toque duplo: um registro só, com o id da tela e as fotos */
    await preencher(nmax); await botao("Completei o tanque");
    assert.match(await pag.evaluate(() => document.querySelector("#veiculos-view .abpreco").textContent), /R\$ 6,39 \(anotado\)/);
    assert.equal(await salvarDesligado(), false);
    await foto("1-conferencia");
    await pag.evaluate(() => { const b = [...document.querySelectorAll("#veiculos-view .abconf button")].find((x) => x.textContent === "Salvar abastecimento"); b.click(); b.click(); });
    await pag.waitForFunction(() => document.querySelector("#veiculos-view .abhist"), null, { timeout: 10000 });
    const i1 = await ins();
    assert.equal(i1.length, 1, "toque duplo grava uma vez");
    assert.ok(/^[0-9a-f-]{36}$/.test(i1[0].v.id), "o id nasce na tela");
    assert.deepEqual({ ...i1[0].v.dados }, { ...FX.dados, itensCusto: [["4,581 l de gasolina comum", 29.27]] });
    assert.deepEqual([i1[0].v.quem, i1[0].v.tipo, i1[0].v.data, i1[0].v.valor], ["moto", "abastecimento", ontem, FX.valor]);
    assert.equal(await pag.evaluate(() => __ab.envios.length), 2, "as duas fotos foram junto");
    /* 4. topo e histórico: gasto, último abastecimento, consumo ainda sem base (sem número inventado), gráfico de 12 meses com rótulo em cada barra */
    const topo = await pag.evaluate(() => { const t = document.querySelector("#veiculos-view .veictopo"); return { txt: t.innerText, barras: t.querySelectorAll(".vb").length, semRotulo: [...t.querySelectorAll(".vb")].filter((b) => !b.querySelector(".vbl b")?.textContent).length }; });
    assert.match(topo.txt, /Último abastecimento/i); assert.match(topo.txt, /R\$\s?29,27/); assert.match(topo.txt, /Consumo médio\s*—/i);
    assert.equal(topo.barras, 12, "12 meses no gráfico"); assert.equal(topo.semRotulo, 0);
    const hist = await pag.evaluate(() => document.querySelector("#veiculos-view .abhistcard").innerText);
    assert.match(hist, /18\.181 km/); assert.match(hist, /4,581 l/); assert.match(hist, /R\$\s?29,27/); assert.match(hist, /Referência para o próximo tanque cheio/);
    assert.ok(!/km\/l/.test(hist), "sem consumo inventado");
    assert.ok((await largura()) <= 375, "topo e histórico sem rolagem lateral");
    await foto("2-topo-historico");
    /* 5. o mesmo abastecimento de novo (mesma km): não grava e não oferece "Salvar mesmo assim" */
    await botao("Abastecer"); await pag.waitForSelector("#veiculos-view .abconf");
    assert.equal(await conf("Combustível").inputValue(), "gasolina comum", "o último combustível usado vem escolhido");
    await preencher(nmax); await botao("Completei o tanque"); await botao("Salvar abastecimento");
    await pag.waitForFunction(() => /já está lançado/.test([...document.querySelectorAll("#veiculos-view .abconf > p[role=status]")].pop().textContent), null, { timeout: 5000 });
    assert.equal((await ins()).length, 1, "repetido pela km não grava");
    assert.equal(await temBotao("Salvar mesmo assim"), false);
    await conf("Quilometragem (opcional)").fill("");
    /* 6. só o mesmo valor (sem km): pergunta; "Salvar mesmo assim" grava; depois a linha abre a edição e Apagar (dois toques) remove */
    await botao("Salvar abastecimento");
    await pag.waitForFunction(() => /Parece repetido/.test([...document.querySelectorAll("#veiculos-view .abconf > p[role=status]")].pop().textContent), null, { timeout: 5000 });
    assert.equal((await ins()).length, 1);
    await botao("Salvar mesmo assim");
    await pag.waitForFunction(() => __ab.gravacoes.filter((g) => g.op === "insert").length === 2, null, { timeout: 5000 });
    const dup = (await ins())[1].v.id;
    await pag.waitForSelector(linha(dup));
    await pag.evaluate((s) => document.querySelector(s + " .grow b").click(), linha(dup));
    await pag.waitForSelector("#veiculos-view .abconf");
    await botao("Apagar");
    assert.equal(await pag.evaluate(() => __ab.gravacoes.filter((g) => g.op === "delete").length), 0, "o primeiro toque só arma");
    await botao("Toque de novo para apagar");
    await pag.waitForFunction(() => __ab.gravacoes.some((g) => g.op === "delete"), null, { timeout: 5000 });
    assert.deepEqual((await ultima()).f, [["id", dup]], "apaga só aquele");
    await pag.waitForSelector("#veiculos-view .abhist");
    assert.equal(await pag.evaluate((s) => !!document.querySelector(s), linha(dup)), false);
    /* 7. sem internet: avisa e não grava; com a internet de volta, grava sem km e sem tanque (só os obrigatórios), sem fotos */
    await botao("Abastecer"); await pag.waitForSelector("#veiculos-view .abconf");
    await preencher({ "Litros": "2", "Total pago (R$)": "12,78" });
    const antes = await grav();
    await ctx.setOffline(true);
    await botao("Salvar abastecimento");
    assert.match(await status(), /Sem internet: nada foi salvo/);
    await ctx.setOffline(false);
    assert.equal(await grav(), antes, "nada gravado sem internet");
    await botao("Salvar abastecimento");
    await pag.waitForFunction(() => __ab.gravacoes.filter((g) => g.op === "insert").length === 3, null, { timeout: 5000 });
    const i3 = (await ins())[2].v;
    assert.deepEqual([i3.data, i3.dados.km, i3.dados.litros, i3.dados.custo, i3.dados.tanque, i3.dados.precoLitro, i3.dados.origem, i3.dados.combustivel], [hoje, undefined, 2, 12.78, undefined, undefined, "manual", "gasolina comum"], "o preço calculado não é gravado");
    assert.equal(await pag.evaluate(() => __ab.envios.length), 2, "sem fotos, nada enviado");
    /* 8. Informar km na linha "sem km": menor que a anterior pede confirmação; o valor certo grava só a km, com versão */
    await pag.waitForSelector(linha(i3.id) + " .absemkm");
    await pag.evaluate((s) => [...document.querySelectorAll(s + " button")].find((b) => b.textContent === "Informar km").click(), linha(i3.id));
    await pag.locator(linha(i3.id) + " .abkm input").fill("18100");
    const g8 = await grav();
    await pag.evaluate((s) => [...document.querySelectorAll(s + " .abkm button")].find((b) => b.textContent === "Salvar km").click(), linha(i3.id));
    assert.match(await pag.evaluate((s) => document.querySelector(s + " .abkm [role=status]").textContent, linha(i3.id)), /menor que a anotada/);
    assert.equal(await grav(), g8, "a km fora da ordem não grava no primeiro toque");
    await pag.locator(linha(i3.id) + " .abkm input").fill("18290");
    await pag.evaluate((s) => [...document.querySelectorAll(s + " .abkm button")].find((b) => b.textContent === "Salvar km").click(), linha(i3.id));
    await pag.waitForFunction((n) => __ab.gravacoes.length === n + 1, g8, { timeout: 5000 });
    const km8 = await ultima();
    assert.deepEqual(km8.f, [["id", i3.id]]); assert.equal(km8.v.dados.km, 18290); assert.equal(km8.v.dados.litros, 2); assert.equal(km8.v.dados.versoes.length, 1);
    await pag.waitForSelector("#veiculos-view .abhist");
    /* 9. edição do primeiro (tocando a linha): 4,581 l como estão; mesmo registro, atualizadoEm e a versão anterior guardada */
    await pag.evaluate((s) => document.querySelector(s + " .grow b").click(), linha(i1[0].v.id));
    await pag.waitForSelector("#veiculos-view .abconf");
    assert.equal(await conf("Litros").inputValue(), "4,581");
    assert.equal(await salvarDesligado(), false, "registro completo pode ser salvo");
    await conf("Forma de pagamento").fill("Crédito Mastercard (corrigido)");
    const g0 = await grav();
    await botao("Salvar alterações");
    await pag.waitForFunction((n) => __ab.gravacoes.length === n + 1, g0, { timeout: 5000 });
    const ed = await ultima();
    assert.equal(ed.op, "update"); assert.deepEqual(ed.f, [["id", i1[0].v.id]], "atualiza o mesmo registro");
    assert.equal(ed.v.dados.litros, 4.581); assert.equal(ed.v.dados.pagamento, "Crédito Mastercard (corrigido)"); assert.ok(ed.v.dados.atualizadoEm);
    assert.equal(ed.v.dados.versoes.length, 1); assert.equal(ed.v.dados.versoes[0].pagamento, "Crédito Mastercard");
    assert.ok(!("criado_em" in ed.v), "a data de lançamento não muda");
    assert.equal((await ins()).length, 3, "editar não cria outro");
    /* 10. Civic: registros antigos sem tanque não pedem marcação; o último combustível (etanol) vem escolhido */
    await ir("#veiculos/civic", "#veiculos-view .abhist");
    const hc = await pag.evaluate(() => document.querySelector("#veiculos-view .abhistcard").innerText);
    assert.match(hc, /Completei o tanque/); assert.ok(!/tanque \?|Informar tanque/.test(hc));
    await botao("Abastecer"); await pag.waitForSelector("#veiculos-view .abconf");
    assert.equal(await conf("Combustível").inputValue(), "etanol");
    await botao("Cancelar");
    /* 11. Painel → Finanças: combustível, consumo e despesas dos veículos, com fonte; combustível separado da manutenção */
    await pag.evaluate(() => { PAINEL.cache = {}; });
    await ir("#painel/financas", "#painel-view .pnfonte");
    await pag.waitForFunction(() => !/Carregando/.test(document.querySelector("#painel-view").innerText), null, { timeout: 15000 });
    const pn = await pag.evaluate(() => { const ps = [...document.querySelectorAll("#painel-view .panel")].slice(1);
      return { titulos: ps.map((p) => p.querySelector("h2")?.textContent), semFonte: ps.filter((p) => !p.querySelector(".pnfonte")).map((p) => p.querySelector("h2")?.textContent),
        semRotulo: [...document.querySelectorAll("#painel-view .vb")].filter((b) => !b.querySelector(".vbv")?.textContent || !b.querySelector(".vbl b")?.textContent).length, texto: document.querySelector("#painel-view").innerText }; });
    for (const t of ["Combustível", "Consumo e custo por km", "Despesas dos veículos"]) assert.ok(pn.titulos.includes(t), "falta o quadro " + t);
    assert.deepEqual(pn.semFonte, []); assert.equal(pn.semRotulo, 0);
    assert.match(pn.texto, /Veículos · Combustível/); assert.match(pn.texto, /Veículos · Manutenção/); assert.match(pn.texto, /Civic · Manutenção/);
    assert.match(pn.texto, /Moto · Combustível[\s\S]*R\$\s?42,05/, "moto: 29,27 + 12,78, cada um uma vez (o repetido apagado não conta)");
    assert.ok((await largura()) <= 375, "Painel sem rolagem lateral");
    await foto("3-painel");
    /* 12. a Fernanda (papel casa) usa Veículos; com a leitura real ligada para a casa, o botão de IA aparece e a leitura só preenche o vazio, sem gravar */
    await pag.evaluate(() => { PAPEL = "casa"; VEIC_IA = null; __ab.banco.ia_config = [{ modo: "REAL", acoes_reais: ["abastecimento.interpretar"], acoes_casa: ["abastecimento.interpretar"], acoes_reais_casa: ["abastecimento.interpretar"] }];
      __ab.iaResp = { ok: true, versao: 1, modo: "REAL", estado: "ok", mensagem: "", avisos: [], resultado: { veiculo: "carro", data: null, hora: "10:15", km: 18400, litros: 4, preco_litro: null, total: 26, combustivel: "gasolina aditivada", posto: "Posto X", alertas: [] } }; });
    await ir("#veiculos/moto", "#veiculos-view .famhead");
    await botao("Abastecer"); await pag.waitForSelector("#veiculos-view .abconf");
    await pag.waitForFunction(() => [...document.querySelectorAll("#veiculos-view .abia button")].some((b) => !b.closest("[hidden]")), null, { timeout: 5000 });
    await conf("Litros").fill("3");
    await botao("Ler as fotos com IA");
    assert.match(await pag.evaluate(() => document.querySelector("#veiculos-view .abia [role=status]").textContent), /Escolha uma foto/);
    await pag.setInputFiles('#veiculos-view input[aria-label="Fotos do abastecimento"]', { name: "bomba.png", mimeType: "image/png", buffer: png });
    const gIA = await grav();
    await botao("Ler as fotos com IA");
    await pag.waitForFunction(() => /Lido pela IA/.test(document.querySelector("#veiculos-view .abia [role=status]").textContent), null, { timeout: 8000 });
    assert.equal(await conf("Litros").inputValue(), "3", "o que a pessoa digitou fica");
    assert.equal(await conf("Total pago (R$)").inputValue(), "26,00"); assert.equal(await conf("Quilometragem (opcional)").inputValue(), "18400");
    assert.equal(await conf("Preço por litro (R$)").inputValue(), "", "preço não lido não é calculado no campo");
    assert.equal(await conf("Combustível").inputValue(), "gasolina comum", "o combustível escolhido fica; a diferença é mostrada");
    const dif = await pag.evaluate(() => document.querySelector("#veiculos-view .abdif").innerText);
    assert.match(dif, /parece ser do Civic/); assert.match(dif, /litros/); assert.match(dif, /gasolina aditivada/);
    assert.equal(await pag.evaluate(() => document.querySelector('#veiculos-view .abveic .rac-chip[aria-pressed="true"]').textContent), "Moto", "o veículo só troca se a pessoa pedir");
    await botao("Usar os valores da foto");
    assert.equal(await conf("Litros").inputValue(), "4,00"); assert.equal(await conf("Combustível").inputValue(), "gasolina aditivada");
    assert.equal(await grav(), gIA, "a IA não gravou nada");
    assert.ok((await largura()) <= 375, "formulário da casa sem rolagem lateral");
    await foto("4-ia-casa");
    await botao("Cancelar");
    await pag.evaluate(() => { location.hash = "#painel"; });
    await pag.waitForTimeout(400);
    assert.equal(await pag.evaluate(() => document.getElementById("painel").hidden), true, "casa não vê o Painel");
    /* 13. o site fez um único pedido, à rac-ia, sem modo no corpo (quem decide é o servidor), com a foto e sem texto */
    const ia = await pag.evaluate(() => __ab.ia);
    assert.equal(ia.length, 1); assert.equal(ia[0].nome, "rac-ia"); assert.equal(ia[0].corpo.acao, "abastecimento.interpretar");
    assert.ok(!("modo" in ia[0].corpo) && !/REAL/.test(JSON.stringify(ia[0].corpo)), "o pedido não pede REAL");
    assert.equal(ia[0].corpo.entrada.texto, ""); assert.equal(ia[0].corpo.entrada.imagens.length, 1);
    assert.deepEqual(erros, [], "nenhum erro no navegador");
  } finally {
    await nav.close();
    servidor.close();
  }
});

// Aviso de e-mail novo (Web Push) com o app JÁ ABERTO na página inicial, no site de verdade (Chromium, banco e serviço simulados dentro da página):
// a mensagem "rac-abrir" do service worker leva ao Inbox e abre DIRETO a leitura da mensagem do ID, a página responde "rac-ack" e o endereço volta ao da lista.
test("Inbox: o aviso de e-mail novo abre direto a leitura da mensagem (app aberto na página inicial) e confirma ao service worker", { skip: pular, timeout: 90000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`, nav = await abrirNavegador();
  try {
    const pag = await nav.newPage({ viewport: { width: 390, height: 844 } }), erros = [];
    pag.on("pageerror", (e) => erros.push("erro: " + e.message));
    await pag.goto(base + "/#inicio"); await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    const C = "aaaaaaaa-0000-4000-8000-000000000001", P = "bbbbbbbb-0000-4000-8000-000000000001", M = "dddddddd-0000-4000-8000-000000000002";
    await pag.evaluate(([C, P]) => {
      const msg = (n) => ({ id: "dddddddd-0000-4000-8000-00000000000" + n, conta_id: C, pasta_id: P, uid: n, uidvalidity: 7, recebida_em: new Date().toISOString(), assunto: "Assunto " + n, remetente_nome: "Ana " + n, remetente_endereco: "a" + n + "@x.co", destinatarios: [], lida: false, sinalizada: false, respondida: false, tamanho: 1, anexo_provavel: false });
      const dados = { inbox_contas: [{ id: C, apelido: "Pessoal", endereco: "p@icloud.example", estado: "conectada", provedor: "icloud" }], inbox_pastas: [{ id: P, conta_id: C, nome_externo: "INBOX", nome_exibicao: "INBOX", uso: "entrada", total: 3, nao_lidas: 3 }], inbox_credenciais: [{ conta_id: C, estado: "ativa" }], inbox_sincronizacao: [], inbox_mensagens_ref: [msg(1), msg(2), msg(3)] };
      const tabela = (t) => { const q = { select: () => q, order: () => q, limit: () => q, range: () => q, eq: () => q, then: (ok, no) => Promise.resolve({ data: dados[t] || [], error: null }).then(ok, no) }; return q; };
      window.__chamadas = []; window.__acks = [];
      SB = { auth: { getSession: () => Promise.resolve({ data: { session: null } }), mfa: {} }, from: tabela, rpc: () => Promise.resolve({ data: null, error: { message: "x" } }), storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }) }) },
        functions: { invoke: (n, o) => { __chamadas.push(o.body); return Promise.resolve({ data: { ok: true, mensagem: { texto: "Corpo do e-mail", formato: "texto", truncado: false, anexos: [] } }, error: null }); } } };
      PAPEL = "dono"; EU = { id: "u1", email: "dono@exemplo.invalid" }; PESSOAL = {};
      document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true; location.hash = "#inicio"; route();
    }, [C, P]);
    await pag.waitForTimeout(400);
    /* o service worker avisa a página; o "source" falso registra a confirmação */
    await pag.evaluate(([base, C, P, M]) => { const canal = new MessageChannel(); canal.port2.onmessage = (m) => __acks.push(m.data.tipo); const ev = new MessageEvent("message", { data: { tipo: "rac-abrir", url: base + "/#inbox/" + C + "/" + P + "/" + M }, source: canal.port1 }); navigator.serviceWorker.dispatchEvent(ev); }, [base, C, P, M]);
    await pag.waitForFunction(() => typeof INBX !== "undefined" && INBX.painel === "leitura" && INBX.leit && INBX.leit.estado === "ok", null, { timeout: 15000 });
    await pag.waitForFunction(() => __acks.length === 1, null, { timeout: 5000 });
    const r = await pag.evaluate(() => ({ secao: document.documentElement.getAttribute("data-sec"), msg: INBX.msg, chamadas: __chamadas, acks: __acks, hash: location.hash, texto: document.querySelector(".inb-leitura").textContent }));
    assert.equal(r.secao, "inbox"); assert.equal(r.msg, M); // a atualização automática do Inbox aberto (Lote 1, 05/12/2026) também sincroniza a caixa: só leitura; nada que altere (organizar, enviar) pode sair do aviso
    const alteram = r.chamadas.filter((c) => !["ler_mensagem", "sincronizar_pasta", "listar_pastas"].includes(c.operacao));
    assert.deepEqual(alteram, [], "abrir pelo aviso não altera nada no provedor");
    assert.deepEqual(r.chamadas.filter((c) => c.operacao === "ler_mensagem"), [{ operacao: "ler_mensagem", conta_id: C, pasta_id: P, uid: 2 }]); assert.deepEqual(r.acks, ["rac-ack"]);
    assert.equal(r.hash, "#inbox/" + C + "/" + P, "o endereço volta ao da lista"); assert.ok(r.texto.includes("Assunto 2") && r.texto.includes("Corpo do e-mail"));
    /* a atualização automática ao voltar ao site redesenha a rota (atuPadrao → route): NÃO pode fechar a leitura recém-aberta nem refazer a abertura */
    await pag.evaluate(() => { __chamadas.length = 0; return atuPadrao(null); }); await pag.waitForTimeout(600);
    const dep = await pag.evaluate(() => ({ painel: INBX.painel, msg: INBX.msg, chamadas: __chamadas.length, hash: location.hash }));
    assert.deepEqual([dep.painel, dep.msg], ["leitura", M], "a atualização automática não fecha a mensagem aberta"); assert.equal(dep.hash, "#inbox/" + C + "/" + P);
    /* o roteador registrou o RESULTADO (não só o recebimento do aviso) */
    const ab = await pag.evaluate(async () => { const c = await caches.open("rac-dados"), r = await c.match(new URL("__rac-aberto", location.href).href); return r ? await r.json() : null; });
    assert.equal(ab && ab.ok, true, "notifAbriu(true): a mensagem foi aberta pelo roteador");
    assert.deepEqual(erros, [], "nenhum erro no navegador");
  } finally { await nav.close(); servidor.close(); }
});

// Inbox · "Adicionar conta" (16/11/2026). Causa do defeito no iPhone: o botão fica na lateral, que no celular é uma camada FIXA em tela cheia (painel "caixas"); o formulário era desenhado na página, POR BAIXO dela,
// e ficava coberto (existia no DOM, mas o usuário não o via). Só um navegador de verdade enxerga isso (elementFromPoint): o teste confere nos dois tamanhos que o formulário fica visível e clicável,
// que o que foi digitado sobrevive a nova renderização, que fecha pelo Cancelar e pelo botão, e que nada dá erro de JavaScript.
test("Inbox: Adicionar conta abre um formulário VISÍVEL (390 px e 1440 px), mantém o digitado, fecha e não dá erro", { skip: pular, timeout: 120000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`, nav = await abrirNavegador();
  try {
    for (const [rotulo, viewport] of [["iPhone 390", { width: 390, height: 844 }], ["desktop 1440", { width: 1440, height: 900 }]]) {
      const pag = await nav.newPage({ viewport }), erros = [];
      pag.on("pageerror", (e) => erros.push("erro: " + e.message));
      pag.on("console", (m) => { if (m.type() === "error" && (m.location().url || base).startsWith(base)) erros.push("console: " + m.text()); });
      await pag.goto(base + "/#inicio"); await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
      await pag.evaluate(() => {
        const C = "aaaaaaaa-0000-4000-8000-000000000001", P = "bbbbbbbb-0000-4000-8000-000000000001", ins = [];
        const dados = { inbox_contas: [{ id: C, apelido: "Pessoal", endereco: "p@icloud.example", estado: "conectada", provedor: "icloud" }], inbox_pastas: [{ id: P, conta_id: C, nome_externo: "INBOX", nome_exibicao: "INBOX", uso: "entrada", total: 0, nao_lidas: 0 }], inbox_credenciais: [{ conta_id: C, estado: "ativa" }] };
        const tabela = (t) => { const q = { select: () => q, order: () => q, limit: () => q, range: () => q, eq: () => q, insert: (l) => { ins.push([t, l]); return q; }, then: (ok, no) => Promise.resolve({ data: dados[t] || [], error: null }).then(ok, no) }; return q; };
        window.__inseridos = ins;
        SB = { auth: { getSession: () => Promise.resolve({ data: { session: null } }), mfa: {} }, from: tabela, rpc: () => Promise.resolve({ data: null, error: { message: "x" } }), storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }) }) }, functions: { invoke: () => Promise.resolve({ data: { ok: true }, error: null }) } };
        PAPEL = "dono"; EU = { id: "u1", email: "dono@exemplo.invalid" }; PESSOAL = {};
        document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true; location.hash = "#inbox"; route();
      });
      await pag.waitForSelector(".inb-janela", { timeout: 10000 });
      /* o formulário está de fato na tela: o elemento no ponto central do campo é o próprio campo (não a camada lateral) */
      const visivel = () => pag.evaluate(() => { const f = document.getElementById("inb-apelido"); if (!f) return { noDOM: false }; f.scrollIntoView({ block: "center" }); const r = f.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { noDOM: true, visivel: !!e && (e === f || f.contains(e)), coberto: e ? (e.closest(".inb-lateral") ? "lateral" : e.tagName) : null, painel: INBX.painel }; });
      const abrir = async () => { if (viewport.width < 900) await pag.click('button[aria-label="Caixas"]'); await pag.locator("button.inb-link", { hasText: "Adicionar conta" }).click(); await pag.waitForTimeout(150); };
      assert.deepEqual(await pag.evaluate(() => !!document.getElementById("inb-apelido")), false, rotulo + ": começa fechado");
      await abrir(); const v1 = await visivel();
      assert.deepEqual([v1.noDOM, v1.visivel, v1.painel], [true, true, "lista"], rotulo + ": o formulário abre VISÍVEL (coberto por: " + v1.coberto + ")");
      /* campos funcionam, e uma nova renderização no meio não apaga o digitado */
      await pag.fill("#inb-apelido", "Trabalho"); await pag.fill("#inb-endereco", "t@icloud.example"); await pag.selectOption("#inb-prov", "icloud");
      await pag.evaluate(() => { inboxDesenhar(); inboxDesenhar(); });
      assert.deepEqual(await pag.evaluate(() => [document.getElementById("inb-apelido").value, document.getElementById("inb-endereco").value, document.getElementById("inb-prov").value]), ["Trabalho", "t@icloud.example", "icloud"], rotulo + ": o digitado sobrevive à renderização");
      /* fecha pelo Cancelar; reabre e fecha pelo próprio botão */
      await pag.getByRole("button", { name: "Cancelar" }).click();
      assert.equal(await pag.evaluate(() => !!document.getElementById("inb-apelido")), false, rotulo + ": Cancelar fecha");
      await abrir(); assert.equal((await visivel()).visivel, true, rotulo + ": reabre visível");
      await abrir(); assert.equal(await pag.evaluate(() => !!document.getElementById("inb-apelido")), false, rotulo + ": o botão alterna e fecha");
      /* cadastro pelo fluxo existente: só a linha validada vai ao Supabase */
      await abrir(); await pag.fill("#inb-apelido", "Trabalho"); await pag.fill("#inb-endereco", "t@icloud.example"); await pag.selectOption("#inb-prov", "icloud");
      await pag.getByRole("button", { name: "Cadastrar conta" }).click(); await pag.waitForTimeout(300);
      assert.deepEqual(await pag.evaluate(() => __inseridos), [["inbox_contas", { provedor: "icloud", apelido: "Trabalho", endereco: "t@icloud.example", estado: "nova" }]], rotulo + ": insert só com a linha validada, sem dono (o RLS define)");
      assert.deepEqual(erros, [], rotulo + ": nenhum erro de JavaScript");
      await pag.close();
    }
  } finally {
    await nav.close();
    servidor.close();
  }
});

// Inbox · os dois ← do app (barra de título e flutuante do celular). Defeito: as telas internas do Inbox (leitura, caixas, escrever) não criam histórico, e o ← fazia history.back(): saltava direto para fora
// do Inbox. Agora o app pergunta primeiro à página (VOLTAR_LOCAL): o Inbox desfaz o passo interno e só deixa sair quando está na lista. O teste usa os botões de verdade e o histórico real do navegador.
test("Inbox: os ← do app voltam DENTRO do Inbox (leitura → lista, caixas → lista, escrever → lista) e só da lista saem para a página anterior", { skip: pular, timeout: 120000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`, nav = await abrirNavegador();
  try {
    const pag = await nav.newPage({ viewport: { width: 390, height: 844 } }), erros = [];
    pag.on("pageerror", (e) => erros.push("erro: " + e.message));
    await pag.goto(base + "/#inicio"); await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
    await pag.evaluate(() => {
      const C = "aaaaaaaa-0000-4000-8000-000000000001", P = "bbbbbbbb-0000-4000-8000-000000000001";
      const msg = (n) => ({ id: "dddddddd-0000-4000-8000-00000000000" + n, conta_id: C, pasta_id: P, uid: n, uidvalidity: 7, recebida_em: new Date().toISOString(), assunto: "Assunto " + n, remetente_nome: "Ana " + n, remetente_endereco: "a" + n + "@x.co", destinatarios: [], lida: false, sinalizada: false, respondida: false, tamanho: 1, anexo_provavel: false });
      const dados = { inbox_contas: [{ id: C, apelido: "Pessoal", endereco: "p@icloud.example", estado: "conectada", provedor: "icloud" }], inbox_pastas: [{ id: P, conta_id: C, nome_externo: "INBOX", nome_exibicao: "INBOX", uso: "entrada", total: 2, nao_lidas: 2 }], inbox_credenciais: [{ conta_id: C, estado: "ativa" }], inbox_mensagens_ref: [msg(1), msg(2)] };
      const tabela = (t) => { const q = { select: () => q, order: () => q, limit: () => q, range: () => q, eq: () => q, then: (ok, no) => Promise.resolve({ data: dados[t] || [], error: null }).then(ok, no) }; return q; };
      SB = { auth: { getSession: () => Promise.resolve({ data: { session: null } }), mfa: {} }, from: tabela, rpc: () => Promise.resolve({ data: null, error: { message: "x" } }), storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }) }) },
        functions: { invoke: () => Promise.resolve({ data: { ok: true, mensagem: { texto: "Corpo do e-mail", formato: "texto", truncado: false, anexos: [] } }, error: null }) } };
      PAPEL = "dono"; EU = { id: "u1", email: "dono@exemplo.invalid" }; PESSOAL = {};
      document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true; location.hash = "#inicio"; route();
    });
    await pag.waitForTimeout(300);
    await pag.evaluate(() => { location.hash = "#inbox"; }); await pag.waitForSelector(".inb-janela", { timeout: 10000 });
    /* o ← flutuante só é criado em iniciar() (depois do login real, que este teste não faz): aqui é criado igual, ligado à MESMA voltarPagina do app, e segue a regra de visibilidade da rota */
    await pag.evaluate(() => { if (!document.querySelector(".voltarbtn")) { const vb = document.createElement("button"); vb.type = "button"; vb.className = "voltarbtn"; vb.setAttribute("aria-label", "Voltar"); vb.textContent = "←"; vb.onclick = voltarPagina; document.body.appendChild(vb); } document.querySelector(".voltarbtn").hidden = false; });
    const estado = () => pag.evaluate(() => ({ hash: location.hash, painel: INBX.painel, inboxVisivel: !document.getElementById("inbox").hidden, compor: !!INBX.compor }));
    const flut = () => ({ count: () => pag.locator("button.voltarbtn").count(), click: () => pag.evaluate(() => document.querySelector("button.voltarbtn").click()) }), topo = () => pag.locator("#voltarbtn");
    assert.equal(await flut().count(), 1, "o ← flutuante existe no celular (no celular do dono o CSS o esconde desde 04/12/2026: fica o do topo; aqui o login real não roda e ele segue visível)"); assert.equal(await topo().isVisible(), true, "o ← do topo existe");
    const lista = { hash: "#inbox", painel: "lista", inboxVisivel: true, compor: false }, caixas = { ...lista, painel: "caixas" };
    /* da LISTA, pelos dois botões: vai ao MENU do Inbox (caixas), sem sair do Inbox; do menu, a própria seta "Mensagens" volta à lista */
    for (const [nome, botao] of [["flutuante", flut], ["topo", topo]]) {
      assert.deepEqual(await estado(), lista, nome + ": começa na lista");
      await botao().click(); await pag.waitForTimeout(200);
      assert.deepEqual(await estado(), caixas, nome + ": da lista o ← leva ao menu do Inbox (caixas), não para fora dele");
      await pag.locator(".inb-lateral .inb-voltar").click(); await pag.waitForTimeout(150);
      assert.deepEqual(await estado(), lista, nome + ": a seta do menu volta à lista");
    }
    /* formulário aberto: o ← fecha o formulário em vez de sair */
    await pag.click('button[aria-label="Caixas"]'); await pag.locator("button.inb-link", { hasText: "Adicionar conta" }).click(); await pag.waitForTimeout(150);
    assert.equal(await pag.evaluate(() => !!document.getElementById("inb-apelido")), true);
    await flut().click(); await pag.waitForTimeout(150);
    assert.deepEqual([await pag.evaluate(() => !!document.getElementById("inb-apelido")), (await estado()).hash, (await estado()).painel], [false, "#inbox", "lista"], "formulário aberto: o ← fecha o formulário");
    /* leitura e escrever são telas em CAMADA (cobrem os ← do app no celular; têm a seta própria): a ação de voltar do app, quando acionada (teclado/desktop), também fica dentro do Inbox */
    await pag.locator(".inb-linha").first().click(); await pag.waitForFunction(() => INBX.painel === "leitura" && INBX.leit && INBX.leit.estado === "ok");
    await pag.evaluate(() => voltarPagina()); assert.deepEqual(await estado(), lista, "leitura → lista");
    await pag.locator("button.inb-topo-nova").click(); assert.equal((await estado()).compor, true);
    await pag.evaluate(() => voltarPagina()); assert.deepEqual(await estado(), lista, "escrever → lista");
    /* do menu do Inbox (topo da hierarquia) o ← sai para a página anterior do app, como sempre */
    await flut().click(); assert.deepEqual(await estado(), caixas);
    await pag.evaluate(() => voltarPagina()); await pag.waitForFunction(() => location.hash === "#inicio", null, { timeout: 5000 });
    assert.equal(await pag.evaluate(() => document.getElementById("inbox").hidden), true, "do menu do Inbox o ← sai do Inbox");
    assert.equal(await pag.evaluate(() => VOLTAR_LOCAL), null, "fora do Inbox não há gancho de voltar");
    assert.deepEqual(erros, [], "nenhum erro de JavaScript");
  } finally {
    await nav.close();
    servidor.close();
  }
});

// Início · cartão E-mail do RAC Inbox (390 px, tablet e desktop): as duas contas do iCloud do Inbox e as duas contas Gmail antigas aparecem, cada uma identificada; nada estoura na horizontal;
// Abrir leva ao Inbox da conta; Atualizar chama o serviço só para a conta tocada; o fluxo antigo de leitura do Gmail não existe mais no cartão.
test("Início: cartão E-mail integrado ao Inbox (390, 820 e 1440 px), duas contas Gmail identificadas, Atualizar só da conta tocada, Abrir no Inbox certo", { skip: pular, timeout: 120000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`, nav = await abrirNavegador();
  try {
    for (const [rotulo, viewport] of [["iPhone 390", { width: 390, height: 844 }], ["tablet 820", { width: 820, height: 1180 }], ["desktop 1440", { width: 1440, height: 900 }]]) {
      const pag = await nav.newPage({ viewport }), erros = [];
      pag.on("pageerror", (e) => erros.push("erro: " + e.message));
      pag.on("console", (m) => { if (m.type() === "error" && (m.location().url || base).startsWith(base)) erros.push("console: " + m.text()); });
      /* o Início também desenha Esportes, clima, notícias etc., que chamam serviços externos (ESPN, Open-Meteo…): no CI a ESPN responde sem CORS e o console acusa erro. Este teste é do cartão E-mail,
         então TODA requisição fora do servidor local recebe uma resposta controlada (vazia, com CORS liberado) e nada externo é alcançado; o filtro do console acima continua valendo, sem silenciar nada. */
      const externas = [];
      await semSri(pag);   // as bibliotecas de CDN aqui são respostas vazias: o SRI do site as recusaria
      await pag.route((u) => !u.href.startsWith(base), (rota) => {
        const rq = rota.request(), tipo = rq.resourceType(); externas.push(new URL(rq.url()).host);
        const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST, OPTIONS" };
        if (rq.method() === "OPTIONS") return rota.fulfill({ status: 204, headers: cors });
        if (tipo === "script") return rota.fulfill({ status: 200, headers: cors, contentType: "application/javascript", body: "" });
        if (tipo === "stylesheet") return rota.fulfill({ status: 200, headers: cors, contentType: "text/css", body: "" });
        if (tipo === "image" || tipo === "font" || tipo === "media") return rota.fulfill({ status: 204, headers: cors });
        return rota.fulfill({ status: 200, headers: cors, contentType: "application/json", body: "{}" });
      });
      await pag.goto(base + "/#inicio"); await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
      await pag.evaluate(() => {
        const A = "aaaaaaaa-0000-4000-8000-000000000001", B = "aaaaaaaa-0000-4000-8000-000000000002", PA = "bbbbbbbb-0000-4000-8000-000000000001", PB = "bbbbbbbb-0000-4000-8000-000000000002", chamadas = [];
        const dados = { inbox_contas: [{ id: A, apelido: "Pessoal com um nome bem comprido para testar o corte", endereco: "pessoa.com.endereco.bem.comprido@icloud.example", estado: "conectada", provedor: "icloud" }, { id: B, apelido: "Trabalho", endereco: "trab@icloud.example", estado: "conectada", provedor: "icloud" }],
          inbox_pastas: [{ id: PA, conta_id: A, nome_externo: "INBOX", nome_exibicao: "INBOX", uso: "entrada", total: 9, nao_lidas: 3 }, { id: PB, conta_id: B, nome_externo: "INBOX", nome_exibicao: "INBOX", uso: "entrada", total: 2, nao_lidas: 0 }],
          inbox_credenciais: [{ conta_id: A, estado: "ativa" }, { conta_id: B, estado: "ativa" }], inbox_sincronizacao: [{ pasta_id: PA, ultima_ok_em: new Date().toISOString(), erro: null }], inbox_mensagens_ref: [] };
        const tabela = (t) => { const q = { select: () => q, order: () => q, limit: () => q, range: () => q, eq: () => q, then: (ok, no) => Promise.resolve({ data: dados[t] || [], error: null }).then(ok, no) }; return q; };
        window.__chamadas = chamadas;
        SB = { auth: { getSession: () => Promise.resolve({ data: { session: null } }), mfa: {} }, from: tabela, rpc: () => Promise.resolve({ data: null, error: { message: "x" } }), storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }) }) },
          functions: { invoke: (n, o) => { chamadas.push(o.body); return Promise.resolve({ data: { ok: true, sincronizacao: { tipo: "sem_mudanca", novas: 0, atualizadas: 0, removidas: 0 }, mensagens_na_pasta: 9, mais: false }, error: null }); } } };
        PAPEL = "dono"; EU = { id: "u1", email: "dono@exemplo.invalid" }; PESSOAL = {};
        document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true; location.hash = "#inicio"; route();
      });
      await pag.waitForSelector(".inbc-conta", { timeout: 10000 }); await pag.waitForTimeout(300);
      assert.equal(await pag.locator(".inbc-conta").count(), 4, rotulo + ": duas contas do Inbox + as duas do Gmail");
      const nomes = await pag.locator(".inbc-conta").evaluateAll((l) => l.map((e) => [e.dataset.origem, e.querySelector("b").textContent.slice(0, 16)]));
      assert.deepEqual(nomes.map((n) => n[0]), ["inbox", "inbox", "externa", "externa"], rotulo); assert.deepEqual(nomes.slice(2).map((n) => n[1]), ["Rayner Carvalho", "Raynim Carvalho"], rotulo + ": as duas contas Gmail continuam identificadas");
      assert.equal(await pag.locator('.inbc-conta[data-origem="externa"] .inb-estado').first().innerText(), "Fora do Inbox", rotulo);
      /* nada estoura na horizontal (nem a página nem o cartão) e os botões têm alvo de 44 px */
      const med = await pag.evaluate(() => { const c = document.querySelector(".inbc").getBoundingClientRect(), pn = document.querySelector(".inbc").closest(".panel").getBoundingClientRect(); return { pag: document.documentElement.scrollWidth - innerWidth, dentro: c.right <= pn.right + 1 && c.left >= pn.left - 1, alvos: [...document.querySelectorAll(".inbc-acoes .ghostbtn")].map((b) => Math.round(b.getBoundingClientRect().height)) }; });
      assert.ok(med.pag <= 0, rotulo + ": sem rolagem horizontal da página (" + med.pag + ")"); assert.equal(med.dentro, true, rotulo + ": o cartão fica dentro do painel"); assert.ok(med.alvos.length >= 4 && med.alvos.every((a) => a >= 44), rotulo + ": alvos de 44 px (" + med.alvos + ")");
      /* Abrir leva ao Inbox da conta certa (a segunda) e Atualizar chama o serviço só para a conta tocada */
      assert.equal(await pag.locator('.inbc-conta[data-conta="aaaaaaaa-0000-4000-8000-000000000002"] a:has-text("Abrir")').getAttribute("href"), "#inbox/aaaaaaaa-0000-4000-8000-000000000002", rotulo);
      await pag.locator('.inbc-conta[data-conta="aaaaaaaa-0000-4000-8000-000000000002"] button:has-text("Atualizar")').click(); await pag.waitForTimeout(400);
      assert.deepEqual(await pag.evaluate(() => __chamadas.map((c) => [c.operacao, c.conta_id])), [["sincronizar_pasta", "aaaaaaaa-0000-4000-8000-000000000002"]], rotulo + ": só a conta tocada foi sincronizada");
      assert.equal(await pag.evaluate(() => typeof gmailBloco), "undefined", rotulo + ": o leitor antigo do Gmail no cartão não existe mais");
      assert.equal(await pag.locator('.inbc-conta[data-conta="aaaaaaaa-0000-4000-8000-000000000002"] a:has-text("Abrir")').count(), 1, rotulo + ": a conta tocada continua inteira depois de atualizar");
      assert.ok(externas.every((h) => !/^(127\.0\.0\.1|localhost)/.test(h)), rotulo + ": só hosts externos foram interceptados");
      assert.deepEqual(erros, [], rotulo + ": nenhum erro de JavaScript");
      await pag.close();
    }
  } finally {
    await nav.close();
    servidor.close();
  }
});

// Inbox · menu do protótipo aprovado (390, 820 e 1440 px): Caixa unificada, título Contas com as três contas compactas, "Pastas (conta)" só da conta selecionada (UMA por vez), Sincronizar sempre no cabeçalho e Gerenciar contas
// com Sincronizar tudo. Sem cartões de conexão na tela de mensagens e sem estouro horizontal.
test("Inbox: menu do protótipo (390, 820 e 1440 px): uma conta expandida por vez, Sincronizar no cabeçalho e Gerenciar contas", { skip: pular, timeout: 120000 }, async () => {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`, nav = await abrirNavegador();
  try {
    for (const [rotulo, viewport] of [["iPhone 390", { width: 390, height: 844 }], ["tablet 820", { width: 820, height: 1180 }], ["desktop 1440", { width: 1440, height: 900 }]]) {
      const pag = await nav.newPage({ viewport }), erros = [];
      pag.on("pageerror", (e) => erros.push("erro: " + e.message));
      pag.on("console", (m) => { if (m.type() === "error" && (m.location().url || base).startsWith(base)) erros.push("console: " + m.text()); });
      await semSri(pag);   // as bibliotecas de CDN aqui são respostas vazias: o SRI do site as recusaria
      await pag.route((u) => !u.href.startsWith(base), (rota) => { const rq = rota.request(), t = rq.resourceType(), cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };   /* nada externo é alcançado (ver o teste do cartão E-mail) */
        if (rq.method() === "OPTIONS" || t === "image" || t === "font" || t === "media") return rota.fulfill({ status: 204, headers: cors });
        return rota.fulfill({ status: 200, headers: cors, contentType: t === "script" ? "application/javascript" : t === "stylesheet" ? "text/css" : "application/json", body: t === "script" || t === "stylesheet" ? "" : "{}" }); });
      await pag.goto(base + "/#inicio"); await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
      await pag.evaluate(() => {
        const A = "aaaaaaaa-0000-4000-8000-000000000001", B = "aaaaaaaa-0000-4000-8000-000000000002", C = "aaaaaaaa-0000-4000-8000-000000000003", PA = "bbbbbbbb-0000-4000-8000-000000000001", PA2 = "bbbbbbbb-0000-4000-8000-000000000004", PB = "bbbbbbbb-0000-4000-8000-000000000002", PC = "bbbbbbbb-0000-4000-8000-000000000003";
        const pt = (id, conta, nome, uso, n) => ({ id, conta_id: conta, nome_externo: nome, nome_exibicao: nome, uso, total: 9, nao_lidas: n });
        const dados = { inbox_contas: [{ id: A, apelido: "iCloud", endereco: "eu@icloud.example", estado: "conectada", provedor: "icloud" }, { id: B, apelido: "Rayner Carvalho com um nome bem comprido", endereco: "rayner.com.endereco.bem.comprido@gmail.example", estado: "conectada", provedor: "gmail" }, { id: C, apelido: "Raynim", endereco: "raynim@gmail.example", estado: "conectada", provedor: "gmail" }],
          inbox_pastas: [pt(PA, A, "Caixa de entrada", "entrada", 4), pt(PA2, A, "Enviados", "enviados", 0), pt(PB, B, "Caixa de entrada", "entrada", 2), pt(PC, C, "Caixa de entrada", "entrada", 0)],
          inbox_credenciais: [A, B, C].map((c) => ({ conta_id: c, estado: "ativa" })), inbox_sincronizacao: [], inbox_mensagens_ref: [] };
        const tabela = (t) => { const q = { select: () => q, order: () => q, limit: () => q, range: () => q, eq: () => q, then: (ok, no) => Promise.resolve({ data: dados[t] || [], error: null }).then(ok, no) }; return q; };
        SB = { auth: { getSession: () => Promise.resolve({ data: { session: null } }), mfa: {} }, from: tabela, rpc: () => Promise.resolve({ data: null, error: { message: "x" } }), storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }) }) }, functions: { invoke: () => Promise.resolve({ data: { ok: true }, error: null }) } };
        PAPEL = "dono"; EU = { id: "u1", email: "dono@exemplo.invalid" }; PESSOAL = {};
        document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true; location.hash = "#inbox"; route();
      });
      await pag.waitForSelector(".inb-janela", { timeout: 10000 });
      const estreito = viewport.width < 900, abrirMenu = async () => { if (estreito && !(await pag.locator(".inb-lateral").isVisible())) await pag.click('button[aria-label="Caixas"]'); };
      assert.equal(await pag.locator(".inb-conexao").count(), 0, rotulo + ": a tela de mensagens não tem cartão de conexão");
      assert.equal(await pag.locator(".inb-topo-sinc").first().isVisible(), true, rotulo + ": Sincronizar à vista no cabeçalho"); assert.match(await pag.locator(".inb-topo-sinc").first().innerText(), /Sincronizar/, rotulo);
      /* Sincronizar integrado à barra do cabeçalho: dentro de .inb-barra, botão com contraste ≥ 4,5:1; desde o RAC Tech Lote C (05/12/2026) a barra usa a superfície do RAC Tech, sem o degradê azul antigo */
      const barra = await pag.evaluate(() => { const b = document.querySelector(".inb-barra"), s = b.querySelector(".inb-topo-sinc"), cb = getComputedStyle(b), cs = getComputedStyle(s), lum = (c) => { const m = c.match(/[\d.]+/g).map(Number).slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; }, a = lum(cs.backgroundColor), c = lum(cs.color), r = (Math.max(a, c) + .05) / (Math.min(a, c) + .05), rb = b.getBoundingClientRect(), rs = s.getBoundingClientRect();
        return { grad: /gradient/.test(cb.backgroundImage), contraste: r, dentro: rs.left >= rb.left && rs.right <= rb.right && rs.top >= rb.top && rs.bottom <= rb.bottom }; });
      assert.equal(barra.grad, false, rotulo + ": a barra do cabeçalho sem o degradê antigo (RAC Tech)"); assert.equal(barra.dentro, true, rotulo + ": Sincronizar dentro da barra"); assert.ok(barra.contraste >= 4.5, rotulo + ": contraste do botão (" + barra.contraste.toFixed(2) + ")");
      assert.equal(await pag.locator(".inb-fundo").count(), 0, rotulo + ": sem painel aberto não há véu");
      if (estreito) {
        /* painel lateral à esquerda, SOBRE as mensagens, com véu, fechando ao tocar fora, acima da barra inferior e da área segura */
        await pag.click('button[aria-label="Caixas"]'); await pag.waitForSelector(".inb-lateral", { state: "visible" });
        const pn = await pag.evaluate(() => { const l = document.querySelector(".inb-lateral").getBoundingClientRect(), m = document.querySelector(".inb-mensagens"), bar = document.querySelector("#barra"), rb = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect() : null, f = document.querySelector(".inb-fundo"); return { esq: l.left, larg: l.width, vw: innerWidth, fundo: !!f && getComputedStyle(f).display === "block" && getComputedStyle(f).backgroundColor, msgs: getComputedStyle(m).display !== "none", ateBarra: rb ? l.bottom <= rb.top + 1 : true, topo: l.top, rolagem: getComputedStyle(document.querySelector(".inb-lateral")).overflowY }; });
        assert.equal(pn.esq, 0, rotulo + ": painel à esquerda"); assert.ok(pn.larg <= pn.vw * 0.87 && pn.larg >= 260, rotulo + ": largura adequada, sem ocupar a tela toda (" + pn.larg + " de " + pn.vw + ")"); assert.ok(pn.fundo && /rgba\(0, 0, 0, 0?\.4/.test(pn.fundo), rotulo + ": véu escurecendo (" + pn.fundo + ")");
        assert.equal(pn.msgs, true, rotulo + ": a tela de mensagens continua por baixo"); assert.equal(pn.ateBarra, true, rotulo + ": o painel termina acima da barra inferior"); assert.ok(pn.topo >= 0, rotulo + ": dentro da área segura superior"); assert.equal(pn.rolagem, "auto", rotulo + ": rolagem interna do menu");
        await pag.mouse.click(pn.vw - 8, 300); await pag.waitForTimeout(200); assert.equal(await pag.locator(".inb-lateral").isVisible(), false, rotulo + ": tocar fora fecha"); assert.equal(await pag.locator(".inb-fundo").count(), 0, rotulo + ": o véu some");
      } else assert.equal(await pag.locator(".inb-lateral").isVisible(), true, rotulo + ": no desktop o menu é fixo, sem véu");
      await abrirMenu();
      assert.equal(await pag.locator(".inb-subtit").first().innerText(), "Contas", rotulo + ": título Contas"); assert.equal(await pag.locator(".inb-conta").count(), 3, rotulo + ": as três contas, uma abaixo da outra");
      assert.equal(await pag.locator(".inb-subtit--pastas").count(), 0, rotulo + ": ao abrir o menu nenhuma árvore de pastas"); assert.equal(await pag.locator(".inb-lateral").getByText("Gerenciar contas").isVisible(), true, rotulo + ": Gerenciar contas no rodapé");
      const ys = await pag.locator(".inb-conta").evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top))); assert.ok(ys[0] < ys[1] && ys[1] < ys[2], rotulo + ": uma abaixo da outra (" + ys + ")");
      const ordem = ["Rayner Carvalho com um nome bem comprido", "Raynim"];   /* só UMA árvore por vez, qualquer que seja a ordem dos cliques */
      for (const nome of [ordem[0], ordem[1], "iCloud", ordem[0]]) {
        await pag.locator(".inb-conta", { hasText: nome }).first().click(); await abrirMenu();
        assert.equal(await pag.locator(".inb-subtit--pastas").count(), 1, rotulo + ": uma única árvore de pastas (" + nome + ")"); assert.equal(await pag.locator(".inb-conta--sel").count(), 1, rotulo + ": uma única conta selecionada");
        assert.match(await pag.locator(".inb-subtit--pastas").innerText(), new RegExp("Pastas \\(" + nome.slice(0, 6)), rotulo);
      }
      await pag.locator(".inb-unificada").click(); await abrirMenu(); assert.equal(await pag.locator(".inb-subtit--pastas").count(), 0, rotulo + ": a Caixa unificada fecha a árvore");
      await pag.locator(".inb-lateral").getByText("Gerenciar contas").click();
      await pag.waitForSelector(".inb-gerenciar", { timeout: 5000 }); assert.equal(await pag.locator(".inb-gc").count(), 3, rotulo + ": cada conta individualmente");
      const t = await pag.locator(".inb-gerenciar").innerText(); assert.ok(/Sincronizar tudo/.test(t), rotulo + ": Sincronizar tudo");
      const rotulos = await pag.locator(".inb-gc-btn").evaluateAll((l) => l.map((b) => b.getAttribute("aria-label"))); for (const r of ["Sincronizar", "Testar conexão", "Reconectar com Google", "Desconectar", "Substituir senha"]) assert.ok(rotulos.includes(r), rotulo + ": ação " + r);
      const med = await pag.evaluate(() => { const g = document.querySelector(".inb-gerenciar").getBoundingClientRect(), vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }; return { pag: document.documentElement.scrollWidth - innerWidth, dentro: [...document.querySelectorAll(".inb-gc")].every((c) => { const r = c.getBoundingClientRect(); return r.right <= g.right + 1 && r.left >= g.left - 1; }), alvos: [...document.querySelectorAll(".inb-gc button")].filter(vis).map((b) => Math.round(b.getBoundingClientRect().height)) }; });
      assert.ok(med.pag <= 0, rotulo + ": sem rolagem horizontal (" + med.pag + ")"); assert.equal(med.dentro, true, rotulo + ": os cartões ficam dentro da área"); assert.ok(med.alvos.length >= 8 && med.alvos.every((a) => a >= 40), rotulo + ": alvos de toque (" + med.alvos + ")");
      /* no celular e no tablet o cabeçalho tem o ← ; no desktop largo a saída é escolher uma caixa no menu (que já está à vista) */
      if (estreito) await pag.locator('button[aria-label="Voltar às mensagens"]').click(); else await pag.locator(".inb-unificada").click();
      assert.equal(await pag.locator(".inb-gerenciar").count(), 0, rotulo + ": volta às mensagens");
      assert.deepEqual(erros, [], rotulo + ": nenhum erro de JavaScript");
      await pag.close();
    }
  } finally {
    await nav.close();
    servidor.close();
  }
});
