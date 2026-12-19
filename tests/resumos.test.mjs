// Assistente, Entrega 1 (11/12/2026): resumos da manhã e da noite, captura por voz pelo atalho da Siri e repescagem Garmin em 4 horários.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { RESUMO_PADRAO, agoraBrasilia, diaDeMercado, fraseChuva, montarManha, montarNoite, resumoConfig, resumosDevidos } from "../supabase/functions/garmin/resumos.ts";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const F = ler("supabase/functions/garmin/index.ts"), M = ler("supabase/085_assistente_resumos_captura.sql") + ler("supabase/086_assistente_agendamentos.sql"), S = ler("js/sistema.js"), L = ler("js/lista.js");
const utc = (s) => new Date(s);   // horário UTC; Brasília = UTC-3

test("configuração: padrão 6h e 21h, horas fora da faixa voltam ao padrão, ativo só booleano", () => {
  assert.deepEqual(resumoConfig(null), RESUMO_PADRAO);
  assert.deepEqual(resumoConfig({ manha: { ativo: false, hora: 7 }, noite: { hora: 3 } }), { manha: { ativo: false, hora: 7 }, noite: { ativo: true, hora: 21 } });
  assert.deepEqual(resumoConfig({ manha: { ativo: "sim", hora: "12" } }).manha, { ativo: true, hora: 6 });
  assert.deepEqual(N.rsmConfig({ manha: { ativo: false, hora: 7 }, noite: { hora: 3 } }), resumoConfig({ manha: { ativo: false, hora: 7 }, noite: { hora: 3 } }), "site e função com a mesma regra");
  assert.deepEqual(N.rsmHoras("manha"), [5, 6, 7, 8, 9, 10, 11]);
});

test("hora de Brasília e o que está devido: na hora escolhida, com 2 h de tolerância, uma vez por dia", () => {
  assert.deepEqual(agoraBrasilia(utc("2026-12-11T02:30:00Z")), { dia: "2026-12-10", hora: 23 });
  const cfg = resumoConfig(null);
  assert.deepEqual(resumosDevidos(cfg, {}, utc("2026-12-11T09:20:00Z")), ["manha"]);       // 6h20
  assert.deepEqual(resumosDevidos(cfg, {}, utc("2026-12-11T08:20:00Z")), [], "antes da hora");
  assert.deepEqual(resumosDevidos(cfg, {}, utc("2026-12-11T11:20:00Z")), ["manha"], "8h20 ainda recupera");
  assert.deepEqual(resumosDevidos(cfg, {}, utc("2026-12-11T12:20:00Z")), [], "9h20 já passou");
  assert.deepEqual(resumosDevidos(cfg, { manha: { dia: "2026-12-11" } }, utc("2026-12-11T09:20:00Z")), [], "já saiu hoje");
  assert.deepEqual(resumosDevidos(cfg, { manha: { dia: "2026-12-10" } }, utc("2026-12-11T09:20:00Z")), ["manha"], "o de ontem não conta");
  assert.deepEqual(resumosDevidos(cfg, {}, utc("2026-12-12T00:20:00Z")), ["noite"]);        // 21h20 do dia 11
  assert.deepEqual(resumosDevidos(resumoConfig({ noite: { ativo: false } }), {}, utc("2026-12-12T00:20:00Z")), [], "desligado não sai");
});

const base = { dia: "2026-12-11", agenda: [], capturas: 0, sinais: [] };

test("manhã: só o que existe, com atrasados, hoje, mercado, treino e pendências; nada a dizer = nada enviado", () => {
  assert.equal(montarManha(base), null);
  const a = montarManha({ ...base, chuva: "☔ Chuva em Sorocaba hoje, das 14h às 17h (até 80%).",
    agenda: [{ data: "2026-12-09", t: "Olivia: vacina" }, { data: "2026-12-11", t: "MBA: boleto 3 (R$ 100,00)" }, { data: "2026-12-12", t: "Aniversário de Ana" }],
    acabando: ["Leite", "Fralda"], diasSemTreino: 4, garminDesde: "2026-12-09T09:00:00Z", capturas: 2, sinais: ["Monitor: inbox"] });
  assert.equal(a.url, "./#agenda", "há agenda: abre a Agenda"); assert.equal(a.tag, "resumo-manha");
  assert.equal(montarManha({ ...base, acabando: ["Leite"] }).url, "./#lista");
  assert.equal(montarManha({ ...base, capturas: 1 }).url, "./#caixa");
  assert.equal(montarManha({ ...base, sinais: ["Monitor: inbox"] }).url, "./#rachoje");
  assert.match(a.corpo, /📅 Hoje: MBA: boleto 3/);
  assert.match(a.corpo, /⏰ 1 item atrasado: Olivia: vacina/);
  assert.match(a.corpo, /Possivelmente acabando: Leite; Fralda/);
  assert.match(a.corpo, /Último treino há 4 dias/);
  assert.match(a.corpo, /Garmin sem sincronizar desde 09\/12/);
  assert.match(a.corpo, /2 itens na Caixa de entrada/);
  assert.match(a.corpo, /1 alerta aberto: Monitor: inbox/);
  assert.ok(!/Aniversário/.test(a.corpo), "amanhã não entra no resumo da manhã");
  assert.equal(montarManha({ ...base, diasSemTreino: 2 }), null, "2 dias sem treino não é aviso");
});

test("noite: prévia de amanhã, o que segue em aberto, sem repetir o aviso da Garmin", () => {
  assert.equal(montarNoite({ ...base, garminDesde: "2026-12-09T09:00:00Z" }), null);
  const n = montarNoite({ ...base, agenda: [{ data: "2026-12-12", t: "Consulta da Olivia" }, { data: "2026-12-11", t: "Pagar luz" }], chuva: "☔ Chuva em Sorocaba amanhã, das 6h às 9h (até 70%).", capturas: 1 });
  assert.equal(n.titulo, "Prévia de amanhã · 12/12"); assert.equal(n.url, "./#agenda"); assert.equal(n.tag, "resumo-noite");
  assert.match(n.corpo, /^📅 Amanhã: Consulta da Olivia\./);
  assert.match(n.corpo, /Ainda em aberto: 1 item \(Pagar luz\)/);
  assert.match(n.corpo, /amanhã, das 6h/);
});

test("domingo de manhã leva a semana; dia de mercado e chuva seguem as regras de antes", () => {
  const d = montarManha({ ...base, dia: "2026-12-13", semana: ["🏃 3 treinos, 15,0 km, 2h10"] });
  assert.equal(d.titulo, "Bom dia · resumo da semana"); assert.equal(d.url, "./#resumo"); assert.match(d.corpo, /Sua semana: 🏃 3 treinos/);
  assert.equal(diaDeMercado(["2026-12-05", "2026-11-28", "2026-11-21", "2026-12-02"], "2026-12-12"), true, "sábado é o dia com mais notas");
  assert.equal(diaDeMercado(["2026-12-05", "2026-11-28"], "2026-12-11"), false);
  assert.equal(diaDeMercado([], "2026-12-12"), false);
  const h = { time: ["2026-12-12T05:00", "2026-12-12T14:00", "2026-12-12T15:00", "2026-12-11T14:00"], precipitation_probability: [90, 70, 50, 90], precipitation: [5, 2, 0.2, 9] };
  assert.equal(fraseChuva(h, "2026-12-12", "amanhã"), "☔ Chuva em Sorocaba amanhã, das 14h às 15h (até 70%, ~2 mm).");
  assert.equal(fraseChuva(h, "2026-12-13", "hoje"), null);
});

test("função garmin: rotina 'resumo' depois da senha, push da manhã fora da rotina das 6h, fontes que falham não derrubam", () => {
  assert.ok(F.indexOf("rac_rotina_ok") < F.indexOf('corpoRotina?.tipo === "resumo"'), "senha da rotina antes");
  assert.match(F, /if \(corpoRotina\?\.tipo === "resumo"\) \{[\s\S]{0,600}?saudeIA\(adm, uid, req\.headers\.get\("x-rac-rotina"\)[\s\S]{0,300}?return await resumosAgendados\(adm, uid, linhaIA\);/, "Saúde Lote 3: a IA da Saúde roda antes e falha sem derrubar o resumo");
  const r = F.slice(F.indexOf("async function rotina("), F.indexOf("async function resumosAgendados"));
  assert.ok(!/pushPara\(adm, uid, \{ titulo: domingo/.test(r), "a rotina das 6h não manda mais o aviso da manhã");
  const h = F.slice(F.indexOf("async function resumosAgendados"), F.indexOf("/* Repescagem da Garmin"));
  assert.match(h, /resumosDevidos\(resumoConfig\(P\.resumos\), P\.resumosEnviados, agora\)/);
  assert.match(h, /origem: "resumo: " \+ nome/, "falha de fonte vai para erros");
  assert.match(h, /chave: "resumosEnviados"/);
  assert.match(h, /walking\|casual_walking\|speed_walking/, "caminhada não conta como treino");
  assert.ok(!/anthropic|racIA|rac-ia/i.test(h), "sem IA");
});

test("captura por voz: atalho grava pela função estreita, com resposta de confirmação; o site ensina o atalho", () => {
  const a = F.slice(F.indexOf("async function atalho("), F.indexOf("/* ---------- rotina diária"));
  assert.match(a, /if \(corpo\.tipo === "captura"\)/);
  assert.match(a, /adm\.rpc\("cap_atalho_criar", \{ p_user: uid, p_texto:/);
  assert.match(a, /Anotado na Caixa de entrada do RAC\./);
  assert.ok(a.indexOf("Chave do atalho inválida") < a.indexOf('corpo.tipo === "captura"'), "a chave é conferida antes");
  assert.match(L, /Atalho 3 · \\"RAC anota\\"/); assert.match(L, /tipo = captura/);
});

test("migrations 085 e 086: funções só do service_role, sem duplicar em 2 min, jobs reexecutáveis e sem chave no arquivo", () => {
  for (const f of ["cap_pendentes(uuid)", "cap_atalho_criar(uuid, text)"]) {
    assert.ok(M.includes(`revoke all on function public.${f} from public, anon, authenticated;`), f);
    assert.ok(M.includes(`grant execute on function public.${f} to service_role;`), f);
  }
  assert.equal((M.match(/security definer set search_path = ''/g) || []).length, 2);
  assert.match(M, /origem = 'atalho' and criado_em > now\(\) - interval '2 minutes'/);
  assert.match(M, /where dono = p_user and tipo = 'pessoal'/);
  assert.match(M, /cron\.schedule\('rac-resumos', '20 \* \* \* \*'/);
  assert.match(M, /'\{"tipo":"resumo"\}'::jsonb/);
  assert.match(M, /cron\.schedule\('garmin-repescagem', '15 11,13,16,21 \* \* \*'/);
  assert.match(M, /cron\.unschedule\('rac-resumos'\) where exists/);
  assert.ok(!/service_role_key|sb_secret_|eyJ/.test(M), "nenhuma chave no arquivo");
});

test("Ajustes → Notificações (desde 17/12/2026; antes em Sistema): liga, desliga e escolhe a hora; mostra o último envio", () => {
  const AJ = fs.readFileSync(new URL("../js/ajustes.js", import.meta.url), "utf8");
  assert.doesNotMatch(S, /function resumosPrefs\(/, "o painel antigo do Sistema saiu (a casa não recebe resumo: 096)");
  assert.match(AJ, /c2\[t\.k\]\.hora=\+sel\.value;ajGravar\("resumos",c2\)/, "a hora grava na mesma chave 'resumos' do dono");
  assert.match(AJ, /var env=PESSOAL\.resumosEnviados\|\|\{\}/);
  assert.match(AJ, /NUCLEO\.rsmUltimo\(env,t\.k,hojeISO\(\)\)/);
  assert.equal(N.rsmUltimo({ manha: { dia: "2026-12-11", push: "1 de 1 aparelhos" } }, "manha", "2026-12-11"), "hoje: enviado (1 de 1 aparelhos)");
  assert.equal(N.rsmUltimo({ noite: { dia: "2026-12-10", push: "nada a dizer" } }, "noite", "2026-12-11"), "10/12: nada a dizer, não enviado");
  assert.equal(N.rsmUltimo(null, "noite", "2026-12-11"), "ainda não saiu");
});
