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

/* ---------- Lote 5: a Agenda dos avisos é a do site ---------- */
test("agenda do servidor: os mesmos eventos da página Agenda na janela do aviso, com texto para notificação", async () => {
  const { agendaAviso } = await import("../supabase/functions/garmin/nucleo_agenda.js"), hoje = "2027-01-08";
  const pessoal = { ultimoBackup: "2027-01-01", mbaFeito: { "av:a2": 1, "pg:p2": 1 }, aniversarios: [{ nome: "Ana", dia: 9, mes: 1 }, { nome: "Beto", dia: 12, mes: 1 }], lembretes: [{ data: hoje, t: "Ligar", hora: "18:00" }, { data: hoje, t: "Feito", feito: true }],
    mba: { aulas: [{ id: 1, t: "Finanças", data: "2027-01-09", hora: "19:00" }, { id: 2, t: "Passada", data: "2027-01-05", hora: "19:00" }], avaliacoes: [{ id: "a1", t: "Quiz", ate: "2027-01-10" }, { id: "a2", t: "Respondida", ate: "2027-01-10" }], financeiro: { parcelas: [{ k: "p1", n: "3ª parcela", v: 500, venc: "2027-01-10" }, { k: "p2", n: "paga", v: 1, venc: "2027-01-10" }] } },
    candidaturas: [{ id: "c", t: "Analista", e: "ACME", coluna: "candidatei", datas: { candidatei: "2027-01-04" } }, { id: "d", t: "Com resposta", coluna: "candidatei", resultado: "nao", datas: { candidatei: "2027-01-04" } }] };
  const regs = [{ id: 3, quem: "civic", tipo: "seguro", data: "2026-01-10", titulo: "Seguro", dados: { vigenciaFim: "2027-01-10" } }, { id: 2, quem: "docs", tipo: "garantia", data: "2026-01-11", titulo: "Geladeira", dados: { garantiaAte: "2027-01-11" } }];
  const ev = agendaAviso({ hoje, regs, meds: [], pessoal }), t = ev.map((e) => e.data.slice(8) + " " + e.t);
  assert.deepEqual(t, ["08 Ligar às 18:00", "09 Civic: IPVA 2027", "09 Moto: IPVA 2027", "09 MBA: aula Finanças às 19:00", "09 Aniversário de Ana", "09 Follow-up da candidatura: Analista · ACME", "10 Civic: fim do Seguro", "10 MBA: responder Quiz", "10 MBA: boleto 3ª parcela (R$ 500,00)", "11 Documentos: fim da garantia de Geladeira"]);
  assert.ok(!t.some((x) => /Passada|Respondida|paga|Beto|Feito|Com resposta/.test(x)), "aula que passou não é atraso; respondida, paga e com resultado não avisam");
  assert.deepEqual(ev.filter((e) => e.financeiro).map((e) => e.t), ["MBA: boleto 3ª parcela (R$ 500,00)"]); assert.deepEqual(ev, JSON.parse(JSON.stringify(N.agendaAviso({ hoje, regs, meds: [], pessoal }))));
  assert.deepEqual(agendaAviso({ hoje, pessoal: { ultimoBackup: "2026-01-01" } }).map((e) => e.t), ["Civic: IPVA 2027", "Moto: IPVA 2027", "Baixar um backup do site (Sistema → Exportar tudo)"].sort((a, b) => (/^Baixar/.test(a) ? -1 : 1)));
});
test("quem é da família no aviso é quem é da família no site", () => {
  const fam = new Function(ler("js/fonte-familia.js").split("var TIPOS_DOCS")[0] + ";return FAM")(), lim = (F) => Object.fromEntries(Object.entries(F).map(([k, v]) => [k, [v.n, !!v.veic, !!v.docs]]));
  assert.deepEqual(lim(JSON.parse(JSON.stringify(N.AGA_FAM))), lim(fam));
});
test("tabela que só cresce é lida em páginas: sem isso, o que passasse de 1.000 linhas sumiria em silêncio", () => {
  const GRANDES = "bebe|compras|garmin_ativ|garmin_dia|garmin_rotas|itens|mf_transacoes|notas|produtos|registros", ruins = [];
  for (const a of fs.readdirSync(new URL("../js", import.meta.url)).filter((x) => x.endsWith(".js")).map((x) => "js/" + x).concat("mercado.js")) {
    const s = ler(a);
    for (const m of s.matchAll(new RegExp('(?:SB|sb)\\.from\\("(' + GRANDES + ')"\\)\\s*\\.select\\(', "g"))) {
      const antes = s.slice(Math.max(0, m.index - 140), m.index), q = s.slice(m.index, m.index + 700).split(/\.then\(/)[0]; if (/aginar\([^;]*$/.test(antes)) continue;
      /* tem limite, página, contagem ou filtro que já devolve poucas linhas */
      if (!/\.range\(|\.limit\(|ingle\(|head: ?true|\.eq\("(id|data|nota_id|produto_id)"|\.in\("|\.or\(|"rede"|"quem,tipo,data,dados"/.test(q)) ruins.push(a + ": " + q.slice(0, 120));
    }
  }
  assert.deepEqual(ruins, []);
});
test("a conferência de segurança em produção roda todo dia, sem secret", () => {
  const y = ler(".github/workflows/seguranca-diaria.yml"); assert.match(y, /cron: "\d+ \d+ \* \* \*"/); assert.match(y, /tests\/seguranca\.test\.mjs/); assert.match(y, /contents: read/); assert.doesNotMatch(y, /secrets\./);
});
