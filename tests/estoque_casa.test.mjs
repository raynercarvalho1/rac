// Lote 5 da auditoria (20/12/2026): estoque da casa e remédios na Lista.
// Regras puras (NUCLEO.estoqueAutomaticos, estoqueMarcar, remediosParaRepor) e as travas de código da Lista e da tela Remédios:
// o RAC só põe sozinho na Lista o que é regular e já passou do intervalo (uma vez por ciclo, só na sessão do dono, com Desfazer);
// o resto continua sugestão; o "Acabou" sem outra caixa em casa põe o remédio na Lista, com Desfazer; nada de IA.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const J = (x) => JSON.parse(JSON.stringify(x));
const HOJE = "2026-12-20", dia = (n) => N.somaDiasISO(HOJE, n);
const compras = (produto, datas, q = 1) => datas.map((d) => ({ data: d, produto, quantidade: q }));

test("previsaoCompras ganha 'regular' (intervalos entre metade e 1,5 vez a mediana) sem mudar o resto", () => {
  const p = N.previsaoCompras([...compras("Leite", [dia(-28), dia(-21), dia(-14), dia(-7)]), ...compras("Café", [dia(-50), dia(-45), dia(-15), dia(-8)])], HOJE);
  const leite = p.find((x) => x.produto === "Leite"), cafe = p.find((x) => x.produto === "Café");
  assert.equal(leite.regular, true); assert.equal(leite.status, "acabando"); assert.equal(leite.intervalo, 7);
  assert.equal(cafe.regular, false, "5, 30 e 7 dias: irregular");
});

test("estoqueAutomaticos: só 'acabando', 4 compras ou mais e regular; uma vez por ciclo (marca com a mesma última compra)", () => {
  const HIST = [...compras("Leite", [dia(-28), dia(-21), dia(-14), dia(-7)]), ...compras("Pão", [dia(-21), dia(-14), dia(-7)]),
    ...compras("Café", [dia(-50), dia(-45), dia(-15), dia(-8)]), ...compras("Arroz", [dia(-65), dia(-45), dia(-25), dia(-5)])];
  const r = N.acabandoSugestoes(HIST, HOJE, {}, []);
  assert.deepEqual(J(N.estoqueAutomaticos(r.itens, {}).map((x) => x.produto)), ["Leite"], "Pão tem 3 compras, Café é irregular, Arroz ainda não chegou ao fim");
  const marcas = N.estoqueMarcar({}, [{ chave: "leite", ultima: dia(-7), id: "a" }], HOJE);
  assert.deepEqual(J(marcas), { leite: { ultima: dia(-7), id: "a", em: HOJE } });
  assert.equal(N.estoqueAutomaticos(r.itens, marcas).length, 0, "já pôs neste ciclo: tirar da Lista não faz voltar");
  const depois = N.acabandoSugestoes([...HIST, ...compras("Leite", [dia(0)])], dia(7), {}, []);
  assert.deepEqual(J(N.estoqueAutomaticos(depois.itens, marcas).map((x) => x.produto)), ["Leite"], "comprou de novo: novo ciclo");
  assert.equal(N.estoqueAutomaticos(N.acabandoSugestoes(HIST, HOJE, {}, [{ item: "leite" }]).itens, {}).length, 0, "já aberto na Lista não entra de novo");
  assert.equal(N.estoqueAutomaticos(null, null).length, 0);
});

test("estoqueMarcar limpa marcas de mais de 180 dias e mantém as recentes", () => {
  const m = N.estoqueMarcar({ velho: { ultima: "x", em: dia(-200) }, novo: { ultima: "y", em: dia(-10) } }, [], HOJE);
  assert.deepEqual(Object.keys(m), ["novo"]);
});

test("remediosParaRepor: acabou há até 60 dias ou venceu em casa, sem outra caixa boa e sem estar aberto na Lista", () => {
  const meds = [
    { nome: "Dipirona", quem: "casa", situacao: "acabou", atualizado_em: dia(-3) + "T10:00:00Z" },
    { nome: "Ibuprofeno", quem: "rayner", situacao: "guardado", validade: dia(-5) },
    { nome: "Paracetamol", quem: "casa", situacao: "acabou", atualizado_em: dia(-2) + "T10:00:00Z" },
    { nome: "Paracetamol", quem: "casa", situacao: "guardado", validade: dia(200) },
    { nome: "Antialérgico", quem: "olivia", situacao: "acabou", atualizado_em: dia(-90) + "T10:00:00Z" },
    { nome: "Soro", quem: "casa", situacao: "descartado", atualizado_em: dia(-1) + "T10:00:00Z" },
  ];
  const r = N.remediosParaRepor(meds, HOJE, []);
  assert.deepEqual(J(r.map((x) => [x.nome, x.motivo, x.quem])), [["Dipirona", "acabou", "casa"], ["Ibuprofeno", "vencido", "rayner"]],
    "Paracetamol tem outra caixa boa; Antialérgico acabou há 90 dias; descartado não entra");
  assert.deepEqual(J(N.remediosParaRepor(meds, HOJE, [{ item: "dipirona" }]).map((x) => x.nome)), ["Ibuprofeno"], "já aberto na Lista");
  assert.deepEqual(J(N.remediosParaRepor([], HOJE, null)), []);
  assert.deepEqual(J(N.remediosParaRepor([{ nome: "X", situacao: "acabou", atualizado_em: dia(-1) }, { nome: "x", situacao: "acabou", atualizado_em: dia(-1) }], HOJE, [])).length, 1, "um por remédio");
});

test("Lista: estoque automático só do dono, com Desfazer e marca 'pelo RAC'; remédios só por clique; Fernanda continua vendo e adicionando", () => {
  const t = ler("js/lista.js"), auto = t.slice(t.indexOf("function listaEstoqueAuto("), t.indexOf("function listaPeloRac("));
  assert.match(auto, /pessoalGravar\("estoqueAuto",NUCLEO\.estoqueMarcar\(/, "a marca é gravada antes de pôr: não põe duas vezes");
  assert.match(auto, /rkBtn\("sec","Desfazer"/); assert.match(auto, /acao:"delete"/);
  assert.match(t, /function listaPeloRac\(id\)\{var m=PESSOAL\.estoqueAuto\|\|\{\};return isOwner\(\)&&/);
  const rem = t.slice(t.indexOf("function listaRemedios("), t.indexOf("function listaPrevisao("));
  assert.match(rem, /NUCLEO\.remediosParaRepor\(/); assert.match(rem, /por\.onclick=function\(\)\{por\.disabled=true;listaAdicionar\(\[x\.nome\],"compra"\)/);
  assert.match(rem, /rkEstado\("erro"/); assert.ok(!/isOwner/.test(rem), "remédios para repor: dono e casa");
  assert.match(rem, /SB\.from\("medicamentos"\)\.select\("nome,quem,situacao,validade,atualizado_em"\)/, "só lê");
  assert.ok(!/racIA|insert\(|update\(/.test(auto + rem), "sem IA e sem escrita fora da fila da Lista");
  assert.ok(!/estoqueAuto/.test(ler("js/app.js").match(/PESSOAL_CASA\s*=\s*\[[^\]]*\]/)[0]), "estoqueAuto é chave do dono");
  assert.match(ler("js/app.js"), /estoqueAuto:"O que o RAC já pôs na Lista/);
});

test("Remédios: 'Acabou' sem outra caixa põe na Lista (regra do núcleo) com Desfazer; 'Descartei' não põe; falha na Lista não impede o Acabou", () => {
  const r = ler("js/remedios.js");
  assert.match(r, /acab\.onclick=function\(\)\{rmdSituacao\(m,"acabou",[^)]*,true\)\}/);
  assert.match(r, /desc\.onclick=function\(\)\{rmdSituacao\(m,"descartado",[^)]*\)\}/); assert.ok(!/rmdSituacao\(m,"descartado",[^)]*,true\)/.test(r));
  const f = r.slice(r.indexOf("function rmdRepor("), r.indexOf("function rmdApagar("));
  assert.match(f, /NUCLEO\.remediosParaRepor\(/); assert.match(f, /SB\.from\("lista"\)\.insert\(/); assert.match(f, /SB\.from\("lista"\)\.delete\(\)\.eq\("id",id\)/);
  assert.match(f, /rkBtn\("sec","Desfazer"/); assert.ok(!/racIA/.test(f));
  assert.match(r, /repor\?rmdRepor\(m\)\.then\(null,function\(e\)\{logErro/, "erro na Lista só registra; o Acabou já foi salvo");
  assert.match(r, /rkAlerta\(RMD\.msg\.tipo,RMD\.msg\.titulo,RMD\.msg\.texto\|\|"",RMD\.msg\.acao\|\|null\)/);
});
