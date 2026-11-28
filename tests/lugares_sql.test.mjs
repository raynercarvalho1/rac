// Lote 6 do novo RAC · Lugares no banco (supabase/073_lugares.sql; docs/planejamento/15 seção 6, 18 e 19 N-22).
// Postgres de verdade (PGlite) com a 002, a 022, a 050, a 070 e a 073 rodada DUAS vezes. Tudo fictício (coordenadas artificiais), sem rede.
// O que se prova, sempre com o papel "authenticated" ou "anon" e o RLS ligado (o mesmo caminho da API do Supabase):
//   · casa e trabalho só o AUTOR lê, altera e apaga (nem o proprietário do espaço, nem editor, nem administrador, nem leitor); os outros tipos seguem o papel no espaço;
//   · lug_publicos devolve casa e trabalho SEMPRE borrados (também para o autor), sem endereço; a conta do banco é a mesma de NUCLEO.lugBorrar;
//   · espaço, autor e origem_ref imutáveis; limites e coordenadas inválidas recusados; MFA; nada para anon;
//   · o vínculo mercados.lugar_id só aceita lugar visível a quem vincula e nunca altera outra coluna do mercado;
//   · a migração de PESSOAL.saudeLugares: prévia, contagens, idempotência, preserva edição posterior, ignora marcação inválida, NÃO toca na origem; a reversão desfaz só o que a 073 criou.
// Limitação: o PGlite prova o PostgreSQL (RLS, privilégios, checks, gatilhos), não o Supabase real: a conferência em produção está em supabase/conferencias/073_conferir_producao.sql.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const pular = !PGlite;
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const S73 = ler("supabase/073_lugares.sql"), S70 = ler("supabase/070_espacos_e_workspace.sql"), S50 = ler("supabase/050_seguranca_catalogo.sql"), REV = ler("supabase/propostas/073_reversao_lugares.sql");
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };

const R = "11111111-1111-4111-8111-111111111111";   // o dono
const F = "22222222-2222-4222-8222-222222222222";   // a casa (editora na Casa, por membros)
const X = "33333333-3333-4333-8333-333333333333";   // de fora
const Y = "44444444-4444-4444-8444-444444444444";   // leitor num espaço compartilhado
const M = "66666666-6666-4666-8666-666666666666";   // tem 2ª etapa (MFA)
const A = "77777777-7777-4777-8777-777777777777";   // administrador de um espaço compartilhado

test("no CI o PGlite está instalado: os testes de banco desta migration não podem ser pulados", () => {
  if (process.env.CI) assert.ok(PGlite, "sem PGlite no CI (testes.yml instala o @electric-sql/pglite)");
});

// coordenadas ARTIFICIAIS (nenhuma é de lugar real do dono)
const SEMENTE = {
  mercados: { "Mercado A": { lat: -10.00123, lon: -20.00456 }, "Mercado B": { lat: -11.5, lon: -21.5 }, "Marca Invalida": { lat: "x", lon: 1 }, "Marca Zero": { lat: 0, lon: 0 }, "Marca Fora": { lat: 95, lon: 10 } },
  enderecos: { "Mercado A": { lat: -10.001, lon: -20.004, texto: "Rua Fictícia, 1", fonte: "cnpj" }, "Mercado C": { falhou: true, quando: "2026-11-01" } },
};

async function banco({ migrar = true } = {}) {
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
    insert into auth.users values ('${R}'), ('${F}'), ('${X}'), ('${Y}'), ('${M}'), ('${A}');
    insert into auth.mfa_factors values ('${M}', 'verified');
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(S50);
  await db.exec(`insert into public.membros (membro, dono) values ('${F}', '${R}');`);
  await db.exec(S70);
  // as duas tabelas de negócio que a 073 toca/lê (versão mínima da 003 e do schema.sql)
  await db.exec(`
    create table public.garmin_rotas (id bigint);
    create table public.pessoal (user_id uuid not null references auth.users(id), chave text not null, valor jsonb not null default '{}'::jsonb, atualizado timestamptz not null default now(), primary key (user_id, chave));
    create table public.mercados (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id), nome text not null, cidade text, cnpj text, created_at timestamptz not null default now(), unique (user_id, nome));
    alter table public.mercados enable row level security;
    create policy mercados_dono on public.mercados for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
    grant all on public.mercados, public.pessoal to authenticated;
    insert into public.pessoal (user_id, chave, valor) values ('${R}', 'saudeLugares', '${JSON.stringify(SEMENTE)}'::jsonb), ('${R}', 'outraChave', '{"a":1}'::jsonb);
    insert into public.mercados (user_id, nome, cidade) values ('${R}', 'Mercado A', 'Cidade Fictícia'), ('${R}', 'Mercado B', null), ('${R}', 'Mercado Sem Marca', null), ('${R}', 'Mercado C', null);
  `);
  if (migrar) { await db.exec(S73); await db.exec(S73); }   // reexecutável
  return db;
}
const com = async (db, uid, sql, params = [], { papel = "authenticated", aal = "aal1" } = {}) => {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(uid ? { sub: uid, role: papel, aal } : { role: papel })]);
  await db.exec(`set role ${papel}`);
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
};
const msg = async (p) => { try { await p; } catch (e) { return String(e.message) + " " + (e.code || ""); } return null; };
const pessoal = async (db, uid) => (await db.query("select id from public.espacos where dono = $1 and tipo = 'pessoal'", [uid])).rows[0].id;
const casa = async (db) => (await db.query("select id from public.espacos where casa_de = $1", [R])).rows[0].id;
const novo = (db, uid, esp, extra = {}) => {
  const l = { nome: "Lugar", tipo: "estabelecimento", lat: -10.5, lon: -20.5, ...extra };
  return com(db, uid, "insert into public.lugares (espaco_id, criado_por, nome, tipo, lat, lon, endereco) values ($1, $2, $3, $4, $5, $6, $7) returning id", [esp, extra.por || uid, l.nome, l.tipo, l.lat, l.lon, l.endereco || null]);
};
const md5 = async (db, sql) => crypto.createHash("md5").update(JSON.stringify((await db.query(sql)).rows)).digest("hex");

test("073 (texto): aditiva, uma transação, não apaga nada, funções com search_path vazio, nada para anon, catálogo e trava mfa; a reversão só desfaz o que criou", () => {
  assert.match(S73, /\nbegin;[\s\S]*\ncommit;/);
  const s = S73.replace(/--.*$/gm, "");
  assert.ok(!/\b(truncate|drop\s+table|delete\s+from)\b/i.test(s), "não apaga nada");
  assert.ok(!/(update|delete from|alter table)\s+public\.(pessoal|compras|notas|itens|produtos|garmin_)/i.test(s), "não altera pessoal, compras, notas nem Garmin");
  assert.ok(!/(insert into|update|delete from)\s+public\.pessoal/i.test(s), "a origem (pessoal) nunca é escrita");
  for (const f of [...s.matchAll(/create or replace function (public\.[a-z_]+)\(([^)]*)\)/g)]) {
    const i = s.indexOf(f[0]), corpo = s.slice(i, s.indexOf("$$;", s.indexOf("$$", i + 40)) + 3);
    assert.match(corpo, /set search_path = ''/, f[1] + " sem search_path vazio");
  }
  for (const g of s.matchAll(/\bgrant\s[^;]*?\sto\s+([^;]+);/gi)) assert.ok(!/\b(anon|public)\b/i.test(g[1]), "grant para anon ou public: " + g[0]);
  assert.match(S73, /foreach t in array array\['lugares', 'lugares_geocache'\] loop/);
  for (const t of ["lugares", "lugares_geocache"]) assert.match(S73, new RegExp(`insert into public\\.seguranca_catalogo[\\s\\S]*'${t}'`), t + " no catálogo");
  assert.match(S73, /on conflict \(espaco_id, origem_ref\) where origem_ref is not null do nothing/, "migração idempotente");
  assert.ok(!/-?\d{1,2}\.\d{4,}/.test(s.replace(/numeric\(\d+,\d+\)/g, "").replace(/0\.5\b/g, "")), "nenhuma coordenada no SQL");
  assert.match(REV, /drop table if exists public\.lugares;/); assert.ok(!/(pessoal|delete from public\.(mercados|compras|notas))/i.test(REV.replace(/--.*$/gm, "")), "a reversão não toca na origem nem nas compras");
});

test("PGlite · a 073 roda duas vezes; RLS, trava mfa, nada para anon, catálogo, geradas conferem com NUCLEO.lugBorrar", { skip: pular }, async () => {
  const db = await banco();
  for (const t of ["lugares", "lugares_geocache"]) {
    assert.equal((await db.query("select relrowsecurity from pg_class where oid = $1::regclass", ["public." + t])).rows[0].relrowsecurity, true, t + " com RLS");
    assert.equal((await db.query("select exists (select 1 from pg_policies where schemaname = 'public' and tablename = $1 and policyname = 'mfa' and permissive = 'RESTRICTIVE') as ok", [t])).rows[0].ok, true, t + " com a trava mfa");
    for (const k of ["SELECT", "INSERT", "UPDATE", "DELETE"]) assert.equal((await db.query("select has_table_privilege('anon', $1, $2) as p", ["public." + t, k])).rows[0].p, false, `anon sem ${k} em ${t}`);
    assert.match(await msg(com(db, null, `select * from public.${t}`, [], { papel: "anon" })), /permission denied/);
  }
  assert.equal((await db.query("select has_function_privilege('anon', 'public.lug_publicos(uuid)', 'execute') as p")).rows[0].p, false);
  const c = (await db.query("select tabela, trava_mfa, backup from public.seguranca_catalogo where origem = '073' order by 1")).rows;
  assert.deepEqual(c.map((x) => x.tabela), ["lugares", "lugares_geocache"]); assert.ok(c.every((x) => x.trava_mfa && x.backup));
  // a conta do banco e a do núcleo são a mesma, inclusive em negativos e em fronteiras de célula
  const esp = await pessoal(db, R), pts = [[-23.45678, -47.12345], [1.15, 2.25], [-0.00001, 0.00001], [10.00999, -10.01], [-89.99999, 179.99999], [45.5, -45.5], [-12.345, -34.5675]];
  for (const [la, lo] of pts) {
    const r = (await db.query("insert into public.lugares (espaco_id, criado_por, nome, lat, lon, tipo) values ($1, $2, 'p', $3, $4, 'casa') returning lat_borrada::text a, lon_borrada::text b", [esp, R, la, lo])).rows[0], b = N.lugBorrar(la, lo);
    assert.equal(Number(r.a), b.lat, `lat ${la}`); assert.equal(Number(r.b), b.lon, `lon ${lo}`);
  }
  await db.close();
});

test("PGlite · casa e trabalho só do AUTOR; lug_publicos sempre borrado e sem endereço; demais tipos seguem o papel", { skip: pular }, async () => {
  const db = await banco(), ca = await casa(db);
  const sh = (await com(db, R, "select public.rac_espaco_criar('Compartilhado') as id"))[0].id;
  await com(db, R, "select public.rac_espaco_membro_definir($1, $2, 'leitor')", [sh, Y]); await com(db, R, "select public.rac_espaco_membro_definir($1, $2, 'administrador')", [sh, A]);
  // R grava a casa dele na Casa e no espaço compartilhado
  const idCasa = (await novo(db, R, ca, { nome: "Minha casa", tipo: "casa", lat: -10.12345, lon: -20.98765, endereco: "Rua Fictícia, 99" }))[0].id;
  const idCasaSh = (await novo(db, R, sh, { nome: "Casa no compartilhado", tipo: "casa", lat: -11.11111, lon: -21.11111 }))[0].id;
  const idLoja = (await novo(db, R, ca, { nome: "Loja" }))[0].id, idLojaSh = (await novo(db, R, sh, { nome: "Loja compartilhada" }))[0].id;
  // Fernanda (editora na Casa): não lê a casa do dono pela tabela, lê a loja; pela função só vê a casa BORRADA e sem endereço
  assert.deepEqual((await com(db, F, "select id from public.lugares")).map((x) => x.id), [idLoja], "só a loja");
  const pub = (await com(db, F, "select * from public.lug_publicos($1) order by nome", [ca]));
  const pc = pub.find((x) => x.id === idCasa); assert.equal(pc.borrado, true); assert.equal(pc.precisao, "area"); assert.equal(Number(pc.lat), -10.125); assert.equal(Number(pc.lon), -20.985);
  assert.ok(!("endereco" in pc), "a função não tem coluna de endereço"); assert.ok(!JSON.stringify(pub).includes("Rua Fictícia") && !JSON.stringify(pub).includes("12345") && !JSON.stringify(pub).includes("98765"), "nada exato nem endereço no payload");
  assert.equal(pub.find((x) => x.id === idLoja).borrado, false);
  // o autor lê o exato pela tabela, mas a função (widgets) o devolve borrado também para ele
  const meu = (await com(db, R, "select lat::text, endereco from public.lugares where id = $1", [idCasa]))[0]; assert.equal(Number(meu.lat), -10.12345); assert.equal(meu.endereco, "Rua Fictícia, 99");
  assert.equal(Number((await com(db, R, "select lat from public.lug_publicos($1) where id = $2", [ca, idCasa]))[0].lat), -10.125);
  // F não altera nem apaga a casa de R (a política esconde a linha: 0 linhas), nem como editora
  assert.equal((await com(db, F, "update public.lugares set nome = 'x' where id = $1 returning id", [idCasa])).length, 0);
  assert.equal((await com(db, F, "delete from public.lugares where id = $1 returning id", [idCasa])).length, 0);
  // o trabalho de F é só dela: nem o proprietário da Casa lê, mas a função o devolve borrado
  const idTrab = (await novo(db, F, ca, { nome: "Trabalho da F", tipo: "trabalho", lat: -12.34567, lon: -22.76543 }))[0].id;
  assert.ok(!(await com(db, R, "select id from public.lugares")).some((x) => x.id === idTrab), "o proprietário não lê o trabalho de outra pessoa");
  assert.equal(Number((await com(db, R, "select lon from public.lug_publicos($1) where id = $2", [ca, idTrab]))[0].lon), -22.765);
  assert.equal((await com(db, R, "update public.lugares set nome = 'x' where id = $1 returning id", [idTrab])).length, 0);
  // falsificar o autor ao inserir é recusado; mudar o tipo da linha de outra pessoa para casa também
  assert.match(await msg(novo(db, F, ca, { por: R, nome: "forjado" })), /row-level security/);
  assert.match(await msg(com(db, R, "update public.lugares set tipo = 'casa' where id = $1", [idLoja])) || "ok", /ok/, "o autor pode mudar o tipo da própria loja");
  const idLoja2 = (await novo(db, F, ca, { nome: "Loja da F" }))[0].id;
  assert.match(await msg(com(db, R, "update public.lugares set tipo = 'casa' where id = $1", [idLoja2])), /row-level security/, "R não transforma a loja de F em casa de R");
  // espaço compartilhado: leitor lê só o não-privado e não escreve; administrador também não lê a casa de outro; ninguém de fora lê
  assert.deepEqual((await com(db, Y, "select id from public.lugares")).map((x) => x.id), [idLojaSh]);
  assert.match(await msg(novo(db, Y, sh)), /row-level security/);
  assert.ok(!(await com(db, A, "select id from public.lugares")).some((x) => x.id === idCasaSh), "o administrador não lê a casa de outro");
  assert.equal((await com(db, A, "select * from public.lug_publicos($1)", [sh])).find((x) => x.id === idCasaSh).borrado, true);
  assert.equal((await com(db, X, "select id from public.lugares")).length, 0); assert.equal((await com(db, X, "select * from public.lug_publicos(null)")).length, 0);
  assert.match(await msg(novo(db, X, ca)), /row-level security/);
  // o editor da Casa edita a loja do dono (papel), mas o espaço, o autor e a origem não mudam
  assert.equal((await com(db, F, "update public.lugares set nome = 'Loja renomeada' where id = $1 returning id", [idLoja])).length, 0, "a loja já virou casa de R: invisível a F");
  assert.match(await msg(com(db, R, "update public.lugares set espaco_id = $1 where id = $2", [ca, idLojaSh])), /espaco_autor_origem_imutaveis|42501/);
  assert.match(await msg(com(db, R, "update public.lugares set criado_por = $1 where id = $2", [F, idLojaSh])), /espaco_autor_origem_imutaveis|42501/);
  await db.close();
});

test("PGlite · integridade (limites), MFA e geocache só do dono", { skip: pular }, async () => {
  const db = await banco(), pr = await pessoal(db, R), pm = await pessoal(db, M), ca = await casa(db);
  for (const ruim of [{ lat: 91 }, { lon: 181 }, { lat: 0, lon: 0 }, { nome: "   " }, { tipo: "palácio" }]) assert.ok(await msg(novo(db, R, pr, ruim)), "recusa " + JSON.stringify(ruim));
  assert.ok(await msg(com(db, R, "insert into public.lugares (espaco_id, nome, precisao, lat, lon) values ($1, 'x', 'meio', 1, 1)", [pr])), "precisão inválida");
  assert.ok(await msg(com(db, R, "insert into public.lugares (espaco_id, nome, origem, lat, lon) values ($1, 'x', 'adivinhado', 1, 1)", [pr])), "origem inválida");
  // MFA: quem tem fator verificado e está em aal1 nada lê nem grava; em aal2 funciona
  assert.match(await msg(com(db, M, "insert into public.lugares (espaco_id, nome, lat, lon) values ($1, 'x', 1, 1)", [pm])), /row-level security/);
  await com(db, M, "insert into public.lugares (espaco_id, nome, lat, lon) values ($1, 'ok', 1, 1)", [pm], { aal: "aal2" });
  assert.equal((await com(db, M, "select id from public.lugares")).length, 0, "aal1 não lê"); assert.equal((await com(db, M, "select * from public.lug_publicos(null)")).length, 0);
  assert.equal((await com(db, M, "select id from public.lugares", [], { aal: "aal2" })).length, 1);
  // cache: só o dono (nem a casa), falha sem coordenada é válida, resultado exige coordenada
  await com(db, R, "insert into public.lugares_geocache (chave, falhou, fonte) values ('q:xyz', true, 'nominatim')");
  await com(db, R, "insert into public.lugares_geocache (chave, lat, lon, texto, fonte) values ('cep:00000000', -1.5, -2.5, 'Rua Fictícia', 'viacep')");
  assert.ok(await msg(com(db, R, "insert into public.lugares_geocache (chave, fonte) values ('q:sem', 'nominatim')")), "resultado sem coordenada");
  assert.ok(await msg(com(db, R, "insert into public.lugares_geocache (chave, falhou, fonte) values ('q:f', true, 'google')")), "fonte desconhecida");
  assert.equal((await com(db, R, "select chave from public.lugares_geocache where chave in ('q:xyz', 'cep:00000000')")).length, 2);
  assert.equal((await com(db, F, "select * from public.lugares_geocache")).length, 0, "a casa não lê o cache do dono");
  assert.ok(await msg(com(db, F, "insert into public.lugares_geocache (chave, falhou) values ('q:f', true)")), "a casa não grava no cache do dono");
  assert.equal((await com(db, X, "select * from public.lugares_geocache")).length, 0);
  void ca; await db.close();
});

test("PGlite · mercados.lugar_id: só lugar visível, sem alterar o mercado, ao apagar o lugar o vínculo some", { skip: pular }, async () => {
  const db = await banco(), pr = await pessoal(db, R), ca = await casa(db), px = await pessoal(db, X);
  const alheio = (await novo(db, X, px, { nome: "do X" }))[0].id, privado = (await novo(db, F, ca, { nome: "trab F", tipo: "trabalho" }))[0].id, meu = (await novo(db, R, pr, { nome: "meu" }))[0].id;
  const antes = await md5(db, "select id, user_id, nome, cidade, cnpj, created_at from public.mercados order by id");
  assert.match(await msg(com(db, R, "update public.mercados set lugar_id = $1 where nome = 'Mercado Sem Marca'", [alheio])), /lugar_invisivel/);
  assert.match(await msg(com(db, R, "update public.mercados set lugar_id = $1 where nome = 'Mercado Sem Marca'", [privado])), /lugar_invisivel/, "nem o trabalho de outra pessoa");
  assert.match(await msg(com(db, R, "update public.mercados set lugar_id = gen_random_uuid() where nome = 'Mercado Sem Marca'")), /lugar_invisivel|foreign key/);
  await com(db, R, "update public.mercados set lugar_id = $1 where nome = 'Mercado Sem Marca'", [meu]);
  assert.equal(await md5(db, "select id, user_id, nome, cidade, cnpj, created_at from public.mercados order by id"), antes, "marcar um lugar não altera nenhuma outra coluna do mercado");
  await com(db, R, "delete from public.lugares where id = $1", [meu]);
  assert.equal((await db.query("select lugar_id from public.mercados where nome = 'Mercado Sem Marca'")).rows[0].lugar_id, null, "apagar o lugar só solta o vínculo");
  assert.equal((await db.query("select count(*)::int n from public.mercados")).rows[0].n, 4, "o mercado continua");
  await db.close();
});

test("PGlite · migração de saudeLugares: prévia, contagens, idempotência, edição preservada, marcação inválida ignorada, origem intacta, reversão", { skip: pular }, async () => {
  const db = await banco({ migrar: false });
  const origem = "select user_id, chave, valor from public.pessoal order by user_id, chave";
  const h0 = await md5(db, origem);
  // prévia (somente leitura): o mesmo arquivo que roda em produção, antes da 073
  const previa = (await db.query(ler("supabase/conferencias/073_previa_migracao.sql").replace(/--.*$/gm, ""))).rows[0];
  assert.equal(Number(previa.linhas_saudelugares), 1); assert.equal(Number(previa.marcacoes_total), 5); assert.equal(Number(previa.lugares_a_criar_se_validas), 4, "A, B, 'Zero' e 'Fora' (a prévia só olha o formato numérico; o banco recusa 0,0 e fora dos limites: ficam 2)");
  assert.equal(Number(previa.enderecos_em_cache), 2); assert.equal(previa.lugares_ja_existe, false);
  await db.exec(S73);
  const conta = async () => ({ lugares: (await db.query("select count(*)::int n from public.lugares where origem_ref like 'saudeLugares:%'")).rows[0].n, vinc: (await db.query("select count(*)::int n from public.mercados where lugar_id is not null")).rows[0].n, cache: (await db.query("select count(*)::int n from public.lugares_geocache")).rows[0].n });
  assert.deepEqual(await conta(), { lugares: 2, vinc: 2, cache: 2 }, "A e B migrados e vinculados; inválida, zero e fora dos limites ignoradas; 2 linhas de cache");
  const a = (await db.query("select * from public.lugares where origem_ref = 'saudeLugares:mercados:Mercado A'")).rows[0], pr = await pessoal(db, R);
  assert.equal(a.espaco_id, pr, "no espaço pessoal do dono da marcação"); assert.equal(a.origem, "importado"); assert.equal(a.precisao, "exata"); assert.equal(a.tipo, "estabelecimento");
  assert.equal(Number(a.lat), SEMENTE.mercados["Mercado A"].lat); assert.equal(Number(a.lon), SEMENTE.mercados["Mercado A"].lon);
  assert.equal((await db.query("select m.lugar_id from public.mercados m where nome = 'Mercado A'")).rows[0].lugar_id, a.id);
  assert.equal((await db.query("select lugar_id from public.mercados where nome in ('Mercado C', 'Mercado Sem Marca') and lugar_id is not null")).rows.length, 0, "sem marcação, sem vínculo");
  const gc = (await db.query("select chave, falhou, fonte, texto from public.lugares_geocache order by chave")).rows; assert.deepEqual(gc.map((x) => [x.chave, x.falhou, x.fonte]), [["mercado:Mercado A", false, "cnpj"], ["mercado:Mercado C", true, "nominatim"]]);
  assert.equal(await md5(db, origem), h0, "a origem (pessoal) continua byte a byte igual");
  // idempotência e preservação da edição feita depois (nome e vínculo)
  await com(db, R, "update public.lugares set nome = 'Mercado A (editado)', lat = -10.99999 where id = $1", [a.id]);
  await db.exec(S73); await db.exec(S73);
  assert.deepEqual(await conta(), { lugares: 2, vinc: 2, cache: 2 });
  assert.equal((await db.query("select nome from public.lugares where id = $1", [a.id])).rows[0].nome, "Mercado A (editado)", "rodar de novo não sobrescreve a edição");
  // reversão: some o que a 073 criou; a origem segue idêntica; reaplicar recria tudo
  await db.exec(REV);
  assert.equal((await db.query("select to_regclass('public.lugares') as t")).rows[0].t, null);
  assert.equal((await db.query("select count(*)::int n from information_schema.columns where table_name = 'mercados' and column_name = 'lugar_id'")).rows[0].n, 0);
  assert.equal((await db.query("select count(*)::int n from public.mercados")).rows[0].n, 4, "nenhum mercado perdido");
  assert.equal((await db.query("select count(*)::int n from public.seguranca_catalogo where origem = '073'")).rows[0].n, 0);
  assert.equal(await md5(db, origem), h0, "a origem continua intacta depois da reversão");
  await db.exec(S73); assert.deepEqual(await conta(), { lugares: 2, vinc: 2, cache: 2 }, "reaplicar depois de reverter refaz a migração");
  await db.close();
});
