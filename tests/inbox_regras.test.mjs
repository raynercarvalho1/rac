// RAC Inbox · regras de e-mail (123): a migration e o repositório num Postgres de verdade (PGlite), o motor (regras.ts), a rotina (rotina.ts) e as operações aplicar_regras e criar_pasta (servico.ts).
// Revisão de 02/01/2027 (testes do fim): mensagem que saiu da entrada em outro aparelho, conta nova, regra pausada no meio, ação que falha sem aviso, domínio amplo demais. Prova: só o dono lê e escreve (com MFA), o site não mexe no que é do servidor; a comparação do banco é igual à da tela (NUCLEO.inbRegraCasa); mensagem devolvida à entrada não é movida de novo; no máximo 3
// tentativas; a primeira regra decide o destino; o aviso some só quando deve; excluir é Lixeira; falha de regra nunca tira o aviso. Tudo fictício: NÃO prova o Supabase, os provedores nem o Deno.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { criarRepositorio } from "../supabase/functions/rac-inbox/repositorio.ts";
import { planejar, aplicarRegras, MAX_TENTATIVAS } from "../supabase/functions/rac-inbox/regras.ts";
import { rodarRotina } from "../supabase/functions/rac-inbox/rotina.ts";
import { atender } from "../supabase/functions/rac-inbox/servico.ts";
import { empacotar, validarPedido } from "../supabase/functions/rac-inbox/contrato.ts";
import { criarWorkerGmail } from "../supabase/functions/rac-inbox/gmail.ts";
import { criarWorkerOutlook } from "../supabase/functions/rac-inbox/outlook.ts";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const pular = !PGlite;
test("no CI o PGlite está instalado: os testes de banco das regras não podem ser pulados", () => { if (process.env.CI) assert.ok(PGlite); });
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333", M = "44444444-4444-4444-8444-444444444444";
const S123 = ler("supabase/123_inbox_regras.sql");

const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
async function banco() {
  const db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key); create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
    insert into auth.users values ('${R}'), ('${F}'), ('${X}'), ('${M}'); insert into auth.mfa_factors values ('${M}', 'verified');
    create schema storage; create table storage.buckets (id text primary key, name text, public boolean default false);
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(`insert into public.membros (membro, dono) values ('${F}', '${R}');`);
  for (const a of ["051_inbox_fundacao", "053_inbox_cabecalhos", "054_inbox_automatico", "101_inbox_marcadores"]) await db.exec(ler("supabase/" + a + ".sql"));
  await db.exec(S123); await db.exec(S123);   // reexecutável
  return db;
}
const sessaoDe = (q) => ({ exec: async (t, p = []) => (await q.query(t, p)).rows, transacao: (f) => (q.transaction ? q.transaction(async (tx) => f(sessaoDe(tx))) : f(sessaoDe(q))) });
async function como(db, papel, uid, sql, params = [], aal = "aal1") {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: papel, aal })]); await db.exec("set role " + papel);
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const codigo = async (p) => { try { await p; } catch (e) { return e.code || String(e.message); } return null; };
const P = (nome, uso) => ({ nome, nome_exibicao: nome, uso, selecionavel: true });
let UID = 0;
async function cenario(db, repo, dono = R, end = "pessoa" + (++UID) + "@icloud.example") {
  const c = (await db.query("insert into public.inbox_contas (dono, provedor, apelido, endereco) values ($1, 'icloud', 'Conta', $2) returning id", [dono, end])).rows[0].id;
  const [ent, arq, lix, prj] = await repo.salvarPastas(dono, c, [P("INBOX", "entrada"), P("Archive", "arquivo"), P("Deleted Messages", "lixo"), P("Projetos", "outra")]);
  await db.query("insert into public.inbox_sincronizacao (dono, conta_id, pasta_id, uidvalidity, uidnext) values ($1, $2, $3, 700, 100000)", [dono, c, ent.id]);
  return { c, ent: ent.id, arq: arq.id, lix: lix.id, prj: prj.id, dono };
}
/* min = minutos a partir de agora em que chegou (negativo = já estava) */
async function chega(db, z, { de = "avisos@loja.example", assunto = "Pedido enviado", mid, min = 0, pasta = z.ent, lida = false } = {}) {
  const uid = ++UID;
  return (await db.query(`insert into public.inbox_mensagens_ref (dono, conta_id, pasta_id, id_externo, uidvalidity, uid, assunto, remetente_endereco, remetente_nome, message_id, lida, recebida_em, criado_em)
    values ($1, $2, $3, $4, 700, $5, $6, $7, 'Loja', $8, $9, now() + $10 * interval '1 minute', now() + $10 * interval '1 minute') returning id, uid`, [z.dono, z.c, pasta, "700:" + uid, uid, assunto, de, mid === undefined ? "<M" + uid + "@x>" : mid, lida, min])).rows[0];
}
const regra = async (db, z, v) => (await como(db, "authenticated", z.dono, `insert into public.inbox_regras (${Object.keys(v).join(", ")}) values (${Object.keys(v).map((_, i) => "$" + (i + 1)).join(", ")}) returning *`, Object.values(v)))[0];
const LOJA = { tipo: "dominio", remetente: "loja.example" };
const recua = (db, id) => db.query("update public.inbox_regras set desde = now() - interval '5 minutes' where id = $1", [id]);

test("123: só o dono lê e grava, com a trava de MFA; a casa, outra conta e anon ficam de fora; o site não grava contagem, erro nem o que já foi feito", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), r = await regra(db, z, { ...LOJA, conta_id: z.c, lida: true });
  assert.equal((await como(db, "authenticated", R, "select * from public.inbox_regras")).length, 1);
  for (const u of [F, X]) assert.equal((await como(db, "authenticated", u, "select * from public.inbox_regras")).length, 0);
  assert.equal(await codigo(como(db, "anon", null, "select * from public.inbox_regras")), "42501"); assert.equal(await codigo(como(db, "anon", null, "select * from public.inbox_regras_feitas")), "42501");
  assert.equal(await codigo(como(db, "authenticated", F, "insert into public.inbox_regras (tipo, remetente, lida) values ('dominio', 'loja.example', true)")), "42501", "a casa não cria regra");
  assert.equal(await codigo(como(db, "authenticated", M, "insert into public.inbox_regras (tipo, remetente, lida) values ('dominio', 'loja.example', true)")), "42501", "MFA ligado e sessão aal1: recusa");
  assert.equal(await codigo(como(db, "authenticated", M, "insert into public.inbox_regras (tipo, remetente, lida) values ('dominio', 'loja.example', true)", [], "aal2")), null);
  for (const s of ["update public.inbox_regras set aplicadas = 9", "update public.inbox_regras set desde = now()", "update public.inbox_regras set ultimo_erro = null", "update public.inbox_regras set dono = '" + X + "'", "insert into public.inbox_regras (tipo, remetente, lida, aplicadas) values ('dominio', 'a.example', true, 3)",
    "insert into public.inbox_regras_feitas (regra_id, chave, conta_id, estado) values ('" + r.id + "', 'id:abc', '" + z.c + "', 'feita')", "delete from public.inbox_regras_feitas", "update public.inbox_regras_feitas set estado = 'feita'", "select public.inbox_regra_norm('a')"]) assert.equal(await codigo(como(db, "authenticated", R, s)), "42501", s);
});

test("123: o banco recusa regra sem sentido ou de outra conta (sem ação, domínio com @, pasta sem conta, pasta de outra conta, 'qualquer' sem assunto)", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), y = await cenario(db, repo), w = await cenario(db, repo, X);
  for (const [v, c] of [[{ ...LOJA }, "23514"], [{ tipo: "dominio", remetente: "a@b.example", lida: true }, "23514"], [{ tipo: "endereco", remetente: "b.example", lida: true }, "23514"], [{ tipo: "endereco", remetente: "A@b.example", lida: true }, "23514"], [{ tipo: "endereco", lida: true }, "23514"],
    [{ tipo: "qualquer", lida: true }, "23514"], [{ tipo: "qualquer", assunto: "ab", lida: true }, "23514"], [{ tipo: "qualquer", assunto: "nota", remetente: "a@b.example", lida: true }, "23514"], [{ ...LOJA, destino: "mover" }, "23514"], [{ ...LOJA, destino: "mover", pasta_id: z.prj }, "23514"],
    [{ ...LOJA, conta_id: z.c, destino: "arquivar", pasta_id: z.prj }, "23514"], [{ ...LOJA, conta_id: z.c, lida: true, pasta_id: z.prj }, "23514"], [{ ...LOJA, conta_id: z.c, destino: "mover", pasta_id: y.prj }, "23503"], [{ ...LOJA, conta_id: w.c, lida: true }, "23503"], [{ ...LOJA, destino: "apagar" }, "23514"]]) assert.equal(await codigo(regra(db, z, v)), c, JSON.stringify(v));
  assert.ok(await regra(db, z, { ...LOJA, conta_id: z.c, destino: "mover", pasta_id: z.prj })); assert.ok(await regra(db, z, { tipo: "qualquer", assunto: "nota fiscal", destino: "arquivar" }));
  await db.query("delete from public.inbox_contas where id = $1", [z.c]); assert.equal((await db.query("select 1 from public.inbox_regras where conta_id is not null")).rows.length, 0, "apagar a conta leva as regras dela");
});

test("a comparação do banco é igual à da tela (NUCLEO.inbRegraCasa): endereço exato, domínio com subdomínios, assunto sem acento nem caixa", { skip: pular }, async () => {
  const db = await banco();
  const regras = [["endereco", "ana@loja.example", null], ["dominio", "loja.example", null], ["dominio", "loja.example", "promoção"], ["qualquer", null, "NOTA FISCAL"], ["qualquer", null, "ção"], ["endereco", "ana@loja.example", " pedido "]];
  const msgs = [["ana@loja.example", "Pedido"], ["ANA@Loja.Example", "PROMOCAO de hoje"], ["x@avisos.loja.example", "Promoção"], ["x@minhaloja.example", "promoção"], ["loja.example@outro.example", "nota fiscal"], [null, "Sua Nota Fiscal nº 3"], ["ana@loja.example", null], ["a@b@loja.example", "PROMOÇÃO ÀÉÎÕÜ"], ["", ""]];
  let sim = 0;
  for (const [t, r, a] of regras) for (const [e, s] of msgs) {
    const b = (await db.query("select public.inbox_regra_casa($1, $2, $3, $4, $5) as ok", [t, r, a, e, s])).rows[0].ok, j = N.inbRegraCasa({ tipo: t, remetente: r, assunto: a }, { endereco: e, assunto: s });
    assert.equal(j, b, JSON.stringify([t, r, a, e, s])); if (b) sim++;
  }
  assert.ok(sim > 8 && sim < regras.length * msgs.length);
});

test("o que fica pendente: só o que chega depois da regra; com 'os que já estão na entrada', também os antigos; outra conta, outra pasta, regra pausada e mensagem velha que volta ficam de fora", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), y = await cenario(db, repo);
  const antiga = await chega(db, z, { min: -3000 }); await chega(db, z, { min: 1, pasta: z.prj });
  const r = await regra(db, z, { ...LOJA, conta_id: z.c, lida: true });
  assert.deepEqual(await repo.regrasPendentes(R, z.c), [], "a que já estava não é tocada");
  const n = await chega(db, z, { min: 1 }); await chega(db, y, { min: 1 }); await chega(db, z, { min: 1, de: "a@outra.example" });
  await db.query("insert into public.inbox_mensagens_ref (dono, conta_id, pasta_id, id_externo, uidvalidity, uid, remetente_endereco, recebida_em, criado_em) values ($1, $2, $3, '700:9999', 700, 9999, 'a@loja.example', now() - interval '20 days', now() + interval '1 minute')", [R, z.c, z.ent]);
  let p = await repo.regrasPendentes(R, z.c); assert.deepEqual(p.map((m) => m.id), [n.id], "a antiga que reaparece no cache não dispara"); assert.equal(p[0].chave, z.c + "|<m" + n.uid + "@x>", "a mesma chave de NUCLEO.inbCatChave");
  assert.deepEqual(await repo.regrasPendentes(R, y.c), []);
  await como(db, "authenticated", R, "update public.inbox_regras set reaplicar_em = '2000-01-01' where id = $1", [r.id]);
  p = await repo.regrasPendentes(R, z.c); assert.ok(p.some((m) => m.id === antiga.id), "o dono pediu também os antigos (o relógio é o do banco)");
  await como(db, "authenticated", R, "update public.inbox_regras set ativa = false where id = $1", [r.id]); assert.deepEqual(await repo.regrasPendentes(R, z.c), []);
  await como(db, "authenticated", R, "update public.inbox_regras set ativa = true, reaplicar_em = null where id = $1", [r.id]);
  await regra(db, z, { ...LOJA, lida: true }); assert.equal((await repo.regrasPendentes(R, y.c)).length, 1, "regra de todas as contas vale na outra");
});

test("registro: a feita não volta, nem se o dono devolver a mensagem à entrada; a que falhou é tentada 3 vezes; reaplicar zera; a contagem e o último erro são do servidor", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), r = await regra(db, z, { ...LOJA, conta_id: z.c, destino: "mover", pasta_id: z.prj, categoria: "fin" }); await recua(db, r.id);
  const m = await chega(db, z, { mid: "<Unica@x>" }), [p] = await repo.regrasPendentes(R, z.c);
  await repo.registrarRegras(R, z.c, p.chave, [{ regra_id: r.id, categoria: "fin", estado: "feita", erro: null }]);
  await db.query("delete from public.inbox_mensagens_ref where id = $1", [m.id]); await chega(db, z, { mid: "<unica@x>" });
  assert.deepEqual(await repo.regrasPendentes(R, z.c), [], "mesmo Message-ID: já tratada");
  let l = (await db.query("select aplicadas, ultimo_erro, ultima_em from public.inbox_regras where id = $1", [r.id])).rows[0]; assert.deepEqual([l.aplicadas, l.ultimo_erro, !!l.ultima_em], [1, null, true]);
  assert.deepEqual(await como(db, "authenticated", R, "select chave, categoria from public.inbox_regras_feitas where categoria is not null"), [{ chave: z.c + "|<unica@x>", categoria: "fin" }]);
  await como(db, "authenticated", R, "update public.inbox_regras_feitas set categoria = null where chave = $1", [p.chave]);
  const b = await chega(db, z), ch = z.c + "|<m" + b.uid + "@x>";
  for (let i = 0; i < MAX_TENTATIVAS; i++) { assert.equal((await repo.regrasPendentes(R, z.c)).length, 1, "tentativa " + i); await repo.registrarRegras(R, z.c, ch, [{ regra_id: r.id, categoria: null, estado: "falhou", erro: "destino_invalido" }]); }
  assert.deepEqual(await repo.regrasPendentes(R, z.c), []); l = (await db.query("select aplicadas, ultimo_erro from public.inbox_regras where id = $1", [r.id])).rows[0]; assert.deepEqual([l.aplicadas, l.ultimo_erro], [1, "destino_invalido"]);
  await db.query("select pg_sleep(0.01)"); await como(db, "authenticated", R, "update public.inbox_regras set reaplicar_em = '2000-01-01' where id = $1", [r.id]); await db.query("update public.inbox_mensagens_ref set criado_em = now() - interval '1 minute'");
  assert.equal((await repo.regrasPendentes(R, z.c)).length, 2, "reaplicar de propósito olha as duas de novo");
  await repo.registrarRegras(R, z.c, ch, [{ regra_id: r.id, categoria: null, estado: "falhou", erro: "acao_recusada" }]); assert.equal((await db.query("select tentativas from public.inbox_regras_feitas where chave = $1", [ch])).rows[0].tentativas, 1);
  await repo.registrarRegras(R, z.c, ch, [{ regra_id: X, categoria: null, estado: "feita", erro: null }]);   // regra apagada no meio: nada acontece
});

/* ---------- o motor ---------- */
const reg = (id, extra = {}) => ({ id, lida: false, estrela: false, categoria: null, destino: null, pasta_id: null, pasta_ok: true, avisar: false, com_erro: false, ...extra });
const MSG = (regras, extra = {}) => ({ id: "m1", pasta_id: "p", uid: 7, lida: false, sinalizada: false, chave: "id:m1", regras, ...extra });
test("planejar: lida e estrela se somam, o destino é o da primeira regra; só fica sem aviso quando a regra lê ou tira da entrada, sem 'avisar mesmo assim' e sem problema", () => {
  const p = planejar(MSG([reg("a", { estrela: true }), reg("b", { destino: "mover", pasta_id: "x" }), reg("c", { destino: "excluir", lida: true })]));
  assert.deepEqual([p.estrela, p.lida, p.destino, p.silenciosa], [true, true, { acao: "mover", pasta_id: "x", regra_id: "b" }, true]);
  for (const [r, s] of [[{ estrela: true }, false], [{ categoria: "fin" }, false], [{ lida: true }, true], [{ destino: "arquivar" }, true], [{ destino: "excluir" }, true], [{ lida: true, avisar: true }, false], [{ lida: true, com_erro: true }, false], [{ destino: "mover", pasta_id: "x", pasta_ok: false }, false]]) assert.equal(planejar(MSG([reg("a", r)])).silenciosa, s, JSON.stringify(r));
});

function workerDe(resp = () => ({ ok: true, dados: {} })) { const ch = []; return { ch, async executar(op, ped) { ch.push([op, ped]); const r = resp(op, ped, ch.length); if (r instanceof Error) throw r; return r; } }; }
const aceita = (op, ped) => op === "marcar_lida" ? { ok: true, dados: { resultado: "aplicada", lida: ped.lida } } : op === "marcar_sinal" ? { ok: true, dados: { resultado: "aplicada", sinalizada: ped.sinalizada } } : op === "mover_mensagem" ? { ok: true, dados: { resultado: "aplicada", destino: { uidvalidity: 900, uid: 1000 + ped.uid } } } : { ok: false, erro: "inesperado_" + op };
const aplicar = (repo, z, w, extra = {}) => aplicarRegras({ dono: R, conta: z.c, credencial: { usuario: "", senha: "" }, worker: w, banco: repo, credencialRecusada: async () => {}, agora: () => 0, prazo: 1, ...extra });

test("aplicar no banco de verdade: estrela, lida e mover na ordem certa, cache e contagens em dia, nada na segunda vez; excluir vai para a Lixeira", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo);
  const a = await regra(db, z, { ...LOJA, conta_id: z.c, estrela: true, ordem: 1 }), b = await regra(db, z, { ...LOJA, conta_id: z.c, lida: true, destino: "mover", pasta_id: z.prj, ordem: 2 }), c = await regra(db, z, { tipo: "qualquer", assunto: "spam demais", destino: "excluir", ordem: 3 });
  for (const r of [a, b, c]) await recua(db, r.id);
  const m = await chega(db, z), s = await chega(db, z, { de: "x@y.example", assunto: "SPAM DEMAIS" }), w = workerDe(aceita), r = await aplicar(repo, z, w);
  assert.deepEqual(r, { tratadas: 2, falhas: 0, restam: 0, parou: null });
  assert.deepEqual(w.ch.filter((x) => x[1].uid === m.uid).map((x) => x[0]), ["marcar_sinal", "marcar_lida", "mover_mensagem"]); assert.equal(w.ch.find((x) => x[0] === "mover_mensagem" && x[1].uid === s.uid)[1].destino, "Deleted Messages");
  const l = (await db.query("select pasta_id, lida, sinalizada from public.inbox_mensagens_ref where message_id = $1", ["<M" + m.uid + "@x>"])).rows; assert.deepEqual(l, [{ pasta_id: z.prj, lida: true, sinalizada: true }]);
  assert.deepEqual((await db.query("select aplicadas from public.inbox_regras order by ordem")).rows.map((x) => x.aplicadas), [1, 1, 1]);
  const w2 = workerDe(aceita); assert.equal((await aplicar(repo, z, w2)).tratadas, 0); assert.equal(w2.ch.length, 0);
});

test("falhas: recusa conta tentativa e não para as outras; credencial, canal e outra ação em andamento param sem contar; resposta incerta conta e para; mensagem que sumiu é ignorada; o prazo interrompe", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), r = await regra(db, z, { ...LOJA, conta_id: z.c, destino: "arquivar" }); await recua(db, r.id);
  await chega(db, z); await chega(db, z);
  const feitas = async () => (await db.query("select count(*)::int as n from public.inbox_regras_feitas")).rows[0].n;
  for (const [erro, parou] of [["autenticacao_recusada", "credencial_invalida"], ["assinatura_invalida", "canal_recusado"], ["uidvalidity_mudou", "uidvalidity_mudou"]]) { const x = await aplicar(repo, z, workerDe(() => ({ ok: false, erro }))); assert.deepEqual([x.tratadas, x.parou], [0, parou]); assert.equal(await feitas(), 0, erro); }
  assert.deepEqual(await aplicar({ ...repo, travar: async (k) => k.startsWith("regras:") }, z, workerDe(aceita)), { tratadas: 0, falhas: 0, restam: 2, parou: "acao_em_andamento" });
  assert.equal((await aplicar({ ...repo, travar: async () => false }, z, workerDe(aceita))).parou, "acao_em_andamento", "outra rodada já está aplicando");
  const inc = await aplicar(repo, z, workerDe(() => new Error("canal_falhou"))); assert.deepEqual([inc.falhas, inc.parou], [1, "acao_incerta"]); assert.equal(await feitas(), 1);
  const rec = await aplicar(repo, z, workerDe(() => ({ ok: false, erro: "acao_recusada" }))); assert.deepEqual([rec.tratadas, rec.falhas, rec.restam, rec.parou], [0, 2, 2, null]);
  const w = workerDe(aceita); let t = 0; const pz = await aplicar(repo, z, w, { agora: () => t++, prazo: 2 }); assert.deepEqual([pz.tratadas, pz.restam, pz.parou], [1, 1, "prazo"]);
});

/* ---------- a rotina: aviso primeiro, ações depois ---------- */
async function rodada(db, repo, z, { worker = workerDe(aceita), quebra = false } = {}) {
  const avisos = [], logs = [], ordem = [];
  const bd = { ...repo, async contasAutomaticas() { return [{ conta: z.c, dono: R, provedor: "icloud", apelido: "Conta", notificar: true, pasta_id: z.ent, falhas: 0, ultima_tentativa_em: null }]; }, async aplicarSync() { return { novas: 0, atualizadas: 0, removidas: 0 }; }, async semMudanca() {}, async estadoConta() {}, async naoLidasEntrada() { return 5; }, ...(quebra ? { regrasPendentes: async () => { throw new Error("x"); } } : {}) };
  const w = { async executar(op, ped, c, o) { if (["estado_pasta", "listar_mensagens"].includes(op)) return { ok: true, dados: { exame: { uidvalidity: 700, uidnext: 100000 }, mensagens_na_pasta: 1, mensagens: [], mais: false, duracao_ms: 1 } }; ordem.push(op); return worker.executar(op, ped, c, o); } };
  const r = await rodarRotina({ banco: bd, cofre: { ler: async () => empacotar("a@icloud.example", "aaaa-bbbb-cccc-dddd"), marcar: async () => {} }, worker: w, aviso: { async enviar(d, m) { ordem.push("aviso"); avisos.push(m); return { aparelhos: 1, enviados: 1, removidas: 0, semChaves: false }; } }, registrar: (e) => logs.push(e) });
  return { r, avisos, logs, ordem };
}
test("rotina: a mensagem que a regra move não avisa; a outra avisa antes das ações, com o selo já descontado; 'avisar mesmo assim' avisa e abre a conta, não a mensagem que saiu", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), r = await regra(db, z, { ...LOJA, conta_id: z.c, destino: "mover", pasta_id: z.prj }); await recua(db, r.id);
  await chega(db, z); const outra = await chega(db, z, { de: "ana@amiga.example", assunto: "Oi" });
  let x = await rodada(db, repo, z); assert.equal(x.avisos.length, 1); assert.match(x.avisos[0].corpo, /^Oi/); assert.ok(x.avisos[0].url.endsWith("/" + outra.id)); assert.equal(x.avisos[0].badge, 4);
  assert.deepEqual(x.ordem, ["aviso", "mover_mensagem"]); assert.equal(x.r.regras, 1); assert.ok(!JSON.stringify(x.logs).includes("loja"), "o registro não leva conteúdo");
  await db.query("update public.inbox_regras set avisar = true"); await chega(db, z);
  x = await rodada(db, repo, z); assert.equal(x.avisos.length, 1); assert.equal(x.avisos[0].url, "./#inbox/" + z.c); assert.equal(x.r.regras, 1);
});
test("rotina: se ler as regras falha, o aviso sai do mesmo jeito; sem regra, nada muda", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo); await chega(db, z);
  const x = await rodada(db, repo, z, { quebra: true }); assert.equal(x.avisos.length, 1); assert.ok(x.logs.some((l) => l.codigo === "regras_indisponiveis")); assert.equal(x.r.regras, undefined);
});

/* ---------- operações do site ---------- */
test("contrato: aplicar_regras leva só a conta; criar_pasta leva só um nome simples", () => {
  assert.ok(validarPedido({ operacao: "aplicar_regras", conta_id: R }).ok); assert.equal(validarPedido({ operacao: "aplicar_regras", conta_id: R, regra_id: R }).erro, "campos_inesperados");
  assert.ok(validarPedido({ operacao: "criar_pasta", conta_id: R, nome: "Ações 2027" }).ok);
  for (const n of ["", " a", "a/b", "a\\b", 'a"b', "50%", "a*", "a\nb", "x".repeat(61), 5]) { assert.equal(validarPedido({ operacao: "criar_pasta", conta_id: R, nome: n }).erro, "nome_pasta_invalido", String(n)); assert.equal(N.inbPedido("criar_pasta", { conta_id: R, nome: n }).erro, "nome_pasta_invalido", "a tela usa a mesma regra"); }
});
const ctx = (repo, worker, provedor = "icloud") => ({ usuario: { id: R, mfaOk: true }, cofre: { ler: async () => empacotar("a@icloud.example", "aaaa-bbbb-cccc-dddd"), marcar: async () => {} }, banco: { ...repo, contaProvedor: async () => ({ provedor, endereco: "a@icloud.example" }) }, worker, registrar: () => {} });
test("aplicar_regras pelo site: devolve só contagens; criar_pasta confere pela listagem (criada, já existia, recusada, incerta e Worker antigo)", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), r = await regra(db, z, { ...LOJA, conta_id: z.c, lida: true }); await recua(db, r.id); await chega(db, z);
  assert.deepEqual(await atender({ operacao: "aplicar_regras", conta_id: z.c }, ctx(repo, workerDe(aceita))), { status: 200, corpo: { ok: true, tratadas: 1, falhas: 0, restam: 0 } });
  const base = [["INBOX", "entrada"], ["Archive", "arquivo"]].map(([nome, uso]) => ({ nome, nome_exibicao: nome, uso, selecionavel: true }));
  const criar = (resp, pastas) => atender({ operacao: "criar_pasta", conta_id: z.c, nome: "Notas" }, ctx(repo, workerDe((op) => op === "criar_pasta" ? resp : { ok: true, dados: { pastas } })));
  const com = [...base, { nome: "Notas", nome_exibicao: "Notas", uso: "outra", selecionavel: true }];
  let x = await criar({ ok: true, dados: { resultado: "criada" } }, com); assert.deepEqual([x.status, x.corpo.pasta.nome, x.corpo.ja_existia], [200, "Notas", false]);
  x = await criar({ ok: false, erro: "acao_recusada" }, com); assert.deepEqual([x.status, x.corpo.ja_existia], [200, true], "recusou porque já existe");
  x = await criar(new Error("canal_falhou"), com); assert.equal(x.status, 200, "incerto, mas a listagem mostra a pasta");
  assert.equal((await criar({ ok: false, erro: "acao_recusada" }, base)).corpo.erro, "pasta_recusada"); assert.equal((await criar({ ok: false, erro: "operacao_divergente" }, base)).corpo.erro, "criar_pasta_indisponivel");
});
test("Gmail e Outlook: criar pasta é UMA chamada de criação, com o nome só no corpo; 4xx é recusa e queda é incerto", async () => {
  for (const [fab, fim, campo] of [[criarWorkerGmail, "labels", "name"], [criarWorkerOutlook, "mailFolders", "displayName"]]) {
    const ch = [], w = (r) => fab({ acesso: "tok", http: async (u, o) => { ch.push([u, o]); if (!r) throw new Error("rede"); return { ok: r < 300, status: r, json: async () => ({}) }; }, banco: {}, dono: R, conta: R });
    assert.deepEqual(await w(201).executar("criar_pasta", { nome: "Ações" }, null), { ok: true, dados: { resultado: "criada" } }); assert.equal(ch.length, 1); assert.ok(ch[0][0].endsWith("/" + fim)); assert.equal(ch[0][1].method, "POST"); assert.equal(JSON.parse(ch[0][1].body)[campo], "Ações");
    assert.equal((await w(409).executar("criar_pasta", { nome: "Ações" }, null)).erro, "acao_recusada"); assert.equal((await w(0).executar("criar_pasta", { nome: "Ações" }, null)).erro, "acao_incerta"); assert.equal((await w(401).executar("criar_pasta", { nome: "A" }, null)).erro, "autenticacao_recusada");
  }
});

/* ---------- achados da revisão (02/01/2027) ---------- */
test("mensagem que já saiu da entrada em outro aparelho: o iCloud diz que não existe, Gmail e Outlook conferem a pasta ANTES; nada é movido, a linha sai do cache e não volta a ser tentada", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), r = await regra(db, z, { ...LOJA, conta_id: z.c, destino: "excluir" }); await recua(db, r.id);
  const linhas = async () => (await db.query("select count(*)::int as n from public.inbox_mensagens_ref")).rows[0].n, feitas = async () => (await db.query("select count(*)::int as n from public.inbox_regras_feitas")).rows[0].n;
  await chega(db, z); assert.deepEqual(await aplicar(repo, z, workerDe(() => ({ ok: false, erro: "mensagem_inexistente" }))), { tratadas: 0, falhas: 0, restam: 0, parou: null }); assert.deepEqual([await linhas(), await feitas()], [0, 0]);
  await chega(db, z); let w = workerDe((op, p) => op === "verificar_mensagem" ? { ok: true, dados: { existe: false, lida: false, sinalizada: false } } : aceita(op, p)); assert.equal((await aplicar(repo, z, w, { conferirPasta: true })).restam, 0); assert.deepEqual(w.ch.map((c) => c[0]), ["verificar_mensagem"]); assert.equal(await linhas(), 0);
  await chega(db, z); w = workerDe((op) => op === "verificar_mensagem" ? { ok: false, erro: "canal_falhou" } : { ok: false, erro: "inesperado" }); assert.equal((await aplicar(repo, z, w, { conferirPasta: true })).parou, "servico_indisponivel"); assert.deepEqual([await linhas(), await feitas(), w.ch.length], [1, 0, 1], "sem conferência não age nem conta tentativa");
  w = workerDe((op, p) => op === "verificar_mensagem" ? { ok: true, dados: { existe: true, lida: false, sinalizada: false } } : aceita(op, p)); assert.equal((await aplicar(repo, z, w, { conferirPasta: true })).tratadas, 1); assert.deepEqual(w.ch.map((c) => c[0]), ["verificar_mensagem", "mover_mensagem"]);
});
test("conta nova: a primeira leitura não dispara a regra de 'Todas as contas' nos e-mails que já estavam nela", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), r = await regra(db, z, { ...LOJA, destino: "excluir" }); await db.query("update public.inbox_regras set desde = now() - interval '90 days' where id = $1", [r.id]);
  await db.query("insert into public.inbox_mensagens_ref (dono, conta_id, pasta_id, id_externo, uidvalidity, uid, remetente_endereco, recebida_em) values ($1, $2, $3, '700:8888', 700, 8888, 'a@loja.example', now() - interval '20 days')", [R, z.c, z.ent]);
  assert.deepEqual(await repo.regrasPendentes(R, z.c), []); await chega(db, z, { min: 1 }); assert.equal((await repo.regrasPendentes(R, z.c)).length, 1);
});
test("pausar ou excluir no meio vale na mensagem seguinte; corrigir o destino apaga o erro antigo", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), r = await regra(db, z, { ...LOJA, conta_id: z.c, destino: "excluir" }); await recua(db, r.id); for (let i = 0; i < 4; i++) await chega(db, z);
  const w = { ch: [], async executar(op, p) { this.ch.push(op); if (this.ch.length === 1) await como(db, "authenticated", R, "update public.inbox_regras set ativa = false"); return aceita(op, p); } };
  assert.deepEqual(await aplicar(repo, z, w), { tratadas: 1, falhas: 0, restam: 0, parou: null }); assert.equal(w.ch.length, 1);
  await db.query("update public.inbox_regras set ultimo_erro = 'destino_invalido'"); await como(db, "authenticated", R, "update public.inbox_regras set avisar = true"); assert.equal((await db.query("select ultimo_erro as e from public.inbox_regras")).rows[0].e, "destino_invalido");
  await como(db, "authenticated", R, "update public.inbox_regras set destino = 'arquivar'"); assert.equal((await db.query("select ultimo_erro as e from public.inbox_regras")).rows[0].e, null);
});
test("rotina: se a ação falha, o e-mail que ia ficar em silêncio é avisado na rodada seguinte, uma vez", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), r = await regra(db, z, { ...LOJA, conta_id: z.c, destino: "arquivar" }); await recua(db, r.id); await chega(db, z);
  const recusa = () => workerDe(() => ({ ok: false, erro: "sem_message_id" })), n = []; for (let i = 0; i < 5; i++) n.push((await rodada(db, repo, z, { worker: recusa() })).avisos.length); assert.deepEqual(n, [0, 1, 0, 0, 0]);
});
test("o toque do dono espera a conta ficar livre entre uma mensagem e outra das regras; sem vaga no prazo, avisa que há operação em andamento", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo), m = await chega(db, z), ped = { operacao: "organizar_mensagem", conta_id: z.c, pasta_id: z.ent, uid: m.uid, acao: "arquivar" }; let n = 0;
  const livre = { ...repo, travar: async () => ++n > 2, destravar: async () => {} }; assert.equal((await atender(ped, { ...ctx(livre, workerDe(aceita)), esperaTrava: 5000 })).status, 200); assert.equal(n, 3);
  const o = await chega(db, z); assert.equal((await atender({ ...ped, uid: o.uid }, { ...ctx({ ...repo, travar: async () => false }, workerDe(aceita)), esperaTrava: 200 })).corpo.erro, "acao_em_andamento");
});
test("domínio amplo demais (com.br, gov.br, co.uk) é recusado na tela e no banco; pasta nova com nome do sistema não devolve a do sistema", { skip: pular }, async () => {
  const db = await banco(), repo = criarRepositorio(sessaoDe(db)), z = await cenario(db, repo);
  for (const d of ["com.br", "gov.br", "co.uk", "adv.br"]) { assert.equal(N.inbDominioNorm(d), "", d); assert.equal(await codigo(regra(db, z, { tipo: "dominio", remetente: d, lida: true })), "23514", d); }
  for (const d of ["loja.com.br", "x.com", "t.co", "receita.gov.br"]) { assert.equal(N.inbDominioNorm(d), d); assert.equal(await codigo(regra(db, z, { tipo: "dominio", remetente: d, lida: true })), null, d); }
  const pastas = [["INBOX", "entrada"], ["Trash", "lixo"]].map(([nome, uso]) => ({ nome, nome_exibicao: uso === "lixo" ? "Lixeira" : nome, uso, selecionavel: true }));
  assert.equal((await atender({ operacao: "criar_pasta", conta_id: z.c, nome: "lixeira" }, ctx(repo, workerDe((op) => op === "criar_pasta" ? { ok: true, dados: { resultado: "criada" } } : { ok: true, dados: { pastas } })))).corpo.erro, "pasta_recusada");
});
