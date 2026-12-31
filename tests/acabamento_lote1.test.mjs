// Validação de design de 30/12/2026, Lote 1 (defeitos de acabamento): mede no Chromium, no iPhone 16 Pro Max (440 × 956), o que a auditoria apontou.
// Cada teste reprova no código anterior (docs/validacao-visual.md, passo 5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirApp, pular, REGISTROS } from "./_app_simulado.mjs";

const abrir = (opc) => abrirApp({ papel: "dono", tema: "dark", largura: 440, altura: 956, tabelas: { registros: REGISTROS() }, ...opc });
const ir = async (pag, rota, espera) => { await pag.evaluate((r) => { location.hash = "#" + r; }, rota); await pag.waitForFunction((s) => [...document.querySelectorAll(s)].some((e) => e.checkVisibility()), espera, { timeout: 15000 }); await pag.waitForTimeout(300); };
/* distância (px) entre o centro do texto e o centro do alvo, no pior dos elementos visíveis do seletor */
const desvio = (pag, sel) => pag.evaluate((s) => { const l = [...document.querySelectorAll("main " + s)].filter((e) => e.checkVisibility()); if (!l.length) return null;
  return Math.max(...l.map((e) => { const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), b = e.getBoundingClientRect(); return Math.abs(t.top + t.height / 2 - b.top - b.height / 2); })); }, sel);

test("links com cara de botão: texto no centro do alvo (Estudos, Perfis no X, Rede, Sistema, Esportes)", { skip: pular }, async () => {
  const { pag, fechar } = await abrir();
  try { for (const [r, sel] of [["estudos", "a.ghostbtn"], ["x", ".xacts a"], ["rede", "a.ghostbtn"], ["sistema", "a.ghostbtn"], ["esportes", ".blinks a"]]) { await ir(pag, r, "main " + sel);
    const d = await desvio(pag, sel); assert.ok(d !== null && d < 2.5, `${r}: texto a ${d} px do centro`); }
  } finally { await fechar(); }
});

test("abas que são links: texto no centro também no computador (Lista, Central Fiscal)", { skip: pular }, async () => {
  const { pag, fechar } = await abrir({ tema: "light", largura: 1440, altura: 900 });
  try { for (const r of ["lista", "fiscal"]) { await ir(pag, r, "main .seg a"); const d = await desvio(pag, ".seg a"); assert.ok(d !== null && d < 2.5, `${r}: aba a ${d} px do centro`); }
  } finally { await fechar(); }
});

test("Olivia: resumo sem aviso repetido, linhas com canto arredondado e o dia com uma maiúscula só; Eddie: uma unidade de peso", { skip: pular }, async () => {
  const { pag, fechar } = await abrir();
  try { await ir(pag, "olivia", "main .oli-linha");
    const o = await pag.evaluate(() => ({ txt: document.querySelector("main").textContent, raio: getComputedStyle(document.querySelector("main .oli-linha")).borderTopLeftRadius, dias: [...document.querySelectorAll("main .oli-lista .dayh")].map((e) => e.innerText) }));
    assert.match(o.txt, /Resumo montado a partir dos laudos e receitas/); assert.doesNotMatch(o.txt, /veterinário\.|Quem interpreta/); assert.equal(o.raio, "8px"); assert.ok(o.dias.length); o.dias.forEach((d) => assert.match(d, /^[A-ZÀ-Ú][a-zà-ú]+(-feira)? · /, d));
    await ir(pag, "eddie", "main .famhead"); await pag.waitForFunction(() => /último peso/.test(document.querySelector("main").textContent), null, { timeout: 15000 });
    const e = await pag.evaluate(() => document.querySelector("main").textContent);
    assert.match(e, /último peso 9,8 kg em/); assert.doesNotMatch(e, /kg kg/); assert.doesNotMatch(await pag.evaluate(() => famAgora("eddie", [], () => {}).textContent), /Quem interpreta/);
  } finally { await fechar(); }
});

test("a seta segue o número e a cor diz se é bom: gasto menor desce e fica verde; treino a menos desce e fica em aviso", { skip: pular }, async () => {
  const { pag, fechar } = await abrir();
  try { await ir(pag, "painel", "main .kgasto");
    const v = await pag.evaluate(() => { const f = (x) => (typeof x === "string" ? x : [x.className, x.textContent]); const s = String; return { gastoMenor: f(pnDif(80, 100, s, true)), gastoMaior: f(pnDif(150, 100, s, true)), menos: f(pnDif(2, 4, s)), mais: f(pnDif(4, 2, s)), sem: f(pnDif(4, 0, s)) }; });
    assert.deepEqual(v, { gastoMenor: ["rac-tom--ok", "▼ −20 (−20%)"], gastoMaior: ["rac-tom--aviso", "▲ +50 (+50%)"], menos: ["rac-tom--aviso", "▼ −2 (−50%)"], mais: ["rac-tom--ok", "▲ +2 (+100%)"], sem: "sem base para comparar" });
    const t = await pag.evaluate(() => document.querySelector("main").textContent); assert.doesNotMatch(t, /\[object/); assert.doesNotMatch(t, /▲ −|▼ \+/);
  } finally { await fechar(); }
});

test("Aniversários: com a lista vazia, só a escolha atual fica marcada", { skip: pular }, async () => {
  const { pag, fechar } = await abrir();
  try { await ir(pag, "aniversarios", "#bd-modo button");
    const b = await pag.$$eval("#bd-modo button", (l) => l.map((e) => [e.getAttribute("aria-pressed"), getComputedStyle(e).backgroundColor]));
    assert.deepEqual(b.map((x) => x[0]).sort(), ["false", "true"]); assert.notEqual(b[0][1], b[1][1]);
  } finally { await fechar(); }
});

test("etiquetas antigas com contraste de 4,5:1 nos dois temas; letra dos gráficos com 12 px; placar do Esportes numa linha no celular", { skip: pular }, async () => {
  for (const tema of ["light", "dark"]) {
    const { pag, fechar } = await abrir({ tema });
    try { await ir(pag, "estudos", "main a.ghostbtn");
      const r = await pag.evaluate(() => {
        const sec = [...document.querySelectorAll("main section")].find((s) => s.checkVisibility()), cx = document.createElement("div"); cx.style.background = "var(--rt-surface-2)"; cx.style.cssText += ";position:fixed;left:16px;top:0;width:408px";  sec.appendChild(cx);
        const fis = document.createElement("div"); fis.id = "fiscal"; document.querySelectorAll("#fiscal").forEach((x) => { x.id = "fiscal-guardado"; }); cx.appendChild(fis);
        const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        const rgb = (cores) => { cv.clearRect(0, 0, 1, 1); cores.forEach((c) => { cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); }); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const lum = (c) => { const f = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
        const base = getComputedStyle(cx).backgroundColor, sai = {};
        for (const [cls, pai] of [["vp hib", cx], ["vp pre", cx], ["fxchip fxpend", fis], ["fxchip fxok", fis], ["fxchip fxruim", fis]]) { const e = document.createElement("span"); e.className = cls; e.textContent = "Teste"; pai.appendChild(e);
          const s = getComputedStyle(e), a = lum(rgb([base, s.backgroundColor, s.color])), b = lum(rgb([base, s.backgroundColor])); sai[cls] = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
        const g = document.createElement("div"); g.className = "vbars vbpeso"; g.innerHTML = Array(12).fill('<button type="button" class="vb"><span class="vbv">R$ 12.345</span><span class="vbl"><b>dez</b><small>26</small></span></button>').join(""); cx.appendChild(g);
        const cx2 = [...g.querySelectorAll(".vbv")].map((e) => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect(); }), encosta = cx2.some((b, i) => i > 0 && b.left < cx2[i - 1].right);
        const fontes = [".vbv", ".vbl b", ".vbl small"].map((s) => parseFloat(getComputedStyle(g.querySelector(s)).fontSize));
        const k = document.createElement("div"); k.className = "hero"; k.innerHTML = '<div class="ov"><div class="hs"><i class="lg" style="display:block"></i><span class="lo">Brewers 6</span><span class="lo">x</span><span>4 Dodgers</span><i class="lg" style="display:block"></i></div></div>'; cx.appendChild(k);
        const hs = k.querySelector(".hs"), tops = [...hs.children].map((e) => { const b = e.getBoundingClientRect(); return Math.round(b.top + b.height / 2); });
        return { sai, fontes, encosta, umaLinha: Math.max(...tops) - Math.min(...tops) < 6, opac: getComputedStyle(k.querySelector(".lo")).opacity }; });
      for (const [c, v] of Object.entries(r.sai)) assert.ok(v >= 4.5, `${tema}: ${c} com contraste ${v.toFixed(2)}`);
      assert.ok(r.fontes.every((f) => f >= 12), `${tema}: letra do gráfico ${r.fontes}`); assert.equal(r.encosta, false, tema + ": valores das colunas encostados"); assert.ok(r.umaLinha, tema + ": placar quebrou em duas linhas"); assert.equal(r.opac, "1");
    } finally { await fechar(); }
  }
});

test("Radar de Preços: singular e plural escritos por extenso, sem \"(s)\"", { skip: pular }, async () => {
  const { pag, fechar } = await abrir();
  try { await ir(pag, "radar", "main .rpz-corpo"); await pag.waitForFunction(() => typeof rpzQtd === "function", null, { timeout: 15000 });
    const v = await pag.evaluate(() => [rpzQtd(1, "produto novo", "produtos novos"), rpzQtd(15, "produto novo", "produtos novos"), rpzQtd(0, "urgente", "urgentes"), document.querySelector("main").innerText]);
    assert.deepEqual(v.slice(0, 3), ["1 produto novo", "15 produtos novos", "0 urgentes"]); assert.doesNotMatch(v[3], /\((s|es)\)/);
  } finally { await fechar(); }
});
