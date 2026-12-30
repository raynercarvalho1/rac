// Barra inferior e botões flutuantes do iPhone (js/app.js, "iosAjuste"): o Safari do iPhone às vezes deixa a janela "encolhida" depois do teclado, de um seletor (select, data, hora) ou de um redesenho com campo em
// foco, e a barra aparece no meio da tela até rolar. O ajuste antigo (scrollTo(y+1) e scrollTo(y) no mesmo instante) se anulava sem desenhar nada, e desistia sempre que um select (que mantém o foco) estava em foco.
// Aqui, em Chromium (app completo, Supabase simulado), prova o COMPORTAMENTO do ajuste: rolagem real em dois quadros, a posição volta exatamente, vale também no fim da página, não desiste com select/horário
// em foco e adia só com teclado de verdade (campo de texto). O deslocamento em si só se vê no WebKit do aparelho (docs/validacao-visual.md, "Limites conhecidos").
import { test } from "node:test";
import assert from "node:assert/strict";
import { pular, abrirApp } from "./_app_simulado.mjs";

async function preparar(pag) {
  await pag.evaluate(() => {
    const alto = document.createElement("div"); alto.id = "teste-alto"; alto.style.cssText = "height:4000px;width:10px"; document.querySelector("main").appendChild(alto);
    const sel = document.createElement("select"); sel.id = "t-sel"; sel.innerHTML = "<option>a</option><option>b</option>"; const hora = document.createElement("input"); hora.type = "time"; hora.id = "t-hora";
    const txt = document.createElement("input"); txt.type = "text"; txt.id = "t-txt"; for (const e of [sel, hora, txt]) e.style.cssText = "position:fixed;top:0;left:0;width:20px;opacity:.01"; document.body.append(sel, hora, txt);   // fixos: focar não rola a página
    window.__rolou = 0; addEventListener("scroll", () => { window.__rolou++; });
  });
}
const rodar = async (pag, foco, evento, y) => {
  await pag.evaluate((a) => { document.documentElement.scrollTop = a.y; window.__rolou = 0; if (a.foco) document.getElementById(a.foco).focus(); }, { foco, y });
  await pag.waitForTimeout(100); await pag.evaluate(() => { window.__rolou = 0; });
  await pag.evaluate((e) => { (document.activeElement || document).dispatchEvent(new Event(e, { bubbles: true })); }, evento); await pag.waitForTimeout(900);
  return pag.evaluate(() => ({ y: Math.round(window.scrollY), rolou: window.__rolou, max: Math.round(document.documentElement.scrollHeight - innerHeight) }));
};

test("ajuste da janela do iOS: rola de verdade e volta ao mesmo ponto com select, horário e depois de um seletor; no fim da página também; com teclado aberto espera", { skip: pular, timeout: 90000 }, async () => {
  /* sem internet: o RAC Hoje só se desenha quando clima e placares respondem; resposta lenta fazia a página crescer (e rolar) bem durante a medição, e o CI falhava de vez em quando */
  const semRede = (p, ctx) => ctx.route((u) => !/^(127\.|localhost$)/.test(u.hostname), (r) => r.abort());
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#rachoje", antesDeAbrir: semRede });
  try {
    await pag.waitForFunction(() => { const a = document.documentElement.scrollHeight, w = window; if (a !== w.__alt) { w.__alt = a; w.__desde = performance.now(); } return a > 2000 && performance.now() - w.__desde > 500; }, null, { timeout: 20000 });   // a página terminou de se desenhar
    await preparar(pag);
    for (const [foco, evento] of [["t-sel", "change"], ["t-hora", "change"], ["t-sel", "focusout"], [null, "pageshow"]]) {
      const r = await rodar(pag, foco, evento, 600);
      assert.equal(r.y, 600, `${foco}/${evento}: volta exatamente ao ponto`); assert.ok(r.rolou >= 2, `${foco}/${evento}: houve rolagem REAL (${r.rolou} eventos de scroll), não um vai-e-volta anulado`);
    }
    const fim = await pag.evaluate(() => Math.round(document.documentElement.scrollHeight - innerHeight)), rf = await rodar(pag, "t-sel", "change", fim);
    assert.equal(rf.y, rf.max, "no fim da página volta ao fim"); assert.ok(rf.rolou >= 2, "no fim da página o passo é para cima, e rola de verdade");
    const rt = await rodar(pag, "t-txt", "focusout", 600); assert.equal(rt.rolou, 0, "campo de texto em foco = teclado aberto: o ajuste espera e não mexe na rolagem"); assert.equal(rt.y, 600);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
