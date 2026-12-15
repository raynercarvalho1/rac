// Possíveis repetidos na aba Produtos (15/12/2026, docs/central-compras.md "Fila de possíveis repetidos"): regras puras de NUCLEO (ccrComparar, ccrParecidos,
// ccrNomeFinal, ccrCategoriaFinal, cmDistintos, cmDistinguir, cmJuntarVarios). Os pares "reais" são nomes da base do dono (produtos de mercado, sem dado pessoal).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo || globalThis.window.RACnucleo;

const CERTOS = [["Filãozinho Tradicional Qui", "Filãozinho Tradicional Quilo"], ["Filé de Tilápia Premium", "Filé Tilápia Prem"], ["Mortadela Perdigao Our", "Mortadela Perdigão Ouro"],
  ["Mort Seara Defumada", "Mortadela Seara Defumada"], ["Sal Ref Cisne 1kg", "Sal Refinado Cisne 1kg"], ["Lava Roupa Po Omo 2kg", "Lava-Roupas em Pó OMO 2kg"],
  ["Coca Cola 1l", "coca-cola 1 litro"], ["COCA COLA 1LT", "Coca Cola 1 L"], ["Coca Cola 1,5L", "Coca Cola 1500ml"], ["Pão Francês 1", "Pão Francês 3"], ["Arroz 5 kg", "arroz 5kgs"],
  ["Leite Integral 1L", "1 litro leite integral"], ["Feijão", "Feijao"]];
const TALVEZ = [["L Louca Minuano 500ml", "Lava Louca Minuano 500"], ["Refrigerante Sprite Zero Ac.", "Refrigerante Sprite Zero Açúcar 12un"], ["Refrigerante Antar Guar 200", "Refrigerante Antarctica Guaraná 200ml 12un"],
  ["Abóbora Cambotiã (fracionada)", "Cabotian Fracionada"], ["Queijo Muss Piloto Ft", "Queijo Mussarela Fatiado"], ["Presunto Seara", "Presunto Seara Levíssimo"]];
const NUNCA = [["Biscoito Passatempo 130g", "Biscoito Passatempo 150g"], ["Hastes Flexiveis Uni com 150", "Hastes Flexíveis Uni com 75"], ["Coca Cola 1l", "Coca Cola 2l"],
  ["Refrigerante Coca-Cola 1,5L", "Refrigerante Coca-Cola 200ml 12un"], ["Ovos 12", "Ovos 30"], ["Arroz 5 kg", "Arroz 1 kg"], ["Toalha de Papel Uni C/2x50", "Toalha Papel Uni 2x120"],
  ["Refrigerante Coca-Cola Zero 1L", "Refrigerante Coca-Cola 1L"], ["Refrigerante Antarctica Guaraná S/Açúcar 12un", "Refrigerante Antarctica Guaraná 200ml 12un"],
  ["Suco Uni Integral Laranja 3L", "Suco Uni Laranja 3L"], ["Leite Diet", "Leite"], ["Biscoito Bono Recheado Limão", "Biscoito Bono Recheado Morango"], ["Laranja Pera", "Lasanha Perdigão 1kg"],
  ["Cebola", "Cebola Neusa Desid 10g"], ["Chocolate Lacta 98g", "Chocolate Lacta Laka (Tablete)"], ["Pão de Queijo Brasa 1kg", "Pão de Queijo Tradicional kg"]];

test("certos: palavra cortada, abreviação, plural, hífen e unidade escrita de outro jeito; igual nos dois sentidos", () => {
  for (const [a, b] of CERTOS) { const r = N.ccrComparar(a, b); assert.ok(r && !r.talvez, a + " × " + b + " = " + JSON.stringify(r)); assert.deepEqual(N.ccrComparar(b, a), r, "simétrico: " + a); }
});
test("talvez: tamanho em só um dos nomes, palavra a mais ou erro de digitação", () => {
  for (const [a, b] of TALVEZ) { const r = N.ccrComparar(a, b); assert.ok(r && r.talvez, a + " × " + b + " = " + JSON.stringify(r)); assert.deepEqual(N.ccrComparar(b, a), r); }
});
test("nunca: tamanho diferente, variante diferente (Zero, S/Açúcar, Integral, Diet), palavra trocada, coincidência", () => {
  for (const [a, b] of NUNCA) { assert.equal(N.ccrComparar(a, b), null, a + " × " + b); assert.equal(N.ccrComparar(b, a), null, b + " × " + a); }
  assert.equal(N.ccrComparar("", "Leite"), null);
});

test("ccrParecidos: certos primeiro, depois os talvez; dispensados ficam de fora; 300 nomes em menos de 1 segundo", () => {
  const p = (nome, compras = 1, categoria = "Mercearia") => ({ nome, compras, categoria });
  const l = [p("Sal Ref Cisne 1kg"), p("Presunto Seara", 3, "Açougue/Frios"), p("Sal Refinado Cisne 1kg", 2), p("Presunto Seara Levíssimo", 4, "Açougue/Frios"), p("Feijão Preto 1kg")];
  const r = N.ccrParecidos(l);
  assert.deepEqual(r.map((x) => [x.a.nome, x.b.nome, x.talvez]), [["Sal Ref Cisne 1kg", "Sal Refinado Cisne 1kg", false], ["Presunto Seara", "Presunto Seara Levíssimo", true]]);
  assert.equal(r[0].chave, N.ccrParChave("Sal Refinado Cisne 1kg", "Sal Ref Cisne 1kg"), "chave igual nos dois sentidos");
  assert.deepEqual(N.ccrParecidos(l, [r[0].chave]).map((x) => x.a.nome), ["Presunto Seara"], "o par dispensado sai da fila");
  const muitos = []; for (let i = 0; i < 300; i++) muitos.push(p("Produto " + ["Arroz", "Feijão", "Leite", "Café", "Açúcar"][i % 5] + " Marca" + i + " " + (i % 7 + 1) + "00g"));
  const t0 = Date.now(); N.ccrParecidos(muitos); assert.ok(Date.now() - t0 < 1000, "rápido o bastante para a tela");
});

test("nome que fica = o mais completo; categoria que fica = a que não é Outros (senão a do produto com mais compras)", () => {
  const nf = (a, b, ca = 1, cb = 1) => N.ccrNomeFinal({ nome: a, compras: ca }, { nome: b, compras: cb });
  assert.equal(nf("Mortadela Perdigao Our", "Mortadela Perdigão Ouro"), "Mortadela Perdigão Ouro");
  assert.equal(nf("Filé Tilápia Prem", "Filé de Tilápia Premium", 5, 1), "Filé de Tilápia Premium", "o nome cortado perde mesmo com mais compras");
  assert.equal(nf("Filãozinho Tradicional Qui", "Filãozinho Tradicional Quilo"), "Filãozinho Tradicional Quilo");
  assert.equal(nf("Mortadela Perdigao Ouro", "Mortadela Perdigão Ouro"), "Mortadela Perdigão Ouro", "com acento ganha no empate");
  assert.equal(nf("Coca Cola 1l", "coca-cola 1 litro", 1, 3), "coca-cola 1 litro", "empate: o de mais compras");
  const cf = (ca, cb, na = 1, nb = 1) => N.ccrCategoriaFinal({ categoria: ca, compras: na }, { categoria: cb, compras: nb });
  assert.equal(cf("Padaria", "Outros", 1, 2), "Padaria"); assert.equal(cf("Outros", "Padaria", 9, 1), "Padaria");
  assert.equal(cf("Mercearia", "Açougue/Frios", 1, 3), "Açougue/Frios"); assert.equal(cf("", "Outros"), "Outros");
});

test("Não são iguais: lista lembrada em PESSOAL (sem repetir, só texto válido, até 2000)", () => {
  assert.deepEqual(N.cmDistintos(null), []); assert.deepEqual(N.cmDistintos({ distintos: ["a|b", 3, "sem-barra", "x".repeat(400) + "|y"] }), ["a|b"]);
  const l = N.cmDistinguir([], "Presunto Seara", "Presunto Seara Levíssimo");
  assert.deepEqual(N.cmDistinguir(l, "Presunto Seara Levíssimo", "Presunto Seara"), l, "o mesmo par nos dois sentidos não duplica");
  let g = []; for (let i = 0; i < 2100; i++) g = N.cmDistinguir(g, "A" + i, "B"); assert.equal(g.length, 2000);
});

test("cmJuntarVarios: pedidos online passam a se chamar o nome final, junções antigas acompanham e a categoria vai junto; o que entrou não muda", () => {
  const ko = N.cmChaveOn, mapa = { [ko("Ração X")]: "Ração Golden" }, cats = { [ko("Ração Golden 10kg")]: "Pet" }, cong = JSON.stringify([mapa, cats]);
  const r = N.cmJuntarVarios(mapa, cats, { antigos: ["Ração Golden", "Ração Golden 10kg"], origens: ["Ração Golden 10kg"], final: "Ração Golden Adulto 10kg", categoria: "Pet" });
  assert.ok(r.ok);
  assert.deepEqual(r.mapa, { [ko("Ração X")]: "Ração Golden Adulto 10kg", [ko("Ração Golden 10kg")]: "Ração Golden Adulto 10kg" });
  assert.deepEqual(r.categorias, { [ko("Ração Golden Adulto 10kg")]: "Pet" });
  assert.equal(JSON.stringify([mapa, cats]), cong, "puro");
  const v = N.cmJuntarVarios({}, {}, { antigos: ["A"], origens: ["Coca Cola 1l"], final: "coca-cola 1L" });
  assert.deepEqual(v.mapa, {}, "nome final igual ao do pedido (normalizado): não precisa de junção");
  assert.equal(N.cmJuntarVarios({}, {}, { final: "  " }).ok, false); assert.equal(N.cmJuntarVarios({}, {}, { final: "x".repeat(121) }).ok, false);
});
