// Lote 3 da auditoria de 20/12/2026 · "construtor de telas": a Minha Casa ganha um widget por módulo (fora Finanças, Minhas Finanças e cartões, decisão do dono),
// e cada página pode ir para o menu lateral e virar a tela de abertura do RAC. Aqui: o catálogo novo (contrato, privacidade, só leitura), os widgets desenhando
// sobre o banco simulado de tests/workspace_tela.test.mjs, e o atalho do menu e a abertura num Chromium de verdade. Sem Playwright, a parte de navegador é pulada.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const ler = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
let pw = null;
try { pw = await import("playwright"); } catch (_) { /* sem Playwright: pula */ }
const pular = !pw ? "Playwright não instalado (roda no GitHub)" : false;

const NOVOS = ["inbox.recentes", "newsletter.edicoes", "fiscal.notas", "compras.pedidos", "memorias.recentes", "familia.registros", "veiculos.registros", "lembretes.proximos", "biblioteca.recentes", "remedios.validade", "radar.alertas", "mba.proximos", "esportes.jogos"];
const PRIVADOS = ["inbox.recentes", "newsletter.edicoes", "lembretes.proximos", "biblioteca.recentes", "remedios.validade", "mba.proximos"];

test("fonte: nenhum widget de Finanças, Minhas Finanças ou cartões; os novos só leem (nenhuma escrita, nenhuma IA) e usam os provedores", () => {
  const src = ler("js/widgets-modulos.js").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const t of NOVOS) assert.ok(src.includes('"' + t + '"'), t + " registrado");
  assert.doesNotMatch(src, /modulo:"(financas|minhas-financas)"|cartoes|cartao_/, "finanças e cartões fora do catálogo (decisão do dono, 20/12/2026)");
  assert.match(src, /function wmFeed\(o\)[\s\S]*provJanela\(op\)/, "os módulos de linha do tempo vêm pelos provedores (js/prov.js)");
  assert.match(src, /provProximos\(op\)/, "os lembretes vêm pelos próximos dos provedores");
});

/* ---------- navegador ---------- */
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const fonteTeste = ler("tests/workspace_tela.test.mjs");
const instalar = fonteTeste.slice(fonteTeste.indexOf("function instalar(cfg) {"), fonteTeste.indexOf("const PESSOAL")).trim();
const pad = (n) => String(n).padStart(2, "0");
const iso = (dd = 0) => { const d = new Date(); d.setDate(d.getDate() + dd); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const reg = (quem, tipo, d, titulo, valor) => ({ id: "r" + quem + tipo + d, quem, tipo, data: iso(d), titulo, valor: valor || null, dados: {}, arquivos: [], criado_em: new Date().toISOString() });
const TABELAS = () => ({
  registros: [reg("olivia", "vacina", -3, "Vacina da gripe"), reg("eddie", "peso", -5, "Pesagem", "9,8 kg"), reg("civic", "revisao", -40, "Revisão dos 40 mil")],
  medicamentos: [{ id: "m1", nome: "Dipirona", quem: "casa", validade: iso(-10), situacao: "guardado" }, { id: "m2", nome: "Amoxicilina", quem: "olivia", validade: iso(12), situacao: "em_uso" }, { id: "m3", nome: "Soro", quem: "casa", validade: iso(400), situacao: "guardado" }],
  radar_alertas: [{ id: "a1", item_id: "i1", tipo: "queda", motivo: "caiu", pct: -18.4, preco: 39.9, criado_em: iso(-2) + "T10:00:00Z" }],
  radar_itens: [{ id: "i1", nome: "Fralda XG" }],
});
const ESP = { id: "e-pessoal", tipo: "pessoal", nome: "Pessoal", papel: "proprietario", casa: false, arquivado: false };
const CASA = { id: "e-casa", tipo: "compartilhado", nome: "Casa", papel: "editor", casa: true, arquivado: false };
const PAG = "0b6f6b8e-0000-4000-8000-000000000001";
const layout = () => ({ schema: 1, secoes: [{ id: "s_000001", titulo: "Tudo", recolhida: false, itens: NOVOS.map((t, i) => ({ id: "w_" + String(100000 + i), tipo: t, v: 1, col: 6, lin: 0, estado: "ativo", config: {} })) }] });

async function abrir({ largura = 1280, altura = 900, tema = "light", hash = "" } = {}) {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`, nav = await pw.chromium.launch(process.env.RAC_CHROMIUM ? { executablePath: process.env.RAC_CHROMIUM } : {});
  const ctx = await nav.newContext({ viewport: { width: largura, height: altura }, colorScheme: tema }), pag = await ctx.newPage(), erros = [];
  { const esperar = pag.waitForFunction.bind(pag); pag.waitForFunction = (fn, arg, opt) => esperar(fn, arg, { polling: 100, ...opt }); }
  await ctx.route((u) => !u.href.startsWith(base), (r) => r.abort());   // nada sai para a rede: só o banco simulado
  pag.on("pageerror", (e) => erros.push("erro: " + e.message));
  await pag.goto(base + "/"); await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
  await pag.evaluate(new Function("return " + instalar)(), { espacos: [ESP, CASA], tabelas: TABELAS(), paginas: [{ id: PAG, espaco_id: "e-pessoal", titulo: "Meu painel", layout: layout() }] });
  await pag.evaluate((t) => { document.documentElement.setAttribute("data-theme", t); window.PESSOAL.lembretes = []; window.isOwner = () => true; }, tema);
  await pag.evaluate(async (hs) => { document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true; await precisa(["workspace"]); tabs.forEach((t) => { document.getElementById(t).hidden = t !== "workspace"; }); document.documentElement.setAttribute("data-sec", "workspace"); renderWorkspace(hs || undefined); }, hash);
  await pag.waitForSelector(".wk-item", { timeout: 15000 });
  return { pag, erros, fechar: async () => { await nav.close(); servidor.close(); } };
}
const assentou = (pag) => pag.waitForFunction(() => !document.querySelector(".wk-item .rac-estado[aria-busy='true']") && ![...document.querySelectorAll(".wk-item")].some((e) => /Carregando…/.test(e.textContent) && !/jogos/.test(e.textContent)), null, { timeout: 15000 });
const texto = (pag, tipo) => pag.evaluate((t) => { const it = window.WK.layout.secoes.flatMap((s) => s.itens).find((i) => i.tipo === t); const el = it && document.querySelector(`.wk-item[data-id="${it.id}"]`); return el ? el.textContent.replace(/\s+/g, " ") : null; }, tipo);

test("catálogo no navegador: os 13 widgets novos passam no motor, levam ao módulo e têm a privacidade certa", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrir();
  try {
    const r = await pag.evaluate(({ novos }) => novos.map((t) => { const d = WIDGETS[t]; return { t, ok: !!d && window.RACnucleo.wsDefValida(d).ok, rota: d && d.acoes[0].rota, comp: d && d.compartilhavel, mod: d && d.exige && d.exige.modulo,
      casa: d && window.RACnucleo.wsPodeUsarTipo(d, { tipoEspaco: "compartilhado", papel: "proprietario", modulos: tabs, dono: true }).ok }; }), { novos: NOVOS });
    for (const x of r) { assert.ok(x.ok, x.t + " válido no motor"); assert.match(x.rota, /^#[a-z-]+$/, x.t + " abre o módulo"); assert.ok(x.mod, x.t + " exige o módulo"); }
    for (const x of r.filter((y) => PRIVADOS.includes(y.t))) { assert.equal(x.comp, false, x.t + " é privado"); assert.equal(x.casa, false, x.t + " não entra em espaço compartilhado"); }
    assert.equal(r.find((x) => x.t === "familia.registros").casa, true, "dado da casa pode ir para o espaço da casa");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("os widgets desenham dados reais, estado vazio e o caminho para o módulo, sem escrever em tabela de módulo", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrir();
  try {
    await assentou(pag);
    const rem = await texto(pag, "remedios.validade"); assert.match(rem, /Em casa\s*3/); assert.match(rem, /Vencidos\s*1/); assert.match(rem, /Dipirona/); assert.match(rem, /Amoxicilina/); assert.doesNotMatch(rem, /Soro/, "só o que venceu ou vence logo");
    const rad = await texto(pag, "radar.alertas"); assert.match(rad, /Fralda XG/); assert.match(rad, /18% abaixo/);
    const fam = await texto(pag, "familia.registros"); assert.match(fam, /Vacina da gripe/); assert.match(fam, /Pesagem/); assert.doesNotMatch(fam, /Revisão/, "veículo não entra na família");
    const vei = await texto(pag, "veiculos.registros"); assert.match(vei, /Revisão dos 40 mil/); assert.doesNotMatch(vei, /Vacina/);
    assert.match(await texto(pag, "mba.proximos"), /Nenhuma aula nem entrega/);
    assert.match(await texto(pag, "lembretes.proximos"), /Nenhum lembrete/);
    assert.match(await texto(pag, "inbox.recentes"), /Nenhuma mensagem|não respondeu/);
    const links = await pag.$$eval(".wk-item a[href^='#']", (l) => l.map((a) => a.getAttribute("href")));
    for (const h of ["#remedios", "#radar", "#veiculos"]) assert.ok(links.includes(h), "leva a " + h);
    assert.deepEqual(await pag.evaluate(() => window.__db.escritas.filter((e) => e.indexOf("workspace_") !== 0)), [], "só leitura");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("página no menu lateral e como abertura: ⋯ → Mostrar no menu cria o atalho sob a Minha Casa, que some com a Minha Casa pausada; Abrir o RAC nesta página muda a abertura", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrir({ largura: 440, altura: 956 });
  try {
    const abrirMenu = async () => { await pag.click(".wk-hero button[aria-label='Mais ações da página'], button[aria-label='Mais ações da página']"); await pag.waitForSelector(".wk-menu"); };
    await abrirMenu(); await pag.click(".wk-menu-it:has-text('Mostrar no menu lateral')");
    const it = await pag.evaluate(() => { const a = document.querySelector("#navgrp a.it[data-pg]"), ws = document.querySelector('#navgrp a.it[data-k="workspace"]');
      return a && { href: a.getAttribute("href"), t: a.textContent, logoDepois: ws.nextElementSibling === a, o: a.style.getPropertyValue("--o") === ws.style.getPropertyValue("--o"), salvo: window.PESSOAL.menuPaginas }; });
    assert.ok(it, "o atalho entrou no menu");
    assert.equal(it.href, "#workspace/" + PAG); assert.match(it.t, /Meu painel/); assert.ok(it.logoDepois && it.o, "logo abaixo da Minha Casa, na mesma ordem");
    assert.deepEqual(it.salvo, [{ id: PAG, titulo: "Meu painel" }], "preferência do dono (pessoal.menuPaginas)");
    assert.equal(await pag.evaluate(() => { rotasPersonalizar(undefined, { pausados: ["workspace"] }); return document.querySelectorAll("#navgrp a.it[data-pg]").length; }), 0, "Minha Casa pausada: o atalho some");
    await pag.evaluate(() => rotasPersonalizar());
    await abrirMenu(); await pag.click(".wk-menu-it:has-text('Abrir o RAC nesta página')");
    await pag.waitForFunction(() => window.PESSOAL.abertura === "workspace");
    assert.equal(await pag.evaluate(() => rotaInicial()), "workspace", "o RAC passa a abrir na Minha Casa");
    assert.equal(await pag.evaluate((id) => window.__db.workspace_pessoal.find((x) => x.pagina_id === id).favorita, PAG), true, "e nesta página");
    await abrirMenu(); assert.ok(await pag.locator(".wk-menu-it:has-text('✓ O RAC abre nesta página')").isDisabled());
    await pag.click(".wk-menu-it:has-text('Tirar do menu lateral')");
    assert.equal(await pag.evaluate(() => document.querySelectorAll("#navgrp a.it[data-pg]").length), 0, "tirar do menu remove o atalho");
    const largura = await pag.evaluate(() => document.documentElement.scrollWidth); assert.ok(largura <= 440, "sem rolagem lateral no celular: " + largura);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
