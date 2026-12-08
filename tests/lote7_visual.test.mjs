// Lote 7 da auditoria visual (04/12/2026): (A) botão de puxar o menu lateral no canto inferior direito (só o dono, celular),
// (B) emojis trocados por ícones SVG (os dois papéis desde a RAC Tech, 05/12/2026; antes a Fernanda mantinha o emoji), (C) variáveis antigas do dono apontam para os tokens --rac-*.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pular, abrirApp, raiz } from "./_app_simulado.mjs";

const css = fs.readFileSync(raiz + "css/rac.css", "utf8");

test("C · camada de tokens do dono: as variáveis antigas apontam para os tokens --rac-* (uma fonte só) nos três blocos do dono", () => {
  const blocos = css.split("--rac-dodger:#2563EB;").slice(1).map((s) => s.split("--shadow:")[0]);
  assert.equal(blocos.length, 3, "claro, escuro automático e escuro manual");
  for (const b of blocos) for (const v of ["--surface:var(--rac-papel)", "--line:var(--rac-borda)", "--muted:var(--rac-neutro)", "--accent:var(--rac-dodger"]) assert.ok(b.includes(v), v);
});

test("A · dono no celular (RAC Mobile Lote 3, 08/12/2026): o menu abre pelo Mais da barra; o ☰ e o + flutuantes saem (o + está na barra)", { skip: pular, timeout: 90000 }, async () => {
  const { pag, fechar } = await abrirApp({ papel: "dono", tema: "light", largura: 440, altura: 956, hash: "#rachoje" });
  await pag.waitForTimeout(600);
  const m = await pag.evaluate(() => { const b = document.getElementById("barramenu"), r = b.getBoundingClientRect(), f = document.querySelector(".menuflut"); return { v: r.width > 0, dir: r.right > innerWidth - 100, alvo: Math.min(r.width, r.height), flut: f ? getComputedStyle(f).display : "none", cap: getComputedStyle(document.querySelector(".capbtn")).display }; });
  assert.ok(m.v && m.dir, JSON.stringify(m)); assert.ok(m.alvo >= 44); assert.equal(m.flut, "none"); assert.equal(m.cap, "none");
  await pag.click("#barramenu"); await pag.waitForTimeout(400);
  assert.ok(await pag.evaluate(() => document.querySelector(".app").classList.contains("open")), "o menu abre");
  await fechar();
});

test("B · emojis: o dono e a Fernanda veem o ícone SVG (RAC Tech para os dois papéis, 05/12/2026); emoji sem par continua emoji", { skip: pular, timeout: 90000 }, async () => {
  for (const papel of ["dono", "casa"]) {
    const { pag, fechar } = await abrirApp({ papel, tema: "light", largura: 440, altura: 956, hash: papel === "casa" ? "#mercado" : "#rachoje" });
    try {
      await pag.waitForTimeout(500);
      const r = await pag.evaluate(() => { const n = window.RACcat.emoji("🛒"), t = window.RACcat.emoji("🧩"); return { svg: !!(n.querySelector && n.querySelector("svg")), emojiMantido: t.nodeType === 3 && t.textContent === "🧩" }; });
      assert.equal(r.svg, true, papel); assert.ok(r.emojiMantido, "sem par, continua emoji");
    } finally { await fechar(); }
  }
});
