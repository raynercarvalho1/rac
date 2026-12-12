// Entrega 3 do assistente · a migration 087 (teto por módulo; Sinais com US$ 5/mês) num Postgres de verdade (PGlite), partindo da estrutura de 015/016 e do corpo de ia_reservar lido da produção em 11/12/2026.
// Tudo fictício, sem rede. Prova: aplica (e de novo) sem erro; o teto do módulo recusa ao atingir US$ 5 sem gravar nada; outros módulos seguem só no teto global; o teto global continua valendo antes;
// limite que não é número recusa (nunca libera); as reservas recusadas não entram em ia_uso; e as permissões ficam só com o service_role.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const pular = !PGlite;
test("no CI o PGlite está instalado", () => { if (process.env.CI) assert.ok(PGlite, "sem PGlite no CI"); });

const S15 = ler("supabase/015_ia.sql"), S87 = ler("supabase/087_ia_limite_sinais.sql");
const trecho = (t, ini, fim) => { const i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
const D = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222";

async function banco() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; create table auth.users (id uuid primary key); insert into auth.users values ('${D}'), ('${F}');
    create table public.ia_config (dono uuid primary key, modo text not null, limite_brl numeric, cambio_brl_usd numeric, margem_impostos numeric, margem_seguranca numeric,
      fator_correcao numeric not null default 1, acoes_reais text[] not null default '{}', acoes_reais_casa text[] not null default '{}');
    insert into public.ia_config (dono, modo, limite_brl, cambio_brl_usd, acoes_reais, acoes_reais_casa)
      values ('${D}', 'REAL', 50, 6, array['sinais.explicar','hoje.analise','fiscal.nota'], array['fiscal.nota']);`);
  await db.exec(trecho(S15, "create table if not exists public.ia_uso (", "\n);"));
  await db.exec(trecho(S15, "create or replace function public.ia_teto_usd(", "\n$$;"));
  await db.exec(trecho(S15, "create or replace function public.ia_comprometido_usd(", "\n$$;"));
  await db.exec(trecho(S15, "create or replace function public.ia_mes_atual(", "\n$$;"));
  await db.exec(S87);
  return db;
}
let n = 0;
const reservar = async (db, acao, usd, user = D) => {
  const modulo = acao.split(".")[0], chave = "chave_teste_" + String(++n).padStart(4, "0");
  const r = await db.query("select public.ia_reservar($1,$2,$3,$4,$5,'claude-haiku-5-5',$6,100,true) as r", [D, user, chave, modulo, acao, usd]);
  return r.rows[0].r;
};
const concluir = (db, id, usd) => db.query("update public.ia_uso set estado = 'concluido', estimado_usd = $2 where id = $1", [id, usd]);
const linhas = async (db) => Number((await db.query("select count(*)::int as n from public.ia_uso")).rows[0].n);

test("087: aplica duas vezes sem erro e grava Sinais = 5 sem mexer no resto da configuração", { skip: pular }, async () => {
  const db = await banco(); await db.exec(S87);
  const c = (await db.query("select * from public.ia_config")).rows[0];
  assert.deepEqual(c.limites_modulo_usd, { sinais: 5 });
  assert.equal(Number(c.limite_brl), 50); assert.equal(c.modo, "REAL"); assert.deepEqual(c.acoes_reais_casa, ["fiscal.nota"]);
});

test("087: Sinais reserva até US$ 5 no mês e recusa a partir daí, com escopo 'modulo', sem gravar a recusa", { skip: pular }, async () => {
  const db = await banco();
  const a = await reservar(db, "sinais.explicar", 2); assert.equal(a.ok, true); await concluir(db, a.id, 2);
  const b = await reservar(db, "sinais.explicar", 2.5); assert.equal(b.ok, true, "4,50 cabe em 5");
  const antes = await linhas(db);
  const c = await reservar(db, "sinais.explicar", 0.6);
  assert.equal(c.ok, false); assert.equal(c.codigo, "orcamento_esgotado"); assert.equal(c.escopo, "modulo"); assert.equal(c.modulo, "sinais");
  assert.equal(Number(c.teto_usd), 5); assert.equal(Number(c.comprometido_usd), 4.5, "a reserva aberta conta inteira");
  assert.equal(await linhas(db), antes, "a recusa não grava nada");
  const d = await reservar(db, "sinais.explicar", 0.5); assert.equal(d.ok, true, "exatamente 5 ainda cabe");
});

test("087: falha antes do envio e reconciliada como não cobrada liberam o teto do módulo; incerta continua contando", { skip: pular }, async () => {
  const db = await banco();
  const a = await reservar(db, "sinais.explicar", 4); await db.query("update public.ia_uso set estado = 'falhou_sem_envio' where id = $1", [a.id]);
  const b = await reservar(db, "sinais.explicar", 4); assert.equal(b.ok, true, "a falha sem envio não conta");
  await db.query("update public.ia_uso set estado = 'incerto' where id = $1", [b.id]);
  const c = await reservar(db, "sinais.explicar", 1.5); assert.equal(c.ok, false, "a incerta segue contando a reserva cheia (nunca liberar reserva incerta por prazo)");
});

test("087: outros módulos não têm teto próprio e seguem só o global; o global continua valendo antes do módulo", { skip: pular }, async () => {
  const db = await banco();
  const teto = Number((await db.query(`select public.ia_teto_usd('${D}') as t`)).rows[0].t);
  const h = await reservar(db, "hoje.analise", 6); assert.equal(h.ok, true, "hoje.analise passa de 5 sem problema: " + JSON.stringify(h));
  const s = await reservar(db, "sinais.explicar", teto - 6 + 0.01);
  assert.equal(s.ok, false); assert.equal(s.escopo, undefined, "estoura primeiro o teto global"); assert.ok(Math.abs(Number(s.teto_usd) - teto) < 1e-6);
});

test("087: limite do módulo que não é número recusa (nunca libera); sem a chave, só o global", { skip: pular }, async () => {
  const db = await banco();
  await db.exec(`update public.ia_config set limites_modulo_usd = '{"sinais":"cinco"}'`);
  const a = await reservar(db, "sinais.explicar", 0.01); assert.equal(a.ok, false); assert.equal(a.escopo, "modulo"); assert.equal(Number(a.teto_usd), 0);
  await db.exec(`update public.ia_config set limites_modulo_usd = '{}'`);
  const b = await reservar(db, "sinais.explicar", 5.5); assert.equal(b.ok, true, "sem teto do módulo, vale só o global");
});

test("087: as regras de antes continuam (modo, ação, papel, idempotência) e as permissões ficam com o service_role", { skip: pular }, async () => {
  const db = await banco();
  assert.equal((await reservar(db, "sinais.explicar", 0.01, F)).codigo, "papel_em_demo", "Fernanda não tem sinais.explicar");
  await db.exec("update public.ia_config set modo = 'DEMO'");
  assert.equal((await reservar(db, "sinais.explicar", 0.01)).codigo, "modo_demo");
  const priv = (await db.query(`select has_function_privilege('authenticated', 'public.ia_comprometido_modulo_usd(uuid,date,text)', 'execute') as a,
    has_function_privilege('anon', 'public.ia_reservar(uuid,uuid,text,text,text,text,numeric,integer,boolean)', 'execute') as b,
    has_function_privilege('service_role', 'public.ia_reservar(uuid,uuid,text,text,text,text,numeric,integer,boolean)', 'execute') as c`)).rows[0];
  assert.deepEqual([priv.a, priv.b, priv.c], [false, false, true]);
});

test("087 (estrutura): o teto do módulo vem depois do global e antes da única gravação; corpo igual ao da produção no resto", () => {
  const c = trecho(S87, "create or replace function public.ia_reservar(", "\nend $$;").replace(/\/\*[\s\S]*?\*\//g, "").replace(/--.*$/gm, "");
  const pos = (re) => { const m = re.exec(c); return m ? m.index : -1; };
  const glob = pos(/public\.ia_comprometido_usd\(/), mod = pos(/public\.ia_comprometido_modulo_usd\(/), grava = pos(/insert\s+into\s+public\.ia_uso/i);
  assert.ok(glob > 0 && mod > glob && grava > mod, `ordem global → módulo → gravação (${glob}, ${mod}, ${grava})`);
  assert.equal((c.match(/insert\s+into\s+public\.ia_uso/gi) || []).length, 1);
  for (const k of ["'configuracao_ausente'", "'modo_demo'", "'acao_em_demo'", "'papel_em_demo'", "'em_andamento'", "'limite_de_uso'", "pg_advisory_xact_lock"]) assert.ok(c.includes(k), k);
  assert.match(S87, /security definer set search_path = ''/);
  assert.doesNotMatch(S87, /grant execute on function public\.ia_(reservar|comprometido_modulo_usd)\([^)]*\) to (anon|authenticated|public)/);
});
