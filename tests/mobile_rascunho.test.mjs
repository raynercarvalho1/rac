// RAC Mobile · Lote 4 (docs/rac-mobile.md): rascunho de formulário antes da câmera e da galeria.
// Núcleo (NUCLEO.rasc*) e o app completo no Chromium a 440 × 956: preencher, "abrir a câmera", RECARREGAR a página (o que o iPhone faz com o app instalado
// quando falta memória) e conferir que o formulário volta com o texto e as fotos; Cancelar/Descartar apaga; o rascunho é por pessoa e sai ao sair da conta.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { pular, abrirApp, REGISTROS } from "./_app_simulado.mjs";

const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(new URL("../nucleo.js", import.meta.url), "utf8"), ctx);
const N = ctx.RACnucleo;

test("núcleo: chave por pessoa, sujo, validade, limite de arquivos, aviso e reabrir", () => {
  assert.equal(N.rascChave("u-1", "abast:novo:civic"), "rac-rasc:u-1:abast:novo:civic");
  assert.equal(N.rascChave("", "x"), null, "sem pessoa não há rascunho");
  assert.equal(N.rascChave("u-1", ""), null);
  assert.notEqual(N.rascChave("u-1", "a"), N.rascChave("u-2", "a"), "dono e Fernanda no mesmo aparelho não se misturam");
  assert.equal(N.rascSujo({ km: "" }, { km: "" }, 0), false);
  assert.equal(N.rascSujo({ km: "" }, { km: "18181" }, 0), true);
  assert.equal(N.rascSujo({ km: "" }, { km: "" }, 1), true, "uma foto basta");
  assert.equal(N.rascSujo({ km: "10" }, { km: 10 }, 0), false, "mesmo valor em outro tipo não suja");
  const agora = Date.parse("2026-12-11T12:00:00Z");
  assert.equal(N.rascValido({ t: agora - 60e3, v: {} }, agora), true);
  assert.equal(N.rascValido({ t: agora - 8 * 864e5, v: {} }, agora), false, "vence em 7 dias");
  assert.equal(N.rascValido({ t: agora, v: null }, agora), false);
  assert.equal(N.rascValido(null, agora), false);
  assert.deepEqual([...N.rascCabem([5e6, 50e6, 3e6], 40e6)], [0, 2], "vídeo grande fica de fora, o resto entra");
  assert.match(N.rascAviso({ t: agora - 60e3 }, 2, 0, agora), /Recuperei o que você tinha preenchido \(hoje às \d\d:\d\d\), com 2 fotos ou arquivos\. Nada foi salvo ainda/);
  assert.match(N.rascAviso({ t: agora - 3 * 864e5 }, 0, 1, agora), /\(\d\d\/\d\d às .*1 arquivo não pôde ser guardado/);
  assert.equal(N.rascReabrir({ u: "u-1", c: "captura", t: agora - 60e3 }, "u-1", agora), "captura");
  assert.equal(N.rascReabrir({ u: "u-1", c: "captura", t: agora - 31 * 60e3 }, "u-1", agora), null, "marca velha não reabre");
  assert.equal(N.rascReabrir({ u: "u-2", c: "captura", t: agora }, "u-1", agora), null, "marca de outra pessoa não reabre");
  assert.equal(N.rascReabrir(null, "u-1", agora), null);
});

test("estrutura: o módulo é carregado pelos formulários, está no service worker e ninguém grava rascunho no banco", () => {
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8"), sw = fs.readFileSync(new URL("../sw.js", import.meta.url), "utf8"), r = fs.readFileSync(new URL("../js/rascunho.js", import.meta.url), "utf8");
  for (const m of ["familia", "fiscal", "memorias", "captura"]) assert.match(app, new RegExp('(^|[,{"])' + m + '"?:\\[[^\\]]*"rascunho"'), m + " depende de rascunho");
  assert.ok(sw.includes('"./js/rascunho.js"'));
  assert.doesNotMatch(r, /\bSB\.|from\(|rpc\(|fetch\(/, "o rascunho nunca sai do aparelho");
  assert.match(app, /rascLimparTudo\(\);hojeLimparLocal\(\);\s*SB\.auth\.signOut/, "sair da conta apaga os rascunhos");
  for (const [f, k] of [["familia", "abast:novo:"], ["fiscal", "fiscal:notas"], ["memorias", "memorias:adicionar"], ["captura", '"captura"']])
    assert.ok(fs.readFileSync(new URL(`../js/${f}.js`, import.meta.url), "utf8").includes(k), f);
});

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const esperar = (pag, ms = 300) => pag.waitForTimeout(ms);
const recarregar = async (pag) => { await pag.reload(); await pag.waitForFunction(() => document.documentElement.classList.contains("logado"), null, { timeout: 20000 }); await esperar(pag, 1500); };
const chaves = (pag) => pag.evaluate(() => Object.keys(localStorage).filter((k) => k.indexOf("rac-rasc") === 0).sort());

test("Abastecimento: com o app recarregado no meio da foto, o formulário volta com os campos, o tanque e a foto do painel; Cancelar descarta", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#veiculos/civic", tabelas: { registros: REGISTROS() } });
  try {
    await pag.click("text=⛽ Novo abastecimento"); await esperar(pag);
    const form = ".abconf";
    await pag.setInputFiles('input[aria-label="Foto do painel"]', { name: "painel.png", mimeType: "image/png", buffer: PNG });
    await pag.fill(`${form} input[placeholder="total do painel, em km"]`, "18181");
    await pag.fill(`${form} input[placeholder="da bomba"] >> nth=0`, "4,581");
    await pag.evaluate(() => document.activeElement && document.activeElement.blur()); await esperar(pag);   // o teclado fecha antes do toque no tanque
    await pag.click(`${form} button:has-text("Tanque cheio")`); await esperar(pag, 600);
    // a câmera da bomba vai abrir: o toque já guarda tudo
    await pag.dispatchEvent('input[aria-label="Foto da bomba"]', "pointerdown"); await esperar(pag, 200);
    assert.ok((await chaves(pag)).some((k) => /abast:novo:civic$/.test(k)), "rascunho guardado antes da câmera");
    await recarregar(pag);
    assert.ok(await pag.$(form), "o formulário reabriu sozinho");
    assert.equal(await pag.inputValue(`${form} input[placeholder="total do painel, em km"]`), "18181");
    assert.equal(await pag.inputValue(`${form} input[placeholder="da bomba"] >> nth=0`), "4,581");
    assert.equal(await pag.getAttribute(`${form} button:has-text("Tanque cheio")`, "aria-pressed"), "true", "o tanque voltou");
    assert.equal(await pag.evaluate(() => document.querySelector('input[aria-label="Foto do painel"]').files.length), 1, "a foto do painel voltou para o campo");
    assert.match(await pag.textContent(".rasc-aviso"), /Recuperei o que você tinha preenchido.*1 foto/);
    const larg = await pag.evaluate(() => document.documentElement.scrollWidth); assert.ok(larg <= 440, "sem rolagem lateral com o aviso (" + larg + ")");
    pag.once("dialog", (d) => d.accept());
    await pag.click(`${form} button:has-text("Cancelar")`); await esperar(pag);
    assert.deepEqual((await chaves(pag)).filter((k) => /abast/.test(k)), [], "Cancelar apagou o rascunho");
    await recarregar(pag);
    assert.equal(!!(await pag.$(form)), false, "sem rascunho, nada reabre");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("Captura: texto guardado antes da foto; o app recarregado reabre a folha com o texto; guardar limpa", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#rachoje" });
  try {
    await pag.click("#barracap"); await esperar(pag, 800);
    await pag.fill(".cap-txt", "nota do mercado de sábado");
    await pag.dispatchEvent('.cap-comp button[aria-label="Tirar uma foto ou escolher da galeria"]', "pointerdown"); await esperar(pag, 200);
    assert.ok((await chaves(pag)).includes("rac-rasc-reabrir"), "marca de câmera aberta");
    await recarregar(pag); await esperar(pag, 800);
    assert.ok(await pag.$("#capfundo"), "a folha da Captura reabriu");
    assert.equal(await pag.inputValue(".cap-txt"), "nota do mercado de sábado");
    assert.ok(await pag.$("#capfundo .rasc-aviso"), "com o aviso de recuperado");
    assert.ok(!(await chaves(pag)).includes("rac-rasc-reabrir"), "a marca foi consumida (não reabre de novo)");
    await pag.evaluate(() => { CAPX.espacos = [{ id: "00000000-0000-4000-8000-000000000001", tipo: "pessoal", papel: "dono", arquivado: false }]; });   // o Supabase simulado não tem espaços
    await pag.click(".cap-comp button:has-text('Guardar')"); await esperar(pag, 1200);
    assert.equal(await pag.inputValue(".cap-txt"), "", "guardado: o campo esvazia");
    assert.deepEqual((await chaves(pag)).filter((k) => /captura/.test(k)), [], "e o rascunho sai");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("Central Fiscal: a foto escolhida volta depois do recarregamento, sem ler sozinha (IA só no toque)", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#fiscal" });
  try {
    await pag.waitForSelector('input[aria-label="Escolher notas fiscais (XML, PDF ou foto)"]');
    await pag.setInputFiles('input[aria-label="Escolher notas fiscais (XML, PDF ou foto)"]', { name: "nota.png", mimeType: "image/png", buffer: PNG }); await esperar(pag, 600);
    await recarregar(pag);
    await pag.waitForSelector(".rasc-aviso");
    assert.equal(await pag.evaluate(() => document.querySelector('input[aria-label="Escolher notas fiscais (XML, PDF ou foto)"]').files.length), 1);
    assert.match(await pag.textContent("#fiscal-view"), /1 arquivo recuperado\. Toque em “Ler as notas escolhidas”/);
    pag.once("dialog", (d) => d.accept());
    await pag.click('.rasc-aviso button:has-text("Descartar o rascunho")'); await esperar(pag);
    assert.equal(await pag.evaluate(() => document.querySelector('input[aria-label="Escolher notas fiscais (XML, PDF ou foto)"]').files.length), 0, "descartado: o campo volta vazio");
    assert.deepEqual((await chaves(pag)).filter((k) => /fiscal/.test(k)), []);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
