// Lote 2 do plano de excelência (22/12/2026): a regra que o servidor usa é a do site (gerada), o arquivo do Napper e o aviso de domingo da casa. Dados fictícios.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { gerar } from "../scripts/nucleo_servidor.mjs";
import * as C from "../supabase/functions/garmin/nucleo_compras.js";
import * as P from "../supabase/functions/garmin/nucleo_napper.js";
import { naHoraDaSemana, servicoDePush } from "../supabase/functions/garmin/resumos.ts";
const g = {}; new Function("window", fs.readFileSync(new URL("../nucleo.js", import.meta.url), "utf8"))(g); const N = g.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("os módulos do servidor são idênticos ao que o núcleo gera (mudou o núcleo? rode node scripts/nucleo_servidor.mjs)", () => {
  for (const [a, t] of Object.entries(gerar())) assert.equal(ler(a), t, a);
});
const NOTAS = [
  { id: 1, data: "2026-12-14", mercado: "Mercado A", numero: "10", nota_id: 1, categoria: "Mercearia", descricao: "Arroz", quantidade: 1, valor_total: 1000 },
  { id: 2, data: "2026-12-20", mercado: "Mercado B", numero: "11", nota_id: 2, categoria: "Bebidas", descricao: "Suco", quantidade: 2, valor_total: 50.5 },
  { id: 3, data: "2026-12-13", mercado: "Mercado A", numero: "9", nota_id: 3, categoria: "Mercearia", descricao: "Feijão", quantidade: 1, valor_total: 200 },
  { id: 4, data: "2026-11-30", mercado: "Mercado A", numero: "8", nota_id: 4, categoria: "Mercearia", descricao: "Café", quantidade: 1, valor_total: 70 }];
test("aviso da semana: segunda a domingo, contra a anterior e o mês, com o mesmo total da Central", () => {
  const u = C.cuUnificar(C.cuDeNotas(NOTAS, {})), a = C.cuSemanaAviso(u.compras, "2026-12-20");
  assert.equal(a.titulo, "Compras da semana: R$ 1.050,50");
  assert.equal(a.corpo, "2 compras. R$ 850,50 a mais que na semana anterior. No mês: R$ 1.250,50.");
  const base = N.cuUnificar(N.cuDeNotas(NOTAS, {})).compras;
  assert.equal(N.cuResumo(N.cuFiltrar(base, { de: "2026-12-14", ate: "2026-12-20" })).total, a.semana.total, "igual à tela");
  assert.equal(C.cuSemanaAviso(u.compras, "2026-12-27"), null, "semana sem compra: nenhum aviso");
});
test("só no domingo, das 19h às 21h", () => {
  assert.equal(naHoraDaSemana("2026-12-20", 19), true); assert.equal(naHoraDaSemana("2026-12-20", 18), false); assert.equal(naHoraDaSemana("2026-12-20", 23), false); assert.equal(naHoraDaSemana("2026-12-21", 19), false);
});
test("Napper · Medidas: lê o que é claro; unidade estranha, data ambígua ou valor impossível não entra", () => {
  assert.deepEqual(P.napperArquivo("date,weight,height,headCircumference\n2026-06-01,3500,50,35\n2026-07-01T09:00:00Z,4.2,0.545,\n").medidas,
    [{ data: "2026-06-01", peso: 3.5, altura: 50, cabeca: 35 }, { data: "2026-07-01", peso: 4.2, altura: 54.5 }]);
  assert.deepEqual(P.napperArquivo("date;category;value;unit\n2026-06-01;WEIGHT;3,5;kg\n2026-06-01;HEIGHT;50;cm").medidas, [{ data: "2026-06-01", peso: 3.5, altura: 50 }]);
  for (const ruim of ["date,weight (lbs)\n2026-06-01,8", "date,weight\n01/06/2026,3.5", "date,weight\n2026-99-99,3.5", "date,weight\n2026-02-30,3.5", "date,weight\n2026-06-01,90", "date,category,value,unit\n2026-06-01,weight,8,lb", "nome,valor\na,1", "", "date,weight"]) assert.equal(P.napperArquivo(ruim), null, ruim);
});
test("Napper pelo atalho: arquivo que pode ser de outra coisa não grava sozinho; push só para os serviços dos navegadores", () => {
  assert.equal(P.napperArquivo("date,weight\n2026-06-01,12.4").certo, false); assert.equal(P.napperArquivo("date,weight,height\n2026-06-01,3.5,50").certo, true);
  const G = ler("supabase/functions/garmin/index.ts"); assert.match(G, /if \(nap && await napperConfere\(adm, uid, nap\)\)/); assert.match(G, /if \(!nap\.certo\) return false;/); assert.match(G, /m\.data >= nasc && m\.data <= hoje/);
  for (const u of ["https://web.push.apple.com/x", "https://fcm.googleapis.com/fcm/send/x", "https://updates.push.services.mozilla.com/x", "https://sg2p.notify.windows.com/x"]) assert.equal(servicoDePush(u), true, u);
  for (const u of ["https://exemplo.com/x", "http://fcm.googleapis.com/x", "https://push.apple.com.exemplo.com/x", "https://xpush.apple.com/x", "https://10.0.0.1/", "x"]) assert.equal(servicoDePush(u), false, u);
});
test("Napper · Registros: mesma leitura do site; o servidor não altera medida já guardada", () => {
  const csv = "category,start,end,breastLeftSeconds,feedingAmount\nNAP,2026-06-01T10:00:00.000Z,2026-06-01T11:00:00.000Z,,\n";
  const a = P.napperArquivo(csv); assert.equal(a.tipo, "registros"); assert.deepEqual(a.eventos, JSON.parse(JSON.stringify(N.napperLer(csv))));
  const G = ler("supabase/functions/garmin/index.ts"), f = G.slice(G.indexOf("async function napperGuardar"), G.indexOf("/* pedidos dos atalhos: cabeçalho"));
  assert.match(f, /ignoreDuplicates: true/); assert.doesNotMatch(f, /\.update\(|\.delete\(/); assert.match(f, /!tem\.has\(m\.data\)/);
  const s = G.slice(G.indexOf("async function semanaDaCasa"), G.indexOf("/* ---------- resumos da manhã e da noite (Assistente"));
  assert.match(s, /"compras", "semana_casa"/); assert.doesNotMatch(s, /mf_|cartoes/);
});
