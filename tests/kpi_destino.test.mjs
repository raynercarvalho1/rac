// Todo quadro de indicador leva ao resultado (pedido do dono, 21/12/2026): o rkKpi com href (outra tela), alvo (o lugar da mesma tela) ou acao
// ganha a seta e o toque; os números do Painel (pnKpi) também. Estático para a regra; Chromium (app simulado) para o clique no veículo, em 440 × 956.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pular, abrirApp, REGISTROS } from "./_app_simulado.mjs";

const ler = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("todo rkKpi das telas tem destino (href, alvo ou acao)", () => {
  const arqs = fs.readdirSync(new URL("../js/", import.meta.url)).filter((f) => f.endsWith(".js") && !/^(kit|componentes)\.js$/.test(f));
  const sem = [];
  for (const f of arqs) {
    const s = ler("js/" + f); let i = -1;
    while ((i = s.indexOf("rkKpi({", i + 1)) >= 0) {
      let n = 0, j = i + 6;   /* o objeto inteiro, com chaves aninhadas */
      for (; j < s.length; j++) { if (s[j] === "{") n++; else if (s[j] === "}" && --n === 0) break; }
      const o = s.slice(i, j + 1);
      if (!/\b(href|alvo|acao):/.test(o)) sem.push(f + ": " + o.slice(0, 80));
    }
  }
  assert.deepEqual(sem, [], "quadro sem destino");
});

test("o kit desenha o quadro com destino e leva até o resultado", () => {
  const kit = ler("js/kit.js"), css = ler("css/rac.css");
  for (const f of ["function rkKpi(", "function rkIrPara(", "function rkCardTit("]) assert.ok(kit.includes(f), f);
  assert.match(kit, /rac-kpi--link/); assert.match(kit, /role","button"/); assert.match(kit, /onkeydown/);
  for (const c of [".rac-kpi--link{", ".rac-kpi--link::after{", ".rac-alvo-brilho{", "@keyframes rac-alvo-brilho", ".kgasto .klink{"]) assert.ok(css.includes(c), c);
  assert.match(ler("js/painel.js"), /function pnKpi\(rot,val,sub,ir\)/);
  assert.match(ler("js/app.js"), /painel:\["kit",/, "o Painel carrega o kit (rkIrPara)");
});

const ABAST = () => {
  const iso = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
  const ab = (d, litros, custo, km, tanque) => ({ id: "ab" + d, quem: "civic", tipo: "abastecimento", data: iso(d), titulo: "Abastecimento", valor: "Posto Teste", dados: { litros, custo, km, tanque, combustivel: "gasolina" }, arquivos: [], criado_em: new Date(Date.now() + d * 864e5).toISOString() });
  return REGISTROS().concat([ab(-40, 40, 240, 10000, "cheio"), ab(-20, 38, 230, 10450, "cheio"), ab(-2, 36, 220, 10900, "cheio")]);
};

test("veículo: os quadros do Combustível levam ao histórico (Chromium, 440 × 956)", { skip: pular }, async () => {
  for (const tema of ["dark", "light"]) {
    const { pag, erros, fechar } = await abrirApp({ papel: "dono", tema, largura: 440, altura: 956, hash: "#veiculos/civic", tabelas: { registros: ABAST() } });
    try {
      await pag.waitForSelector(".veictopo .rac-kpi", { timeout: 15000 }); await pag.waitForTimeout(300);
      const q = await pag.evaluate(() => ({ kpis: [...document.querySelectorAll(".veictopo .rac-kpi")].map((k) => k.classList.contains("rac-kpi--link") && k.getAttribute("role") === "button"),
        over: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
      assert.ok(q.kpis.length >= 3 && q.kpis.every(Boolean), "todos os quadros são clicáveis: " + JSON.stringify(q.kpis)); assert.equal(q.over, false, "sem rolagem lateral");
      await pag.evaluate(() => [...document.querySelectorAll(".veictopo .rac-kpi")].find((k) => /Último abastecimento/.test(k.textContent)).click());
      await pag.waitForSelector(".abhistcard li.rac-alvo-brilho", { timeout: 3000 });
      const alvo = await pag.evaluate(() => document.querySelector(".abhistcard li.rac-alvo-brilho").getAttribute("data-reg"));
      assert.equal(alvo, "ab-2", "o último abastecimento é a linha destacada");
      await pag.waitForTimeout(900);
      const topo = await pag.evaluate(() => Math.round(document.querySelector(".abhistcard li[data-reg='ab-2']").getBoundingClientRect().top));
      assert.ok(topo >= 0 && topo < 956, "a linha ficou na tela: " + topo);
      await pag.keyboard.press("Tab");   /* teclado: Enter no quadro também leva */
      await pag.evaluate(() => { const k = [...document.querySelectorAll(".veictopo .rac-kpi")].find((x) => /Gasto em/.test(x.textContent)); k.focus(); });
      await pag.keyboard.press("Enter");
      await pag.waitForSelector(".abhistcard h3.rac-alvo-brilho[data-mes]", { timeout: 3000 });
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
