// Minhas Finanças · migration 091 no PostgreSQL de verdade (PGlite): só o dono acessa; a Fernanda (membro da casa) não lê, não grava, não altera e
// não apaga NADA, nem chamando a API direto; terceiros, anon e service_role também não. Mais: 2ª etapa, chaves compostas (sem apontar para dado
// alheio), deduplicação, uma sincronização por vez, histórico de alterações, exclusão em cascata da conexão e precisão decimal.
// FIDELIDADE: igual à de tests/banco_casa_radar_fiscal.test.mjs (motor do PostgreSQL; papéis e auth.* simulados). Dados fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const SQL = "supabase/091_minhas_financas.sql";
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula */ }
const pular = !PGlite && !process.env.CI;
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333";
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
const TABELAS = ["mf_config", "mf_conexoes", "mf_contas", "mf_cartoes", "mf_faturas", "mf_transacoes", "mf_pagamentos_fatura", "mf_saldos", "mf_orcamentos", "mf_compromissos", "mf_compromisso_baixas", "mf_metas", "mf_regras", "mf_sincronizacoes", "mf_alteracoes"];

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
    insert into auth.users values ('${R}'), ('${F}'), ('${X}');
    create table public.seguranca_catalogo (tabela text primary key, trava_mfa boolean, backup boolean, origem text, motivo text);
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(`insert into public.membros (membro, dono) values ('${F}', '${R}');`);
  await db.exec(ler(SQL));
  await db.exec(ler(SQL));   // reexecutável
  return db;
}
async function como(db, uid, sql, params = [], aal = "aal1", papel = null) {
  await db.query("select set_config('request.jwt.claims', $1, false)", [uid ? JSON.stringify({ sub: uid, role: "authenticated", aal }) : ""]);
  await db.exec("set role " + (papel || (uid ? "authenticated" : "anon")));
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const falha = async (p) => { try { await p; } catch (e) { return e; } assert.fail("era para dar erro"); };

/* o dono cria um conjunto mínimo de cada tabela; devolve os ids */
async function semear(db) {
  const q = (s, p) => como(db, R, s, p).then((l) => l[0]);
  await q("insert into public.mf_config (alerta_limite_pct) values (85) returning dono");
  const cx = await q("insert into public.mf_conexoes (provedor, externo_id, instituicao, instituicao_chave) values ('pluggy', 'item-1', 'Nubank', 'nubank') returning id");
  const ct = await q("insert into public.mf_contas (conexao_id, origem, externo_id, instituicao, nome, tipo, saldo) values ($1, 'sincronizada', 'acc-1', 'Nubank', 'Conta', 'corrente', 1000.10) returning id", [cx.id]);
  const man = await q("insert into public.mf_contas (instituicao, nome, tipo, saldo) values ('Carteira', 'Dinheiro', 'dinheiro', 50.20) returning id");
  const cc = await q("insert into public.mf_cartoes (conexao_id, origem, externo_id, instituicao, nome, limite_total, limite_disponivel, dia_fechamento, dia_vencimento) values ($1, 'sincronizada', 'card-1', 'Nubank', 'Roxinho', 5000, 3500.55, 3, 10) returning id", [cx.id]);
  const fa = await q("insert into public.mf_faturas (cartao_id, referencia, fechamento, vencimento, valor_total) values ($1, '2026-12-01', '2026-12-03', '2026-12-10', 1499.45) returning id", [cc.id]);
  const tx = await q("insert into public.mf_transacoes (conta_id, origem, externo_id, data, descricao, valor, sentido, categoria) values ($1, 'sincronizada', 'tx-1', '2026-12-05', 'MERCADO X', 0.10, 'saida', 'mercado') returning id", [ct.id]);
  await q("insert into public.mf_transacoes (conta_id, data, descricao, valor, sentido) values ($1, '2026-12-05', 'Ajuste', 0.20, 'saida') returning id", [man.id]);
  await q("insert into public.mf_pagamentos_fatura (fatura_id, valor, data) values ($1, 1499.45, '2026-12-09') returning id", [fa.id]);
  await q("insert into public.mf_saldos (conta_id, data, saldo) values ($1, '2026-12-05', 1000.10) returning id", [ct.id]);
  await q("insert into public.mf_orcamentos (categoria, mes, limite) values ('mercado', null, 800) returning id");
  const co = await q("insert into public.mf_compromissos (tipo, descricao, valor, vencimento, recorrencia) values ('pagar', 'Aluguel', 2500, '2026-12-05', 'mensal') returning id");
  await q("insert into public.mf_compromisso_baixas (compromisso_id, competencia, baixado_em, valor) values ($1, '2026-12-05', '2026-12-05', 2500) returning id", [co.id]);
  await q("insert into public.mf_metas (nome, valor_alvo) values ('Reserva', 20000) returning id");
  await q("insert into public.mf_regras (padrao, categoria) values ('mercado x', 'mercado') returning id");
  await q("insert into public.mf_sincronizacoes (conexao_id) values ($1) returning id", [cx.id]);
  await q("update public.mf_transacoes set categoria = 'alimentacao', categoria_manual = true where id = $1 returning id", [tx.id]);   // gera histórico
  return { cx: cx.id, ct: ct.id, cc: cc.id, fa: fa.id, tx: tx.id, co: co.id };
}

test("091: texto: só o dono, 2ª etapa, nada para anon nem service_role, sem coluna de credencial, sem tocar outras áreas", () => {
  const s = ler(SQL);
  for (const t of TABELAS) {
    assert.match(s, new RegExp("create table if not exists public\\." + t + " \\("), t);
    assert.match(s, new RegExp("\\('" + t + "', true, true, '091'"), "catálogo: " + t);
  }
  const lacoRls = /foreach t in array array\[([^\]]*)\] loop\s*execute format\('alter table public\.%I enable row level security'/.exec(s);
  assert.ok(lacoRls, "laço da RLS");
  assert.deepEqual([...lacoRls[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]), TABELAS, "toda tabela no laço da RLS");
  assert.match(s, /not exists \(select 1 from public\.membros m where m\.membro = \(select auth\.uid\(\)\)\)/);
  assert.match(s, /revoke all on public\.%I from public, anon, authenticated, service_role/);
  assert.doesNotMatch(s.replace(/--.*$/gm, ""), /to service_role|to anon/, "nenhum privilégio para service_role ou anon");
  assert.doesNotMatch(s.replace(/--.*$/gm, ""), /\b(senha|password|token|secret|api_key|apikey|client_secret)\b/i, "nenhuma coluna de credencial");
  assert.doesNotMatch(s.replace(/--.*$/gm, ""), /public\.(notas|itens|produtos|mercados|pedidos|compras|notas_fiscais|pessoal|orcamentos|espacos|workspace_)\b/, "independente de Compras, Fiscal, Minha Casa e Finanças antigas");
  assert.doesNotMatch(s.replace(/--.*$/gm, ""), /\b(float|real|double precision)\b/i, "sem ponto flutuante");
});

test("091 no Postgres: o dono lê e grava tudo; precisão decimal exata", { skip: pular }, async () => {
  const db = await banco(); await semear(db);
  for (const t of TABELAS) assert.ok((await como(db, R, `select count(*)::int as n from public.${t}`))[0].n >= 1, "o dono vê " + t);
  const soma = await como(db, R, "select sum(valor)::text as s from public.mf_transacoes");
  assert.equal(soma[0].s, "0.30", "0,10 + 0,20 = 0,30 exatos (numeric)");
});

test("091 no Postgres: a Fernanda não lê, não grava, não altera e não apaga nada (nem por chamada direta)", { skip: pular }, async () => {
  const db = await banco(); const ids = await semear(db);
  for (const t of TABELAS) assert.equal((await como(db, F, `select count(*)::int as n from public.${t}`))[0].n, 0, "Fernanda não vê " + t);
  for (const aal of ["aal1", "aal2"]) assert.equal((await como(db, F, "select count(*)::int as n from public.mf_transacoes", [], aal))[0].n, 0);
  /* gravar no nome dela ou no do dono: recusado */
  for (const dono of [F, R]) {
    const e = await falha(como(db, F, "insert into public.mf_contas (dono, instituicao, nome) values ($1, 'X', 'Y')", [dono]));
    assert.match(String(e.message), /row-level security/);
  }
  await falha(como(db, F, "insert into public.mf_config (alerta_limite_pct) values (50)"));
  await falha(como(db, F, "insert into public.mf_regras (padrao, categoria) values ('abc', 'outros')"));
  /* alterar e apagar o que é do dono: nenhuma linha atingida */
  assert.equal((await como(db, F, "update public.mf_transacoes set valor = 1 where id = $1 returning id", [ids.tx])).length, 0);
  assert.equal((await como(db, F, "delete from public.mf_contas returning id")).length, 0);
  assert.equal((await como(db, F, "delete from public.mf_conexoes returning id")).length, 0);
  assert.equal((await como(db, R, "select count(*)::int as n from public.mf_contas"))[0].n, 2, "nada do dono foi apagado");
  assert.equal((await como(db, R, "select valor::text as v from public.mf_transacoes where id = $1", [ids.tx]))[0].v, "0.10", "nada do dono foi alterado");
});

test("091 no Postgres: terceiro não vê o dono e não aponta para dado dele; anon e service_role sem acesso", { skip: pular }, async () => {
  const db = await banco(); const ids = await semear(db);
  for (const t of TABELAS) assert.equal((await como(db, X, `select count(*)::int as n from public.${t}`))[0].n, 0, "terceiro não vê " + t);
  /* chave composta: a transação do terceiro não pode apontar para a conta do dono */
  const e = await falha(como(db, X, "insert into public.mf_transacoes (conta_id, data, descricao, valor, sentido) values ($1, '2026-12-01', 'x', 1, 'saida')", [ids.ct]));
  assert.match(String(e.message), /foreign key|violates/);
  for (const t of TABELAS) {
    assert.match(String((await falha(como(db, null, `select * from public.${t}`))).message), /permission denied/, "anon: " + t);
    assert.match(String((await falha(como(db, null, `select * from public.${t}`, [], "aal1", "service_role"))).message), /permission denied/, "service_role: " + t);
  }
});

test("091 no Postgres: 2ª etapa obrigatória para quem tem fator confirmado", { skip: pular }, async () => {
  const db = await banco(); await semear(db);
  await db.exec(`insert into auth.mfa_factors values ('${R}', 'verified')`);
  assert.equal((await como(db, R, "select count(*)::int as n from public.mf_transacoes", [], "aal1"))[0].n, 0, "sem o código: nada");
  assert.equal((await como(db, R, "select count(*)::int as n from public.mf_transacoes", [], "aal2"))[0].n, 2, "com o código: tudo");
});

test("091 no Postgres: deduplicação, uma sincronização por vez, histórico de alterações, cascata da conexão e integridade", { skip: pular }, async () => {
  const db = await banco(); const ids = await semear(db);
  /* a mesma transação externa não entra duas vezes */
  await falha(como(db, R, "insert into public.mf_transacoes (conta_id, origem, externo_id, data, descricao, valor, sentido) values ($1, 'sincronizada', 'tx-1', '2026-12-05', 'MERCADO X', 0.10, 'saida')", [ids.ct]));
  /* importação: a mesma chave natural na mesma conta não entra duas vezes */
  await como(db, R, "insert into public.mf_transacoes (conta_id, origem, chave_natural, data, descricao, valor, sentido) values ($1, 'importada', 'ofx:abc', '2026-12-06', 'PIX', 10, 'entrada')", [ids.ct]);
  await falha(como(db, R, "insert into public.mf_transacoes (conta_id, origem, chave_natural, data, descricao, valor, sentido) values ($1, 'importada', 'ofx:abc', '2026-12-06', 'PIX', 10, 'entrada')", [ids.ct]));
  /* uma sincronização "rodando" por conexão */
  await falha(como(db, R, "insert into public.mf_sincronizacoes (conexao_id) values ($1)", [ids.cx]));
  /* o mesmo pagamento de fatura não entra duas vezes */
  await falha(como(db, R, "insert into public.mf_pagamentos_fatura (fatura_id, valor, data) values ($1, 1499.45, '2026-12-09')", [ids.fa]));
  /* valores e listas fechadas */
  await falha(como(db, R, "insert into public.mf_transacoes (data, descricao, valor, sentido) values ('2026-12-01', 'x', -5, 'saida')"));
  await falha(como(db, R, "insert into public.mf_transacoes (data, descricao, valor, sentido, categoria) values ('2026-12-01', 'x', 5, 'saida', 'inventada')"));
  await falha(como(db, R, "insert into public.mf_transacoes (conta_id, cartao_id, data, descricao, valor, sentido) values ($1, $2, '2026-12-01', 'x', 5, 'saida')", [ids.ct, ids.cc]));
  await falha(como(db, R, "insert into public.mf_faturas (cartao_id, referencia, vencimento, valor_total) values ($1, '2027-01-01', '2027-02-10', 10)", [ids.cc]));
  /* histórico: nasceu pelo gatilho (de → para) e não aceita gravação direta */
  const h = await como(db, R, "select acao, campos from public.mf_alteracoes where registro_id = $1", [ids.tx]);
  assert.equal(h.length, 1); assert.deepEqual(h[0].campos.categoria, { de: "mercado", para: "alimentacao" });
  assert.match(String((await falha(como(db, R, "insert into public.mf_alteracoes (dono, tabela, registro_id, acao) values ($1, 'mf_contas', $2, 'update')", [R, ids.ct]))).message), /permission denied/);
  /* o dono e a data de criação não mudam por update */
  await como(db, R, "update public.mf_contas set nome = 'Conta 2' where id = $1", [ids.ct]);
  assert.equal((await como(db, R, "select dono from public.mf_contas where id = $1", [ids.ct]))[0].dono, R);
  /* desconectar e apagar: a conexão leva contas, cartões, faturas e transações sincronizadas, e o histórico não guarda o conteúdo */
  await como(db, R, "delete from public.mf_conexoes where id = $1", [ids.cx]);
  assert.equal((await como(db, R, "select count(*)::int as n from public.mf_contas where origem = 'sincronizada'"))[0].n, 0);
  assert.equal((await como(db, R, "select count(*)::int as n from public.mf_cartoes"))[0].n, 0);
  assert.equal((await como(db, R, "select count(*)::int as n from public.mf_transacoes where origem in ('sincronizada', 'importada')"))[0].n, 0);
  assert.equal((await como(db, R, "select count(*)::int as n from public.mf_transacoes where origem = 'manual'"))[0].n, 1, "o manual fica");
  const apag = await como(db, R, "select campos from public.mf_alteracoes where acao = 'delete'");
  assert.ok(apag.every((x) => JSON.stringify(x.campos) === "{}"), "apagar não deixa cópia do conteúdo");
});
