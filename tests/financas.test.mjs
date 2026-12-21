// Finanças · Contas da casa (12/12/2026; docs/financas.md): regras do núcleo (NUCLEO.ct*), a mesma regra no servidor (garmin/contas.ts, resumo da manhã),
// a ligação com a Agenda (e por ela RAC Hoje e Sinais), a rota só do dono e a tela no Chromium (dono, celular 440 px, tema escuro; a casa não abre).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { pular, abrirApp } from "./_app_simulado.mjs";
import { contasAgenda, contaTexto, ctValor as ctValorTs } from "../supabase/functions/garmin/contas.ts";

const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("../nucleo.js", import.meta.url), "utf8"), ctx);
const N = ctx.window.RACnucleo, J = (x) => JSON.parse(JSON.stringify(x));
const ler = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const BASE = () => ({
  contas: [
    { id: "luz", nome: "Energia", tipo: "energia", dia: 31, valor: "189,90", desde: "2026-01" },
    { id: "net", nome: "Internet", tipo: "internet", dia: 5, valor: 120, auto: true, desde: "2026-01" },
    { id: "agua", nome: "Água", tipo: "agua", dia: 10, desde: "2026-01" },
    { id: "cond", nome: "Condomínio", tipo: "condominio", dia: 14, valor: 650, desde: "2026-01" },
    { id: "velha", nome: "TV a cabo", tipo: "assinatura", dia: 20, valor: 99, ativa: false, desde: "2026-01" }],
  pag: { "luz|2026-11": { v: 180.4, em: "2026-11-28" }, "velha|2026-12": { v: 99, em: "2026-12-02" }, "fantasma|2026-12": { v: 1 }, "luz|2026-13": { v: 1 } } });

test("núcleo: valores, vencimento no fim do mês e normalização (ids repetidos, pagamento de conta inexistente)", () => {
  assert.equal(N.ctValor("1.234,56"), 1234.56); assert.equal(N.ctValor("150.5"), 150.5); assert.equal(N.ctValor("89,9"), 89.9); assert.equal(N.ctValor(""), null); assert.equal(N.ctValor("abc"), null); assert.equal(N.ctValor(-3), null);
  assert.equal(N.ctVenc(31, "2027-02"), "2027-02-28"); assert.equal(N.ctVenc(31, "2028-02"), "2028-02-29"); assert.equal(N.ctVenc(31, "2026-04"), "2026-04-30"); assert.equal(N.ctVenc(5, "2026-12"), "2026-12-05");
  assert.equal(N.ctMesSoma("2026-12", 1), "2027-01"); assert.equal(N.ctMesSoma("2026-01", -1), "2025-12"); assert.equal(N.ctMesSoma("2026-05", -17), "2024-12");
  const d = N.ctNorm({ contas: [{ id: "a", nome: " Luz  da casa " }, { id: "a", nome: "repetida" }, { id: "x|y", nome: "id com barra" }, { id: "b", nome: "" }, { id: "c", nome: "Gás", dia: 40, tipo: "inventado" }], pag: BASE().pag });
  assert.deepEqual(J(d.contas.map((c) => c.id)), ["a", "c"]); assert.equal(d.contas[0].nome, "Luz da casa"); assert.equal(d.contas[1].dia, 10, "dia fora de 1..31 vira 10"); assert.equal(d.contas[1].tipo, "outro");
  assert.deepEqual(J(Object.keys(N.ctNorm(BASE()).pag).sort()), ["luz|2026-11", "velha|2026-12"], "pagamento de conta inexistente ou mês inválido é descartado");
  assert.deepEqual(J(N.ctNorm(null)), { contas: [], pag: {} }); assert.deepEqual(J(N.ctNorm([1, 2])), { contas: [], pag: {} });
});

test("núcleo: o mês (situações, ordem e totais), conta encerrada só aparece no mês em que foi paga, débito automático nunca atrasa", () => {
  const m = N.ctMes(BASE(), "2026-12", "2026-12-12");
  assert.deepEqual(J(m.itens.map((i) => i.conta.id + ":" + i.situacao)), ["agua:atrasada", "cond:perto", "luz:aberta", "net:debito", "velha:paga"]);
  assert.equal(m.itens.find((i) => i.conta.id === "cond").dias, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(m.total)), { previsto: 1058.9, pago: 99, aberto: 959.9, atrasadas: 1, semValor: 1, pagas: 1, n: 5 });
  assert.equal(N.ctMes(BASE(), "2027-01", "2026-12-12").itens.some((i) => i.conta.id === "velha"), false, "encerrada e sem pagamento no mês: fora");
  const nov = N.ctMes(BASE(), "2026-11", "2026-12-12"); assert.equal(nov.itens.find((i) => i.conta.id === "luz").situacao, "paga"); assert.equal(nov.itens.find((i) => i.conta.id === "luz").valor, 180.4);
  assert.equal(N.ctMes({ contas: [{ id: "n", nome: "Nova", dia: 5, desde: "2026-12" }] }, "2026-11", "2026-12-12").itens.length, 0, "conta nova não aparece antes do mês em que foi cadastrada");
  const hoje = N.ctMes({ contas: [{ id: "h", nome: "Hoje", dia: 12, valor: 10 }] }, "2026-12", "2026-12-12"); assert.equal(hoje.itens[0].situacao, "hoje");
});

test("núcleo: gravações puras (pagar, desfazer, guardar, apagar só sem pagamento) e o item da Agenda", () => {
  let d = N.ctPagar(BASE(), "agua|2026-12", "98,70", "2026-12-12"); assert.deepEqual(JSON.parse(JSON.stringify(d.pag["agua|2026-12"])), { v: 98.7, em: "2026-12-12" });
  assert.equal(N.ctMes(d, "2026-12", "2026-12-12").total.atrasadas, 0);
  assert.equal(N.ctPagar(BASE(), "naoexiste|2026-12", 10, "2026-12-12").pag["naoexiste|2026-12"], undefined);
  d = N.ctDesfazer(d, "agua|2026-12"); assert.equal(d.pag["agua|2026-12"], undefined);
  d = N.ctGuardar(d, { id: "gas", nome: "Gás", tipo: "gas", dia: 20, valor: "75", desde: "2026-12" }); assert.equal(d.contas.length, 6);
  d = N.ctGuardar(d, { id: "gas", nome: "Gás encanado", tipo: "gas", dia: 21, valor: 80, desde: "2026-12" }); assert.equal(d.contas.length, 6); assert.equal(d.contas.find((c) => c.id === "gas").nome, "Gás encanado");
  assert.equal(N.ctTemPagamento(d, "luz"), true); assert.equal(N.ctApagar(d, "luz").contas.length, 6, "conta com pagamento não se apaga (encerra)");
  assert.equal(N.ctApagar(d, "gas").contas.length, 5);
  const ag = N.ctAgenda(BASE(), "2026-12-12");
  assert.deepEqual(J(ag.map((e) => e.id)), ["conta|agua|2026-11", "conta|cond|2026-11", "conta|agua|2026-12", "conta|cond|2026-12", "conta|luz|2026-12", "conta|agua|2027-01", "conta|cond|2027-01", "conta|luz|2027-01"],
    "não pagas e sem débito automático: mês passado, este e o próximo (a encerrada e a de débito automático ficam fora)");
  assert.equal(ag.find((e) => e.id === "conta|luz|2026-12").sub, "conta da casa · cerca de R$ 189,90");
  const it = N.agendaItens({ hoje: "2026-12-12", dono: true, regs: [], fam: {}, ico: {}, tipoInfo: () => ({}), contas: ag });
  const a = it.find((e) => e.id === "conta|agua|2026-12"); assert.equal(a.tipo, "financas"); assert.equal(a.href, "#financas"); assert.equal(a.pre, "Conta"); assert.equal(a.data, "2026-12-10");
  const sg = N.sgRegraAgenda(it, "2026-12-12"); assert.ok(sg.some((s) => s.titulo === "Água" && s.severidade === "urgente"), "conta atrasada vira sinal urgente (Sinais e RAC Hoje)");
});

test("servidor: garmin/contas.ts dá os MESMOS vencimentos que o núcleo (resumo da manhã) e o texto do aviso", () => {
  for (const hoje of ["2026-12-12", "2026-01-31", "2027-02-28", "2026-03-01"]) {
    const nu = N.ctAgenda(BASE(), hoje).map((e) => [e.id, e.data, e.t, e.valor]), sv = contasAgenda(BASE(), hoje).map((e) => [e.id, e.data, e.t, e.valor]);
    assert.deepEqual(sv, JSON.parse(JSON.stringify(nu)), hoje);
  }
  for (const v of ["1.234,56", "150.5", "", "x", 42, -1]) assert.equal(ctValorTs(v), N.ctValor(v), String(v));
  assert.deepEqual(contasAgenda(null, "2026-12-12"), []);
  assert.equal(contaTexto({ id: "x", data: "2026-12-10", t: "Água", valor: null, estimado: false }), "Conta: Água");
  assert.equal(contaTexto({ id: "x", data: "2026-12-10", t: "Condomínio", valor: 1650, estimado: true }), "Conta: Condomínio (cerca de R$ 1.650,00)");
  const idx = ler("supabase/functions/garmin/index.ts");
  assert.match(idx, /import \{ contasAgenda, contaTexto \} from "\.\/contas\.ts";/);
  assert.match(idx, /for \(const c of contasAgenda\(P\.contas, hoje\)\) ev\.push\(\{ data: c\.data, t: contaTexto\(c\), href: "\.\/#financas", financeiro: true \}\);/, "na agenda do servidor, sem a marca casa (nunca no resumo da Fernanda) e marcada financeiro (fora do briefing da Siri, Lote 9)");
});

test("ligações: rota só do dono com item no menu, módulo com o kit, seção, cache do service worker e a Agenda lendo PESSOAL.contas só para o dono", () => {
  const rotas = ler("js/rotas.js"), app = ler("js/app.js"), html = ler("index.html"), sw = ler("sw.js"), fa = ler("js/fonte-agenda.js"), fin = ler("js/financas.js");
  const linha = rotas.split("\n").find((l) => l.includes('{id:"financas"')); assert.ok(linha && !/casa:true/.test(linha) && /mods:\["financas"\]/.test(linha) && /grupo:"Painel"/.test(linha));
  assert.match(app, /financas:\["kit"\]/); assert.match(html, /<section id="financas" hidden><div id="financas-view" class="stack"><\/div><\/section>/); assert.match(sw, /"\.\/js\/financas\.js"/);
  assert.match(fa, /contas:dono\?NUCLEO\.ctAgenda\(PESSOAL\.contas,hoje\):\[\]/);
  assert.match(fin, /if\(!isOwner\(\)\)\{root\.appendChild\(rkEstado\("vazio"/, "a tela recusa quem não é o dono");
  assert.ok(!/PESSOAL_CASA=\[[^\]]*"contas"/.test(app), "a chave contas não é da casa");
  assert.ok(!/\bpanel\(|ghostbtn/.test(fin), "tela nova só com o Design System"); assert.ok(!/from\("compras"\)/.test(fin), "sem somar a view compras (a Central tem a regra do gasto)");
});

/* ---------- Chromium: a tela de verdade ---------- */
const hojeLocal = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const PESSOAL_TELA = () => [{ user_id: "u-dono", chave: "contas", valor: BASE(), atualizado: "2026-12-01T00:00:00Z" }];
const abrir = (o = {}) => abrirApp({ hash: "#financas", tabelas: { pessoal: PESSOAL_TELA() }, ...o });

test("tela (dono): indicadores e lista iguais ao núcleo; Paguei com validação; desfazer; cadastro com erro no campo; encerrar", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrir();
  try {
    await pag.waitForSelector("#financas-view .fnc-lista li");
    const hoje = hojeLocal(), m = N.ctMes(BASE(), hoje.slice(0, 7), hoje);
    const ids = await pag.$$eval("#financas-view .fnc-lista > li[data-situacao] .rac-t-cartao", (l) => l.map((x) => x.textContent));
    assert.deepEqual(ids, J(m.itens.map((i) => i.conta.nome)), "a mesma lista e ordem do núcleo");
    const kpi = await pag.$$eval("#financas-view .fnc-kpis .rac-kpi .rac-t-num", (l) => l.map((x) => x.textContent));
    assert.equal(kpi[0], N.hojeReais(m.total.previsto)); assert.equal(kpi[1], N.hojeReais(m.total.pago)); assert.equal(kpi[2], N.hojeReais(m.total.aberto));
    assert.equal(await pag.getAttribute(".fnc-kpi-compras", "href"), "#mercado", "compras do mês: atalho para a Central, sem somar por outra regra");
    // Paguei: valor vazio dá erro no campo; com valor, grava e a linha vira Paga
    const alvo = m.itens.find((i) => i.situacao !== "paga");
    const li = pag.locator("#financas-view .fnc-lista > li[data-situacao]", { hasText: alvo.conta.nome });
    await li.getByRole("button", { name: "Registrar o pagamento de " + alvo.conta.nome }).click();
    await pag.fill(".fnc-pagar input[type=text]", "");
    await pag.click(".fnc-pagar .rac-btn--pri");
    assert.equal(await pag.getAttribute(".fnc-pagar input[type=text]", "aria-invalid"), "true");
    await pag.fill(".fnc-pagar input[type=text]", "77,35");
    await pag.click(".fnc-pagar .rac-btn--pri");
    await pag.waitForSelector(".rac-alerta--ok");
    const gravado = await pag.evaluate((k) => PESSOAL.contas.pag[k], alvo.chave);
    assert.equal(gravado.v, 77.35);
    assert.equal(await pag.locator("#financas-view .fnc-lista > li[data-situacao=paga]", { hasText: alvo.conta.nome }).count(), 1);
    await pag.locator("#financas-view .fnc-lista > li", { hasText: alvo.conta.nome }).getByRole("button", { name: "Desfazer o pagamento de " + alvo.conta.nome }).click();
    assert.equal(await pag.evaluate((k) => PESSOAL.contas.pag[k] || null, alvo.chave), null);
    // cadastro: sem nome dá erro no campo; depois grava e aparece em "Suas contas"
    await pag.click("text=+ Nova conta");
    await pag.click(".fnc-form .rac-btn--pri");
    assert.equal(await pag.getAttribute("#fnc-nome", "aria-invalid"), "true");
    await pag.fill("#fnc-nome", "Gás encanado"); await pag.selectOption("#fnc-tipo", "gas"); await pag.fill("#fnc-dia", "40");
    await pag.click(".fnc-form .rac-btn--pri");
    assert.equal(await pag.getAttribute("#fnc-dia", "aria-invalid"), "true", "dia fora de 1..31");
    await pag.fill("#fnc-dia", "18"); await pag.fill("#fnc-valor", "64,50"); await pag.click(".fnc-form .rac-btn--pri");
    await pag.waitForSelector(".rac-alerta--ok");
    const nova = await pag.evaluate(() => PESSOAL.contas.contas.find((c) => c.nome === "Gás encanado"));
    assert.equal(nova.dia, 18); assert.equal(nova.valor, 64.5); assert.equal(nova.tipo, "gas"); assert.equal(nova.desde, hojeLocal().slice(0, 7));
    // encerrar uma conta com histórico (Energia): sai do mês, continua no cadastro
    await pag.click(".rac-recolher > summary");
    await pag.locator(".fnc-cad li", { hasText: "Energia" }).getByRole("button", { name: "Editar Energia" }).click();
    assert.equal(await pag.locator(".fnc-form .rac-btn--perigo").count(), 0, "conta com pagamento não oferece Apagar");
    await pag.click("text=Encerrar conta");
    assert.equal(await pag.evaluate(() => PESSOAL.contas.contas.find((c) => c.id === "luz").ativa), false);
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("tela no iPhone 16 Pro Max (440 × 956), tema escuro: sem rolagem lateral, sem texto cortado, alvos de 44 px", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrir({ tema: "dark", largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
  try {
    await pag.waitForSelector("#financas-view .fnc-lista li");
    await pag.locator("#financas-view .fnc-lista > li[data-situacao]").first().getByRole("button").click();
    const med = await pag.evaluate(() => {
      const cortados = [...document.querySelectorAll("#financas-view .rac-t-cartao, #financas-view .rac-t-num, #financas-view .rac-btn, #financas-view .rac-selo")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
      const pequenos = [...document.querySelectorAll("#financas-view .rac-btn")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent);
      return { lateral: document.documentElement.scrollWidth - innerWidth, cortados, pequenos, escuro: document.documentElement.classList.contains("dark") || matchMedia("(prefers-color-scheme: dark)").matches || document.documentElement.dataset.tema === "dark" };
    });
    assert.ok(med.lateral <= 0, "sem rolagem lateral (" + med.lateral + " px a mais)");
    assert.deepEqual(med.cortados, [], "nenhum texto cortado");
    assert.deepEqual(med.pequenos, [], "botões com pelo menos 44 px de altura");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("tela: a casa (Fernanda) não abre Finanças nem vê o item no menu", { skip: pular, timeout: 60000 }, async () => {
  const { pag, fechar } = await abrir({ papel: "casa" });
  try {
    await pag.waitForTimeout(800);
    assert.ok(await pag.evaluate(() => document.getElementById("financas").hidden), "a seção fica escondida para a casa");
    assert.equal(await pag.locator('.side a[data-k="financas"]:visible').count(), 0);
  } finally { await fechar(); }
});
