// Plano de excelência, Lote 1 (22/12/2026): confiança. Papel seguro quando a leitura falha, fila sem internet que nunca descarta em silêncio, registro finalizado calado
// também no servidor, backup do servidor por todas as tabelas do catálogo (105) e falhas do aparelho da casa. Dados fictícios; o banco é um Postgres de verdade (PGlite).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { agendaAviso } from "../supabase/functions/garmin/nucleo_agenda.js";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const APP = ler("js/app.js"), G = ler("supabase/functions/garmin/index.ts"), S105 = ler("supabase/105_backup_completo_e_erros_da_casa.sql");
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const pular = !PGlite;
test("no CI o PGlite está instalado", () => { if (process.env.CI) assert.ok(PGlite); });

/* ---------- papel ---------- */
test("papel: leitura certa decide; leitura com erro nunca vira dono; vale o último papel confirmado neste aparelho", () => {
  assert.deepEqual(N.papelDe({ data: [], error: null }, "r"), { papel: "dono", dono: "r", confirmado: true });
  assert.deepEqual(N.papelDe({ data: [{ dono: "r" }], error: null }, "f"), { papel: "casa", dono: "r", confirmado: true });
  for (const ruim of [{ data: null, error: { message: "x" } }, { error: "rede" }, {}, null, { data: null }]) {
    assert.equal(N.papelDe(ruim, "f", null), null, "sem papel guardado: ninguém entra");
    assert.equal(N.papelDe(ruim, "f", "{lixo"), null);
    assert.deepEqual(N.papelDe(ruim, "f", JSON.stringify({ papel: "casa", dono: "r" })), { papel: "casa", dono: "r", confirmado: false });
    assert.deepEqual(N.papelDe(ruim, "r", JSON.stringify({ papel: "dono", dono: "outro" })), { papel: "dono", dono: "r", confirmado: false }, "o dono é sempre a própria conta");
  }
  assert.doesNotMatch(APP, /PAPEL=m\.data/, "a regra antiga (erro = dono) não volta");
  assert.match(APP, /"rac-papel:"\+id/, "guardado por conta");
});

/* ---------- fila ---------- */
function montarFila({ inicio = [], online = true, conta = "u1" } = {}) {
  const ini = APP.indexOf('  var FILA_LS="rac-fila";'), fim = APP.indexOf('  window.addEventListener("online",processarFila);');
  const loja = { "rac-fila": JSON.stringify(inicio) }, banco = [], erros = []; let responder = () => ({ error: null }), n = 0;
  const q = (t) => { const op = { t }; const b = { insert(d) { op.acao = "insert"; op.dados = d; return b; }, upsert(d) { op.acao = "upsert"; op.dados = d; return b; }, update(d) { op.acao = "update"; op.dados = d; return b; }, delete() { op.acao = "delete"; return b; }, eq(_, id) { op.id = id; return b; },
    then(ok, er) { return Promise.resolve().then(() => { const r = responder(op); if (!r.error) banco.push(op); return r; }).then(ok, er); } }; return b; };
  const ctx = vm.createContext({ NUCLEO: N, SB: { from: q }, EU: { id: conta }, PAPEL: "dono", navigator: { onLine: online }, window: {}, Promise, JSON, Object, String, Date, Math, Error,
    localStorage: { getItem: (k) => loja[k] ?? null, setItem: (k, v) => { if (ctx.cheio) throw new Error("quota"); loja[k] = v; } },
    lerLS: null, gravarLS: (k, v) => { try { ctx.localStorage.setItem(k, v); return true; } catch { return false; } },
    syncSelo() {}, logErro: (o, e) => erros.push(o + ": " + e.message), $: () => null, precisa: () => Promise.resolve(), capArqDel() {}, h: () => ({ appendChild() {}, setAttribute() {}, getAttribute() {} }), document: { body: { appendChild() {} } } });
  vm.runInContext(APP.slice(ini, fim) + ";this.novoId=function(){return 'f'+(++this.__n||(this.__n=1))};this.f={bancoOuFila:bancoOuFila,processarFila:processarFila,filaLer:filaLer,filaRetomar:filaRetomar,filaRetidas:filaRetidas}", ctx);
  return { ctx, f: ctx.f, banco, erros, fila: () => JSON.parse(loja["rac-fila"]), quando: (r) => { responder = r; }, espera: async () => { for (let i = 0; i < 60; i++) await new Promise((ok) => setImmediate(ok)); }, ctxN: n };
}
const item = (id, nome) => ({ t: "lista", acao: "insert", dados: [{ id, tipo: "compra", item: nome }] });

test("fila: recusa do banco fica retida (sem reter), para depois de 3 tentativas, volta com Tentar de novo e sobe", async () => {
  const m = montarFila({ inicio: [item("a", "Leite"), item("b", "Pão")] });
  m.quando((op) => (op.dados[0].id === "a" ? { error: { message: "violates check constraint" } } : { error: null }));
  for (let i = 0; i < 3; i++) { m.f.processarFila(); await m.espera(); }
  assert.deepEqual(m.banco.map((o) => o.dados[0].id), ["b"], "a que deu certo subiu uma vez só");
  assert.equal(m.fila().length, 1); assert.equal(m.fila()[0].parada, true); assert.equal(m.f.filaRetidas().length, 1);
  const antes = m.erros.length; m.f.processarFila(); await m.espera(); assert.equal(m.erros.length, antes, "parada não insiste");
  m.quando(() => ({ error: null })); m.f.filaRetomar(() => true); await m.espera();
  assert.deepEqual(m.fila(), []); assert.deepEqual(m.banco.map((o) => o.dados[0].id), ["b", "a"]);
});

test("fila: o que altera uma linha espera a inclusão dela; alteração feita durante o envio não se perde; outra conta espera", async () => {
  const m = montarFila({ inicio: [item("a", "Leite"), { t: "lista", acao: "update", id: "a", dados: { feito: true } }, { ...item("z", "De outra pessoa"), conta: "u2" }] });
  m.quando((op) => (op.acao === "insert" ? { error: { message: "Failed to fetch" } } : { error: null }));
  m.f.processarFila(); await m.espera();
  assert.deepEqual(m.banco, [], "o update não roda antes do insert (não acharia a linha e sumiria)"); assert.equal(m.fila().length, 3);
  let uma = true;
  m.quando(() => { if (uma) { uma = false; m.ctx.navigator.onLine = false; m.f.bancoOuFila(item("n", "Novo")); m.ctx.navigator.onLine = true; } return { error: null }; });
  m.f.processarFila(); await m.espera();
  assert.deepEqual(m.banco.map((o) => o.acao), ["insert", "update"]);
  assert.deepEqual(m.fila().map((o) => o.dados[0].id), ["z", "n"], "a de outra conta e a que entrou no meio continuam guardadas");
});

test("fila: resposta perdida (a linha já está lá) conta como salva; aparelho sem espaço avisa em vez de fingir que guardou", async () => {
  const m = montarFila({ inicio: [item("a", "Leite")] });
  m.quando(() => ({ error: { message: 'duplicate key value violates unique constraint "lista_pkey"' } }));
  m.f.processarFila(); await m.espera(); assert.deepEqual(m.fila(), []); assert.deepEqual(m.erros, []);
  assert.equal(N.filaJaSalvo({ fid: "1", acao: "insert", dados: { id: "x" } }, { message: 'duplicate key value violates unique constraint "outra_unica"' }), false, "duplicidade de outra regra não é sucesso");
  const c = montarFila({ online: false }); c.ctx.cheio = true;
  await assert.rejects(c.f.bancoOuFila(item("a", "Leite")), /sem espaço/);
});

test("fila: edição online de uma linha que ainda espera entra atrás, não passa na frente", async () => {
  const m = montarFila({ inicio: [{ ...item("a", "Leite"), fid: "1", parada: true, tent: 3, erro: "x" }] }); m.ctx.setTimeout = setTimeout;
  const r = await m.f.bancoOuFila({ t: "lista", acao: "update", id: "a", dados: { feito: true } }); await m.espera();
  assert.equal(r.enfileirado, true); assert.deepEqual(m.banco, []); assert.equal(m.fila().length, 2);
});
test("fila: a descrição diz o que era, em português", () => {
  assert.equal(N.filaDescreve(item("a", "Leite")).titulo, "Lista: incluir “Leite”");
  assert.equal(N.filaDescreve({ t: "registros", acao: "delete", id: "1" }).titulo, "Registro: excluir");
});

/* ---------- servidor ---------- */
test("registro finalizado ou arquivado não avisa no servidor, com a mesma regra do site", () => {
  const av = (dados) => agendaAviso({ hoje: "2026-12-12", pessoal: { ultimoBackup: "2026-12-12" }, regs: [{ id: 2, quem: "eddie", tipo: "consulta", data: "2026-12-01", titulo: "Retorno", proxima: "2026-12-13", dados }, { id: 1, quem: "eddie", tipo: "consulta", data: "2026-06-01", titulo: "Antiga", proxima: "2026-12-13", dados: {} }] }).map((e) => e.t);
  for (const e of ["resolvido", "arquivado"]) assert.deepEqual(av({ cicloVida: { estado: e } }), [], "fechado não avisa, nem ressuscita o anterior do mesmo tipo");
  for (const d of [null, {}, { cicloVida: {} }, { cicloVida: { estado: "ativo" } }]) assert.deepEqual(av(d), ["Eddie: Retorno"]);
  assert.match(G, /todasAsLinhas\(\(de, ate\) => adm\.from\("registros"\)/, "a agenda lê todas as páginas");
});

test("backup do servidor: lista do catálogo, incompleto não toma o lugar do bom, e o avulso usa o mesmo caminho", () => {
  const b = G.slice(G.indexOf("async function backupSemanal"), G.indexOf("async function rotina("));
  assert.match(b, /rpc\("rac_backup_tabelas"/); assert.match(b, /rpc\("rac_backup_ler"/); assert.match(b, /backup incompleto; o de hoje/);
  assert.doesNotMatch(b, /\["pessoal", "registros"/, "a lista fixa não volta");
  assert.match(G, /corpoRotina\?\.tipo === "backup"/);
});

/* ---------- Postgres ---------- */
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333";
const E1 = "aaaaaaaa-0000-4000-8000-000000000001", E2 = "aaaaaaaa-0000-4000-8000-000000000002", E3 = "aaaaaaaa-0000-4000-8000-000000000003";
async function banco() {
  const db = await PGlite.create();
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to authenticated, service_role;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$;
    create function public.rac_rotina_ok(segredo text) returns boolean language sql security definer as $$ select segredo = 'senha-teste' $$;
    create function public.rac_aal_ok() returns boolean language sql stable as $$ select coalesce(nullif(current_setting('t.aal', true), ''), 'ok') = 'ok' $$;
    create table public.membros (membro uuid primary key, dono uuid); insert into public.membros values ('${F}', '${R}');
    create table public.erros (id bigint generated always as identity primary key, user_id uuid not null, quando timestamptz not null default now(), origem text not null, mensagem text not null, detalhe jsonb, aparelho text);
    create table public.seguranca_catalogo (tabela text primary key, backup boolean);
    create table public.espacos (id uuid primary key, tipo text, dono uuid);
    insert into public.espacos values ('${E1}', 'pessoal', '${R}'), ('${E2}', 'compartilhado', '${R}'), ('${E3}', 'pessoal', '${F}');
    create table public.pessoal (user_id uuid, chave text, valor jsonb, primary key (user_id, chave));
    insert into public.pessoal values ('${R}', 'mba', '1'), ('${R}', 'atalho', '{"hash":"h"}'), ('${R}', 'googleMaps', '"k"'), ('${F}', 'mba', '2');
    create table public.mf_contas (id int primary key, dono uuid); insert into public.mf_contas values (1, '${R}'), (2, '${X}');
    create table public.radar_candidatos (id int primary key, dono uuid, page_token text); insert into public.radar_candidatos values (1, '${R}', 'segredo');
    create table public.captura_itens (id int primary key, espaco_id uuid, criado_por uuid); insert into public.captura_itens values (1, '${E1}', '${R}'), (2, '${E2}', '${F}'), (3, '${E3}', '${F}');
    create table public.mem_midias (arquivo_id int primary key, espaco_id uuid); insert into public.mem_midias values (1, '${E2}'), (2, '${E3}');
    create table public.lugares (id int primary key, espaco_id uuid, criado_por uuid, tipo text); insert into public.lugares values (1, '${E2}', '${F}', 'mercado'), (2, '${E2}', '${F}', 'trabalho'), (3, '${E2}', '${R}', 'casa');
    create table public.garmin_dia (user_id uuid, data date, primary key (user_id, data)); insert into public.garmin_dia select '${R}', date '2020-01-01' + n from generate_series(0, 1499) n;
    create table public.sem_dono (id int primary key); create table public.localidades_estados (id int primary key); create table public.fora (id int primary key, user_id uuid);
    insert into public.seguranca_catalogo values ('pessoal', true), ('mf_contas', true), ('radar_candidatos', true), ('captura_itens', true), ('mem_midias', true), ('lugares', true), ('espacos', true), ('garmin_dia', true), ('sem_dono', true), ('localidades_estados', true), ('nao_criada', true), ('fora', false);
    revoke all on all tables in schema public from anon, authenticated, service_role;`);
  await db.exec(S105); await db.exec(S105);
  return db;
}
const como = async (db, papel, sql, p = [], uid = "") => { await db.query("select set_config('t.uid', $1, false)", [uid]); await db.exec("set role " + papel); try { return (await db.query(sql, p)).rows; } finally { await db.exec("reset role"); } };
const falha = async (p) => { try { await p; return null; } catch (e) { return e.code + " " + e.message; } };
const LER = "select public.rac_backup_ler($1, $2, $3) as l";
const linhas = async (db, t, uid = R, s = "senha-teste") => (await como(db, "service_role", LER, [s, uid, t]))[0].l;

test("105 · só o servidor com a senha da rotina lê; e só as linhas do dono", { skip: pular }, async () => {
  const db = await banco();
  assert.deepEqual((await como(db, "service_role", "select public.rac_backup_tabelas('senha-teste') as l"))[0].l, ["captura_itens", "espacos", "garmin_dia", "lugares", "mem_midias", "pessoal", "radar_candidatos", "sem_dono"]);
  for (const papel of ["anon", "authenticated"]) {
    assert.match(await falha(como(db, papel, "select public.rac_backup_tabelas('senha-teste')", [], R)), /^42501/);
    assert.match(await falha(como(db, papel, LER, ["senha-teste", R, "pessoal"], R)), /^42501/);
  }
  assert.match(await falha(linhas(db, "pessoal", R, "errada")), /não autorizada/); assert.match(await falha(linhas(db, "pessoal", R, null)), /não autorizada/);
  assert.match(await falha(linhas(db, "fora")), /fora do catálogo/); assert.match(await falha(linhas(db, "membros")), /fora do catálogo/); assert.match(await falha(linhas(db, "pessoal; drop table x")), /fora do catálogo/);
  assert.match(await falha(linhas(db, "sem_dono")), /sem coluna de dono/); assert.match(await falha(linhas(db, "pessoal", F)), /sem backup próprio/);
  assert.match(await falha(como(db, "service_role", "select * from public.mf_contas")), /^42501/, "o servidor continua sem ler as Minhas Finanças direto");
  assert.deepEqual((await linhas(db, "pessoal")).map((x) => x.chave), ["mba"], "sem as chaves de acesso");
  assert.match(await falha(linhas(db, "mf_contas")), /fora do catálogo/, "Minhas Finanças não sai pelo servidor"); assert.deepEqual(await linhas(db, "radar_candidatos"), [{ id: 1, dono: R }], "sem page_token");
  assert.deepEqual((await linhas(db, "captura_itens")).map((x) => x.id), [1], "a captura da Fernanda não entra"); assert.deepEqual((await linhas(db, "mem_midias")).map((x) => x.arquivo_id), [1]);
  assert.deepEqual((await linhas(db, "lugares")).map((x) => x.id), [1, 3], "o trabalho da outra pessoa fica de fora"); assert.equal((await linhas(db, "espacos")).length, 2);
});
test("105 · tabela com mais de 1000 linhas vem inteira", { skip: pular }, async () => {
  const db = await banco(), a = await linhas(db, "garmin_dia"); assert.deepEqual([a.length, new Set(a.map((x) => x.data)).size], [1500, 1500]);
});
test("105 · a falha do aparelho da casa chega ao dono, com limite; o dono e quem não entrou não usam este caminho", { skip: pular }, async () => {
  const db = await banco(), REG = "select public.erro_da_casa($1, $2, $3)";
  for (let i = 0; i < 35; i++) await como(db, "authenticated", REG, ["fila", "erro " + i, "iPhone"], F);
  await como(db, "authenticated", REG, ["fila", "x", null], R); await como(db, "authenticated", REG, ["fila", "  ", null], F);
  const l = (await db.query("select user_id, origem from public.erros")).rows;
  assert.equal(l.length, 30); assert.ok(l.every((x) => x.user_id === R && x.origem === "casa: fila"));
  for (const papel of ["anon", "service_role"]) assert.match(await falha(como(db, papel, REG, ["a", "b", null], F)), /^42501/);
  assert.match(APP, /PAPEL==="casa"&&!SIS\.semTabelaErros[\s\S]{0,60}\n\s*Promise\.resolve\(SB\.rpc\("erro_da_casa"/);
});
