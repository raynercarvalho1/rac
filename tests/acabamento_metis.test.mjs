// Acabamento Metis 1.1 (só dono): (A) escala tipográfica um nível abaixo, (B) cartões e barras de compras preenchendo a largura com a coluna de valores alinhada,
// (C) cabeçalho azul com degradê discreto e contraste suficiente. Desde a RAC Tech (05/12/2026, decisão do dono) a casa (Fernanda) tem o mesmo visual. Parte estática (css/rac.css) e parte em Chromium (app completo com Supabase simulado).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pular, abrirApp, raiz } from "./_app_simulado.mjs";

const css = fs.readFileSync(raiz + "css/rac.css", "utf8").replace(/\r\n/g, "\n");
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ctr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mistura = (fg, bg, a) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(fg.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, "0")).join("");

test("C · degradê do azul do dono: três tons, transição suave, branco legível em todos (também o subtítulo a 88%) e o degradê base (tela de entrada) continua", () => {
  const donos = css.match(/html\.logado\.rt\{[\s\S]*?--rac-azul-grad:(linear-gradient\([^;]*\));/);
  assert.ok(donos, "o degradê do dono");
  const tons = donos[1].match(/#[0-9A-Fa-f]{6}/g); assert.equal(tons.length, 3, "três tons: variação discreta, não duas cores chapadas");
  for (const t of tons) { assert.ok(ctr("#FFFFFF", t) >= 4.5, `branco sobre ${t}: ${ctr("#FFFFFF", t).toFixed(2)}`); assert.ok(ctr(mistura("#FFFFFF", t, 0.88), t) >= 4.5, `subtítulo (88%) sobre ${t}`); }
  const [r, g, b] = tons.map((t) => [1, 3, 5].map((i) => parseInt(t.slice(i, i + 2), 16))); const dist = (p, q) => Math.max(...p.map((v, i) => Math.abs(v - q[i])));
  assert.ok(dist(r, g) < 40 && dist(g, b) < 60, "passos pequenos entre um tom e o seguinte (sem salto de cor)");
  assert.match(css, /--rac-azul-grad:linear-gradient\(135deg,#0B5FA8 0%,#004A87 55%,#00315C 100%\)/, "o degradê base (antes do login) não mudou");
  assert.match(css, /html\.logado\.rt \.rh-hero\{box-shadow:none\}/); assert.match(css, /html\.logado\.rt \.rh-hero::after\{background:radial-gradient\(closest-side,rgba\(255,255,255,\.07\)/);
});

test("A · escala tipográfica do shell desceu um nível; os tokens base (antes do login) continuam os de antes", () => {
  assert.match(css, /--rac-fs-num:22px; --rac-fs-num-g:28px; --rac-fs-pagina:24px; --rac-fs-secao:16px; --rac-fs-cartao:14px; --rac-fs-texto:14px; --rac-fs-sec:12\.5px; --rac-fs-legenda:12px;/);
  assert.match(css, /--rac-fs-num:34px; --rac-fs-num-g:44px; --rac-fs-pagina:26px; --rac-fs-secao:19px; --rac-fs-cartao:16px;/, "a escala base (antes do login) continua");
  assert.match(css, /--rac-fs-texto:14px/, "o texto corrido fica em 14 px (leitura no iPhone)");
  const bloco = css.slice(css.indexOf("/* Acabamento Metis 1.1"), css.indexOf("/* Fernanda (Metis 1.2)"));
  for (const linha of bloco.split("\n").filter((l) => /^[^\/\s@}]/.test(l))) assert.ok(/^html\.logado\.rt/.test(linha), "regra fora do escopo do dono: " + linha.slice(0, 60));
});

for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["computador 1440", 1440, 900], ["tablet 820", 820, 1100], ["celular 390", 390, 844]]) {
  test(`B · dono · ${nome} · ${tema}: linhas de lista com a largura inteira e números em coluna; barras de compras com a coluna de valores comum; títulos menores`, { skip: pular, timeout: 90000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel: "dono", tema, largura: w, altura: h, hash: "#rachoje" });
    try {
      await pag.waitForSelector("main .rac-lista .rac-linha-item", { timeout: 15000 });
      const m = await pag.evaluate(() => {
        const larg = (e) => Math.round(e.getBoundingClientRect().width), it = [...document.querySelectorAll("main .rac-lista > li")].filter((e) => e.offsetParent), fs = (s) => { const e = document.querySelector(s); return e ? parseFloat(getComputedStyle(e).fontSize) : null; };
        return { curtas: it.filter((li) => li.firstElementChild && larg(li.firstElementChild) < larg(li) - 1).length, total: it.length, h1: fs(".ptitle h1"), over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
      });
      assert.ok(m.total >= 2, "há linhas de lista"); assert.equal(m.curtas, 0, "toda linha preenche a largura do contêiner da lista"); assert.ok(m.h1 >= 22 && m.h1 <= 32, "título da página entre 22 e 32 px (RAC Tech, docs/rac-tech-identidade-visual.md, seção 4; antes Metis ≤ 26): " + m.h1); assert.equal(m.over, false);
      await pag.evaluate(() => { location.hash = "#mercado/painel"; }); await pag.waitForSelector(".hbars .hb", { timeout: 15000 }); await pag.waitForTimeout(500);
      const b = await pag.evaluate(() => { const g = [...document.querySelectorAll(".hbars")].filter((e) => e.offsetParent)[0], l = [...g.children].filter((e) => e.classList.contains("hb")); const r = (e) => e.getBoundingClientRect();
        return { n: l.length, trilhas: l.map((x) => [Math.round(r(x.querySelector(".hbt")).left), Math.round(r(x.querySelector(".hbt")).right)]), valores: l.map((x) => Math.round(r(x.querySelector(".hbv")).right)), pad: Math.round(r(g).right) }; });
      assert.ok(b.n >= 2); assert.equal(new Set(b.trilhas.map((t) => t[0])).size, 1, "as barras começam no mesmo x"); assert.equal(new Set(b.trilhas.map((t) => t[1])).size, 1, "as barras terminam no mesmo x (coluna de valores comum)"); assert.equal(new Set(b.valores).size, 1, "valores alinhados à direita na mesma coluna");
      const cortados = await pag.evaluate(() => [...document.querySelectorAll("#t-anat .rac-linha-meta, #t-anat .rac-linha-corpo b, #t-anat td, #t-anat th")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "-webkit-box").map((e) => e.textContent.trim().slice(0, 20)));
      assert.deepEqual(cortados, [], "nenhum texto cortado");
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}

test("A · casa: desde a RAC Tech (05/12/2026, decisão do dono) a Fernanda tem a mesma escala e o mesmo degradê do dono (execução real)", { skip: pular, timeout: 90000 }, async () => {
  const ler = async (papel) => { const { pag, fechar } = await abrirApp({ papel, tema: "light", largura: 1280, altura: 800, hash: "#mercado" });
    try { return await pag.evaluate(() => { const c = getComputedStyle(document.documentElement); return { cartao: c.getPropertyValue("--rac-fs-cartao").trim(), grad: c.getPropertyValue("--rac-azul-grad").trim(), casa: document.documentElement.classList.contains("casa") }; }); } finally { await fechar(); } };
  const casa = await ler("casa"), dono = await ler("dono");
  assert.equal(casa.casa, true, "entrou como casa"); assert.equal(dono.casa, false);
  assert.equal(casa.cartao, dono.cartao); assert.equal(casa.grad, dono.grad); assert.doesNotMatch(casa.grad, /#0B5FA8/i, "não é mais o degradê antigo da casa");
});

/* ===== Metis 1.2: anatomia dos registros, datas, tabelas e paleta ===== */
test("paleta do dono (slate): neutros e texto com contraste, degradê de fundo e do botão primário nos dois temas; desde a RAC Tech a casa tem o mesmo fundo", () => {
  const claro = css.slice(css.indexOf("html.logado.rt{\n  --rac-dodger:#2563EB"), css.indexOf("@media (prefers-color-scheme: dark){html.logado.rt"));
  const pega = (blk, k) => { const a = new RegExp("--" + k + ":var\\(--([a-z0-9-]+)\\)").exec(blk); if (a) return pega(blk, a[1]); const m = new RegExp("--" + k + ":(#[0-9A-Fa-f]{6})").exec(blk); assert.ok(m, k); return m[1]; };   // Lote 7: as variáveis antigas apontam para --rac-*
  assert.ok(ctr(pega(claro, "ink"), pega(claro, "bg")) >= 7); assert.ok(ctr(pega(claro, "muted"), pega(claro, "rac-papel-2")) >= 4.5);
  const escuro = css.slice(css.indexOf('html.logado.rt[data-theme="dark"]{'));
  assert.ok(ctr(pega(escuro, "ink"), pega(escuro, "rac-papel")) >= 7); assert.ok(ctr(pega(escuro, "muted"), pega(escuro, "rac-papel-2")) >= 4.5);
  for (const blk of [claro, escuro]) { assert.match(blk, /--rac-fundo-grad:linear-gradient\(180deg,#[0-9A-F]{6} 0%,#[0-9A-F]{6} 100%\)/); const t = blk.match(/--rac-pri-grad:linear-gradient\([^;]*\)/)[0].match(/#[0-9A-Fa-f]{6}/g); assert.equal(t.length, 3); for (const c of t) assert.ok(ctr("#FFFFFF", c) >= 4.5, "branco sobre " + c); }
  assert.match(css, /html\.logado\.rt body\{[^}]*background-image:var\(--rac-fundo-grad\)/);
  assert.ok(!/(^|[},])\s*html\.casa /m.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), "nenhuma regra visual só da casa: desde 05/12/2026 o visual é o mesmo para os dois papéis (html.logado.rt.casa só esconde o que ela não acessa)");
});

test("anatomia: regras do celular (linha de cima com ícone e data; título na largura toda), título em até 2 linhas e números em tabela", () => {
  assert.match(css, /@media \(max-width:760px\)\{[^@]*\.rac-linha-item\.rac-linha-item--cima\{display:grid;[^}]*grid-template-areas:"ico meta" "corpo corpo"/);
  assert.match(css, /\.tl-ev,\.tl-ev--compacto\{grid-template-columns:auto minmax\(0,1fr\) auto;grid-template-areas:"ico quando fim" "corpo corpo corpo"/);
  assert.match(css, /a\.rac-linha-item \.rac-linha-corpo>b,\.tl-titulo\{display:-webkit-box;[^}]*-webkit-line-clamp:2/);
  assert.match(css, /li>a:only-child:not\(\.rac-linha-item\)/, "a regra de alvo de toque não rebaixa a linha para inline-flex");
  const tl = fs.readFileSync(raiz + "js/timeline.js", "utf8"); assert.match(tl, /dia===NUCLEO\.somaDiasISO\(hoje,-1\)\?"ontem"/, "hoje, ontem, dd/mm e, em outro ano, dd/mm/aaaa");
});

for (const papel of ["dono", "casa"]) for (const [nome, w, h] of [["iPhone 16 Pro Max 440", 440, 956], ["celular 390", 390, 844], ["tablet 820", 820, 1100], ["computador 1280", 1280, 800]]) {
  test(`anatomia · ${papel} · ${nome}: linha com data vai para a linha de cima no celular e no tablet vertical, linha com valor fica na coluna da direita; tabela numérica à direita`, { skip: pular, timeout: 90000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel, tema: "light", largura: w, altura: h, hash: "#rachoje" });
    try {
      await pag.evaluate(() => {
        const main = document.querySelector("main"), d = document.createElement("div"); d.id = "t-anat";
        d.innerHTML = '<ul class="rac-lista"><li><a class="rac-linha-item" href="#x"><span class="rac-linha-corpo"><b class="rac-t-cartao">Consulta de rotina com um título bem comprido para quebrar a linha na tela do telefone</b><span class="rac-t-sec">descrição</span></span><span class="rac-linha-meta">qui., 03/12</span></a></li>'
          + '<li><a class="rac-linha-item" href="#y"><span class="rac-linha-corpo"><b class="rac-t-cartao">Amazon Servicos de Varejo do Brasil</b><span class="rac-t-sec">última compra em 28/11</span></span><span class="rac-linha-meta"><b>R$ 62,69</b></span></a></li></ul>'
          + '<table><thead><tr><th>Item</th><th>Qtd</th><th>Total</th></tr></thead><tbody><tr><td>Arroz</td><td>2</td><td>R$ 28,90</td></tr><tr><td>Feijão</td><td>1</td><td>R$ 8,50</td></tr></tbody></table>';
        main.appendChild(d);
      });
      await pag.waitForSelector("#t-anat .rac-linha-item--cima", { timeout: 8000 }); await pag.waitForTimeout(300);
      const m = await pag.evaluate(() => {
        const [data, valor] = [...document.querySelectorAll("#t-anat .rac-linha-item")], r = (e) => e.getBoundingClientRect(), cs = (e) => getComputedStyle(e);
        const corpo = (e) => r(e.querySelector(".rac-linha-corpo")), meta = (e) => r(e.querySelector(".rac-linha-meta")), tb = [...document.querySelectorAll("#t-anat table td:nth-child(3), #t-anat table th:nth-child(3)")];
        return { cima: /rac-linha-item--cima/.test(data.className), valorCima: /rac-linha-item--cima/.test(valor.className), dataDisplay: cs(data).display, valorDisplay: cs(valor).display,
          dataEmCima: meta(data).bottom <= corpo(data).top + 1, tituloLargo: Math.round(corpo(data).width), cartaoLargo: Math.round(r(data).width), valorADireita: Math.round(r(valor).right - meta(valor).right), valorMesmaLinha: Math.abs((meta(valor).top + meta(valor).bottom) / 2 - (corpo(valor).top + corpo(valor).bottom) / 2) < 30,
          tabelaDireita: tb.every((e) => cs(e).textAlign === "right" || cs(e).textAlign === "end"), over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
      });
      assert.equal(m.cima, true, "data/situação: linha marcada para a linha de cima"); assert.equal(m.valorCima, false, "valor em dinheiro fica na coluna da direita"); assert.equal(m.tabelaDireita, true, "coluna numérica da tabela alinhada à direita"); assert.equal(m.over, false);
      if (w <= 760) { assert.equal(m.dataDisplay, "grid"); assert.equal(m.dataEmCima, true, "a data fica acima do título"); assert.ok(m.tituloLargo >= m.cartaoLargo - 50, `título na largura do cartão (${m.tituloLargo} de ${m.cartaoLargo})`); }
      assert.ok(m.valorADireita <= 20, "o valor encosta na borda direita do cartão (" + m.valorADireita + ")"); assert.equal(m.valorMesmaLinha, true);
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}
