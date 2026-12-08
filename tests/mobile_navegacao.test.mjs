// RAC Mobile · Lotes 2 e 3 (docs/rac-mobile.md). Chromium a 440 × 956, app completo com Supabase simulado.
// Lote 2: o gesto de voltar do iPhone é history.back(); folha da Captura, menu lateral, passo do Inbox e formulário com texto têm entrada própria no histórico,
// então voltar desfaz a etapa e não sai da página; ao voltar de página a rolagem volta; no computador (mouse, > 860 px) nada disso empilha histórico.
// Lote 3: barras por papel (dono: Hoje · Inbox · + · Compras · Mais; casa: Compras · Lista · Olivia · Memórias · Mais); "Mais" abre o menu; o + flutuante sai só do dono.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pular, abrirApp } from "./_app_simulado.mjs";

const visiveis = (pag) => pag.evaluate(() => [...document.querySelectorAll("#barra > a, #barra > button")].filter((e) => getComputedStyle(e).display !== "none").map((e) => e.dataset.k || e.id));
const esperar = (pag, ms = 250) => pag.waitForTimeout(ms);
const voltar = async (pag) => { await pag.evaluate(() => history.back()); await esperar(pag, 500); };

test("barra do dono: Hoje · Inbox · + · Compras · Mais; + e ☰ flutuantes fora; Mais abre o menu e voltar o fecha", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#rachoje" });
  try {
    assert.deepEqual(await visiveis(pag), ["rachoje", "inbox", "barracap", "mercado", "barramenu"]);
    const flut = await pag.evaluate(() => ({ cap: getComputedStyle(document.querySelector(".capbtn")).display, menu: document.querySelector(".menuflut") ? getComputedStyle(document.querySelector(".menuflut")).display : "none" }));
    assert.equal(flut.cap, "none", "o + mora na barra"); assert.equal(flut.menu, "none", "o menu abre pelo Mais");
    await pag.click("#barramenu"); await esperar(pag);
    assert.equal(await pag.evaluate(() => document.getElementById("app").classList.contains("open")), true, "Mais abre o menu");
    await voltar(pag);
    assert.equal(await pag.evaluate(() => document.getElementById("app").classList.contains("open")), false, "voltar fecha o menu");
    assert.equal(await pag.evaluate(() => location.hash), "#rachoje", "e continua na mesma página");
    await pag.click("#barracap"); await esperar(pag);
    assert.ok(await pag.$("#capfundo"), "o + da barra abre a Captura");
    await voltar(pag);
    assert.equal(await pag.$("#capfundo"), null, "voltar fecha a folha da Captura");
    assert.equal(await pag.evaluate(() => location.hash), "#rachoje");
    await pag.click("#barracap"); await esperar(pag);
    const n = await pag.evaluate(() => history.length);
    await pag.click("#capfundo .caph button"); await esperar(pag, 400);
    assert.equal(await pag.evaluate(() => (history.state || {}).racC || 0), 0, "fechar pelo botão consome a entrada da folha (o próximo voltar não fica morto)");
    assert.ok(n >= 2);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("barra da casa (Fernanda): Compras · Lista · Olivia · Memórias · Mais; o + flutuante continua", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ papel: "casa", largura: 440, altura: 956, hash: "#mercado" });
  try {
    assert.deepEqual(await visiveis(pag), ["mercado", "lista", "olivia", "memorias", "barramenu"]);
    assert.notEqual(await pag.evaluate(() => getComputedStyle(document.querySelector(".capbtn")).display), "none");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("formulário com texto: voltar pergunta antes de descartar; Não fica, Sim sai; sem texto, voltar segue direto", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#rachoje" });
  try {
    await pag.evaluate(() => { location.hash = "#lista"; }); await esperar(pag, 700);
    await pag.evaluate(() => { const d = document.createElement("div"); d.id = "t-form"; d.innerHTML = '<input type="text" id="t-campo"><button type="button">Salvar</button>'; document.querySelector("#lista").prepend(d); });
    await pag.fill("#t-campo", "abastecimento de teste"); await esperar(pag);
    let perguntas = 0, resposta = false; pag.on("dialog", (d) => { perguntas++; resposta ? d.accept() : d.dismiss(); });
    await voltar(pag);
    assert.equal(perguntas, 1, "perguntou"); assert.equal(await pag.evaluate(() => location.hash), "#lista", "Não: continua na página");
    assert.equal(await pag.inputValue("#t-campo"), "abastecimento de teste", "e o texto continua");
    resposta = true; await voltar(pag); await esperar(pag, 500);
    assert.equal(perguntas, 2); assert.equal(await pag.evaluate(() => location.hash), "#rachoje", "Sim: sai da página");
    await pag.evaluate(() => { location.hash = "#lista"; }); await esperar(pag, 700);
    await pag.evaluate(() => { const d = document.createElement("div"); d.innerHTML = '<input type="text" id="t-c2"><button type="button">Salvar</button>'; document.querySelector("#lista").prepend(d); });
    await pag.fill("#t-c2", "x"); await pag.fill("#t-c2", ""); await esperar(pag);
    await voltar(pag); await esperar(pag, 400);
    assert.equal(perguntas, 2, "campo vazio: não pergunta"); assert.equal(await pag.evaluate(() => location.hash), "#rachoje", "e um voltar basta");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("voltar de página devolve a rolagem de antes", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#rachoje" });
  try {
    await pag.evaluate(() => { const a = document.createElement("div"); a.style.cssText = "height:5000px;width:10px"; document.querySelector("main").appendChild(a); });
    await pag.evaluate(() => window.scrollTo(0, 1200)); await esperar(pag, 300);
    await pag.evaluate(() => { location.hash = "#lista"; }); await esperar(pag, 700);
    assert.ok(await pag.evaluate(() => window.scrollY) < 50, "página nova começa no topo");
    await voltar(pag); await esperar(pag, 1200);
    const y = await pag.evaluate(() => window.scrollY);
    assert.ok(Math.abs(y - 1200) <= 4, "voltou para 1200, veio " + y);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("computador (1280 px, mouse): a Captura não empilha histórico", { skip: pular, timeout: 60000 }, async () => {
  const { pag, fechar } = await abrirApp({ largura: 1280, altura: 800, hash: "#rachoje" });
  try {
    const n0 = await pag.evaluate(() => history.length);
    await pag.evaluate(() => document.querySelector(".capbtn").click()); await esperar(pag);
    assert.ok(await pag.$("#capfundo"));
    assert.equal(await pag.evaluate(() => history.length), n0);
  } finally { await fechar(); }
});

test("Inbox no celular: voltar desfaz o passo interno (lista → caixas) sem sair da página; do topo, sai", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#rachoje" });
  try {
    await pag.evaluate(() => { location.hash = "#inbox"; }); await esperar(pag, 1500);
    const painel = () => pag.evaluate(() => { const j = document.querySelector(".inb-janela"); return j ? j.getAttribute("data-painel") : null; });
    assert.equal(await painel(), "lista");
    assert.ok(await pag.evaluate(() => (history.state || {}).racC > 0), "a lista tem entrada própria (há para onde voltar dentro do Inbox)");
    await voltar(pag);
    assert.equal(await pag.evaluate(() => location.hash), "#inbox", "continua no Inbox"); assert.equal(await painel(), "caixas", "foi para as caixas");
    await voltar(pag);
    assert.equal(await pag.evaluate(() => location.hash), "#rachoje", "do topo do Inbox, voltar sai da página");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("entrada morta: menu aberto, toque num módulo, voltar = um toque só até a página anterior", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#rachoje" });
  try {
    await pag.click("#barramenu"); await esperar(pag);
    await pag.evaluate(() => document.querySelector('#navgrp a.it[data-k="agenda"]').click()); await esperar(pag, 800);
    assert.equal(await pag.evaluate(() => location.hash), "#agenda");
    await voltar(pag); await esperar(pag, 300);
    assert.equal(await pag.evaluate(() => location.hash), "#rachoje");
    assert.equal(await pag.evaluate(() => (history.state || {}).racC || 0), 0, "parou na entrada da página, não na do menu (que ficou para trás)");
    assert.equal(await pag.evaluate(() => document.getElementById("app").classList.contains("open")), false);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("Inbox redesenhado por trás (atualização automática) não cria camada em outra página; menu → módulo → voltar devolve a rolagem", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#inbox" });
  try {
    await esperar(pag, 1200);
    await pag.evaluate(() => { location.hash = "#rachoje"; }); await esperar(pag, 800);
    await pag.evaluate(() => { inboxDesenhar(); }); await esperar(pag, 300);
    assert.equal(await pag.evaluate(() => (history.state || {}).racC || 0), 0, "sem camada do Inbox no Hoje");
    await pag.evaluate(() => { const a = document.createElement("div"); a.style.cssText = "height:5000px;width:10px"; document.querySelector("main").appendChild(a); window.scrollTo(0, 900); }); await esperar(pag, 300);
    await pag.click("#barramenu"); await esperar(pag);
    await pag.evaluate(() => document.querySelector('#navgrp a.it[data-k="agenda"]').click()); await esperar(pag, 800);
    await voltar(pag); await esperar(pag, 1200);
    const y = await pag.evaluate(() => window.scrollY); assert.ok(Math.abs(y - 900) <= 4, "rolagem de volta a 900, veio " + y);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("com texto digitado, tocar em outro módulo (hash novo) vai direto, sem perguntar nem voltar", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#rachoje" });
  try {
    await pag.evaluate(() => { location.hash = "#lista"; }); await esperar(pag, 700);
    await pag.evaluate(() => { const d = document.createElement("div"); d.innerHTML = '<input type="text" id="t-c3"><button type="button">Salvar</button>'; document.querySelector("#lista").prepend(d); });
    await pag.fill("#t-c3", "texto"); await esperar(pag);
    let perguntas = 0; pag.on("dialog", (d) => { perguntas++; d.dismiss(); });
    await pag.evaluate(() => { location.hash = "#agenda"; }); await esperar(pag, 900);
    assert.equal(perguntas, 0, "navegação nova não é voltar"); assert.equal(await pag.evaluate(() => location.hash), "#agenda", "ficou na página nova");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
