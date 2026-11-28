// Lote 5.1 · a proposta 072 e a reversão num Postgres de verdade (PGlite), partindo do estado REAL da produção em 28/11/2026 (lido por SELECT): modo REAL, quatro ações reais, casa só com fiscal.nota,
// restrição da 066. Tudo fictício, sem rede. Prova: aplica sem erro (e duas vezes), só aceita a ação nova, a casa NUNCA recebe a ação (nem em acoes_reais_casa nem em acoes_casa), ligar e desligar,
// a reversão devolve o estado anterior, e nada de orçamento muda.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const pular = !PGlite;
test("no CI o PGlite está instalado", () => { if (process.env.CI) assert.ok(PGlite, "sem PGlite no CI"); });

const BASE = `
create schema if not exists public;
create table public.ia_config (modo text not null, acoes_reais text[] not null default '{}', acoes_reais_casa text[] not null default '{}', acoes_casa text[] not null default '{}',
  limite_brl numeric not null, cambio_brl_usd numeric not null, margem_seguranca numeric, atualizado_em timestamptz,
  constraint ia_config_acoes_reais_casa_liberadas check (acoes_reais_casa <@ acoes_reais),
  constraint ia_config_acoes_reais_permitidas check (acoes_reais <@ array['abastecimento.interpretar','newsletter.resumo','hoje.analise','fiscal.nota','saude.resumo']::text[]),
  constraint ia_config_saude_so_dono check (not ('saude.resumo' = any (acoes_reais_casa))));
insert into public.ia_config values ('REAL', array['newsletter.resumo','hoje.analise','fiscal.nota','saude.resumo'], array['fiscal.nota'], array['abastecimento.interpretar','fiscal.nota','mercado.nota'], 50, 6, 0.1, null);`;
const tenta = async (db, sql) => { try { await db.exec(sql); return null; } catch (e) { return String(e.message || e); } };
const linha = async (db) => (await db.query("select * from public.ia_config")).rows[0];

test("072: aplica (e de novo, sem erro), aceita só a ação nova, NÃO liga sozinha e não mexe em limite, câmbio nem margem", { skip: pular }, async () => {
  const db = new PGlite(); await db.exec(BASE); const antes = await linha(db), sql = ler("supabase/propostas/072_ia_sinais_explicar.sql");
  await db.exec(sql); await db.exec(sql);
  const d = await linha(db); assert.deepEqual(d.acoes_reais, antes.acoes_reais, "a 072 não liga a ação"); assert.deepEqual([d.limite_brl, d.cambio_brl_usd, d.margem_seguranca, d.modo], [antes.limite_brl, antes.cambio_brl_usd, antes.margem_seguranca, antes.modo]);
  assert.equal(await tenta(db, "update public.ia_config set acoes_reais = array_append(acoes_reais,'sinais.explicar')"), null, "agora o banco aceita a ação");
  assert.match(await tenta(db, "update public.ia_config set acoes_reais = array_append(acoes_reais,'qualquer.coisa')"), /ia_config_acoes_reais_permitidas/, "continua recusando ação desconhecida");
  assert.equal(await tenta(db, "update public.ia_config set acoes_reais = array_remove(acoes_reais,'sinais.explicar')"), null);
});

test("072: a casa NUNCA recebe a ação (acoes_reais_casa e acoes_casa), com a ação ligada ou não; a Fernanda segue só com o que tinha", { skip: pular }, async () => {
  const db = new PGlite(); await db.exec(BASE); await db.exec(ler("supabase/propostas/072_ia_sinais_explicar.sql"));
  await db.exec("update public.ia_config set acoes_reais = array_append(acoes_reais,'sinais.explicar')");
  assert.match(await tenta(db, "update public.ia_config set acoes_reais_casa = array_append(acoes_reais_casa,'sinais.explicar')"), /ia_config_sinais_so_dono/);
  assert.match(await tenta(db, "update public.ia_config set acoes_casa = array_append(acoes_casa,'sinais.explicar')"), /ia_config_sinais_so_dono/);
  const d = await linha(db); assert.deepEqual(d.acoes_reais_casa, ["fiscal.nota"]); assert.deepEqual(d.acoes_casa, ["abastecimento.interpretar", "fiscal.nota", "mercado.nota"]);
});

test("reversão: desliga a ação ligada, devolve a restrição da 066 (a ação nova volta a ser recusada) e deixa todo o resto igual; pode rodar de novo", { skip: pular }, async () => {
  const db = new PGlite(); await db.exec(BASE); const original = await linha(db);
  await db.exec(ler("supabase/propostas/072_ia_sinais_explicar.sql")); await db.exec("update public.ia_config set acoes_reais = array_append(acoes_reais,'sinais.explicar')");
  const rev = ler("supabase/propostas/072_reversao_ia_sinais_explicar.sql"); await db.exec(rev); await db.exec(rev);
  const d = await linha(db); assert.deepEqual(d.acoes_reais, original.acoes_reais, "voltou a lista de antes"); assert.deepEqual(d.acoes_reais_casa, original.acoes_reais_casa); assert.deepEqual(d.acoes_casa, original.acoes_casa);
  assert.deepEqual([d.limite_brl, d.cambio_brl_usd, d.margem_seguranca, d.modo], [original.limite_brl, original.cambio_brl_usd, original.margem_seguranca, original.modo]);
  assert.match(await tenta(db, "update public.ia_config set acoes_reais = array_append(acoes_reais,'sinais.explicar')"), /ia_config_acoes_reais_permitidas/, "a ação nova é recusada de novo");
  assert.equal(await tenta(db, "update public.ia_config set acoes_reais = array_append(acoes_reais,'abastecimento.interpretar')"), null, "as cinco de antes seguem aceitas");
});

test("reversão sem a 072 aplicada também roda (estado de produção hoje) e deixa a restrição exatamente como está", { skip: pular }, async () => {
  const db = new PGlite(); await db.exec(BASE); const original = await linha(db);
  await db.exec(ler("supabase/propostas/072_reversao_ia_sinais_explicar.sql")); assert.deepEqual(await linha(db), original);
});
