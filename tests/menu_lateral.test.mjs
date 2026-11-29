// Menu lateral · rolagem independente (Chromium, app completo com Supabase simulado): a barra tem a altura da tela, rola sozinha (roda do mouse, trackpad, toque), a página de trás não rola junto,
// o último bloco (rodapé com Sair e o tema) fica acessível sem reduzir o zoom, e não há rolagem horizontal. Dono e Fernanda, desktop e celular, claro e escuro.
// Reprovou antes de a correção existir: no dono, a barra crescia até o tamanho do conteúdo (≈ 2.500 px) em vez de caber na tela, e a roda do mouse rolava a página.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pular, abrirApp } from "./_app_simulado.mjs";

const CENARIOS = [["desktop 1280×600", 1280, 600, false], ["desktop 1100×520", 1100, 520, false], ["celular 390×560 (gaveta)", 390, 560, true]];
for (const papel of ["dono", "casa"]) for (const [nome, w, h, gaveta] of CENARIOS) for (const tema of ["light", "dark"]) {
  test(`menu lateral · ${papel} · ${nome} · tema ${tema}: rola sozinho, rodapé acessível, página parada, sem rolagem horizontal`, { skip: pular, timeout: 90000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: w, altura: h });
    try {
      if (gaveta) { await pag.evaluate(() => document.getElementById("app").classList.add("open")); await pag.waitForTimeout(400); }
      const a = await pag.evaluate(() => { const s = document.getElementById("side"), b = s.getBoundingClientRect(), cs = getComputedStyle(s); return { sh: s.scrollHeight, ch: s.clientHeight, top: b.top, bottom: b.bottom, vh: innerHeight, ovY: cs.overflowY, horiz: s.scrollWidth > s.clientWidth + 1, y0: scrollY }; });
      assert.ok(a.bottom <= a.vh + 1, `a barra não pode passar da tela: bottom ${a.bottom} > altura ${a.vh}`);
      assert.ok(["auto", "scroll"].includes(a.ovY), "overflow-y do contêiner do menu: " + a.ovY);
      assert.ok(a.sh > a.ch, "com a tela baixa, o conteúdo do menu é maior que a barra (precisa rolar): " + a.sh + " × " + a.ch);
      assert.equal(a.horiz, false, "sem rolagem horizontal no menu");
      if (papel === "dono") assert.ok(Math.abs(a.ch - (a.vh - 56)) <= 40, `a barra do dono tem a altura da tela abaixo do cabeçalho de 56 px (clientHeight ${a.ch}, esperado ≈ ${a.vh - 56})`);
      const c = await pag.evaluate(() => { const b = document.getElementById("side").getBoundingClientRect(); return { x: b.left + 40, y: b.top + 80 }; });
      await pag.mouse.move(c.x, c.y); await pag.mouse.wheel(0, 6000); await pag.waitForTimeout(300);
      const d = await pag.evaluate(() => { const s = document.getElementById("side"), b = s.getBoundingClientRect(), f = s.querySelector(".sidefoot"), fb = f.getBoundingClientRect(); return { st: s.scrollTop, y: scrollY, rodapeNaTela: fb.bottom <= innerHeight + 1 && fb.top >= b.top - 1 && fb.bottom <= b.bottom + 1, fimDaRolagem: s.scrollTop + s.clientHeight >= s.scrollHeight - 2 }; });
      assert.ok(d.st > 0, "a roda do mouse sobre o menu rola o MENU");
      assert.equal(d.y, a.y0, "a página de trás não rola junto");
      assert.ok(d.fimDaRolagem, "o menu rolou até o fim"); assert.ok(d.rodapeNaTela, "no fim da rolagem o rodapé do menu (Sair, tema) está inteiro na tela");
      assert.deepEqual(erros, [], "sem erro de página");
    } finally { await fechar(); }
  });
}

test("menu lateral · recolhida (dono, desktop): continua rolando e o último ícone é alcançável", { skip: pular, timeout: 90000 }, async () => {
  const { pag, fechar } = await abrirApp({ papel: "dono", tema: "light", largura: 1280, altura: 600 });
  try {
    await pag.evaluate(() => document.documentElement.classList.add("lado-mini")); await pag.waitForTimeout(500);
    const a = await pag.evaluate(() => { const s = document.getElementById("side"), b = s.getBoundingClientRect(); return { w: b.width, ch: s.clientHeight, sh: s.scrollHeight, vh: innerHeight }; });
    assert.ok(a.w <= 70, "a barra recolhida tem ≈ 64 px: " + a.w); assert.ok(a.sh > a.ch, "e ainda precisa rolar (são 34 ícones)");
    await pag.mouse.move(30, 200); await pag.mouse.wheel(0, 6000); await pag.waitForTimeout(300);
    const d = await pag.evaluate(() => { const s = document.getElementById("side"), it = [...s.querySelectorAll("#navgrp a.it")].filter((e) => e.offsetParent), u = it[it.length - 1].getBoundingClientRect(); return { fim: s.scrollTop + s.clientHeight >= s.scrollHeight - 2, ultDentro: u.bottom <= innerHeight + 1 && u.top >= 56 }; });
    assert.ok(d.fim && d.ultDentro, "o último ícone do menu aparece depois de rolar");
  } finally { await fechar(); }
});
