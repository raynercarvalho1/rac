/* Lote 3 da excelência (22/12/2026): personalizar o RAC Hoje na própria tela, concluir/adiar/desfazer em Itens do dia e o medidor de uso das telas. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; require("../nucleo.js"); const N = globalThis.RACnucleo;
const js = (x) => JSON.parse(JSON.stringify(x));

test("cartões: componente do catálogo entra só no RAC Hoje, um de cada tipo, até o teto, com a configuração dele; retirar apaga a configuração", () => {
  let c = N.crtLer(null).hoje; assert.equal(c.widgets, undefined, "sem componente, o padrão não muda");
  c = N.crtIncluir(c, "saude.metas"); assert.equal(c.ordem[0], "w:saude.metas"); assert.equal(N.crtIncluir(c, "saude.metas"), c, "um de cada tipo"); assert.equal(N.crtIncluir(c, "x y"), c, "tipo inválido não entra");
  c = N.crtConfigurar(c, "saude.metas", { a: 1 }); c = N.crtOcultar(N.crtPasso(c, "w:saude.metas", 1), "nota", true);
  const g = js(N.crtGravavel({ hoje: c })); assert.deepEqual(g.hoje.widgets, { "saude.metas": { a: 1 } }); assert.deepEqual(js(N.crtLer(g).hoje), js(c), "ida e volta sem perda");
  assert.equal(N.crtRetirar(c, "w:saude.metas").widgets, undefined); assert.equal(N.crtRetirar(c, "nota"), c, "cartão do Hoje não é retirado, só ocultado");
  assert.ok(!N.crtLer({ inicio: { ordem: ["w:saude.metas"] } }).inicio.ordem.includes("w:saude.metas"), "o Início não tem componentes");
  for (let i = 0; i < 20; i++) c = N.crtIncluir(c, "t.n" + i); assert.equal(c.ordem.filter(N.crtWid).length, N.CRT_WID_MAX);
  assert.deepEqual(js(N.crtTrechos(["w:a.b", "mba", "nota"], N.CRT_HOJE)), [{ blocos: ["w:a.b", "mba"] }, { id: "nota" }]);
});

test("itens do dia: levam o id do registro; adiar esconde até a data sem mexer no item; prazo novo traz de volta; mapa vencido é limpo", () => {
  const f = { agenda: { ok: true, v: [{ data: "2026-12-22", t: "Ligar", tipo: "lembrete", lembrete: { id: "l1" } }, { data: "2026-12-22", t: "Empresa", tipo: "carreira", acao: "followup", cid: "c1", prazo: "calculado" }] }, tarefas: { ok: true, v: [{ id: "t1", item: "Lavar o carro", criado: "2026-12-20" }] } };
  const it = N.hojeItens(f, "2026-12-22"), por = (k, v) => it.find((x) => x[k] === v);
  assert.ok(por("lid", "l1") && por("cid", "c1") && por("tid", "t1"));
  const m = N.hojeAdiar({ velho: "2026-12-01" }, por("lid", "l1"), "2026-12-22", "2026-12-23"); assert.equal(Object.keys(m).length, 1, "o vencido sai");
  const s = N.hojeSepararAdiados(it, m, "2026-12-22"); assert.equal(s.adiados.length, 1); assert.equal(s.itens.length, it.length - 1);
  assert.equal(N.hojeSepararAdiados(it, m, "2026-12-23").adiados.length, 0, "volta no dia");
  assert.equal(N.hojeSepararAdiados([{ ...por("lid", "l1"), data: "2026-12-30" }], m, "2026-12-22").adiados.length, 0, "prazo novo volta na hora");
  assert.deepEqual(js(N.hojeAdiar(m, por("lid", "l1"), "2026-12-22", null)), {}, "desfazer");
});

test("aniversário não se adia: nem com um adiamento guardado antes da regra", () => {
  const niver = { titulo: "Fulano", data: "2026-12-22", area: "niver" }; assert.equal(N.hojePodeAdiar(niver), false); assert.equal(N.hojePodeAdiar({ area: "lembrete" }), true);
  assert.equal(N.hojeSepararAdiados([niver], N.hojeAdiar({}, niver, "2026-12-22", "2026-12-30"), "2026-12-22").itens.length, 1);
});

test("medidor de uso: soma por mês, guarda 3 meses e junta os aparelhos; página nunca aberta aparece com zero", () => {
  let m = N.usoContar({ "2026-08": { a: 9 }, "2026-10": { a: 1 }, "2026-11": { a: 2 } }, "2026-12", "a"); m = N.usoContar(m, "2026-12", "b");
  assert.deepEqual(js(m), { "2026-10": { a: 1 }, "2026-11": { a: 2 }, "2026-12": { a: 1, b: 1 } });
  assert.deepEqual(js(N.usoResumo([m, { "2026-12": { b: 5 } }, null], ["a", "b", "c"])), [{ id: "b", n: 6 }, { id: "a", n: 4 }, { id: "c", n: 0 }]);
});

const { pular, abrirApp } = await import("./_app_simulado.mjs");
/* o dia é o do Brasil: o navegador abre no mesmo fuso, senão das 21h à meia-noite de Brasília "amanhã" aqui é "hoje" na tela */
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const mais = (n) => new Date(Date.parse(hoje + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const LEMB = [{ chave: "aniversarios", valor: [{ id: "a1", nome: "Fulano de Teste", dia: +hoje.slice(8), mes: +hoje.slice(5, 7) }], atualizado: "2026-12-18T10:00:00Z" }, { chave: "lembretes", valor: [{ id: "l1", data: hoje, t: "Ligar para a oficina" }, { id: "l2", data: hoje, t: "Pagar a escola" }], atualizado: "2026-12-18T10:00:00Z" }];

test("no iPhone: concluir e adiar com Desfazer; Personalizar acrescenta, configura, salva e o componente aparece; sair sem salvar não muda nada", { skip: pular, timeout: 150000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#rachoje", largura: 440, altura: 956, tabelas: { pessoal: LEMB }, contexto: { timezoneId: "America/Sao_Paulo" } }); pag.setDefaultTimeout(15000);
  try {
    const itens = pag.locator("#rh-itens"), tem = (t) => itens.getByText(t).count();
    await itens.getByRole("button", { name: "Concluir: Ligar para a oficina" }).click();
    await pag.waitForFunction(() => PESSOAL.lembretes[0].feito); await pag.getByRole("button", { name: /^Desfazer: Feito/ }).waitFor(); assert.equal(await tem("Ligar para a oficina"), 0);
    await pag.getByRole("button", { name: /^Desfazer: Feito/ }).click(); await itens.getByText("Ligar para a oficina").waitFor(); assert.ok(!(await pag.evaluate(() => PESSOAL.lembretes[0].feito)), "o lembrete voltou inteiro");
    /* Adiar abre o calendário: fechar não muda nada; passado e hoje não se escolhem; outro mês também vale */
    await itens.getByRole("button", { name: "Adiar: Pagar a escola" }).click(); const folha = pag.locator(".pd-folha"); await folha.waitFor();
    assert.equal(await folha.locator(`[data-dia="${hoje}"]:not([disabled])`).count(), 0, "hoje não se escolhe"); assert.ok(await folha.getByRole("button", { name: "Mês anterior" }).isDisabled());
    const m = await folha.evaluate((f) => ({ lateral: f.scrollWidth - f.clientWidth, cabe: f.getBoundingClientRect().bottom <= innerHeight && f.scrollHeight <= f.clientHeight + 1, baixos: [...f.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().height < 44).length })); assert.deepEqual(m, { lateral: 0, cabe: true, baixos: 0 });
    await folha.getByRole("button", { name: "Fechar" }).click(); await folha.waitFor({ state: "detached" }); assert.equal(await tem("Pagar a escola"), 1);
    await itens.getByRole("button", { name: "Adiar: Pagar a escola" }).click(); await folha.getByRole("button", { name: "Próximo mês" }).click(); await folha.getByRole("button", { name: "Próximo mês" }).click();
    const ate = await folha.locator(".ag-cal-dia:not(.ag-cal-dia--fora)").nth(9).getAttribute("data-dia"); await folha.locator(`[data-dia="${ate}"]`).click();
    await pag.getByRole("button", { name: `Desfazer: Adiado para ${ate.split("-").reverse().join("/")}: Pagar a escola` }).waitFor(); assert.deepEqual(await pag.evaluate(() => Object.values(PESSOAL.hojeAdiados)), [ate]);
    assert.equal(await tem("Pagar a escola"), 0); assert.equal(await pag.evaluate(() => PESSOAL.lembretes[1].data), hoje, "o prazo não muda");
    await itens.getByRole("button", { name: /adiado para depois/ }).click(); await itens.getByText("Pagar a escola").waitFor();
    await pag.getByRole("button", { name: /^Desfazer: De volta ao Hoje/ }).click(); await itens.getByText("Pagar a escola").waitFor({ state: "detached" }); assert.deepEqual(await pag.evaluate(() => Object.values(PESSOAL.hojeAdiados)), [ate], "os dias escolhidos voltam");
    await itens.getByRole("button", { name: /adiado para depois/ }).click(); await itens.getByText("Pagar a escola").waitFor();
    /* pela folha do item, o mesmo calendário; "amanhã" é dito por extenso */
    await itens.locator(".rac-linha-item", { hasText: "Pagar a escola" }).click(); await folha.getByRole("button", { name: "Tirar do Hoje até outro dia" }).click(); await folha.locator(`[data-dia="${mais(1)}"]:not(.ag-cal-dia--fora), [data-dia="${mais(1)}"]`).first().click();
    await pag.getByRole("button", { name: "Desfazer: Adiado para amanhã: Pagar a escola" }).click(); await itens.getByText("Pagar a escola").waitFor();
    /* aniversário: sem Adiar na linha nem na folha */
    await itens.getByText("Fulano de Teste").waitFor(); assert.equal(await itens.getByRole("button", { name: /Fulano de Teste/ }).count(), 0);
    await itens.locator(".rac-linha-item", { hasText: "Fulano de Teste" }).click(); await folha.waitFor(); assert.doesNotMatch(await folha.innerText(), /Tirar do Hoje|tirar da frente/); await folha.getByRole("button", { name: "Fechar" }).click(); await folha.waitFor({ state: "detached" });
    /* personalizar */
    await pag.getByRole("button", { name: /Personalizar esta tela/ }).click(); await pag.getByRole("button", { name: "Adicionar Agenda: próximos" }).click();
    await pag.getByRole("button", { name: "Opções de Agenda: próximos" }).click(); await pag.locator(".aj-wid-cfg input").first().fill("20"); await pag.getByRole("button", { name: "Aplicar" }).click();
    assert.ok(await pag.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sem rolagem lateral");
    await pag.evaluate(() => renderHoje()); assert.equal(await pag.locator(".aj-ph").count(), 1, "a atualização automática não apaga o rascunho");
    await pag.getByRole("button", { name: "Salvar", exact: true }).click(); await pag.locator(".rh-wid h3", { hasText: "Agenda: próximos" }).waitFor();
    assert.equal(await pag.evaluate(() => PESSOAL.cartoes.hoje.widgets["agenda.proximos"].dias), 20);
    const antes = await pag.evaluate(() => JSON.stringify(PESSOAL.cartoes));
    await pag.getByRole("button", { name: /Personalizar esta tela/ }).click(); await pag.getByRole("button", { name: "Retirar Agenda: próximos" }).click(); await pag.getByRole("button", { name: "Cancelar" }).click();
    await pag.locator(".rh-wid").waitFor(); assert.equal(await pag.evaluate(() => JSON.stringify(PESSOAL.cartoes)), antes);
    assert.ok(await pag.evaluate(() => Object.values(usoLer().m)[0].rachoje >= 1), "a abertura do Hoje foi contada");
    /* Ajustes abre com o componente na lista e o medidor */
    await pag.evaluate(() => { location.hash = "#ajustes/inicio"; }); await pag.locator('#ajustes-view .aj-mn-item[data-id="w:agenda.proximos"]').waitFor();
    await pag.evaluate(() => { location.hash = "#ajustes/modulos"; }); await pag.locator("#ajustes-view .aj-uso").waitFor({ state: "attached" });
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("a casa não é medida", { skip: pular, timeout: 60000 }, async () => {
  const { pag, fechar } = await abrirApp({ papel: "casa", hash: "#mercado", tabelas: {} });
  try { await pag.waitForTimeout(1500); assert.equal(await pag.evaluate(() => localStorage.getItem("rac-uso")), null); } finally { await fechar(); }
});
