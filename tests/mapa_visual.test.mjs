// Lote 6 do novo RAC · qualidade VISUAL e de UX do MAPA e do widget mapa.percursos, medida num navegador de verdade (Chromium): computador 1440, tablet 1000 e celular 390, nos temas claro e escuro.
// As mesmas medições dos Lotes 1 a 3 (tests/workspace_visual.test.mjs): sem rolagem lateral, sem sobreposição entre itens da lista, alvos de toque de 44 px (chips, botões, campos, cada item), contraste WCAG do texto,
// nenhum texto cortado, mapa inteiro dentro da tela e com altura útil, e os estados: normal, formulário (modo de edição), resultado parcial e vazio.
// RAC_CAPTURAS=1 grava as capturas em docs/planejamento/img/ (lote6-*); com RAC_LEAFLET=<pasta dist do pacote leaflet@1.9.4> o mapa sai com o Leaflet de verdade (tiles substituídos por um quadro neutro; sem rede).
// Validação em navegador automatizado: NÃO substitui o teste no iPhone real.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pular, abrirMapa, raiz } from "./_mapa_comum.mjs";

const fonteVis = fs.readFileSync(path.join(raiz, "tests/workspace_visual.test.mjs"), "utf8");
const medir = new Function(fonteVis.slice(fonteVis.indexOf("const medir = {"), fonteVis.indexOf("for (const tema of")).replace(/^const medir = /, "return ").replace(/;\s*$/, ""))();
const captura = async (pag, nome) => { if (process.env.RAC_CAPTURAS) { await pag.waitForTimeout(500); const larg = await pag.evaluate(() => window.innerWidth); await pag.screenshot({ path: path.join(raiz, "docs/planejamento/img", nome + ".png"), fullPage: larg > 390 }); } };
const semRolagem = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
const sobrepostos = () => { const r = [...document.querySelectorAll(".mp-painel .mp-item, .mp-painel .mp-acoes .rac-btn")].filter((e) => e.offsetParent).map((e) => ({ id: (e.textContent || "").trim().slice(0, 24), b: e.getBoundingClientRect() })), bad = [];
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i].b, b = r[j].b, w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 1 && h > 1) bad.push(r[i].id + "×" + r[j].id); } return bad; };
const cortados = () => [...document.querySelectorAll(".mp-item-corpo b, .mp-item-corpo span, .mp-status, .mp-legenda li, .rac-chip")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === "visible" && getComputedStyle(e).display !== "inline").map((e) => (e.textContent || "").trim().slice(0, 40));
const mapaOk = () => { const m = document.querySelector(".mp-mapa"), b = m.getBoundingClientRect(); return { dentro: b.left >= -1 && b.right <= window.innerWidth + 1, alturaUtil: b.height >= 300, largura: Math.round(b.width), altura: Math.round(b.height) }; };
const CONTRASTE = [".mp-item-corpo b", ".mp-item-corpo .rac-t-sec", ".mp-legenda", ".mp-status", ".mp-controles .rac-chip", ".mp-controles .rac-t-rotulo", ".rac-card .rac-t-legenda", ".rac-card-cab h3", ".rac-estado .rac-t-texto"];
const ALVOS = [".mp-controles .rac-chip", ".mp-controles select", ".mp-painel .rac-btn", ".mp-item", ".wk-barra .rac-btn"];

for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["computador 1440", 1440, 900], ["tablet 1000", 1000, 800], ["celular 390", 390, 844]]) {
  test(`visual Mapa · ${nome} · tema ${tema}: sem rolagem lateral, sobreposição, texto cortado ou alvo pequeno; mapa inteiro; contraste; estados`, { skip: pular, timeout: 180000 }, async () => {
    const tag = `${tema === "dark" ? "escuro" : "claro"}-${w}`, t = await abrirMapa({ largura: w, altura: h, tema });
    try {
      await t.pag.waitForFunction(() => document.querySelector(".mp-mapa [data-leaflet-falso], .mp-mapa[data-leaflet-falso], .mp-mapa.leaflet-container") && document.querySelector(".mp-painel .mp-item"), null, { timeout: 15000 }); await t.pag.waitForTimeout(300);
      assert.ok(await t.pag.evaluate(semRolagem), "sem rolagem lateral (" + await t.pag.evaluate(() => document.documentElement.scrollWidth) + ")"); const m = await t.pag.evaluate(mapaOk); assert.ok(m.dentro && m.alturaUtil, "mapa inteiro e com altura útil: " + JSON.stringify(m));
      const larg = await t.pag.evaluate(() => document.querySelector(".mp").getBoundingClientRect().width); assert.ok(m.largura >= larg * 0.6, "o mapa ocupa a maior parte da largura útil: " + m.largura + " de " + Math.round(larg));
      assert.deepEqual(await t.pag.evaluate(sobrepostos), [], "nenhum item sobreposto"); assert.deepEqual(await t.pag.evaluate(cortados), [], "nenhum texto cortado");
      assert.deepEqual(await t.pag.evaluate(medir.alvos, ALVOS), [], "alvos de toque ≥ 44 px"); const f1 = (await t.pag.evaluate(medir.contraste, CONTRASTE)).filter((x) => x.r < x.minimo); assert.deepEqual(f1, [], "contraste do texto");
      assert.equal(await t.pag.evaluate(() => getComputedStyle(document.querySelector(".wk-hero--pag")).backgroundImage), "none", "um cabeçalho por tela: sem a faixa azul que repetia o título (22/12/2026)");
      /* em tela pequena o mapa vem ANTES da lista (controles, mapa, lista), sem esconder filtros */
      const ordem = await t.pag.evaluate(() => ["#mapa-view .mp-controles", "#mapa-view .mp-mapa", "#mapa-view .mp-painel"].map((s) => document.querySelector(s).getBoundingClientRect().top)); if (w < 1280) assert.ok(ordem[0] < ordem[1] && ordem[1] < ordem[2], "ordem: controles, mapa, lista " + ordem); else assert.ok(ordem[0] < ordem[1] && ordem[0] < ordem[2]);
      if (w >= 1280) assert.ok(await t.pag.evaluate(() => document.querySelector(".mp-painel").getBoundingClientRect().left > document.querySelector(".mp-mapa").getBoundingClientRect().left + 100), "no computador a lista fica ao lado do mapa");
      await captura(t.pag, "lote6-mapa-" + tag);
      /* modo de edição: formulário aberto, posição a confirmar */
      await t.pag.click('.mp-painel .rac-btn:text-is("Novo lugar")'); await t.pag.waitForSelector(".mp-form"); await t.pag.fill('.mp-form input[aria-label="Nome do lugar"]', "Padaria de exemplo com um nome bem comprido para testar a quebra de linha"); await t.pag.evaluate(() => window.__mapaClique && window.__mapaClique(-9.9, -19.9)); await t.pag.waitForTimeout(250);
      assert.ok(await t.pag.evaluate(semRolagem), "formulário: sem rolagem lateral"); assert.deepEqual(await t.pag.evaluate(medir.alvos, [".mp-form input", ".mp-form select", ".mp-form .rac-btn"]), [], "formulário: alvos ≥ 44 px");
      const f2 = (await t.pag.evaluate(medir.contraste, [".mp-form .rac-t-rotulo", ".mp-form .rac-t-sec", ".mp-form .rac-btn"])).filter((x) => x.r < x.minimo); assert.deepEqual(f2, [], "formulário: contraste");
      await captura(t.pag, "lote6-mapa-edicao-" + tag);
      await t.pag.click('.mp-form .rac-btn:text-is("Cancelar")');
      assert.deepEqual(t.erros, []);
    } finally { await t.fechar(); }
  });
}
test("visual do Mapa nos estados parcial e vazio (3 larguras × 2 temas): avisos legíveis, sem rolagem lateral, com saída (Tentar de novo)", { skip: pular, timeout: 180000 }, async () => {
  for (const tema of ["light", "dark"]) for (const w of [1440, 1000, 390]) {
    const tag = `${tema === "dark" ? "escuro" : "claro"}-${w}`;
    let t = await abrirMapa({ largura: w, altura: 844, tema, cfg: { falharTabela: "garmin_ativ" } });
    try {
      await t.pag.waitForSelector(".mp-aviso .rac-estado", { timeout: 15000 }); await t.pag.waitForTimeout(300); assert.ok(await t.pag.evaluate(semRolagem), "parcial: sem rolagem lateral"); assert.deepEqual(await t.pag.evaluate(medir.alvos, [".mp-aviso .rac-btn"]), []);
      const f = (await t.pag.evaluate(medir.contraste, [".mp-aviso .rac-t-texto", ".mp-aviso .rac-estado"])).filter((x) => x.r < x.minimo); assert.deepEqual(f, [], "parcial: contraste"); if (w === 390 || w === 1440) await captura(t.pag, "lote6-mapa-parcial-" + tag);
    } finally { await t.fechar(); }
    t = await abrirMapa({ largura: w, altura: 844, tema, lugares: [], mercados: [], tabelas: { garmin_ativ: [], garmin_rotas: [], compras: [] } });
    try {
      await t.pag.waitForSelector(".mp-vazio", { timeout: 15000 }); await t.pag.waitForTimeout(300); assert.ok(await t.pag.evaluate(semRolagem), "vazio: sem rolagem lateral"); assert.deepEqual(await t.pag.evaluate(cortados), []);
      const f = (await t.pag.evaluate(medir.contraste, [".mp-vazio .rac-t-texto", ".mp-painel .rac-t-texto"])).filter((x) => x.r < x.minimo); assert.deepEqual(f, [], "vazio: contraste"); if (w === 390 || w === 1440) await captura(t.pag, "lote6-mapa-vazio-" + tag);
    } finally { await t.fechar(); }
  }
});
test("visual do widget mapa.percursos na Minha Casa (3 larguras × 2 temas): mapa dentro do cartão, sem corte, alvos de 44 px e contraste", { skip: pular, timeout: 180000 }, async () => {
  const LAYOUT = { schema: 1, secoes: [{ id: "s1", titulo: "Mapa", itens: [{ id: "w_000001", tipo: "mapa.percursos", v: 1, col: 12, lin: 0, estado: "ativo", config: { periodo: "30d", percursos: true, estabelecimentos: true, lugares: true } }] }] };
  for (const tema of ["light", "dark"]) for (const w of [1440, 1000, 390]) {
    const tag = `${tema === "dark" ? "escuro" : "claro"}-${w}`, t = await abrirMapa({ largura: w, altura: 844, tema, hash: null, cfg: { paginas: [{ id: "p1", espaco_id: "e-pessoal", titulo: "Minha Casa", ordem: 0, layout: LAYOUT }] } });
    try {
      await t.pag.evaluate(() => { history.replaceState(null, "", "#workspace"); route(); }); await t.pag.waitForSelector(".mp-mapa--widget", { timeout: 15000 }); await t.pag.waitForTimeout(600);
      assert.ok(await t.pag.evaluate(semRolagem), "widget: sem rolagem lateral"); const b = await t.pag.evaluate(() => { const m = document.querySelector(".mp-mapa--widget").getBoundingClientRect(), c = document.querySelector(".mp-mapa--widget").closest(".rac-card, .wk-item, section, article").getBoundingClientRect(); return { dentro: m.left >= c.left - 1 && m.right <= c.right + 1, alt: Math.round(m.height) }; });
      assert.ok(b.dentro && b.alt >= 200, "o mapa cabe no cartão: " + JSON.stringify(b)); assert.deepEqual(await t.pag.evaluate(medir.alvos, [".mp-mapa--widget ~ a.rac-btn", ".wk-corpo-in a.rac-btn"]), [], "widget: alvos ≥ 44 px");
      const f = (await t.pag.evaluate(medir.contraste, [".wk-corpo-in .rac-t-sec"])).filter((x) => x.r < x.minimo); assert.deepEqual(f, [], "widget: contraste"); if (w !== 1000) await captura(t.pag, "lote6-mapa-widget-" + tag);
    } finally { await t.fechar(); }
  }
});
