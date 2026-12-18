// Registros em cartão com ícone por categoria (Chromium, app completo com Supabase simulado): em TODOS os perfis (dono e Fernanda) e nos dois temas, cada registro de uma lista padrão tem superfície própria
// (fundo diferente do painel), borda de 1 px, raio ≈ 8 px, 8 a 12 px entre registros, 12 a 16 px por dentro, e o ícone da categoria (caixa de 40 px, glifo com contraste ≥ 3:1) antes do título;
// a lista densa (class "denso") e as tabelas continuam como eram. A regra de qual categoria vale está em tests/categorias.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pular, abrirApp, REGISTROS } from "./_app_simulado.mjs";

const lum = (rgb) => { const c = rgb.map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ctr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const cor = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);

for (const papel of ["dono", "casa"]) for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["computador 1440", 1440, 900], ["celular 390", 390, 844]]) {
  test(`registros · ${papel} · ${nome} · tema ${tema}: cartão individual com ícone de categoria na Lista de compras e na Olivia`, { skip: pular, timeout: 90000 }, async () => {
    /* as compras fictícias vão até 28/11/2026 e o "possivelmente acabando" ignora o que não se compra há mais de 21 dias: o relógio do navegador fica em 01/12/2026 (antes, o teste quebrava sozinho a partir de 18/12/2026) */
    const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: w, altura: h, tabelas: { registros: REGISTROS() }, antesDeAbrir: (p) => p.clock.setFixedTime(new Date("2026-12-01T12:00:00-03:00")) });
    try {
      /* a Lista não tem mais lista padrão (ul.wl): "Possivelmente acabando" passou ao Design System (Entrega 2 do assistente, 11/12/2026), registro em ul.rac-lista com o ícone no item */
      await pag.evaluate(() => { location.hash = "#lista"; }); await pag.waitForFunction(() => document.querySelector("#listaprev ul.rac-lista > li"), null, { timeout: 15000 }); await pag.waitForTimeout(600);
      const l = await pag.evaluate(() => { const li = [...document.querySelectorAll("#listaprev ul.rac-lista > li.rac-reg")].filter((e) => e.offsetParent)[0]; if (!li) return null; const it = li.querySelector(".rac-linha-item"), ico = it && it.querySelector(":scope > .rac-cat-ico"), card = li.closest(".rac-card");
        return { cat: ico && ico.getAttribute("data-cat"), primeiro: !!ico && it.firstElementChild === ico, svg: !!(ico && ico.querySelector("svg")), aria: ico && ico.getAttribute("aria-hidden"), bg: getComputedStyle(it).backgroundColor, painel: getComputedStyle(card).backgroundColor, borda: getComputedStyle(it).borderTopWidth, over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; });
      assert.ok(l, "lista: registro do Design System em #listaprev"); assert.deepEqual([l.cat, l.primeiro, l.svg, l.aria], ["compras", true, true, "true"], "lista: ícone de compras em SVG antes do título");
      assert.notEqual(l.bg, l.painel, "lista: o registro tem fundo próprio, diferente do cartão"); assert.equal(l.borda, "1px", "lista: borda de 1 px"); assert.equal(l.over, false, "lista: sem rolagem lateral");
      for (const [rota, cat] of [["olivia", "familia"]]) {
        await pag.evaluate((r) => { location.hash = "#" + r; }, rota); await pag.waitForFunction(() => document.querySelector("main ul.wl > li, main ul.rac-lista > li"), null, { timeout: 15000 }); await pag.waitForTimeout(600);
        const m = await pag.evaluate(() => {
          const li = [...document.querySelectorAll("main ul.wl > li.rac-reg:not(.alerta)")].filter((e) => e.offsetParent)[0] || [...document.querySelectorAll("main ul.wl > li.rac-reg")].filter((e) => e.offsetParent)[0]; if (!li) return null; const alerta = li.classList.contains("alerta");
          const cs = getComputedStyle(li), ul = li.parentElement, pai = (function (e) { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c !== "rgba(0, 0, 0, 0)" && c !== "transparent") return c; } return "rgb(255, 255, 255)"; })(ul), ico = li.querySelector(":scope > .rac-cat-ico"), ic = ico && getComputedStyle(ico), irm = li.nextElementSibling;
          return { cat: ico && ico.getAttribute("data-cat"), caixaW: ico && Math.round(ico.getBoundingClientRect().width), caixaH: ico && Math.round(ico.getBoundingClientRect().height), svg: !!(ico && ico.querySelector("svg")), icoBg: ic && ic.backgroundColor, icoFg: ic && ic.color, bg: cs.backgroundColor, painel: pai, borda: cs.borderTopWidth, raio: parseFloat(cs.borderTopLeftRadius), pad: [cs.paddingTop, cs.paddingLeft].map(parseFloat), gap: parseFloat(getComputedStyle(ul).rowGap), primeiro: li.firstElementChild === ico, alerta, over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, ariaIco: ico && ico.getAttribute("aria-hidden") };
        });
        assert.ok(m, `${rota}: precisa haver ao menos um registro em ul.wl com a classe rac-reg`);
        assert.equal(m.cat, cat, `${rota}: categoria do ícone`); assert.equal(m.primeiro, true, `${rota}: o ícone vem ANTES do título`); assert.equal(m.svg, true, `${rota}: ícone em SVG`); assert.equal(m.ariaIco, "true");
        assert.deepEqual([m.caixaW, m.caixaH], [40, 40], `${rota}: caixa do ícone de 40 px`);
        assert.ok(ctr(cor(m.icoFg), cor(m.icoBg)) >= 3, `${rota}: contraste do glifo ${ctr(cor(m.icoFg), cor(m.icoBg)).toFixed(2)}:1`);
        assert.notEqual(m.bg, m.painel, `${rota}: o registro tem fundo próprio, diferente do painel`); assert.equal(m.borda, "1px", `${rota}: borda de 1 px`);
        if (!m.alerta) assert.ok(m.raio >= 7 && m.raio <= 10, `${rota}: raio ≈ 8 px (${m.raio})`); if (!m.alerta) assert.ok(m.pad[0] >= 12 && m.pad[0] <= 16 && m.pad[1] >= 12 && m.pad[1] <= 16, `${rota}: padding de 12 a 16 px (${m.pad})`);
        assert.ok(m.gap >= 8 && m.gap <= 12, `${rota}: 8 a 12 px entre registros (${m.gap})`); assert.equal(m.over, false, `${rota}: sem rolagem lateral`);
      }
      assert.deepEqual(erros, [], "sem erro de página");
    } finally { await fechar(); }
  });
}

test("registros · lista densa (class denso) e tabela continuam sem cartão", { skip: pular, timeout: 90000 }, async () => {
  const { pag, fechar } = await abrirApp({ papel: "dono", tema: "light", largura: 1280, altura: 800 });
  try {
    await pag.evaluate(() => { const ul = document.createElement("ul"); ul.className = "wl denso"; ul.id = "t-denso"; ul.innerHTML = "<li><span class='grow'><b>Linha densa</b></span></li><li><span class='grow'><b>Outra</b></span></li>"; document.querySelector("main").appendChild(ul); const u2 = document.createElement("ul"); u2.className = "wl"; u2.id = "t-none"; u2.setAttribute("data-cat", "none"); u2.innerHTML = "<li><span class='grow'><b>Sem ícone</b></span></li>"; document.querySelector("main").appendChild(u2); });
    await pag.waitForTimeout(300);
    const m = await pag.evaluate(() => { const li = document.querySelector("#t-denso > li"), cs = getComputedStyle(li), n = document.querySelector("#t-none > li"); return { icones: document.querySelectorAll("#t-denso .rac-cat-ico").length, borda: cs.borderTopWidth, fundo: cs.backgroundColor, semIco: n.querySelectorAll(".rac-cat-ico").length }; });
    assert.equal(m.icones, 0, "lista densa não ganha ícone"); assert.equal(m.borda, "0px", "lista densa não vira cartão"); assert.equal(m.fundo, "rgba(0, 0, 0, 0)"); assert.equal(m.semIco, 0, 'data-cat="none" desliga o ícone');
  } finally { await fechar(); }
});

/* indicador em destaque (azul, texto branco) clicável: no hover continua azul. Reprovava antes da correção: o hover do dono trocava o fundo para cinza-claro e o texto branco sumia (visto na Minha Casa, "Compras: gasto do período") */
for (const papel of ["dono", "casa"]) for (const tema of ["light", "dark"]) {
  test(`indicador em destaque · ${papel} · tema ${tema}: o hover não troca o fundo azul (texto branco continua legível)`, { skip: pular, timeout: 90000 }, async () => {
    const { pag, fechar } = await abrirApp({ papel, tema, largura: 1280, altura: 800 });
    try {
      await pag.evaluate(() => { const a = document.createElement("a"); a.className = "rac-kpi rac-kpi--destaque"; a.id = "t-kpi"; a.href = "#t"; a.innerHTML = '<span class="rac-t-rotulo">Gasto · este mês</span><b class="rac-t-num">R$ 3.551,12</b>'; document.querySelector("main").prepend(a); });
      const lido = () => pag.evaluate(() => { const cs = getComputedStyle(document.getElementById("t-kpi")); return { img: cs.backgroundImage, cor: getComputedStyle(document.querySelector("#t-kpi .rac-t-num")).color }; });
      const antes = await lido(); await pag.hover("#t-kpi"); await pag.waitForTimeout(250); const hover = await lido();
      assert.match(antes.img, /gradient/, "em repouso o fundo é o degradê azul"); assert.match(hover.img, /gradient/, "no hover continua o degradê azul: " + hover.img); assert.match(hover.cor, /255, 255, 255/, "o número continua branco");
    } finally { await fechar(); }
  });
}
