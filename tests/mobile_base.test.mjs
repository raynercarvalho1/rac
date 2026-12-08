// RAC Mobile · Lote 1 (base iOS; docs/rac-mobile.md). Em Chromium a 440 × 956 (iPhone 16 Pro Max), app completo com Supabase simulado:
// 1) nenhum campo de digitação tem fonte menor que 16px e nenhuma página ganha rolagem lateral (o Safari do iPhone amplia a tela ao tocar num campo menor), em todas as páginas percorridas, dono e casa;
// 2) o toque duplo não amplia (touch-action:manipulation no html) e a pinça continua livre (a viewport não trava o zoom);
// 3) modo teclado: com campo de texto em foco a barra inferior e os botões flutuantes somem; select e horário não contam como teclado; ao sair do campo, voltam;
// 4) no computador (1280 px, mouse) a regra dos 16px não se aplica (a busca do cabeçalho segue com 14px).
// O zoom em si só acontece no WebKit do aparelho: a confirmação final é do dono no iPhone (docs/validacao-visual.md, "Limites conhecidos").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pular, abrirApp, raiz } from "./_app_simulado.mjs";

const SEL = "input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]):not([type=button]):not([type=submit]):not([type=reset]):not([type=image]):not([type=hidden]),select,textarea";
const ROTAS_DONO = ["#rachoje", "#workspace", "#mercado", "#lista", "#agenda", "#saude", "#veiculos", "#olivia", "#eddie", "#documentos", "#fiscal", "#memorias", "#biblioteca", "#mba", "#carreira", "#conhecimento", "#seguranca", "#sistema", "#inbox"];
const ROTAS_CASA = ["#mercado", "#lista", "#veiculos", "#olivia", "#memorias"];

async function camposPequenos(pag) {
  return pag.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => ({ id: e.id || e.name || e.getAttribute("aria-label") || e.className || e.tagName, px: parseFloat(getComputedStyle(e).fontSize) }))
    .filter((c) => c.px < 16), SEL);
}
async function percorrer(papel, rotas) {
  const { pag, erros, fechar } = await abrirApp({ papel, largura: 440, altura: 956, hash: rotas[0] });
  const ruins = [];
  try {
    for (const r of rotas) {
      await pag.evaluate((h) => { location.hash = h; }, r); await pag.waitForTimeout(700);
      for (const c of await camposPequenos(pag)) ruins.push(`${r}: ${c.id} = ${c.px}px`);
      const lado = await pag.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (lado > 1) ruins.push(`${r}: rolagem lateral de ${lado}px (campos maiores não podem estourar a tela)`);
    }
    return { ruins, erros };
  } finally { await fechar(); }
}

test("viewport não trava o zoom de pinça e o CSS tira só o zoom do toque duplo", () => {
  const html = readFileSync(raiz + "index.html", "utf8"), css = readFileSync(raiz + "css/rac.css", "utf8");
  const vp = (html.match(/<meta name="viewport" content="([^"]+)"/) || [])[1] || "";
  assert.ok(vp.includes("width=device-width"), "viewport do celular");
  assert.ok(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?![.\d])/.test(vp), "a pinça continua liberada (acessibilidade; decisão do dono)");
  assert.ok(css.includes("html{touch-action:manipulation}"), "toque duplo não amplia");
});

test("celular (dono): nenhum campo de digitação abaixo de 16px em nenhuma página", { skip: pular, timeout: 240000 }, async () => {
  const { ruins } = await percorrer("dono", ROTAS_DONO);
  assert.deepEqual(ruins, [], "campos com fonte menor que 16px fazem o Safari ampliar a tela ao tocar");
});

test("celular (casa, Fernanda): nenhum campo de digitação abaixo de 16px", { skip: pular, timeout: 120000 }, async () => {
  const { ruins } = await percorrer("casa", ROTAS_CASA);
  assert.deepEqual(ruins, []);
});

test("modo teclado: campo de texto em foco esconde a barra e os flutuantes; select não; ao sair, voltam", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#rachoje" });
  try {
    await pag.evaluate(() => {
      const t = document.createElement("input"); t.type = "text"; t.id = "t-txt"; const s = document.createElement("select"); s.id = "t-sel"; s.innerHTML = "<option>a</option>";
      for (const e of [t, s]) { e.style.cssText = "position:fixed;top:60px;left:0;width:80px"; document.body.appendChild(e); }
    });
    const estado = () => pag.evaluate(() => ({ teclado: document.documentElement.classList.contains("teclado"), barra: getComputedStyle(document.getElementById("barra")).display, mais: getComputedStyle(document.querySelector(".capbtn")).display }));
    const antes = await estado(); assert.equal(antes.teclado, false); assert.notEqual(antes.barra, "none", "barra visível no celular");
    await pag.focus("#t-txt"); await pag.waitForTimeout(50);
    const dig = await estado(); assert.equal(dig.teclado, true); assert.equal(dig.barra, "none", "barra some com o teclado"); assert.equal(dig.mais, "none", "+ some com o teclado");
    await pag.evaluate(() => document.getElementById("t-txt").blur()); await pag.waitForTimeout(50);
    const depois = await estado(); assert.equal(depois.teclado, false); assert.notEqual(depois.barra, "none", "barra volta ao sair do campo");
    await pag.focus("#t-sel"); await pag.waitForTimeout(50);
    assert.equal((await estado()).teclado, false, "select não abre teclado: a barra fica");
    await pag.evaluate(() => { document.getElementById("t-txt").focus(); document.getElementById("t-txt").remove(); location.hash = "#lista"; }); await pag.waitForTimeout(400);
    assert.equal((await estado()).teclado, false, "campo removido em foco + troca de página não deixa a barra escondida");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("computador: a regra dos 16px não vale (busca do cabeçalho com 14px)", { skip: pular, timeout: 60000 }, async () => {
  const { pag, fechar } = await abrirApp({ largura: 1280, altura: 800, hash: "#rachoje" });
  try {
    const px = await pag.evaluate(() => { const e = document.querySelector(".hd-busca .search input"); return e ? parseFloat(getComputedStyle(e).fontSize) : null; });
    if (px !== null) assert.equal(px, 14);
  } finally { await fechar(); }
});
