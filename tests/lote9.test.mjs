// Lote 9 (20/12/2026): anomalias nos Sinais (preço, quantidade, e-mail sem resposta), briefing pela Siri sem contas e metas de saúde e hábitos.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { montarBriefing } from "../supabase/functions/garmin/resumos.ts";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const HOJE = "2026-12-21";
const linha = (data, produto, q, vu, o = {}) => ({ id: data + produto, data, mercado: "M", produto, unidade: "un", quantidade: q, valor_unitario: vu, valor_total: Math.round(q * vu * 100) / 100, ...o });
const base = (produto, q = 6, vu = 5) => ["2026-10-01", "2026-10-20", "2026-11-10", "2026-11-30"].map((d) => linha(d, produto, q, vu));

test("tipos novos: compras e e-mail ligados por padrão, não sensíveis, com rótulo de área; nenhum é de finanças", () => {
  for (const k of ["compras.preco_alto", "compras.fora_padrao", "inbox.sem_resposta"]) {
    const t = N.SG_TIPOS[k]; assert.ok(t, k); assert.equal(t.padrao, true); assert.equal(t.sensivel, false); assert.ok(N.SG_AREA_ROTULO[t.area], k); assert.notEqual(t.area, "financas");
  }
});

test("preço acima do habitual: dispara com +15% e R$ 0,30 sobre a mediana de 3+ compras; não dispara sem histórico, abaixo do limiar ou fora dos 14 dias", () => {
  const s = N.sgRegraPrecoAlto(base("Leite").concat([linha("2026-12-18", "Leite", 6, 6.2)]), HOJE);
  assert.equal(s.length, 1); assert.equal(s[0].tipo, "compras.preco_alto"); assert.match(s[0].titulo, /^Leite 24% acima do habitual$/); assert.match(s[0].resumo, /R\$ 6,20 \(costuma R\$ 5,00, \+24%\)/);
  assert.equal(s[0].id, "compras.preco_alto|precos-2026-12-18", "id com a data da compra, nunca a de hoje"); assert.equal(s[0].link, "#mercado");
  assert.equal(N.sgRegraPrecoAlto(base("Leite").concat([linha("2026-12-18", "Leite", 6, 5.5)]), HOJE).length, 0, "+10% não");
  assert.equal(N.sgRegraPrecoAlto(base("Bala", 1, 1).concat([linha("2026-12-18", "Bala", 1, 1.2)]), HOJE).length, 0, "+20% mas só R$ 0,20 não");
  assert.equal(N.sgRegraPrecoAlto(base("Leite").slice(2).concat([linha("2026-12-18", "Leite", 6, 7)]), HOJE).length, 0, "menos de 3 compras anteriores não");
  assert.equal(N.sgRegraPrecoAlto(base("Leite").concat([linha("2026-12-01", "Leite", 6, 7)]), HOJE).length, 0, "compra de 20 dias atrás não");
  const dois = N.sgRegraPrecoAlto(base("Leite").concat(base("Café", 1, 20), [linha("2026-12-18", "Leite", 6, 6.2), linha("2026-12-19", "Café", 1, 30)]), HOJE);
  assert.equal(dois.length, 1); assert.match(dois[0].titulo, /^2 produtos acima do preço habitual$/); assert.match(dois[0].resumo, /^Café.*Leite/, "maior alta primeiro");
  assert.ok(dois[0].fatos.every((f) => !/Leite|Café/.test(f.r)), "nome de produto não vai nos fatos (que vão para a IA)");
});

test("compra fora do padrão: 2 vezes a mediana de 4+ compras; a mesma compra em duas linhas soma; quantidade normal não dispara", () => {
  const s = N.sgRegraForaPadrao(base("Leite").concat([linha("2026-12-18", "Leite", 8, 5), linha("2026-12-18", "Leite", 6, 5)]), HOJE);
  assert.equal(s.length, 1); assert.match(s[0].titulo, /Leite: 2,3 vezes a quantidade de costume/); assert.match(s[0].resumo, /14 un \(costuma 6 un\)/);
  assert.equal(N.sgRegraForaPadrao(base("Leite").concat([linha("2026-12-18", "Leite", 10, 5)]), HOJE).length, 0, "1,7 vez não");
  assert.equal(N.sgRegraForaPadrao(base("Leite").slice(1).concat([linha("2026-12-18", "Leite", 20, 5)]), HOJE).length, 0, "3 compras anteriores não bastam");
});

test("e-mail importante sem resposta: 2 a 14 dias, importante ou sinalizado, sem resposta e sem remetente automático; data de Brasília", () => {
  const m = (o) => ({ id: "m1", conta_id: "c1", pasta_id: "p1", assunto: "Proposta", remetente_nome: "Ana", remetente_endereco: "ana@ex.com", importante: true, respondida: false, recebida_em: "2026-12-15T13:00:00Z", ...o });
  const s = N.sgRegraEmails([m({})], HOJE);
  assert.equal(s.length, 1); assert.equal(s[0].titulo, "E-mail importante sem resposta há 6 dias"); assert.equal(s[0].link, "#inbox/c1/p1/m1"); assert.equal(s[0].id, "inbox.sem_resposta|emails-sem-resposta");
  assert.ok(s[0].fatos.every((f) => !/Proposta|Ana/.test(f.r + f.v)), "assunto e remetente não vão nos fatos");
  assert.equal(N.sgRegraEmails([m({ respondida: true })], HOJE).length, 0);
  assert.equal(N.sgRegraEmails([m({ importante: false })], HOJE).length, 0);
  assert.equal(N.sgRegraEmails([m({ importante: false, sinalizada: true })], HOJE).length, 1);
  assert.equal(N.sgRegraEmails([m({ remetente_endereco: "no-reply@banco.com" })], HOJE).length, 0);
  assert.equal(N.sgRegraEmails([m({ recebida_em: "2026-12-20T13:00:00Z" })], HOJE).length, 0, "ontem ainda não");
  assert.equal(N.sgRegraEmails([m({ recebida_em: "2026-12-01T13:00:00Z" })], HOJE).length, 0, "mais de 14 dias sai");
  assert.equal(N.sgRegraEmails([m({ recebida_em: "2026-12-20T01:00:00Z" })], HOJE).length, 1, "01h UTC do dia 20 = 22h do dia 19 em Brasília: 2 dias, entra");
});

test("Sinais lê as fontes novas só com o tipo ligado; o e-mail só para o dono", () => {
  const S = ler("js/sinais.js");
  assert.match(S, /fonte\("mercado","Mercado \(notas\)",\["compras\.preco_alto","compras\.fora_padrao"\]/);
  assert.match(S, /if\(isOwner\(\)\)fonte\("inbox"/);
  assert.match(S, /N\.sgRegraPrecoAlto\(d\.mercado,hoje\)/); assert.match(S, /N\.sgRegraEmails\(d\.inbox,hoje\)/);
});

test("briefing pela Siri: frases sem emoji, sem contas nem boletos, e sempre responde algo", () => {
  const d = { dia: HOJE, chuva: "☔ Chuva em Sorocaba hoje, das 14h às 17h (até 80%).", agenda: [
    { data: HOJE, t: "Dentista às 10h" }, { data: HOJE, t: "Conta de luz (R$ 200,00)", financeiro: true }, { data: "2026-12-19", t: "MBA: boleto 3 (R$ 100,00)", financeiro: true },
    { data: "2026-12-22", t: "Aniversário de Ana" }], acabando: ["Leite"], capturas: 2, sinais: [], diasSemTreino: 4, saudeIA: "🧠 Noite boa." };
  const t = montarBriefing(d);
  assert.match(t, /^Bom dia\. Chuva em Sorocaba hoje/); assert.match(t, /Hoje: Dentista às 10h\./); assert.match(t, /Amanhã: Aniversário de Ana\./);
  assert.match(t, /Possivelmente acabando: Leite\./); assert.match(t, /Último treino há 4 dias\./); assert.match(t, /2 itens na Caixa de entrada/);
  assert.doesNotMatch(t, /Conta|boleto|R\$/); assert.doesNotMatch(t, /atrasado/, "o boleto atrasado não vira atraso"); assert.doesNotMatch(t, /[☔🧠]/u);
  assert.equal(montarBriefing({ dia: HOJE, agenda: [] }), "Bom dia. Nada na agenda para hoje.");
  const F = ler("supabase/functions/garmin/index.ts");
  assert.match(F, /if \(corpo\.tipo === "briefing"\) return resp\(await briefing\(adm, uid, hoje\)\)/);
  assert.match(F, /return agendaAviso\(\{ hoje, \.\.\.\(await agendaBase\(adm, uid\)\) \}\)/, "contas e boletos saem marcados financeiro pela regra do núcleo (tests/regra_unica.test.mjs)");
  assert.match(ler("js/lista.js"), /tipo = briefing/); assert.match(ler("docs/atalhos-iphone.md"), /`briefing`/);
});

test("metas de saúde e hábitos: sono, treinos, minutos e passos (só com meta); nenhuma de dinheiro; preferências validadas", () => {
  assert.deepEqual(N.sauPrefs({ minutos: 200, passos: 9000 }).minutos, 200); assert.equal(N.sauPrefs({ passos: 500 }).passos, 0); assert.equal(N.sauPrefs({ minutos: 10 }).minutos, 150);
  const dias = []; for (let i = 0; i < 7; i++) dias.push({ data: N.somaDiasISO(HOJE, -i), dados: { sono: { total: 7.5 * 3600 }, passos: 9500, minModerados: 20, minVigorosos: 5 } });
  const ms = N.sauMetas(dias, [{ inicio: HOJE + "T07:00", tipo: "running" }, { inicio: HOJE + "T09:00", tipo: "walking" }], HOJE, { passos: 9000 });
  assert.deepEqual(ms.map((m) => m.k), ["sono", "treinos", "minutos", "passos"]);
  assert.equal(ms[0].ok, true); assert.equal(ms[1].texto, "1 de 3", "caminhada não conta"); assert.equal(ms[3].ok, true);
  assert.deepEqual(N.sauMetas(dias, [], HOJE, {}).map((m) => m.k), ["sono", "treinos", "minutos"], "sem meta de passos, sem passos");
  assert.deepEqual(N.sauMetas([], [], HOJE, {}).map((m) => m.k), ["treinos"], "sem relógio, só treinos (0 de 3)");
  const H = ler("js/saude-hub.js"), W = ler("js/widgets-modulos.js");
  assert.match(H, /shCard\("Metas da semana"/); assert.match(H, /minutos:mn,passos:ps/);
  assert.match(W, /tipo:"saude\.metas"[^\n]*compartilhavel:false,exige:\{modulo:"saude",dono:true\}/);
});
