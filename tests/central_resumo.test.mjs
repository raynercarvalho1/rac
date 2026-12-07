// Central de Compras · Resumo, Categorias e destaques (07/12/2026, docs/central-compras.md "Resumo e destaques").
// Contas puras (NUCLEO.ccrCategorias e ccrDestaques) e telas com DOM falso; sem rede e sem banco.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

class El {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.style = {}; this.value = ""; this.hidden = false; this.classList = { add() {}, remove() {}, toggle() {} }; this.options = [{ hidden: false }]; this.className = ""; }
  appendChild(c) { if (c == null || typeof c !== "object") throw new TypeError("appendChild"); this.children.push(c); return c; } setAttribute(k, v) { this.attrs[k] = v; } addEventListener() {} querySelectorAll() { return []; }
  set textContent(v) { this.children = [{ text: String(v) }]; } set innerHTML(v) { this.children = []; }
}
const RAIZ = new El("div");
globalThis.document = { createElement: (t) => new El(t), createElementNS: (n, t) => new El(t), createTextNode: (t) => ({ text: t }), querySelector: () => null, getElementById: (id) => (id === "mercado-view" ? RAIZ : null) };
globalThis.window = globalThis.window || {}; globalThis.window.scrollTo = () => {}; globalThis.window.racDica = { ligar(el, f) { el.dica = f; return el; } };
globalThis.location = { hash: "" };
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo || globalThis.window.RACnucleo; globalThis.window.RACnucleo = N;
createRequire(import.meta.url)("../mercado.js");
const T = globalThis.window.RACmercado._teste;
const NB = new RegExp(String.fromCharCode(160), "g");
const texto = (e) => (e == null ? "" : e.text !== undefined ? e.text : (e.children || []).map(texto).join(" ")).replace(NB, " ").replace(/\s+/g, " ").trim();
const achar = (e, f, acc = []) => { if (e && e.children) { if (f(e)) acc.push(e); e.children.forEach((c) => achar(c, f, acc)); } return acc; };

/* linha no formato de NUCLEO.cmLinhas */
const LN = (data, produto, categoria, unit, qtd = 1, estab = "Tauste", un = "un") => ({ data, mk: data.slice(0, 7), produto, categoria, estabelecimento: estab, unidade: un, quantidade: qtd, valor_unitario: unit, valor_total: Math.round(unit * qtd * 100) / 100 });

test("ccrCategorias: mês até o mesmo dia × o anterior até o mesmo dia; categoria só do anterior também aparece", () => {
  const l = [LN("2026-12-03", "Sabonete", "Higiene", 50), LN("2026-11-02", "Sabonete", "Higiene", 20), LN("2026-11-20", "Sabonete", "Higiene", 99), LN("2026-11-05", "Pão", "Padaria", 10)];
  const R = N.ccrCategorias(l, "2026-12", "2026-12-07");
  assert.equal(R.periodo.parcial, true); assert.equal(R.periodo.atual.ate, "2026-12-07"); assert.equal(R.periodo.anterior.ate, "2026-11-07");
  assert.deepEqual(R.lista.map((x) => [x.categoria, x.atual, x.anterior]), [["Higiene", 50, 20], ["Padaria", 0, 10]], "o dia 20/11 fica fora (depois do mesmo dia)");
  assert.equal(R.lista[0].pct, 1.5); assert.equal(R.lista[1].pct, -1);
  const F = N.ccrCategorias(l, "2026-11", "2026-12-07"); assert.equal(F.periodo.parcial, false); assert.equal(F.lista.find((x) => x.categoria === "Higiene").atual, 119, "mês fechado inteiro");
});

test("ccrDestaques: categoria que subiu (>= 20% e >= R$ 30), com os produtos que puxaram; abaixo do corte não aparece", () => {
  const l = [LN("2026-11-02", "Shampoo", "Higiene", 40), LN("2026-12-02", "Shampoo", "Higiene", 45), LN("2026-12-03", "Creme", "Higiene", 40), LN("2026-11-03", "Pão", "Padaria", 100), LN("2026-12-03", "Pão", "Padaria", 130)];
  const D = N.ccrDestaques(l, "2026-12", "2026-12-07"), cat = D.filter((d) => d.tipo === "categoria");
  assert.deepEqual(cat.map((d) => d.categoria), ["Higiene", "Padaria"]);
  assert.deepEqual(cat[0].produtos, ["Creme", "Shampoo"], "quem mais puxou primeiro");
  const D2 = N.ccrDestaques([LN("2026-11-02", "Pão", "Padaria", 100), LN("2026-12-02", "Pão", "Padaria", 119)], "2026-12", "2026-12-07");
  assert.ok(!D2.some((d) => d.tipo === "categoria"), "19% não dispara");
});

test("ccrDestaques: preço acima da média (3+ compras, mesma unidade, >= 10%) e mais barato em outro lugar (90 dias, >= 10%)", () => {
  const l = [LN("2026-09-01", "Leite", "Laticínios", 5, 2), LN("2026-10-01", "Leite", "Laticínios", 5, 2), LN("2026-12-02", "Leite", "Laticínios", 5.6, 2),
    LN("2026-10-20", "Arroz", "Mercearia", 20, 1, "Confiança", "kg"), LN("2026-12-03", "Arroz", "Mercearia", 25, 1, "Tauste", "kg"), LN("2026-12-01", "Café", "Mercearia", 20, 1, "Tauste", "kg")];
  const D = N.ccrDestaques(l, "2026-12", "2026-12-07");
  const lt = D.find((d) => d.produto === "Leite"); assert.equal(lt.tipo, "acima_media"); assert.equal(lt.media, 5); assert.equal(lt.n, 2); assert.ok(Math.abs(lt.pct - 0.12) < 1e-9);
  const ar = D.find((d) => d.produto === "Arroz"); assert.equal(ar.tipo, "mais_barato"); assert.equal(ar.outro.estab, "Confiança"); assert.equal(ar.outro.preco, 20); assert.equal(ar.pct, 0.2);
  assert.ok(!D.some((d) => d.produto === "Café"), "uma compra só não gera destaque");
  const kg = N.ccrDestaques([LN("2026-12-01", "Arroz", "Mercearia", 5, 1, "Confiança", "un"), LN("2026-12-03", "Arroz", "Mercearia", 25, 1, "Tauste", "kg")], "2026-12", "2026-12-07");
  assert.ok(!kg.length, "kg e un nunca se comparam");
  const velho = N.ccrDestaques([LN("2026-08-01", "Arroz", "Mercearia", 20, 1, "Confiança", "kg"), LN("2026-12-03", "Arroz", "Mercearia", 25, 1, "Tauste", "kg")], "2026-12", "2026-12-07");
  assert.ok(!velho.length, "mais de 90 dias antes não conta");
  assert.deepEqual(D.map((d) => d.peso), D.map((d) => d.peso).slice().sort((a, b) => b - a), "do maior peso para o menor");
});

test("ccrDestaques: 'pode estar acabando' só no mês corrente e só com 4+ compras", () => {
  const l = ["2026-10-01", "2026-10-08", "2026-10-15", "2026-10-22"].map((d) => LN(d, "Café", "Mercearia", 20));
  const D = N.ccrDestaques(l, "2026-11", "2026-11-05");
  assert.ok(D.some((d) => d.tipo === "acabando" && d.produto === "Café" && d.dias === 14));
  assert.ok(!N.ccrDestaques(l, "2026-10", "2026-11-05").some((d) => d.tipo === "acabando"), "mês fechado não prevê");
  assert.ok(!N.ccrDestaques(l.slice(1), "2026-11", "2026-11-05").some((d) => d.tipo === "acabando"), "3 compras não bastam");
});

/* telas */
let n = 0;
const L = (data, mercado, numero, produto, categoria, total) => ({ id: "i" + ++n, data, mk: data.slice(0, 7), mercado, numero, forma_pagamento: "Crédito", categoria, subcategoria: null, descricao: produto, produto, produto_id: "p" + n,
  quantidade: 1, unidade: "un", valor_unitario: total, valor_total: total, desconto: 0, nota: data + "|" + mercado + "|" + numero });
const ROWS = [L("2026-10-02", "Tauste (Sorocaba)", "1", "Shampoo", "Higiene Pessoal", 20), L("2026-11-01", "Tauste (Sorocaba)", "2", "Arroz", "Mercearia", 50), L("2026-11-03", "Confiança (Sorocaba)", "3", "Shampoo", "Higiene Pessoal", 60),
  L("2026-11-06", "Tauste (Sorocaba)", "4", "Sabão", "Limpeza", 12.5)];
function ambiente(dono = true) {
  globalThis.isOwner = () => dono; globalThis.isDonoOuCasa = () => true; globalThis.PESSOAL = {};
  T.hoje("2026-11-10"); T.usar(JSON.parse(JSON.stringify(ROWS)), { id: "u1", email: "x@x" }); T.usarOnline(Object.assign([], { pedidos: [] }));
  Object.assign(T.CU, { per: "2026-11", canal: "", estab: "", cat: "" }); Object.assign(T.st, { resMes: "", resTodos: false, areaR: "", catOrd: "" }); T.HIST.length = 0;
}
const nav = () => achar(RAIZ, (e) => e.tag === "nav" && e.attrs["aria-label"] === "Central de Compras")[0];

test("navegação: 4 abas fixas e ⋯ Mais; a aba certa fica marcada; Resumo é a tela de entrada", () => {
  ambiente(); T.drawApp(); const nv = nav();
  assert.deepEqual(nv.children.filter((e) => e.tag === "a").map(texto), ["Resumo", "Categorias", "Produtos", "Notas"]);
  assert.equal(texto(achar(nv, (e) => e.attrs["aria-current"] === "page" && e.tag === "a")[0]), "Resumo");
  const mais = achar(nv, (e) => e.tag === "details")[0], links = achar(mais, (e) => e.tag === "a").map(texto);
  for (const x of ["Análise detalhada", "Consumo", "Comparar períodos", "Organizar produtos (renomear e juntar)", "Alertas", "Radar de preços", "⚙ Gestão de categorias"]) assert.ok(links.some((l) => l.startsWith(x)), x);
  T.drawApp("precos"); assert.equal(texto(achar(nav(), (e) => e.attrs["aria-current"] === "page" && e.tag === "a")[0]), "Produtos", "Preços é a aba Produtos");
});

test("‹ Voltar: só fora das 4 abas; volta à tela anterior da Central, e sem histórico ao Resumo", () => {
  ambiente(); const voltar = () => achar(RAIZ, (e) => e.tag === "button" && /mk-voltar/.test(e.className))[0];
  T.drawApp("resumo"); assert.ok(!voltar(), "aba não tem Voltar");
  T.drawApp("porcategoria"); T.drawApp("categoria", "Mercearia"); assert.ok(voltar());
  globalThis.location.hash = "#mercado/categoria/Mercearia"; voltar().onclick(); assert.equal(globalThis.location.hash, "#mercado/porcategoria");
  T.HIST.length = 0; T.drawApp("consumo"); globalThis.location.hash = "#mercado/consumo"; voltar().onclick(); assert.equal(globalThis.location.hash, "#mercado/resumo");
});

test("Resumo: total do mês até o mesmo dia × o anterior, mês anterior fechado, destaques e categorias com a comparação", () => {
  ambiente(); T.drawApp("resumo"); const t = texto(RAIZ);
  assert.match(t, /Novembro 2026/); assert.match(t, /Gasto até hoje \(dia 10\)/); assert.match(t, /R\$ 122,50/);
  assert.match(t, /contra R\$ 20,00 de 1 a 10 de outubro/); assert.match(t, /Outubro fechou em R\$ 20,00/);
  assert.match(t, /Higiene Pessoal subiu 200%/, "destaque da categoria");
  const barras = achar(RAIZ, (e) => /mk-catcmp/.test(e.className))[0]; assert.ok(barras);
  assert.deepEqual(barras.children.map((b) => texto(b).split(" antes")[0]), ["Higiene Pessoal", "Mercearia", "Limpeza"]);
  assert.ok(barras.children.every((b) => typeof b.dica === "function"), "cada barra usa racDica");
  barras.children[1].onclick(); assert.equal(globalThis.location.hash, "#mercado/categoria/Mercearia"); assert.equal(T.CU.per, "2026-11");
  const ant = achar(RAIZ, (e) => e.tag === "button" && e.attrs["aria-label"] === "Mês anterior")[0]; ant.onclick(); assert.match(texto(RAIZ), /Outubro 2026/); assert.match(texto(RAIZ), /Gasto no mês/);
});

test("Resumo: o quadro do total inteiro abre as compras do mês na Análise detalhada (e o mês anterior fechado também)", () => {
  ambiente(); T.drawApp("resumo");
  const alvo = achar(RAIZ, (e) => /mk-res-alvo/.test(e.attrs.class || e.className || ""))[0];
  assert.ok(alvo && alvo.tag === "a", "o quadro é um link"); assert.equal(alvo.attrs.href, "#mercado/central");
  assert.match(texto(alvo), /R\$ 122,50/); assert.match(texto(alvo), /Ver as compras do mês/);
  assert.match(alvo.attrs["aria-label"], /compras de novembro 2026 que somam R\$\s122,50/i);
  alvo.onclick({ preventDefault() {} });
  assert.equal(globalThis.location.hash, "#mercado/central"); assert.equal(T.CU.per, "2026-11"); assert.equal(T.st.kpi, "mes"); assert.equal(T.st.kpiRolar, true);
  T.drawApp("central"); const t = texto(RAIZ);
  assert.match(t, /Compras de novembro/i, "a lista das compras do mês já vem aberta"); assert.match(t, /R\$ 122,50/, "mesmo total do Resumo");
  T.drawApp("resumo"); const ant = achar(RAIZ, (e) => /mk-res-ant/.test(e.attrs.class || e.className || ""))[0];
  ant.onclick({ preventDefault() {} }); assert.equal(T.CU.per, "2026-10"); assert.equal(T.st.kpi, "mes");
});

test("Resumo: a comparação com o mês anterior abre as duas listas lado a lado, com os totais do Resumo, e cada compra abre a nota", () => {
  ambiente(); T.drawApp("resumo");
  const cmp = achar(RAIZ, (e) => /mk-res-cmp/.test(e.attrs.class || e.className || ""))[0];
  assert.ok(cmp && cmp.tag === "a"); assert.equal(cmp.attrs.href, "#mercado/comparames"); assert.match(texto(cmp), /contra R\$ 20,00 de 1 a 10 de outubro/); assert.match(texto(cmp), /Comparar lado a lado/);
  const alvo = achar(RAIZ, (e) => /mk-res-alvo/.test(e.attrs.class || e.className || ""))[0]; assert.ok(!achar(alvo, (e) => e === cmp).length, "sem link dentro de link");
  T.HIST.length = 0; T.drawApp("resumo"); T.drawApp("comparames"); const t = texto(RAIZ);
  assert.match(t, /Comparar com o mês anterior/); assert.match(t, /1 a 10 de novembro/); assert.match(t, /1 a 10 de outubro/);
  const cols = achar(RAIZ, (e) => /mk-cmp2-col/.test(e.attrs.class || e.className || ""));
  assert.equal(cols.length, 2); assert.match(texto(cols[0]), /R\$ 122,50/); assert.match(texto(cols[1]), /R\$ 20,00/);
  assert.ok(achar(RAIZ, (e) => /mk-voltar/.test(e.attrs.class || e.className || "")).length, "tem ‹ Voltar");
  const lin = achar(cols[0], (e) => e.tag === "button")[0]; assert.ok(lin); lin.onclick();
  assert.equal(globalThis.location.hash, "#mercado/notas", "a compra abre a nota");
});

test("Resumo sem compras e Categorias ordenadas por 'Mais subiu'", () => {
  ambiente(); T.usar([], { id: "u1", email: "x@x" }); T.drawApp("resumo"); assert.match(texto(RAIZ), /Ainda não há compras/);
  ambiente(); T.st.catOrd = "subiu"; T.drawApp("porcategoria");
  const b = achar(RAIZ, (e) => /mk-catcmp/.test(e.className))[0]; assert.equal(texto(b.children[0]).split(" antes")[0], "Mercearia", "Mercearia +50 primeiro");
});

test("possíveis repetidos: unidade escrita de outro jeito, número solto no fim e ordem das palavras; só sugestão", () => {
  for (const [a, b] of [["Coca Cola 1l", "coca-cola 1 litro"], ["COCA COLA 1LT", "Coca Cola 1 L"], ["Pão Francês 1", "Pão Francês 3"], ["Arroz 5 kg", "arroz 5kgs"], ["Leite Integral 1L", "1 litro leite integral"]]) assert.equal(N.ccrNomeChave(a), N.ccrNomeChave(b), a + " × " + b);
  for (const [a, b] of [["Coca Cola 1l", "Coca Cola 2l"], ["Ovos 12", "Ovos 30"], ["Arroz 5 kg", "Arroz 1 kg"]]) assert.notEqual(N.ccrNomeChave(a), N.ccrNomeChave(b), a + " ≠ " + b);
  const s = N.ccrSugerirJuntar([{ id: 1, nome: "Coca Cola 1l" }, { id: 2, nome: "coca-cola 1 litro" }, { id: 3, nome: "Feijão" }, { id: 4, nome: "Coca Cola 2l" }]);
  assert.deepEqual(s.map((g) => g.ids), [[1, 2]]);
});
