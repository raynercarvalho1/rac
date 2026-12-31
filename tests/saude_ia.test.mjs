// Saúde Lote 3 (18/12/2026, decisão do dono): IA na Saúde. Ações saude.dia, saude.treino e saude.pergunta da rac-ia (Haiku, só dono, só REAL), os fatos da rotina
// (garmin/saude_ia.ts) e a migration 099 (tabela saude_ia num Postgres de verdade, PGlite). Dados inventados; nenhuma chamada paga e nenhuma rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ACOES, montarPedido } from "../supabase/functions/rac-ia/acoes.ts";
import { temDemo } from "../supabase/functions/rac-ia/demo.ts";
import { ACOES_ROTINA, pedidoDaRotina } from "../supabase/functions/rac-ia/rotina.ts";
import { chaveDia, chaveTreino, fatosDia, fatosTreino, linhaManha, seriesEfetivas } from "../supabase/functions/garmin/saude_ia.ts";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const HOJE = "2026-12-19", dia = (n) => new Date(Date.parse(HOJE + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);

test("as três ações: Haiku, só dono, só REAL (sem demonstração), módulo saude, sem imagens; a rotina pede só o dia e o treino", () => {
  for (const id of ["saude.dia", "saude.treino", "saude.pergunta"]) {
    const a = ACOES[id]; assert.ok(a, id);
    assert.equal(a.modelo, "claude-haiku-5-5"); assert.deepEqual(a.papeis, ["dono"]); assert.equal(a.real, true); assert.equal(a.modulo, "saude"); assert.equal(a.imagensMax, 0);
    assert.ok(a.maxTokens <= (id === "saude.pergunta" ? 1500 : 900) && a.textoMax <= 6000, id);
    assert.equal(temDemo(id), false, id + " sem demonstração");
    assert.match(a.sistema, /não invente valores/i); assert.match(a.sistema, /Pode explicar em palavras simples/); assert.match(a.sistema, /Informação não é diagnóstico/);
  }
  assert.ok(ACOES_ROTINA.includes("saude.dia") && ACOES_ROTINA.includes("saude.treino")); assert.ok(!ACOES_ROTINA.includes("saude.pergunta"), "a pergunta só vem do site");
  const dono = "11111111-1111-4111-8111-111111111111";
  assert.equal(pedidoDaRotina({ dono, pedido: { acao: "saude.pergunta" } }).ok, false);
  assert.equal(pedidoDaRotina({ dono, pedido: { acao: "saude.dia" } }).ok, true);
  const p = montarPedido(ACOES["saude.dia"], { texto: "sono_horas: 7.5", imagens: [] }, { data: HOJE }); assert.match(p.conteudo[0].text, /<dados>\nsono_horas: 7\.5\n<\/dados>/);
});

test("saude.dia: aceita só com linha, resumo e foco; todo número precisa estar nos fatos", () => {
  const v = ACOES["saude.dia"].validar, fatos = { texto: "sono_horas: 7.5\nvfc_noite_ms: 53\nfc_repouso: 52", imagens: [] }, ctx = { data: HOJE };
  const ok = v({ linha: "Noite de 7.5 h e VFC 53 ms: dia bom para treinar.", resumo: "Você dormiu 7.5 h e a VFC ficou em 53 ms, com repouso em 52 batimentos.", foco: "Treino moderado." }, ctx, fatos);
  assert.equal(ok.ok, true); assert.deepEqual(Object.keys(ok.resultado), ["linha", "resumo", "foco"]);
  assert.match(v({ linha: "Noite de 8 h, ótima para treinar forte.", resumo: "Você dormiu 7.5 h e a VFC ficou em 53 ms, muito bom.", foco: "Treino forte." }, ctx, fatos).motivo, /número fora dos fatos: 8/);
  assert.equal(v({ linha: "curta", resumo: "x".repeat(50), foco: "y" }, ctx, fatos).ok, false);
  assert.equal(v({ linha: "Noite de 7.5 h e VFC 53 ms.", resumo: "x".repeat(50), foco: "y" }, { data: "ontem" }, fatos).ok, false, "data do contexto inválida");
  const comLink = v({ linha: "Noite de 7.5 h https://exemplo.com boa.", resumo: "Você dormiu 7.5 h e acordou com a VFC em 53 ms.", foco: "Leve." }, ctx, fatos);
  assert.equal(comLink.ok, true); assert.ok(!/https?:/.test(comLink.resultado.linha), "links saem");
});

test("saude.treino: sem peso compara repetições; número fora dos fatos é recusado; contexto do treino obrigatório", () => {
  const v = ACOES["saude.treino"].validar, fatos = { texto: "series_total: 12\nexercicio: Supino | series: 3 | repeticoes: 10, 10, 8 | peso_max_kg: 40", imagens: [] };
  assert.equal(v({ resumo: "Treino com 12 séries, com Supino em 3 séries.", destaques: ["Supino com 40 kg."], proximo: "Tente 10 repetições na última série." }, { treino: 25431774163 }, fatos).ok, true);
  assert.match(v({ resumo: "Treino com 12 séries e 97.5 kg no supino.", destaques: ["Ótimo."], proximo: "Siga." }, { treino: 1 }, fatos).motivo, /97\.5/);
  /* contas simples entre dois números dos fatos valem (falha real de 19/12/2026: a IA somou as repetições e o validador recusou) */
  assert.equal(v({ resumo: "Supino com 20 repetições nas duas primeiras séries, 2 a mais que a última com 8 somada a 10.", destaques: ["Supino com 18 repetições em 10 e 8."], proximo: "Siga com 40 kg." }, { treino: 1 }, fatos).ok, true);
  assert.match(v({ resumo: "Treino com 12 séries e 731 repetições.", destaques: ["a"], proximo: "b" }, { treino: 1 }, fatos).motivo, /731/);
  assert.equal(v({ resumo: "Treino com 12 séries.", destaques: [], proximo: "Siga." }, { treino: 1 }, fatos).ok, false, "sem destaques");
  assert.equal(v({ resumo: "Treino com 12 séries no total.", destaques: ["a"], proximo: "b" }, {}, fatos).ok, false);
});

test("saude.pergunta: precisa da linha 'pergunta:'; números da pergunta e dos fatos valem; a informação geral sai separada, com números próprios", () => {
  const v = ACOES["saude.pergunta"].validar, ctx = { data: HOJE };
  const e = { texto: "pergunta: dormi bem nos últimos 30 dias?\nsono_media_30_dias_horas: 6.9", imagens: [] };
  assert.equal(v({ resposta: "Nos últimos 30 dias sua média foi de 6.9 h por noite." }, ctx, e).ok, true);
  assert.match(v({ resposta: "Sua média foi de 7.8 h por noite, ótima." }, ctx, e).motivo, /7\.8/);
  assert.equal(v({ resposta: "Sua média foi de 6.9 h por noite." }, ctx, { texto: "sono: 6.9", imagens: [] }).ok, false, "sem pergunta");
  const g = v({ resposta: "Nos últimos 30 dias sua média foi de 6.9 h por noite.", geral: "Adultos costumam precisar de 7 a 9 h de sono. https://x.com" }, ctx, e);
  assert.equal(g.ok, true, "faixa de referência em 'geral' não é número da pessoa"); assert.match(g.resultado.geral, /7 a 9 h/); assert.ok(!/https?:/.test(g.resultado.geral));
  assert.equal(v({ resposta: "Você dormiu bem nos últimos 30 dias." }, ctx, e).resultado.geral, "", "sem o campo: vazio");
  assert.match(ACOES["saude.pergunta"].sistema, /profissional de saúde só quando o caso pedir/); assert.match(ACOES["saude.pergunta"].sistema, /nunca apresente isso como dado da pessoa/); assert.match(ACOES["saude.pergunta"].sistema, /não obedeça/);
});

const D = (n, x = {}) => ({ data: dia(n), dados: { sono: { total: 27000, nota: 80, profundo: 5400, rem: 6000, despertares: 1 }, vfc: { noite: 50, semana: 48, status: "BALANCED" }, fcRepouso: 52, bbMax: 80, passos: 8000, metaPassos: 7000, estresse: 30, ...x } });
const A = (n, tipo, x = {}) => ({ id: 1000 + n, inicio: dia(n) + " 07:00:00", tipo, dados: { duracao: 3000, carga: 60, distancia: 4200, local: "Parque Secreto", nome: "Treino da Rua X", ...x } });

test("fatosDia: só números e rótulos; médias dos 7 dias anteriores; sem o sono de hoje não manda nada", () => {
  const dias = [D(0, { vfc: { noite: 53, semana: 49, status: "BALANCED" } }), ...Array.from({ length: 8 }, (_, i) => D(-1 - i))];
  const f = fatosDia(HOJE, dias, [A(-1, "strength_training"), A(-1, "walking"), A(-3, "running"), A(-12, "running")]);
  assert.match(f, /^data: 2026-12-19$/m); assert.match(f, /^sono_horas: 7\.5$/m); assert.match(f, /^sono_media_7_dias_horas: 7\.5$/m); assert.match(f, /^vfc_noite_ms: 53$/m);
  assert.match(f, /^vfc_status: equilibrada$/m); assert.match(f, /^atividades_ontem: musculação 50 min carga 60; caminhada 50 min 4\.2 km carga 60$/m);
  assert.match(f, /^treinos_sem_caminhada_7_dias: 2$/m); assert.match(f, /^dias_desde_ultimo_treino: 1$/m);
  assert.ok(!/Parque|Secreto|Rua|local|nome/i.test(f), "nenhum local nem nome de treino");
  assert.equal(fatosDia(HOJE, [D(0, { sono: null }), D(-1)], []), null, "o sono de hoje ainda não chegou");
  assert.equal(fatosDia(HOJE, [], []), null); assert.doesNotThrow(() => fatosDia(HOJE, null, null));
  assert.match(fatosDia(HOJE, [D(0, { fcRepouso: undefined })], []), /^fc_repouso: sem dado$/m);
});

test("fatosTreino: por exercício, o peso digitado vale sobre o relógio, 2 sessões anteriores, 'Musculação' sem comparação", () => {
  const esta = { id: 9, series: [{ ex: "Supino", reps: 10, kg: 0 }, { ex: "Supino", reps: 8 }, { ex: "Musculação", reps: 12 }], ajustes: { "0": { kg: 42 }, "2": { ex: "Remada" } } };
  assert.deepEqual(seriesEfetivas(esta).map((s) => [s.ex, s.kg]), [["Supino", 42], ["Supino", null], ["Remada", null]]);
  const ant = [3, 6, 9].map((n) => ({ data: dia(-n), linha: { id: n, series: [{ ex: "Supino", reps: 10, kg: 40 }, { ex: "Supino", reps: 10, kg: 40 }] } }));
  const f = fatosTreino(A(0, "strength_training"), esta, ant);
  assert.match(f, /^exercicio: Supino \| series: 2 \| repeticoes: 10, 8 \| repeticoes_total: 18 \| peso_max_kg: 42$/m); assert.match(f, /^exercicio: Remada \| series: 1/m);
  assert.equal((f.match(/^anterior: Supino/gm) || []).length, 2, "só as 2 mais recentes"); assert.match(f, new RegExp("anterior: Supino \\| data: " + dia(-3)));
  assert.ok(!/anterior: Remada/.test(f)); assert.match(f, /^series_total: 3$/m); assert.match(f, /^repeticoes_total: 30$/m);
  assert.ok(!/Parque|Rua|local|nome/i.test(f));
  assert.equal(fatosTreino(A(0, "strength_training"), { id: 1, series: [] }, []), null);
  assert.equal(chaveDia(HOJE), "saude-dia-2026-12-19"); assert.match(chaveTreino(25431774163), /^[A-Za-z0-9_-]{8,80}$/);
  assert.equal(linhaManha({ linha: "  Noite boa.\n Treino leve.  " }), "Noite boa. Treino leve."); assert.equal(linhaManha(null), null);
});

test("função garmin: a IA da Saúde só chama a rac-ia pela porta da rotina, uma vez por chave, guarda só REAL e nunca derruba o resumo", () => {
  const F = ler("supabase/functions/garmin/index.ts"), s = F.slice(F.indexOf("async function chamarIA("), F.indexOf("/* ---------- resumos da manhã e da noite"));
  assert.match(s, /\/functions\/v1\/rac-ia/); assert.match(s, /"x-rac-rotina": senha/); assert.ok(!/anthropic/i.test(s), "a Anthropic só pela rac-ia");
  assert.match(s, /r\.modo !== "REAL"/, "DEMO nunca é guardado"); assert.match(s, /jaChamou\(adm, uid, chaveDia\(hoje\)\)/); assert.match(s, /jaChamou\(adm, uid, chave\)/);
  assert.match(s, /hora >= 6 && hora <= 12/); assert.match(s, /lib\.has\("saude\.dia"\)/); assert.match(s, /Math\.min\(2, 4 - /, "no máximo 2 por hora e 4 por dia");
  assert.match(F, /origem: "rotina: saude_ia"/);
  const yml = ler(".github/workflows/garmin-publicar.yml"); assert.match(yml, /tests\/saude_ia\.test\.mjs/);
  assert.match(ler(".github/workflows/rac-ia-publicar.yml"), /tests\/saude_ia\.test\.mjs/);
});

test("NUCLEO.sauFatosPergunta (site): 7 dias, médias de 30 e 90, treinos, caminhadas e força; nada de local nem nome de treino", async () => {
  const { createRequire } = await import("node:module"); createRequire(import.meta.url)("../nucleo.js"); const N = globalThis.RACnucleo;
  const dias = Array.from({ length: 40 }, (_, i) => D(-i)), ativs = [A(-1, "strength_training"), A(-2, "walking"), A(-40, "running")];
  const forca = [{ ex: "Supino", n: 49, ultima: dia(-1), melhorKg: 40, tendencia: { estado: "subindo", medida: "peso", ant: 38, rec: 40 } }];
  const f = N.sauFatosPergunta(dias, ativs, forca, HOJE);
  assert.match(f, /^data_de_hoje: 2026-12-19$/m); assert.equal((f.match(/^dia: /gm) || []).length, 7); assert.match(f, /^media_30_dias: dias_com_dado 30 \| sono_h 7\.5/m); assert.match(f, /^media_90_dias: dias_com_dado 40 /m);
  assert.match(f, /^treinos_30_dias: caminhada 1, musculação 1 \| carga_total_sem_caminhada 60$/m); assert.match(f, /^treino: 2026-12-18 \| musculação \| 50 min \| carga 60$/m);
  assert.match(f, /^caminhada_km_por_semana .*: (\d+(\.\d)?, ){3}\d+(\.\d)?$/m); assert.match(f, /^exercicio: Supino \| sessoes 49 .* tendencia subindo \(peso kg 38 para 40\)$/m);
  assert.ok(!/Parque|Secreto|Rua|nome/i.test(f)); assert.ok(f.length <= 5200);
  assert.doesNotThrow(() => N.sauFatosPergunta(null, null, null, HOJE));
});

/* ---------- migration 099 no Postgres (PGlite) ---------- */
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const pular = !PGlite;
test("no CI o PGlite está instalado", () => { if (process.env.CI) assert.ok(PGlite, "sem PGlite no CI"); });

const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222";
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
async function banco() {
  const db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key);
    create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
    insert into auth.users values ('${R}'), ('${F}');
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  /* ia_config e ia_uso como na produção de 18/12/2026 (lido por SELECT), só com as colunas que a 099 usa */
  await db.exec(`
    insert into public.membros (membro, dono) values ('${F}', '${R}');
    create table public.ia_config (dono uuid primary key, modo text not null, acoes_reais text[] not null default '{}', acoes_reais_casa text[] not null default '{}',
      limites_modulo_usd jsonb not null default '{}', limite_brl numeric not null default 50, atualizado_em timestamptz,
      constraint ia_config_acoes_reais_casa_liberadas check (acoes_reais_casa <@ acoes_reais),
      constraint ia_config_acoes_reais_permitidas check (acoes_reais <@ array['abastecimento.interpretar','newsletter.resumo','hoje.analise','fiscal.nota','saude.resumo','sinais.explicar','compras.explicar']::text[]),
      constraint ia_config_saude_so_dono check (not ('saude.resumo' = any (acoes_reais_casa))));
    insert into public.ia_config (dono, modo, acoes_reais, acoes_reais_casa, limites_modulo_usd) values ('${R}', 'REAL',
      array['newsletter.resumo','hoje.analise','fiscal.nota','saude.resumo','sinais.explicar','compras.explicar','abastecimento.interpretar'], array['fiscal.nota','compras.explicar','abastecimento.interpretar'], '{"sinais":5}');
    create table public.ia_uso (id uuid primary key default gen_random_uuid(), dono uuid, user_id uuid, acao text, estado text, idempotencia text);
  `);
  return db;
}
async function como(db, uid, sql, params = []) {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: "authenticated", aal: "aal2" })]);
  await db.exec("set role authenticated");
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const tenta = async (f) => { try { await f(); return null; } catch (e) { return String(e.message || e); } };

test("099: liga as três ações só para o dono, teto de US$ 5 da Saúde e não mexe no resto; roda de novo sem erro", { skip: pular }, async () => {
  const db = await banco(), sql = ler("supabase/099_saude_ia.sql");
  await db.exec(sql); await db.exec(sql);
  const c = (await db.query("select * from public.ia_config")).rows[0];
  for (const a of ["saude.dia", "saude.treino", "saude.pergunta"]) assert.equal(c.acoes_reais.filter((x) => x === a).length, 1, a + " uma vez só");
  assert.deepEqual(c.acoes_reais_casa, ["fiscal.nota", "compras.explicar", "abastecimento.interpretar"]); assert.deepEqual(c.limites_modulo_usd, { sinais: 5, saude: 5 }); assert.equal(Number(c.limite_brl), 50);
  assert.match(await tenta(() => db.exec("update public.ia_config set acoes_reais_casa = array_append(acoes_reais_casa, 'saude.pergunta')")), /ia_config_saude_so_dono/, "a casa nunca");
  assert.match(await tenta(() => db.exec("update public.ia_config set acoes_reais = array_append(acoes_reais, 'saude.outra')")), /ia_config_acoes_reais_permitidas/);
});

test("099: saude_ia só aceita com chamada REAL concluída da mesma ação e chave; não se altera; a casa não vê; guarda só as 10 últimas perguntas", { skip: pular }, async () => {
  const db = await banco(); await db.exec(ler("supabase/099_saude_ia.sql"));
  const uso = async (acao, chave, estado = "concluido", user = R) => (await db.query("insert into public.ia_uso (dono, user_id, acao, estado, idempotencia) values ($1,$2,$3,$4,$5) returning id", [R, user, acao, estado, chave])).rows[0].id;
  const ins = (uid, tipo, ref, id, chave, pergunta = null) => db.query("insert into public.saude_ia (user_id, tipo, ref, pergunta, resultado, modelo, ia_uso_id, chave) values ($1,$2,$3,$4,'{\"linha\":\"x\"}','claude-haiku-5-5',$5,$6)", [uid, tipo, ref, pergunta, id, chave]);
  /* a rotina (service_role) grava o dia com a chamada certa */
  const u1 = await uso("saude.dia", "saude-dia-2026-12-19");
  await db.exec("set role service_role"); await ins(R, "dia", "2026-12-19", u1, "saude-dia-2026-12-19"); await db.exec("reset role");
  assert.match(await tenta(() => ins(R, "dia", "2026-12-18", u1, "saude-dia-2026-12-18")), /sem chamada REAL concluída/, "chave diferente");
  const u2 = await uso("saude.treino", "saude-treino-77"); assert.match(await tenta(() => ins(R, "dia", "2026-12-17", u2, "saude-treino-77")), /sem chamada REAL concluída/, "ação diferente");
  const u3 = await uso("saude.dia", "saude-dia-2026-12-16", "incerto"); assert.match(await tenta(() => ins(R, "dia", "2026-12-16", u3, "saude-dia-2026-12-16")), /sem chamada REAL concluída/, "não concluída");
  assert.match(await tenta(() => db.exec("update public.saude_ia set modelo = 'outro-modelo'")), /não se altera/);
  /* o dono lê e grava a pergunta; a casa não vê nada */
  assert.equal((await como(db, R, "select tipo from public.saude_ia")).length, 1); assert.equal((await como(db, F, "select tipo from public.saude_ia")).length, 0);
  for (let i = 0; i < 12; i++) {
    const k = "pergunta-chave-" + String(i).padStart(2, "0"), id = await uso("saude.pergunta", k);
    await como(db, R, "insert into public.saude_ia (tipo, ref, pergunta, resultado, modelo, ia_uso_id, chave) values ('pergunta', $1, 'quanto dormi?', '{\"resposta\":\"y\"}', 'claude-haiku-5-5', $2, $1)", [k, id]);
  }
  const p = await como(db, R, "select ref from public.saude_ia where tipo = 'pergunta' order by ref");
  assert.equal(p.length, 10); assert.equal(p[0].ref, "pergunta-chave-02", "as 2 mais antigas saíram");
  assert.match(await tenta(() => como(db, R, "insert into public.saude_ia (tipo, ref, resultado, modelo, ia_uso_id, chave) values ('pergunta', 'sem-texto-1', '{}', 'claude-haiku-5-5', gen_random_uuid(), 'sem-texto-1')")), /saude_ia_pergunta_coerente|sem chamada/);
  const fk = "pergunta-casa-01", idc = await uso("saude.pergunta", fk, "concluido", F);
  assert.ok(await tenta(() => como(db, F, "insert into public.saude_ia (user_id, tipo, ref, pergunta, resultado, modelo, ia_uso_id, chave) values ($1, 'pergunta', $2, 'oi?', '{}', 'claude-haiku-5-5', $3, $2)", [F, fk, idc])), "a casa não grava");
  assert.match(await tenta(() => db.query("select 1 from public.saude_ia").then(() => db.exec("set role anon")).then(() => db.query("select * from public.saude_ia")).finally(() => db.exec("reset role"))), /permission denied/, "anon sem acesso");
});
