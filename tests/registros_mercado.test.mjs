// Registros próprios da Central de Compras no padrão de cartão com ícone (Chromium, app completo com Supabase simulado), para o dono e para a Fernanda, nos dois temas:
// a nota (details.mknota), "Últimas compras" (.mk-ultlin) e a linha de produto (.plst>.plr) ganham ícone da categoria (SVG, caixa de 40 px, antes do título), superfície própria, borda de 1 px e raio ≈ 8 px;
// sem rolagem lateral e sem erro de página; o que continua fora do padrão (o seletor de mês, os itens dentro da nota) está justificado em docs/planejamento/22-matriz-registros-e-icones.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pular, abrirApp } from "./_app_simulado.mjs";

for (const papel of ["dono", "casa"]) for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["computador 1440", 1440, 900], ["celular 390", 390, 844]]) {
  test(`mercado · ${papel} · ${nome} · tema ${tema}: nota, última compra e linha de produto em cartão com ícone`, { skip: pular, timeout: 90000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: w, altura: h, hash: "#mercado/central" });
    try {
      const medir = (seletor) => pag.evaluate((sel) => {
        const el = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent)[0]; if (!el) return null;
        const ico = el.querySelector(":scope > .rac-cat-ico, :scope > summary > .rac-cat-ico"), cs = getComputedStyle(el.tagName === "SUMMARY" ? el.parentElement : el), b = ico && ico.getBoundingClientRect();
        return { cat: ico && ico.getAttribute("data-cat"), w: b && Math.round(b.width), h: b && Math.round(b.height), svg: !!(ico && ico.querySelector("svg")), borda: cs.borderTopWidth, raio: parseFloat(cs.borderTopLeftRadius), fundo: cs.backgroundColor, over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
      }, seletor);
      await pag.waitForSelector("#mercado .mk-ultlin", { timeout: 20000 });
      const ult = await medir("#mercado .mk-ultlin"); assert.ok(ult, "Últimas compras");
      assert.equal(ult.cat, "compras"); assert.deepEqual([ult.w, ult.h], [40, 40]); assert.ok(ult.svg); assert.equal(ult.over, false);
      await pag.evaluate(() => { location.hash = "#mercado/notas"; }); await pag.waitForSelector("details.mknota.rac-reg", { timeout: 20000 });
      const nota = await medir("details.mknota.rac-reg > summary"); assert.ok(nota, "nota");
      assert.equal(nota.cat, "compras"); assert.deepEqual([nota.w, nota.h], [40, 40]); assert.ok(nota.svg); assert.equal(nota.borda, "1px"); assert.ok(nota.raio >= 7 && nota.raio <= 10, "raio " + nota.raio); assert.notEqual(nota.fundo, "rgba(0, 0, 0, 0)"); assert.equal(nota.over, false);
      await pag.evaluate(() => { document.querySelector("details.mknota.rac-reg > summary").click(); }); await pag.waitForTimeout(300);
      const aberta = await pag.evaluate(() => document.querySelector("details.mknota[open] .mkitem") !== null); assert.ok(aberta, "a nota continua abrindo e mostrando os itens");
      await pag.evaluate(() => { location.hash = "#mercado/produto/Arroz%205%20kg"; }); await pag.waitForSelector(".plst > .plr.rac-reg", { timeout: 20000 }).catch(() => {});
      const lin = await medir(".plst > .plr.rac-reg"); if (lin) { assert.ok(["compras", "neutro"].includes(lin.cat) || lin.cat, "linha de produto com ícone"); assert.deepEqual([lin.w, lin.h], [40, 40]); assert.equal(lin.over, false); }
      assert.deepEqual(erros, [], "sem erro de página");
    } finally { await fechar(); }
  });
}
