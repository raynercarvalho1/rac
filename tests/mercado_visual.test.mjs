// Metis 3.6.0 · Etapa 5 · Mercado e Central de Compras no navegador (Chromium) com o Supabase SIMULADO e o fluxo de login real do app: o DONO ganha o visual do Metis e a FERNANDA (papel casa) continua exatamente como era.
// Protege o que a Etapa 5 já quebrou uma vez: uma regra @media sem fechamento mostrou, no menu da Fernanda, os títulos de grupo do dono. Sem Playwright o teste é pulado; roda no GitHub.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
let pw = null;
try { pw = await import("playwright"); } catch (_) { /* sem Playwright: pula */ }
const pular = !pw ? "Playwright não instalado (roda no GitHub)" : false;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const abrirNavegador = () => pw.chromium.launch(process.env.RAC_CHROMIUM ? { executablePath: process.env.RAC_CHROMIUM } : {});

function falso(papel) {
  const CATS = ["Mercearia", "Padaria", "Açougue/Frios", "Hortifruti", "Chocolates/Doces", "Bebidas", "Limpeza", "Higiene Pessoal", "Casa/Utilidades", "Farmácia"];
  const PRODS = [["Arroz 5 kg", "Mercearia", 28.9], ["Feijão carioca 1 kg", "Mercearia", 8.5], ["Pão francês", "Padaria", 14.2], ["Filé de frango", "Açougue/Frios", 19.9], ["Banana prata", "Hortifruti", 6.4], ["Chocolate ao leite", "Chocolates/Doces", 7.9], ["Refrigerante 2 L", "Bebidas", 9.5], ["Água sanitária", "Limpeza", 5.2], ["Sabonete", "Higiene Pessoal", 3.1], ["Esponja", "Casa/Utilidades", 4.8], ["Dipirona", "Farmácia", 12.7], ["Leite integral 1 L", "Mercearia", 5.6], ["Queijo mussarela", "Açougue/Frios", 42], ["Tomate", "Hortifruti", 8.9], ["Cerveja lata", "Bebidas", 4.5]];
  const MERC = ["Mercado Alfa", "Atacadão Beta", "Padaria Central", "Farmácia Vida"]; const rows = []; let id = 1;
  for (let m = 0; m < 6; m++) for (let n = 0; n < 7; n++) { const mes = new Date(Date.UTC(2026, 10 - m, 1)), dia = 2 + n * 4, d = new Date(Date.UTC(mes.getUTCFullYear(), mes.getUTCMonth(), dia)); if (d > new Date("2026-11-28")) continue;
    const merc = MERC[(m + n) % 4], num = "N" + m + n; for (let k = 0; k < 6; k++) { const p = PRODS[(m * 3 + n * 2 + k) % PRODS.length], q = 1 + (k % 3), vu = Math.round(p[2] * (0.92 + ((m + k) % 5) * 0.04) * 100) / 100;
      rows.push({ id: id++, data: d.toISOString().slice(0, 10), mes: d.toISOString().slice(0, 7), mercado: merc, numero: num, forma_pagamento: "Cartão", categoria: p[1], descricao: p[0].toUpperCase(), produto: p[0], produto_id: null, quantidade: q, unidade: "UN", valor_unitario: vu, valor_total: Math.round(vu * q * 100) / 100, desconto: 0, observacao: null, subcategoria: null }); } }
  return { rows, papel };
}

async function abrir(papel, tema, largura, altura) {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const nav = await abrirNavegador(), ctx = await nav.newContext({ viewport: { width: largura, height: altura }, colorScheme: tema, reducedMotion: "reduce" }), pag = await ctx.newPage(), erros = [];
  pag.on("pageerror", (e) => erros.push(e.message));
  await pag.addInitScript(({ F, tema }) => {
    try { localStorage.setItem("rac-tema", tema); } catch (e) {}
    const tab = { compras: F.rows, membros: F.papel === "casa" ? [{ dono: "u-dono" }] : [], compras_online: [], pedidos: [], notas: [], itens: [], produtos: [], mercados: [] };
    function q(t) { let dados = tab[t] || [], modo = "lista"; const b = { select() { return b; }, order() { return b; }, eq() { return b; }, neq() { return b; }, in() { return b; }, is() { return b; }, gte() { return b; }, lte() { return b; }, gt() { return b; }, lt() { return b; }, like() { return b; }, ilike() { return b; }, or() { return b; }, not() { return b; }, filter() { return b; }, limit() { return b; }, match() { return b; }, contains() { return b; },
      range(a, z) { dados = dados.slice(a, z + 1); return b; }, single() { modo = "um"; return b; }, maybeSingle() { modo = "um"; return b; }, insert() { return b; }, update() { return b; }, upsert() { return b; }, delete() { return b; },
      then(ok, er) { return Promise.resolve({ data: modo === "um" ? (dados[0] || null) : dados, error: null }).then(ok, er); } }; return b; }
    const cli = { from: (t) => q(t), rpc: () => Promise.resolve({ data: null, error: null }), functions: { invoke: () => Promise.resolve({ data: null, error: null }) }, storage: { from: () => ({}) },
      auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: F.papel === "casa" ? "u-casa" : "u-dono", email: "x@example.com" }, access_token: "t" } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), mfa: { getAuthenticatorAssuranceLevel: () => Promise.resolve({ data: { nextLevel: "aal1", currentLevel: "aal1" } }) }, getUser: () => Promise.resolve({ data: { user: { id: "u-dono" } } }), signOut: () => Promise.resolve({}) } };
    window.supabase = { createClient: () => cli };
  }, { F: falso(papel), tema });
  await pag.goto(`http://127.0.0.1:${servidor.address().port}/`);
  await pag.waitForFunction(() => document.documentElement.classList.contains("logado"), null, { timeout: 20000 });
  await pag.waitForTimeout(1000);
  return { pag, erros, fechar: async () => { await nav.close(); servidor.close(); } };
}
const ir = async (pag, hash) => { await pag.evaluate((h) => { location.hash = "#" + h; }, hash); await pag.waitForFunction(() => document.querySelector("#mercado-view .mk-nav"), null, { timeout: 15000 }); await pag.waitForTimeout(500); await pag.evaluate(() => window.scrollTo(0, 0)); };
const VISTAS = ["mercado/central", "mercado/area/mercado", "mercado/precos", "mercado/notas"];

for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["computador 1440", 1440, 900], ["celular 390", 390, 844]]) {
  test(`Mercado do DONO · ${nome} · tema ${tema}: visual do Metis (azul, título duplicado oculto), sem rolagem lateral, sem erro e, no escuro, sem bloco branco fixo`, { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrir("dono", tema, w, h);
    try {
      for (const v of VISTAS) {
        await ir(pag, v);
        const m = await pag.evaluate(() => ({ over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, casa: document.documentElement.classList.contains("casa"),
          h1: getComputedStyle(document.querySelector("#mercado .mk-tit h1")).display, bt: getComputedStyle(document.querySelector("#mercado .mkadd")).backgroundColor, raio: getComputedStyle(document.querySelector("#mercado .mkadd")).borderRadius,
          brancos: [...document.querySelectorAll("#mercado *")].filter((e) => e.offsetParent && getComputedStyle(e).backgroundColor === "rgb(255, 255, 255)" && e.getBoundingClientRect().width > 40 && e.tagName !== "IMG").length }));
        assert.equal(m.casa, false, v + ": é o dono"); assert.equal(m.over, false, v + ": sem rolagem lateral"); assert.equal(m.h1, "none", v + ": o título repetido do Mercado fica oculto para o dono");
        assert.equal(m.bt, "rgb(37, 99, 235)", v + ": o botão primário é o azul do Metis (não o verde antigo)"); assert.equal(m.raio, "6px", v + ": botão com raio de 6 px");
        if (tema === "dark") assert.equal(m.brancos, 0, v + ": nenhum fundo branco fixo no tema escuro");
      }
      assert.deepEqual(erros, [], "sem erro de página");
    } finally { await fechar(); }
  });
  test(`Mercado da FERNANDA (papel casa) · ${nome} · tema ${tema}: continua como era (título, verde, menu sem os grupos do dono), sem rolagem lateral nem erro`, { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrir("casa", tema, w, h);
    try {
      for (const v of VISTAS) {
        await ir(pag, v);
        const m = await pag.evaluate(() => ({ casa: document.documentElement.classList.contains("casa"), h1: getComputedStyle(document.querySelector("#mercado .mk-tit h1")).display, bt: getComputedStyle(document.querySelector("#mercado .mkadd")).backgroundColor, raio: getComputedStyle(document.querySelector("#mercado .mkadd")).borderRadius,
          grupos: [...document.querySelectorAll("#navgrp h4.areat")].filter((e) => getComputedStyle(e).display !== "none").length, cab: getComputedStyle(document.querySelector(".admin-header")).display }));
        assert.equal(m.casa, true, v + ": é a casa"); assert.notEqual(m.h1, "none", v + ": o título do Mercado continua visível para a Fernanda"); assert.equal(m.bt, "rgb(7, 143, 112)", v + ": o botão continua verde");
        assert.equal(m.raio, "12px", v + ": o botão continua com o raio de sempre"); assert.equal(m.grupos, 0, v + ": o menu da Fernanda não mostra os títulos de grupo do dono"); assert.equal(m.cab, "none", v + ": o cabeçalho do Metis não aparece para a Fernanda");
      }
      assert.deepEqual(erros, [], "sem erro de página");
    } finally { await fechar(); }
  });
}
