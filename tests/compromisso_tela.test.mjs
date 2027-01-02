// Compromisso na Agenda (pedido do dono, 22/12/2026): criar, editar e excluir no iPhone, com hora, duração e alerta. App completo, dados fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pular, abrirApp } from "./_app_simulado.mjs";
for (const tema of ["light", "dark"]) test(`compromisso no iPhone (${tema}): cria no dia escolhido com hora e alerta, edita e exclui`, { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ tema, largura: 440, altura: 956, hash: "#agenda", tabelas: { pessoal: [] }, contexto: { isMobile: true, hasTouch: true } });
  try {
    const foto = async (n) => { if (process.env.RAC_FOTO) await pag.screenshot({ path: `${process.env.RAC_FOTO}/${n}-${tema}.png` }); }, larg = () => pag.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    pag.on("dialog", (d) => d.accept()); const novo = pag.locator(".ag-cal-novo button"); await novo.waitFor({ timeout: 20000 });
    const y = await pag.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { cal: r(".ag-cal-card").bottom, botao: r(".ag-cal-novo").bottom, iphone: r(".ag-iphone").top, lista: r(".ag-corpo").top }; });
    assert.ok(y.botao < y.cal, "o botão de criar está dentro do calendário"); assert.ok(y.iphone < y.lista, "o Calendário do iPhone fica logo abaixo, não no fim da página");
    await pag.locator(".ag-cal-card").scrollIntoViewIfNeeded(); await foto("agenda");
    await novo.tap(); const f = pag.locator("#capfundo .wform"); await f.getByLabel("Título").waitFor(); const salvar = f.getByRole("button", { name: "Salvar" });
    await salvar.tap(); await pag.getByText("Dê um título ao compromisso.").waitFor();
    await f.getByLabel("Título").fill("Consulta da Olivia"); await f.getByLabel("Hora", { exact: true }).fill("23:50"); await f.getByLabel("Duração").selectOption("60"); await f.getByLabel("Alerta no celular").selectOption("30"); await f.getByLabel("Anotação").fill("Levar a carteirinha");
    assert.equal(await larg(), 0); const alvos = await f.locator("input:visible,select:visible,button:visible").evaluateAll((l) => l.filter((e) => e.type !== "checkbox" && e.getBoundingClientRect().height < 44).map((e) => e.outerHTML.slice(0, 80))); assert.deepEqual(alvos, []); await foto("compromisso");
    await salvar.tap(); await pag.waitForFunction(() => /Consulta da Olivia/.test(document.querySelector(".ag-dia-card").textContent)); const g = (await pag.evaluate(() => PESSOAL.lembretes))[0];
    assert.deepEqual([g.t, g.hora, g.dur, g.alerta, g.obs], ["Consulta da Olivia", "23:50", 60, "30", "Levar a carteirinha"]); assert.match(await pag.locator(".ag-dia-card").innerText(), /23:50 às 00:50 · Levar a carteirinha/);
    await pag.waitForFunction(() => !document.getElementById("capfundo")); const linha = pag.locator(".ag-dia-card .ag-editar", { hasText: "Consulta da Olivia" }); await pag.waitForTimeout(300); await foto("dia");
    await linha.tap(); await f.getByLabel("Título").waitFor(); assert.equal(await f.getByLabel("Alerta no celular").inputValue(), "30"); await f.getByLabel("Dia inteiro").check(); assert.equal(await f.getByLabel("Hora", { exact: true }).isVisible(), false); await salvar.tap();
    await pag.waitForFunction(() => !PESSOAL.lembretes[0].hora); const e = await pag.evaluate(() => PESSOAL.lembretes); assert.equal(e.length, 1, "editar não duplica"); assert.deepEqual([e[0].id, e[0].alerta, "dur" in e[0]], [g.id, "-540", false]);
    await pag.waitForFunction(() => !document.getElementById("capfundo")); await pag.waitForTimeout(300); await linha.tap(); await f.getByRole("button", { name: "Excluir compromisso" }).tap(); await pag.waitForFunction(() => !PESSOAL.lembretes.length); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
test("o Fechar não sai do lugar quando os campos chegam: novo, editar e dia inteiro, com a letra normal, a maior e outra fonte; falha ao carregar avisa", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ largura: 440, altura: 956, hash: "#agenda", tabelas: { pessoal: [] }, contexto: { isMobile: true, hasTouch: true } });
  try {
    await pag.locator(".ag-cal-novo button").waitFor({ timeout: 20000 });
    for (const [fz, fonte] of [["0px", ""], ["2px", ""], ["0px", "DejaVu Sans, Verdana, serif"]]) for (const l of [null, { id: "x", t: "a", data: "2030-01-10", hora: "10:00" }, { id: "x", t: "a", data: "2030-01-10" }]) {
      /* segura a chegada do formulário, como numa rede lenta */
      const antes = await pag.evaluate(([l, fz, fonte]) => { document.documentElement.style.setProperty("--fz", fz); if (fonte) { const e = document.createElement("style"); e.textContent = `*{font-family:${fonte}!important}`; document.head.appendChild(e); } window.__p0 = window.__p0 || precisa; precisa = (n) => (n[0] === "compromisso" ? new Promise((ok) => { window.__solta = () => window.__p0(n).then(ok); }) : window.__p0(n)); abrirCaptura("lembrete", l ? { lembrete: l } : {}); return document.querySelector("#capfundo .caph button").getBoundingClientRect().top; }, [l, fz, fonte]);
      assert.match(await pag.textContent("#capfundo .comp-campos"), /Abrindo…/); await pag.evaluate(() => window.__solta()); await pag.waitForSelector("#capfundo .comp-campos:not(.comp-espera) input[type=date]");
      const d = Math.abs(await pag.evaluate(() => document.querySelector("#capfundo .caph button").getBoundingClientRect().top) - antes); assert.ok(d <= 1, `${l ? (l.hora ? "editar" : "dia inteiro") : "novo"}, letra +${fz} ${fonte}: andou ${d} px`); assert.equal(await pag.getByText("Abrindo…").count(), 0);
      await pag.locator("#capfundo .caph button").tap(); await pag.waitForFunction(() => !document.getElementById("capfundo")); await pag.waitForTimeout(300);
    }
    assert.deepEqual(erros, []); await pag.evaluate(() => { precisa = () => Promise.reject(new Error("sem rede")); abrirCaptura("lembrete", {}); }); await pag.getByText("Não consegui abrir o formulário agora").waitFor(); assert.ok(await pag.evaluate(() => document.querySelector("#capfundo .comp-campos").offsetHeight < 20), "sem espaço vazio na falha");
  } finally { await fechar(); }
});
