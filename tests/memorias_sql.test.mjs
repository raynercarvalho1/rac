// RAC Memórias · migration 074 num Postgres de verdade (PGlite) com a 002, 022, 050, 070, 073 e a 074 rodada DUAS vezes. Tudo fictício, sem rede.
// Prova: Rayner (dono) e Fernanda (casa, editora do espaço Casa) leem e editam; quem é de fora e anon não; o site só LÊ arquivos (as funções arq_* de envio são só do servidor);
// mesmo hash e tamanho no espaço não sobe de novo; envio em andamento é retomado; lixeira dos dois; lugar só do mesmo espaço e nunca casa/trabalho; catálogo e trava "mfa".
// Limitação: o PGlite prova o PostgreSQL, não o Supabase real (a conferência em produção é feita por leitura depois de aplicar).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const pular = !PGlite;
const S115 = ler("supabase/115_memorias_pessoas_em_lote.sql"), S114 = ler("supabase/114_memorias_pessoas.sql"), S75 = ler("supabase/075_memorias_metadados.sql"), S74 = ler("supabase/074_memorias.sql"), S73 = ler("supabase/073_lugares.sql"), S70 = ler("supabase/070_espacos_e_workspace.sql"), S50 = ler("supabase/050_seguranca_catalogo.sql");
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333", M = "66666666-6666-4666-8666-666666666666";
const H1 = "a".repeat(64), H2 = "b".repeat(64);

test("no CI o PGlite está instalado", () => { if (process.env.CI) assert.ok(PGlite, "sem PGlite no CI"); });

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
    insert into auth.users values ('${R}'), ('${F}'), ('${X}'), ('${M}');
    insert into auth.mfa_factors values ('${M}', 'verified');
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(S50);
  await db.exec(`insert into public.membros (membro, dono) values ('${F}', '${R}');`);
  await db.exec(S70);
  await db.exec(`
    create table public.garmin_rotas (id bigint);
    create table public.pessoal (user_id uuid not null references auth.users(id), chave text not null, valor jsonb not null default '{}'::jsonb, atualizado timestamptz not null default now(), primary key (user_id, chave));
    create table public.mercados (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id), nome text not null, cidade text, cnpj text, created_at timestamptz not null default now(), unique (user_id, nome));
  `);
  await db.exec(S73);
  await db.exec(S74); await db.exec(S74);   // reexecutável
  await db.exec(S75); await db.exec(S75);   // 075 também reexecutável
  await db.exec(S114); await db.exec(S114); await db.exec(S115); await db.exec(S115);
  return db;
}
const com = async (db, uid, sql, params = [], { papel = "authenticated", aal = "aal1" } = {}) => {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(uid ? { sub: uid, role: papel, aal } : { role: papel })]);
  await db.exec(`set role ${papel}`);
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
};
/* a função do servidor: conexão privilegiada com os claims do usuário (como o index.ts faz) */
const srv = (db, uid, sql, params = [], aal = "aal1") => com(db, uid, sql, params, { papel: "service_role", aal });
const msg = async (p) => { try { await p; } catch (e) { return String(e.message) + " " + (e.code || ""); } return null; };
const casa = async (db) => (await db.query("select id from public.espacos where casa_de = $1", [R])).rows[0].id;
const iniciar = (db, uid, esp, hash = H1, tam = 1000, aal = "aal1") => srv(db, uid, "select * from public.arq_iniciar($1, 'memorias', 'jpg', 'image/jpeg', $2, $3, '2025-07-14 09:30:05', 'exif', 4032, 3024, null)", [esp, tam, hash], aal);

test("075 (texto): aditiva, preserva a captura original e altera só a data da memória", { skip: pular && !process.env.CI }, () => {
  assert.match(S75, /\nbegin;[\s\S]*\ncommit;/);
  assert.match(S75, /alter table public\.mem_midias/);
  assert.match(S75, /update public\.mem_midias set memoria_em = p_data/);
  assert.doesNotMatch(S75, /update public\.arquivos set capturado_em/);
  assert.match(S75, /set search_path = ''/);
  assert.match(S75, /grant execute on function public\.arq_corrigir_data\(uuid, timestamp\) to authenticated/);
  assert.doesNotMatch(S75, /grant update \([^;]*memoria_em/);
});
test("074 (texto): uma transação, aditiva, funções com search_path vazio, nada para anon, catálogo", { skip: pular && !process.env.CI }, () => {
  assert.match(S74, /\nbegin;[\s\S]*\ncommit;/);
  const s = S74.replace(/--.*$/gm, "");
  assert.ok(!/(insert into|update|delete from)\s+public\.(mercados|registros|pessoal|lugares|espacos|membros|notas|compras|inbox_)/i.test(s), "não mexe em tabela existente");
  for (const f of [...s.matchAll(/create or replace function (public\.[a-z_]+)\(/g)]) {
    const i = s.indexOf(f[0]), corpo = s.slice(i, s.indexOf("$$;", s.indexOf("$$", i + 40)) + 3);
    assert.match(corpo, /set search_path = ''/, f[1] + " sem search_path vazio");
  }
  for (const g of s.matchAll(/\bgrant\s[^;]*?\sto\s+([^;]+);/gi)) assert.ok(!/\b(anon|public)\b/i.test(g[1]), "grant para anon ou public: " + g[0]);
});

test("Rayner e Fernanda: envio, conclusão, leitura, edição e lixeira no espaço Casa; quem é de fora não", { skip: pular }, async () => {
  const db = await banco(), esp = await casa(db);
  assert.equal((await com(db, F, "select public.mem_espaco_casa() as e"))[0].e, esp, "a Fernanda acha o espaço Casa");
  assert.equal((await com(db, X, "select public.mem_espaco_casa() as e"))[0].e, null);
  const [a] = await iniciar(db, F, esp);
  assert.equal(a.existente, false);
  assert.equal((await com(db, R, "select count(*)::int n from public.arquivos"))[0].n, 0, "envio em andamento da Fernanda não aparece para o Rayner");
  assert.equal((await com(db, F, "select count(*)::int n from public.arquivos"))[0].n, 1, "mas aparece para ela");
  const [mo] = await com(db, R, "insert into public.mem_momentos (espaco_id, titulo, data, pessoas) values ($1, 'Praia', '2025-07-14', '{Olivia}') returning id", [esp]);
  await srv(db, F, "select public.arq_concluir($1, '{Olivia}', $2)", [a.id, mo.id]);
  assert.equal((await com(db, R, "select estado from public.arquivos"))[0].estado, "pronto");
  assert.equal((await com(db, R, "select momento_id from public.mem_midias"))[0].momento_id, mo.id);
  await com(db, R, "update public.mem_midias set favorito = true, legenda = 'Primeiro mergulho' where arquivo_id = $1", [a.id]);
  assert.equal((await com(db, F, "select favorito from public.mem_midias"))[0].favorito, true, "favorito compartilhado");
  const [al] = await com(db, F, "insert into public.mem_albuns (espaco_id, nome) values ($1, 'Olivia') returning id", [esp]);
  await com(db, F, "insert into public.mem_album_itens (album_id, arquivo_id, espaco_id) values ($1, $2, $3)", [al.id, a.id, esp]);
  for (const t of ["arquivos", "mem_midias", "mem_momentos", "mem_albuns", "mem_album_itens"]) {
    assert.equal((await com(db, X, `select count(*)::int n from public.${t}`))[0].n, 0, "de fora não lê " + t);
    assert.ok(await msg(com(db, null, `select * from public.${t}`, [], { papel: "anon" })), "anon não lê " + t);
  }
  assert.ok(await msg(com(db, X, "insert into public.mem_momentos (espaco_id, titulo) values ($1, 'x')", [esp])), "de fora não cria momento");
  assert.ok(await msg(com(db, X, "select public.arq_lixeira($1, true)", [a.id])), "de fora não manda para a lixeira");
  await com(db, F, "select public.arq_lixeira($1, true)", [a.id]);
  const [l] = await com(db, R, "select excluido_em is not null as lx, excluido_por from public.arquivos");
  assert.ok(l.lx); assert.equal(l.excluido_por, F);
  await com(db, R, "select public.arq_lixeira($1, false)", [a.id]);
  assert.equal((await com(db, F, "select excluido_em from public.arquivos"))[0].excluido_em, null, "o Rayner restaura o que a Fernanda excluiu");
  await com(db, F, "update public.mem_midias set titulo = 'Primeiro passeio', descricao = 'Um dia especial' where arquivo_id = $1", [a.id]);
  await com(db, F, "select public.arq_corrigir_data($1, '2024-12-25 10:00:00')", [a.id]);
  assert.deepEqual(Object.values((await com(db, R, "select titulo, descricao, memoria_em::text from public.mem_midias"))[0]), ["Primeiro passeio", "Um dia especial", "2024-12-25 10:00:00"], "metadados da memória são compartilhados");
  await com(db, F, "select public.arq_corrigir_data($1, '2024-12-25 11:00:00')", [a.id]);
  assert.deepEqual(Object.values((await com(db, R, "select capturado_em::text c, origem_data o from public.arquivos"))[0]), ["2025-07-14 09:30:05", "exif"], "a captura original não muda");
  assert.equal((await com(db, R, "select memoria_em::text from public.mem_midias"))[0].memoria_em, "2024-12-25 11:00:00", "a correção altera somente a data da memória");
  await com(db, F, "select public.arq_corrigir_data($1, null)", [a.id]);
  assert.equal((await com(db, R, "select memoria_em from public.mem_midias"))[0].memoria_em, null, "é possível limpar a data manual");
  assert.ok(/data_invalida/.test(await msg(com(db, F, "select public.arq_corrigir_data($1, '2999-01-01 00:00:00')", [a.id]))));
  assert.ok(/sem_permissao/.test(await msg(com(db, X, "select public.arq_corrigir_data($1, '2024-12-25 10:00:00')", [a.id]))));
  assert.ok(/fora_da_lixeira/.test(await msg(srv(db, R, "select public.arq_apagar_linha($1)", [a.id]))), "só apaga de vez o que está na lixeira");
  await com(db, R, "select public.arq_lixeira($1, true)", [a.id]);
  await srv(db, F, "select public.arq_apagar_linha($1)", [a.id]);
  assert.equal((await com(db, R, "select count(*)::int n from public.mem_album_itens"))[0].n, 0, "excluir de vez tira dos álbuns em cascata");
});

test("o site não escreve em arquivos nem executa as funções do servidor; MFA exigida de quem a ativou", { skip: pular }, async () => {
  const db = await banco(), esp = await casa(db);
  assert.ok(await msg(com(db, R, "insert into public.arquivos (espaco_id, criado_por, modulo, ext, tipo, tamanho, hash) values ($1, $2, 'memorias', 'jpg', 'image/jpeg', 1, $3)", [esp, R, H1])));
  assert.ok(await msg(com(db, R, "select * from public.arq_iniciar($1, 'memorias', 'jpg', 'image/jpeg', 1, $2, null, 'arquivo', null, null, null)", [esp, H1])), "authenticated não executa arq_iniciar");
  const [a] = await iniciar(db, R, esp);
  await srv(db, R, "select public.arq_concluir($1, '{}', null)", [a.id]);
  assert.ok(await msg(com(db, R, "update public.arquivos set estado = 'enviando'")), "nem altera o estado");
  assert.ok(await msg(com(db, R, "insert into public.mem_midias (arquivo_id, espaco_id) values ($1, $2)", [a.id, esp])), "a mídia só nasce na conclusão");
  assert.ok(/sem_permissao/.test(await msg(iniciar(db, X, esp))), "de fora não inicia envio");
  await db.exec(`insert into public.membros (membro, dono) values ('${M}', '${R}');`);
  assert.ok(/mfa_exigida/.test(await msg(iniciar(db, M, esp, H2))), "quem tem MFA precisa da 2ª etapa");
  assert.equal((await iniciar(db, M, esp, H2, 5, "aal2")).length, 1);
});

test("duplicado: mesmo hash e tamanho pronto no espaço devolve o existente; envio em andamento é retomado; hash igual com tamanho diferente é outro", { skip: pular }, async () => {
  const db = await banco(), esp = await casa(db);
  const [a] = await iniciar(db, R, esp);
  await srv(db, R, "select public.arq_upload($1, 'up-1')", [a.id]);
  const [b] = await iniciar(db, R, esp);
  assert.deepEqual([b.id, b.existente, b.upload_id], [a.id, false, "up-1"], "o mesmo envio volta para retomar");
  const [c] = await iniciar(db, F, esp);
  assert.notEqual(c.id, a.id, "envio em andamento de outra pessoa não é compartilhado");
  await srv(db, R, "select public.arq_concluir($1, '{}', null)", [a.id]);
  const [d] = await iniciar(db, F, esp);
  assert.deepEqual([d.id, d.existente], [a.id, true], "já pronto: não sobe de novo");
  const [e] = await iniciar(db, F, esp, H1, 999);
  assert.notEqual(e.id, a.id);
  assert.ok(/sem_permissao/.test(await msg(srv(db, F, "select public.arq_upload($1, 'x')", [a.id]))), "não mexe no envio de outro");
});

test("momento: lugar só do mesmo espaço e nunca casa/trabalho; momento de outro espaço não é aceito; vencidos da lixeira em 30 dias", { skip: pular }, async () => {
  const db = await banco(), esp = await casa(db);
  const pes = (await db.query("select id from public.espacos where dono = $1 and tipo = 'pessoal'", [R])).rows[0].id;
  const lug = async (e, tipo) => (await com(db, R, "insert into public.lugares (espaco_id, nome, tipo, lat, lon, precisao, origem) values ($1, 'L', $2, -23.5, -46.6, 'exata', 'manual') returning id", [e, tipo]))[0].id;
  const lv = await lug(esp, "viagem"), lc = await lug(esp, "casa"), lp = await lug(pes, "viagem");
  await com(db, R, "insert into public.mem_momentos (espaco_id, titulo, lugar_id, mostrar_no_mapa) values ($1, 'Viagem', $2, true)", [esp, lv]);
  assert.ok(/lugar_invalido/.test(await msg(com(db, R, "insert into public.mem_momentos (espaco_id, titulo, lugar_id) values ($1, 'Casa', $2)", [esp, lc]))));
  assert.ok(/lugar_invalido/.test(await msg(com(db, R, "insert into public.mem_momentos (espaco_id, titulo, lugar_id) values ($1, 'Outro', $2)", [esp, lp]))));
  assert.equal((await com(db, R, "select mostrar_no_mapa from public.mem_momentos where titulo = 'Viagem'"))[0].mostrar_no_mapa, true);
  assert.equal((await com(db, R, "insert into public.mem_momentos (espaco_id, titulo) values ($1, 'Sem mapa') returning mostrar_no_mapa", [esp]))[0].mostrar_no_mapa, false, "mapa desligado por padrão");
  const [mp] = await com(db, R, "insert into public.mem_momentos (espaco_id, titulo) values ($1, 'Pessoal') returning id", [pes]);
  const [a] = await iniciar(db, R, esp);
  assert.ok(/momento_invalido/.test(await msg(srv(db, R, "select public.arq_concluir($1, '{}', $2)", [a.id, mp.id]))));
  await srv(db, R, "select public.arq_concluir($1, '{}', null)", [a.id]);
  await com(db, R, "select public.arq_lixeira($1, true)", [a.id]);
  assert.equal((await srv(db, R, "select * from public.arq_vencidos($1)", [esp])).length, 0);
  await db.query("update public.arquivos set excluido_em = now() - interval '31 days'");
  assert.equal((await srv(db, R, "select * from public.arq_vencidos($1)", [esp])).length, 1);
  assert.equal((await com(db, R, "update public.mem_momentos set espaco_id = $1 where titulo = 'Viagem' returning id", [pes]).catch((e) => e.message)), "espaco_imutavel");
});

test("catálogo da auditoria e trava \"mfa\" nas 5 tabelas; reexecutar não duplica", { skip: pular }, async () => {
  const db = await banco();
  const cat = (await db.query("select tabela from public.seguranca_catalogo where origem = '074' order by tabela")).rows.map((r) => r.tabela);
  assert.deepEqual(cat, ["arquivos", "mem_album_itens", "mem_albuns", "mem_midias", "mem_momentos"]);
  const mfa = (await db.query("select tablename from pg_policies where policyname = 'mfa' and tablename in ('arquivos','mem_momentos','mem_midias','mem_albuns','mem_album_itens')")).rows;
  assert.equal(mfa.length, 5);
});

test("114: mem_pessoa_trocar renomeia, junta sem repetir e tira, em fotos e momentos; casa protegida; quem é de fora, anon e sem a 2ª etapa não", { skip: pular }, async () => {
  const db = await banco(), esp = await casa(db);
  try {
    const m = (await com(db, R, "insert into public.mem_momentos (espaco_id, titulo, pessoas) values ($1, 'Festa', '{Vó Maria,Olivia,Vovó Maria}') returning id", [esp]))[0].id;
    const a = (await iniciar(db, R, esp))[0].id; await srv(db, R, "select public.arq_concluir($1, '{Vó Maria,Tio Zé}', null)", [a]);
    const troca = (uid, de, para, opc) => com(db, uid, "select public.mem_pessoa_trocar($1, $2, $3) r", [esp, de, para], opc);
    const foto = async () => (await db.query("select pessoas from public.mem_midias where arquivo_id = $1", [a])).rows[0].pessoas, mom = async () => (await db.query("select pessoas from public.mem_momentos where id = $1", [m])).rows[0].pessoas;
    assert.match(await msg(troca(X, ["Tio Zé"], "Tio")), /sem_permissao/); assert.match(await msg(troca(null, ["Tio Zé"], "Tio", { papel: "anon" })), /permission denied/);
    assert.match(await msg(troca(R, ["Olívia"], "Bebê")), /pessoa_da_casa/); assert.match(await msg(troca(R, ["Tio Zé"], "  ")), /nome_invalido/); assert.match(await msg(troca(R, [], "Tio")), /nome_invalido/); assert.match(await msg(troca(R, ["Tio Zé"], "x".repeat(41))), /nome_invalido/);
    assert.deepEqual(await foto(), ["Vó Maria", "Tio Zé"], "nada mudou nas recusas");
    assert.deepEqual((await troca(F, ["Vó Maria"], "Vovó Maria"))[0].r, { midias: 1, momentos: 1 }, "a Fernanda edita");
    assert.deepEqual(await foto(), ["Vovó Maria", "Tio Zé"]); assert.deepEqual(await mom(), ["Vovó Maria", "Olivia"], "juntou sem repetir, na ordem");
    await troca(R, ["Tio Zé"], null); await troca(R, ["Vovó Maria"], null); assert.deepEqual(await foto(), []); assert.deepEqual(await mom(), ["Olivia"]);
    await db.query("insert into public.membros (membro, dono) values ($1, $2)", [M, R]);
    assert.match(await msg(troca(M, ["Tio Zé"], "Tio")), /sem_permissao/, "sem a 2ª etapa não"); assert.equal(await msg(troca(M, ["Tio Zé"], "Tio", { aal: "aal2" })), null);
  } finally { await db.close(); }
});

test("115: mem_pessoas_marcar acrescenta e tira em várias fotos sem trocar o resto; passou de 20 = nada muda; quem é de fora, anon e sem a 2ª etapa não", { skip: pular }, async () => {
  const db = await banco(), esp = await casa(db);
  try {
    const nova = async (h, pes) => { const a = (await iniciar(db, R, esp, h))[0].id; await srv(db, R, "select public.arq_concluir($1, $2, null)", [a, pes]); return a; };
    const muitos = Array.from({ length: 20 }, (_, i) => "P" + i), a = await nova("a".repeat(64), ["Olivia"]), b = await nova("b".repeat(64), ["Tia", "Olivia"]), c = await nova("c".repeat(64), muitos);
    const marcar = async (uid, ids, por, tirar, opc) => (await com(db, uid, "select public.mem_pessoas_marcar($1, $2, $3, $4) n", [esp, ids, por, tirar], opc))[0].n;
    const pes = async (i) => (await db.query("select pessoas from public.mem_midias where arquivo_id = $1", [i])).rows[0].pessoas;
    assert.equal(await marcar(F, [a, b], ["Tia", "Vovó"], []), 2); assert.deepEqual(await pes(a), ["Olivia", "Tia", "Vovó"]); assert.deepEqual(await pes(b), ["Tia", "Olivia", "Vovó"]); assert.deepEqual(await pes(c), muitos, "só as escolhidas");
    assert.equal(await marcar(R, [a, b], ["Vovó"], []), 0, "quem já estava não conta");
    assert.match(await msg(marcar(R, [a, c], ["Novo"], [])), /23514/); assert.deepEqual(await pes(a), ["Olivia", "Tia", "Vovó"], "tudo ou nada");
    assert.equal(await marcar(R, [a, b], [], ["Tia", "tia", "Vovó"]), 2); assert.deepEqual([await pes(a), await pes(b)], [["Olivia"], ["Olivia"]]); await marcar(R, [a], [], ["Olivia"]); assert.deepEqual(await pes(a), []);
    for (const [ids, por, tirar] of [[[], ["X"], []], [[a], [], []], [[a], [" X"], []], [[a], [""], []], [[a], ["x".repeat(41)], []], [[a], [null], []], [[a], [], [null]]]) assert.match(await msg(marcar(R, ids, por, tirar)), /entrada_invalida/);
    assert.match(await msg(marcar(X, [a], ["X"], [])), /sem_permissao/); assert.match(await msg(marcar(null, [a], ["X"], [], { papel: "anon" })), /permission denied/);
    await db.query("insert into public.membros (membro, dono) values ($1, $2)", [M, R]); assert.match(await msg(marcar(M, [a], ["X"], [])), /sem_permissao/);
  } finally { await db.close(); }
});
