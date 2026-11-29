// Registros próprios dos módulos (que não são <ul class="wl">) no mesmo padrão de cartão com ícone: item de estudo (.exl label), nota do Fiscal (ul.fxlista), registro do Knowledge (a.kn-item),
// aniversário (.bdrow) e a família do Mercado (categoria e estabelecimento). Chromium, app completo com Supabase simulado; a marcação é inserida na área principal com a mesma forma que o módulo desenha,
// e o decorador de js/categorias.js (observador da área principal) põe o ícone e o cartão. Vale para o dono e para a Fernanda, nos dois temas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pular, abrirApp } from "./_app_simulado.mjs";

const MARCACAO = `<div id="t-reg">
  <div class="exl"><label><input type="checkbox"><span class="grow"><b>SQLBolt</b><span class="sub">Lições</span></span><a class="ghostbtn" href="#">Abrir</a></label><label><input type="checkbox"><span class="grow"><b>Select Star</b></span></label></div>
  <ul class="fxlista"><li><details class="fxdet"><summary><span>Emitente · R$ 10,00 · 2026-11-01</span></summary><div>detalhe</div></details></li><li><details class="fxdet"><summary><span>Outro emitente</span></summary></details></li></ul>
  <div><a class="kn-item" href="#conhecimento/x"><div class="hjmeta">Regra</div><b class="kn-tit">Título do registro</b><span class="sub kn-res">Resumo</span></a></div>
  <div><div class="bdrow"><span>03/12</span><span class="who">Ana</span><span>30 anos</span><button type="button">★</button></div></div>
</div>`;

for (const papel of ["dono", "casa"]) for (const tema of ["light", "dark"]) {
  test(`registros próprios · ${papel} · tema ${tema}: estudo, nota fiscal, Knowledge e aniversário em cartão com ícone da categoria`, { skip: pular, timeout: 90000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: 1280, altura: 800, hash: "#rachoje" });
    try {
      await pag.evaluate((html) => { const d = document.createElement("div"); d.innerHTML = html; document.querySelector("main").appendChild(d.firstElementChild); }, MARCACAO);
      await pag.waitForFunction(() => document.querySelectorAll("#t-reg .rac-cat-ico").length >= 6, null, { timeout: 8000 });
      const m = await pag.evaluate(() => {
        const q = (s) => document.querySelector(s), ico = (el) => el && el.querySelector(":scope > .rac-cat-ico"), cat = (el) => { const i = ico(el); return i && i.getAttribute("data-cat"); };
        const label = q("#t-reg .exl > label"), sum = q("#t-reg ul.fxlista summary"), kn = q("#t-reg a.kn-item"), bd = q("#t-reg .bdrow"), det = q("#t-reg details.fxdet");
        const cs = (el) => { const c = getComputedStyle(el); return { borda: c.borderTopWidth, raio: parseFloat(c.borderTopLeftRadius), fundo: c.backgroundColor }; };
        return { estudo: cat(label), caixaAntes: label.firstElementChild.tagName, estudoCartao: cs(label), fiscal: cat(sum), fiscalCartao: cs(det), kn: cat(kn), bd: cat(bd), bdCartao: cs(bd), caixa: Math.round(ico(label).getBoundingClientRect().width), total: document.querySelectorAll("#t-reg .rac-cat-ico").length, over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
      });
      assert.equal(m.estudo, "educacao"); assert.equal(m.caixaAntes, "INPUT", "a caixa de marcar continua na frente; o ícone vem depois dela"); assert.equal(m.fiscal, "financas"); assert.equal(m.kn, "sistema"); assert.equal(m.bd, "agenda");
      for (const c of [m.estudoCartao, m.fiscalCartao, m.bdCartao]) { assert.equal(c.borda, "1px"); assert.ok(c.raio >= 7 && c.raio <= 10); assert.notEqual(c.fundo, "rgba(0, 0, 0, 0)"); }
      assert.equal(m.caixa, 40); assert.equal(m.total, 6, "2 estudos + 2 notas + 1 Knowledge + 1 aniversário"); assert.equal(m.over, false);
      /* idempotente: o observador não repete o ícone ao redesenhar */
      await pag.evaluate(() => { document.querySelector("#t-reg").appendChild(document.createElement("span")); }); await pag.waitForTimeout(300);
      assert.equal(await pag.evaluate(() => document.querySelectorAll("#t-reg .rac-cat-ico").length), 6);
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}
