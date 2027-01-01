// Cópia do backup no Google Drive a cada 3 dias (01/01/2027, migration 121, garmin/drive.ts). Rede do Google, Vault e dados falsos; criptografia e Postgres (PGlite) de verdade.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { stripTypeScriptTypes } from "node:module";
import { pathToFileURL } from "node:url";
import { pular, abrirApp } from "./_app_simulado.mjs";
import * as D from "../supabase/functions/garmin/drive.ts";
import * as C from "../supabase/functions/garmin/copia.ts";
import * as O from "../supabase/functions/rac-inbox/oauth.ts";
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const S = ler("supabase/121_backup_no_drive.sql"), T = ler("supabase/functions/garmin/index.ts");
const site = new Function("hojeISO", ler("js/copia.js") + "\nreturn {copGerar,copLerChave,copAbrir};")(() => "2027-01-01");
const A = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", M = "44444444-4444-4444-8444-444444444444";
const SENHA = "senha-da-rotina-falsa", REFRESH = "refresh-falso-1234567890", ACESSO = "acesso-falso-1234567890", CODIGO = "codigo-falso-1234567890", PASTA = "pasta_1234567890";
const SEG = { GOOGLE_OAUTH_CLIENT_ID: "123456789-abc.apps.googleusercontent.com", GOOGLE_OAUTH_CLIENT_SECRET: "segredo-falso-do-cliente", RAC_OAUTH_REDIRECT_URI: "https://raynercarvalho.com.br/" };

/* um Google de mentira: token, identidade e Drive (pasta, envio em duas etapas, conferência, lista e exclusão) */
function google(o = {}) {
  const g = { arqs: new Map(), pedidos: [], estraga: false, sessao: null, escopo: "openid email " + D.ESCOPO_DRIVE, refresh: REFRESH, email: "dono@gmail.example", token: 200, api: null, n: 0, ...o };
  const j = (c, s = 200, h = {}) => new Response(JSON.stringify(c), { status: s, headers: h });
  g.fetch = async (url, op = {}) => { const u = new URL(url), m = op.method ?? "GET"; g.pedidos.push(m + " " + u.host + u.pathname); assert.equal(op.redirect, "error", "nunca segue redirecionamento");
    if (u.host === "oauth2.googleapis.com") return g.token === 200 ? j({ access_token: ACESSO, expires_in: 3600, scope: g.escopo, ...(String(op.body).includes("authorization_code") && g.refresh ? { refresh_token: g.refresh } : {}) }) : j({ error: "invalid_grant", detalhe: "SEGREDO-DO-GOOGLE" }, g.token);
    if (u.host === "openidconnect.googleapis.com") return j({ email: g.email, email_verified: true });
    assert.equal(u.host, "www.googleapis.com"); assert.equal(op.headers.Authorization, "Bearer " + ACESSO);
    if (g.api) return j({ error: { message: "SEGREDO-DO-GOOGLE", errors: [{ reason: g.api[1] }] } }, g.api[0]);
    if (u.pathname === "/upload/drive/v3/files") { if (m === "POST") { g.meta = JSON.parse(op.body); g.tam = Number(op.headers["X-Upload-Content-Length"]); return new Response(null, { status: 200, headers: { location: g.sessao ?? "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=SESSAO-SECRETA" } }); }
      assert.equal(op.body.length, g.tam); const id = "arquivo_" + String(++g.n).padStart(6, "0"); g.arqs.set(id, { nome: g.meta.name, pai: g.meta.parents[0], dados: new Uint8Array(op.body) }); return j({ id }); }
    if (u.pathname === "/drive/v3/files") { if (m === "POST") { g.pasta = JSON.parse(op.body); return j({ id: PASTA }); } if (/mimeType=/.test(u.searchParams.get("q"))) { assert.equal(u.searchParams.get("q"), "name='RAC Backup' and mimeType='application/vnd.google-apps.folder' and trashed=false"); return j({ files: g.achada ? [{ id: g.achada }] : [] }); } return j({ files: [...g.arqs].filter(([, a]) => u.searchParams.get("q").includes(`'${a.pai}'`)).map(([id, a]) => ({ id, name: a.nome })) }); }
    const id = u.pathname.split("/").pop(); if (id === PASTA) return g.semPasta ? j({}, 404) : j({ id, trashed: !!g.lixeira }); const a = g.arqs.get(id); if (!a) return j({}, 404); if (m === "DELETE") { g.arqs.delete(id); return new Response(null, { status: 204 }); } if (m === "PATCH") { assert.deepEqual(JSON.parse(op.body), { trashed: true }); g.arqs.delete(id); (g.lixo ??= []).push(id); return j({ id }); }
    return j({ size: String(a.dados.length), sha256Checksum: g.estraga ? "0".repeat(64) : createHash("sha256").update(a.dados).digest("hex") }); };
  return g; }
async function comGoogle(g, f) { const antes = globalThis.fetch; globalThis.fetch = g.fetch; try { return await f(); } finally { globalThis.fetch = antes; } }
const cod = (c) => (e) => e instanceof D.ErroDrive && e.codigo === c && !/SEGREDO|SESSAO/.test(e.message);

test("consentimento: só o escopo drive.file, sem herdar o do Gmail, com PKCE; o state começa com drive_ e cabe no formato que o site aceita", async () => {
  const p = await D.novoPedido(), cfg = D.configDrive((k) => SEG[k]), u = new URL(D.urlDrive(cfg, p)), q = u.searchParams; assert.equal(u.origin, "https://accounts.google.com");
  assert.equal(q.get("scope"), "openid email https://www.googleapis.com/auth/drive.file"); assert.equal(q.get("include_granted_scopes"), "false"); assert.equal(q.get("code_challenge_method"), "S256"); assert.equal(q.get("access_type"), "offline"); assert.match(q.get("prompt"), /select_account/);
  assert.match(p.estado, D.RE_STATE_DRIVE); assert.match(p.estado, O.RE_STATE); assert.equal(p.estadoHash, await O.hashDoEstado(p.estado)); assert.ok(!u.href.includes(SEG.GOOGLE_OAUTH_CLIENT_SECRET));
  for (const k of Object.keys(SEG)) assert.equal(D.configDrive((x) => (x === k ? "" : SEG[x])), null, k);
});

test("envio: pasta própria, confere tamanho e SHA-256, guarda 30 e só apaga o que é dele; cópia que não bate não apaga as antigas; erros viram código fechado", async () => {
  const g = google(); await comGoogle(g, async () => {
    assert.equal(await D.pastaRac(ACESSO, null), PASTA); assert.equal(g.pasta.name, "RAC Backup"); const n = g.pedidos.length; assert.equal(await D.pastaRac(ACESSO, PASTA), PASTA); assert.equal(g.pedidos.length, n + 1, "pasta que existe não é criada de novo");
    for (const k of ["lixeira", "semPasta"]) { g[k] = true; g.pasta = null; await D.pastaRac(ACESSO, PASTA); assert.ok(g.pasta, k + ": cria outra"); g[k] = false; }
    g.achada = "pasta_que_ja_existia"; g.pasta = null; assert.equal(await D.pastaRac(ACESSO, null), g.achada, "reconectar reaproveita a pasta do RAC"); assert.equal(g.pasta, null); g.achada = null;
    for (let i = 1; i <= 31; i++) g.arqs.set("antigo_" + String(i).padStart(4, "0"), { nome: `rac-backup-2026-10-${String(i).padStart(2, "0")}-093000.racbkp`, pai: PASTA, dados: new Uint8Array(2) });
    g.arqs.set("nota_do_dono_1", { nome: "minhas notas.txt", pai: PASTA, dados: new Uint8Array(1) }); g.arqs.set("outra_pasta_1", { nome: "rac-backup-2026-01-01-093000.racbkp", pai: "pasta_de_outro_lugar", dados: new Uint8Array(1) });
    const r = await D.enviarDrive(ACESSO, PASTA, "2027-01-01", new Uint8Array([1, 2, 3])); assert.match(r.nome, /^rac-backup-2027-01-01-\d{6}\.racbkp$/); assert.deepEqual([r.tamanho, r.guardadas], [3, 30]);
    assert.deepEqual(g.lixo.sort(), ["antigo_0001", "antigo_0002"], "vão para a lixeira, não somem de vez"); assert.ok(!g.arqs.has("antigo_0001") && !g.arqs.has("antigo_0002") && g.arqs.has("antigo_0003")); assert.ok(g.arqs.has("nota_do_dono_1") && g.arqs.has("outra_pasta_1"));
    g.estraga = true; const t = g.arqs.size; await assert.rejects(D.enviarDrive(ACESSO, PASTA, "2027-01-04", new Uint8Array([9])), cod("nao_bateu")); assert.equal(g.arqs.size, t, "a ruim sai, as antigas ficam"); g.estraga = false;
    for (const s of ["https://evil.com/upload/drive/v3/files?x=1", "http://www.googleapis.com/upload/drive/v3/files", "https://www.googleapis.com/upload/gmail/v1/x", "https://a:b@www.googleapis.com/upload/drive/v3/files", ""]) { assert.equal(D.sessaoDriveOk(s), false, s); g.sessao = s; await assert.rejects(D.enviarDrive(ACESSO, PASTA, "2027-01-04", new Uint8Array([9])), cod("recusado")); } g.sessao = null;
    for (const [s, m, c] of [[403, "accessNotConfigured", "api_desligada"], [403, "insufficientPermissions", "sem_permissao"], [403, "storageQuotaExceeded", "sem_espaco"], [401, "authError", "autorizacao"], [403, "rateLimitExceeded", "indisponivel"], [503, "x", "indisponivel"], [400, "x", "recusado"]]) { g.api = [s, m]; await assert.rejects(D.pastaRac(ACESSO, null), cod(c)); }
  });
  await comGoogle({ fetch: async () => { throw new Error("SEGREDO na URL"); } }, () => assert.rejects(D.pastaRac(ACESSO, null), cod("indisponivel")));
});

/* ---------- as duas portas da função garmin, com o banco de mentira ---------- */
function funcao(x = {}) {
  const reg = { erros: [], rpc: [], push: [] }, rpc = async (n, p) => { reg.rpc.push([n, p]); const r = x.rpc?.[n]; return typeof r === "function" ? r(p) : { data: r ?? null, error: null }; };
  const tab = (linhas) => ({ from: (t) => { const b = { select: () => b, eq: () => b, maybeSingle: async () => linhas[t] instanceof Error ? { data: null, error: linhas[t] } : { data: linhas[t] ?? null, error: null }, insert: async (l) => { reg.erros.push(l); return { error: null }; } }; return b; }, rpc });
  const ini = T.indexOf("async function drivePedido"), fim = T.indexOf("async function backupSemanal"), env = { ...SEG, ...x.env }, adm = tab({ pessoal: x.chave ? { valor: x.chave } : null });
  const deps = { responder: (o, status = 200) => ({ o, status }), admin: () => adm, chaveValida: C.chaveValida, cifrarCopia: C.cifrar, Deno: { env: { get: (k) => env[k] } }, pushPara: async (...a) => { reg.push.push(a); return "1 de 1"; }, httpReal: (u, i) => fetch(u, { ...i, redirect: "error" }), ...D, hashDoEstado: O.hashDoEstado, identidade: O.identidade, RE_CODIGO: O.RE_CODIGO, renovarAcesso: O.renovarAcesso, trocarCodigo: O.trocarCodigo };
  const f = new Function(...Object.keys(deps), stripTypeScriptTypes(T.slice(ini, fim)) + "\nreturn {drivePedido, backupDrive, vigiaDrive};")(...Object.values(deps));
  return { ...f, reg, adm, sb: (l) => tab(l) };
}
test("pedidos do site: sem ler a própria linha nada passa; sem a permissão do Drive ou sem refresh nada é guardado nem revogado; desligar não depende da chave", async () => {
  const k = await site.copGerar(), chave = { id: k.id, publica: k.publica }, dono = { pessoal: { valor: chave }, drive_backup: { dono: A } }, st = (await D.novoPedido()).estado, corpo = { tipo: "drive_concluir", state: st, code: CODIGO };
  const fn = () => funcao({ rpc: { drive_oauth_consumir: "V".repeat(64) } });
  for (const tipo of ["drive_iniciar", "drive_concluir", "drive_desligar"]) { const f = fn(); assert.equal((await f.drivePedido(f.sb({}), F, { ...corpo, tipo })).o.ok, false); assert.equal(f.reg.rpc.length, 0, tipo + ": a casa para no RLS"); }
  const a = fn(), r0 = await a.drivePedido(a.sb(dono), A, { tipo: "drive_iniciar" }); assert.match(r0.o.url, /^https:\/\/accounts\.google\.com\//); assert.equal(a.reg.rpc[0][0], "drive_oauth_abrir"); assert.ok(!JSON.stringify(a.reg.rpc[0][1]).includes(new URL(r0.o.url).searchParams.get("state")), "o banco só vê o hash do state");
  const g = google(), ok = fn(), r = await comGoogle(g, () => ok.drivePedido(ok.sb(dono), A, corpo)); assert.deepEqual(r.o, { ok: true, conta: "dono@gmail.example", falta: null, projeto: "123456789" });
  assert.deepEqual(ok.reg.rpc.at(-1), ["drive_guardar", { p_dono: A, p_refresh: REFRESH, p_conta: "dono@gmail.example", p_pasta: PASTA, p_erro: null }]); assert.ok(!JSON.stringify([r, ok.reg.erros]).match(new RegExp([REFRESH, ACESSO, CODIGO].join("|"))));
  for (const [o, re] of [[{ escopo: "openid email" }, /marque a caixa/], [{ refresh: null }, /permanente/], [{ token: 400 }, /recusou/], [{ api: [403, "storageQuotaExceeded"] }, /sem espaço/]]) { const f = fn(), x = google(o), q = await comGoogle(x, () => f.drivePedido(f.sb(dono), A, corpo)); assert.match(q.o.erro, re); assert.ok(!f.reg.rpc.some(([n]) => n === "drive_guardar")); assert.ok(!x.pedidos.some((p) => p.includes("revoke"))); assert.ok(!/SEGREDO/.test(q.o.erro)); }
  const des = fn(), x = await comGoogle(google({ api: [403, "accessNotConfigured"] }), () => des.drivePedido(des.sb(dono), A, corpo)); assert.equal(x.o.falta, "api_desligada", "API desligada: a conexão fica guardada, só falta ligar"); assert.equal(des.reg.rpc.at(-1)[1].p_erro, "api_desligada");
  const ou = funcao({ rpc: { drive_oauth_consumir: "V".repeat(64), drive_guardar: () => ({ data: null, error: { message: "outra_conta" } }) } }); assert.match((await comGoogle(google(), () => ou.drivePedido(ou.sb(dono), A, corpo))).o.erro, /outra conta/);
  const er = fn(), ge = google({ email: "errada@gmail.example" }), re = await comGoogle(ge, () => er.drivePedido(er.sb({ ...dono, drive_backup: { dono: A, conta: "dono@gmail.example" } }), A, corpo)); assert.match(re.o.erro, /outra conta/); assert.ok(!ge.pasta && !ge.pedidos.some((p) => p.includes("www.googleapis.com")), "conta errada: nada é criado no Drive dela");
  const ve = funcao({ rpc: { drive_oauth_consumir: () => ({ data: null, error: { message: "estado_invalido" } }) } }); assert.match((await ve.drivePedido(ve.sb(dono), A, corpo)).o.erro, /expirou/); assert.equal((await ve.drivePedido(ve.sb(dono), A, { ...corpo, state: "x".repeat(43) })).status, 400, "state do Inbox não serve aqui");
  const d = fn(); assert.equal((await d.drivePedido(d.sb({ drive_backup: { dono: A } }), A, { tipo: "drive_desligar" })).o.ok, true, "mesmo sem a chave de cifra"); assert.deepEqual(d.reg.rpc, [["drive_remover", { p_dono: A }]]);
});
test("a rodada: monta um backup novo, cifra e envia; o arquivo do Drive abre com a chave do dono; falha não conta como cópia e não vaza nada", async () => {
  const k = await site.copGerar(), chave = { id: k.id, publica: k.publica }, VEZ = { refresh: REFRESH, pasta: PASTA, conectado_em: "2027-01-01T10:00:00Z" };
  const base = { drive_reservar: VEZ, rac_backup_tabelas: ["lista"], rac_backup_ler: [{ id: 1, item: "pão" }] }, roda = (x, g) => { const f = funcao({ chave, rpc: base, ...x }); return comGoogle(g, () => f.backupDrive(f.adm, A, "2027-01-01", SENHA)).then((r) => ({ r, reg: f.reg })); };
  const g = google(), a = await roda({}, g); assert.equal(a.r.o.ok, true); const arq = [...g.arqs.values()][0].dados; assert.ok(!Buffer.from(arq).toString("latin1").includes("lista"));
  const aberto = JSON.parse(await site.copAbrir(arq, await site.copLerChave(k.arquivo))); assert.deepEqual(aberto.tabelas, { lista: [{ id: 1, item: "pão" }] }); const m = a.reg.rpc.at(-1); assert.equal(m[0], "drive_marcar"); assert.deepEqual([m[1].p_erro, m[1].p_dia, m[1].p_conectado], [null, "2027-01-01", VEZ.conectado_em]); assert.equal(a.reg.erros.length, 0);
  const nada = google(), n = await roda({ rpc: { ...base, drive_reservar: null } }, nada); assert.equal(n.r.o.drive, "nada a fazer"); assert.equal(nada.pedidos.length, 0);
  for (const [x, go, c] of [[{}, { token: 400 }, "autorizacao"], [{}, { token: 503 }, "indisponivel"], [{}, { estraga: true }, "nao_bateu"], [{}, { api: [403, "accessNotConfigured"] }, "api_desligada"], [{ chave: null }, {}, "sem_chave"], [{ env: { GOOGLE_OAUTH_CLIENT_ID: "" } }, {}, "sem_segredos"],
    [{ rpc: { ...base, rac_backup_ler: () => ({ data: null, error: { message: "sem acesso" } }) } }, {}, "incompleto"], [{}, { sessao: "https://evil.com/" }, "recusado"]]) {
    const y = google(go); y.arqs.set("antigo_0001", { nome: "rac-backup-2026-10-01-093000.racbkp", pai: PASTA, dados: new Uint8Array(1) }); const q = await roda(x, y); assert.deepEqual([q.r.o.ok, q.r.o.erro], [false, c]); assert.equal(q.reg.rpc.at(-1)[1].p_erro, c); assert.ok(y.arqs.has("antigo_0001") && y.arqs.size === 1, c + ": nada apagado nem deixado"); assert.equal(q.reg.erros.length, 1);
    assert.ok(!new RegExp([REFRESH, ACESSO, "SEGREDO", "SESSAO", "googleapis"].join("|")).test(JSON.stringify([q.r, q.reg.erros])), c); }
});
test("vigia das 6h: avisa do 4º dia sem cópia em diante, de 3 em 3; a semana do servidor continua igual", async () => {
  for (const [dias, n] of [[3, 0], [4, 1], [5, 0], [6, 0], [7, 1]]) { const f = funcao({ rpc: { drive_vigia: { dias, erro: "autorizacao" } } }); await f.vigiaDrive(f.adm, A, "2027-01-08", SENHA); assert.equal(f.reg.push.length, n, String(dias)); if (n) assert.match(f.reg.push[0][2].corpo, /conecte de novo em Segurança/); }
  const s = T.slice(T.indexOf("async function backupSemanal"), T.indexOf("async function rotina(")); assert.match(s, /montarBackup\(adm, uid, senha\)/); assert.match(s, /slice\(8\)/); assert.doesNotMatch(T.slice(T.indexOf("async function backupDrive"), T.indexOf("async function baixarParte")), /storage\.from/, "não mexe nas 8 cópias de domingo");
  assert.ok(T.indexOf("rac_rotina_ok") < T.indexOf('corpoRotina?.tipo === "backup_drive"')); assert.match(T, /TIPOS_ROTINA = \[[^\]]*"backup_drive"/); const at = T.indexOf("async function atender"); assert.ok(T.indexOf('"drive_desligar"].includes', at) > T.indexOf("faça login no site", at), "só depois do login");
});

/* ---------- a 121 num Postgres de verdade ---------- */
let PGlite = null; try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
test("no CI o PGlite está instalado", () => { if (process.env.CI) assert.ok(PGlite); });
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
async function banco() {
  const db = await PGlite.create(); await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role; create table auth.users (id uuid primary key); create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$; create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
    insert into auth.users values ('${A}'), ('${F}'), ('${M}'); insert into auth.mfa_factors values ('${M}', 'verified'); create schema storage; create table storage.buckets (id text primary key, name text, public boolean default false);
    create schema vault; create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, description text, secret text not null);
    create function vault.create_secret(s text, n text, d text default '') returns uuid language plpgsql as $$ declare i uuid; begin insert into vault.secrets (secret, name, description) values (s, n, d) returning id into i; return i; end $$;
    create function vault.update_secret(i uuid, s text, n text, d text) returns void language sql as $$ update vault.secrets set secret = s, name = n where id = i $$;
    create view vault.decrypted_secrets as select id, name, secret as decrypted_secret from vault.secrets; insert into vault.secrets (name, secret) values ('rac_rotina', '${SENHA}');
    create schema net; create table net.pedidos (url text, corpo jsonb, cab jsonb); create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds int) returns bigint language sql as $$ insert into net.pedidos values (url, body, headers) returning 1::bigint $$;
    create function public.rac_rotina_ok(segredo text) returns boolean language sql stable security definer as $$ select segredo = '${SENHA}' $$;`);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;")); await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(`insert into public.membros (membro, dono) values ('${F}', '${A}');`); await db.exec(ler("supabase/050_seguranca_catalogo.sql")); await db.exec(S); await db.exec(S); return db; }
async function como(db, papel, uid, sql, p = [], aal = "aal1") { await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: papel, aal })]); await db.exec("set role " + papel); try { return (await db.query(sql, p)).rows; } finally { await db.exec("reset role"); } }
const nega = async (p) => { try { await p; } catch (e) { return e.code; } return null; };
test("121 no PGlite: quem lê o quê, state de uso único, outra conta recusada, a vez reservada uma vez só, e a linha apagada leva o segredo", { skip: !PGlite }, async () => {
  const db = await banco(), sr = (q, p) => como(db, "service_role", null, q, p), H = "a".repeat(64), V = "v".repeat(64), um = async (q, p) => Object.values((await sr(q, p))[0])[0];
  for (const t of ["drive_backup", "drive_backup_pedidos"]) for (const [p, u] of [["anon", null], ["service_role", null]]) assert.equal(await nega(como(db, p, u, "select 1 from public." + t)), "42501", p + " " + t);
  assert.equal(await nega(como(db, "authenticated", A, "select * from public.drive_backup_pedidos")), "42501"); assert.equal(await nega(como(db, "authenticated", A, "select segredo_id from public.drive_backup")), "42501");
  const FS = { "drive_oauth_abrir($1::uuid,'x','x')": A, "drive_oauth_consumir($1::uuid,'x')": A, "drive_guardar($1::uuid,'x','x','x',null)": A, "drive_reservar('x',$1::uuid,'2027-01-01')": A, "drive_marcar('x',$1::uuid,now(),null,null,null,null,null,null)": A, "drive_vigia('x',$1::uuid,'2027-01-01')": A, "drive_remover($1::uuid)": A };
  for (const f of Object.keys(FS)) for (const p of ["anon", "authenticated"]) assert.equal(await nega(como(db, p, A, "select public." + f, [A])), "42501", p + " " + f);
  for (const f of ["reservar('errada',$1::uuid,'2027-01-01')", "marcar('errada',$1::uuid,now(),null,null,null,null,null,null)", "vigia('errada',$1::uuid,'2027-01-01')"]) assert.equal(await nega(sr("select public.drive_" + f, [A])), "42501", "service_role sem a senha: " + f);
  /* state */
  const abrir = (u) => sr("select public.drive_oauth_abrir($1,$2,$3)", [u, H, V]), consumir = (u) => sr("select public.drive_oauth_consumir($1,$2) v", [u, H]); assert.equal(await nega(abrir(F)), "42501", "a casa não conecta");
  await abrir(A); assert.equal(await nega(consumir(M)), "P0002", "de outro dono"); assert.equal((await consumir(A))[0].v, V); assert.equal(await nega(consumir(A)), "P0002", "uso único"); await abrir(A); await db.exec("update public.drive_backup_pedidos set expira_em = now() - interval '1 second'"); assert.equal(await nega(consumir(A)), "P0002", "expirado");
  /* guardar e a vez */
  const guardar = (r, c, u = A) => sr("select public.drive_guardar($1,$2,$3,$4,null)", [u, r, c, PASTA]); assert.equal(await nega(guardar(REFRESH, "f@x.example", F)), "42501"); await guardar(REFRESH, "a@x.example"); assert.equal(await nega(guardar("outro-refresh-123", "b@x.example")), "22023", "outra conta só depois de desligar");
  assert.equal((await db.query("select secret from vault.secrets where name like 'rac_drive_%'")).rows[0].secret, REFRESH, "a recusa não troca a autorização"); assert.equal(await nega(db.query("select secret from vault.secrets where secret = $1", [REFRESH])), null);
  const vez = (d) => um("select public.drive_reservar($1,$2,$3) r", [SENHA, A, d]), folga = () => db.exec("update public.drive_backup set tentado_em = now() - interval '4 minutes'"), v = await vez("2027-01-01"); assert.equal(v.refresh, REFRESH); assert.equal(v.pasta, PASTA); assert.equal(await vez("2027-01-01"), null, "dois disparos juntos: só um leva");
  const marcar = (erro, dia, con = v.conectado_em) => sr("select public.drive_marcar($1,$2,$3,$4,null,$5,'n',10,1)", [SENHA, A, con, erro, dia]), lin = async () => (await como(db, "authenticated", A, "select estado, erro, ultimo_dia::text, guardadas from public.drive_backup"))[0];
  await marcar(null, "2027-01-01"); assert.deepEqual(await lin(), { estado: "ativa", erro: null, ultimo_dia: "2027-01-01", guardadas: 1 }); await folga(); for (const [d, s] of [["2027-01-02", false], ["2027-01-03", false], ["2027-01-04", true]]) assert.equal(!!(await vez(d)), s, d);
  await marcar("autorizacao", null); assert.deepEqual(await lin(), { estado: "invalida", erro: "autorizacao", ultimo_dia: "2027-01-01", guardadas: 1 }, "falha não conta como cópia"); await folga(); assert.ok(await vez("2027-01-05"), "falhou: tenta no dia seguinte"); assert.deepEqual(await um("select public.drive_vigia($1,$2,'2027-01-05') r", [SENHA, A]), { dias: 4, erro: null });
  await sr("select public.drive_guardar($1,$2,$3,null,'api_desligada')", [A, "refresh-novo-123456", "a@x.example"]); assert.equal((await db.query("select pasta_id p from public.drive_backup")).rows[0].p, PASTA, "reconectar sem a pasta não esquece a que existe");
  await guardar("refresh-novo-123456", "a@x.example"); await marcar("autorizacao", null); assert.equal((await lin()).estado, "ativa", "a falha da conexão antiga não derruba a nova");
  /* o botão */
  const agora = (u, aal) => como(db, "authenticated", u, "select public.drive_backup_agora() r", [], aal); assert.equal(await nega(agora(F)), "42501"); assert.equal(await nega(agora(M, "aal1")), "42501", "sem a 2ª etapa"); assert.equal((await agora(M, "aal2"))[0].r, false, "sem conexão"); assert.equal(await nega(como(db, "anon", null, "select public.drive_backup_agora()")), "42501");
  assert.equal((await agora(A))[0].r, true); assert.equal((await agora(A))[0].r, false, "um pedido a cada 3 minutos"); const ped = (await db.query("select corpo from net.pedidos")).rows; assert.deepEqual(ped, [{ corpo: { tipo: "backup_drive" } }]);
  await db.exec("update public.drive_backup set ultimo_dia = '2027-01-05'"); assert.ok(await vez("2027-01-05"), "pedido pelo dono vale antes dos 3 dias"); assert.deepEqual(await como(db, "authenticated", F, "select conta from public.drive_backup"), [], "a casa não vê");
  assert.equal(await um("select public.drive_remover($1) r", [A]), true); assert.equal((await db.query("select count(*)::int n from vault.secrets where name like 'rac_drive_%'")).rows[0].n, 0); await guardar(REFRESH, "b@x.example"); await db.query("delete from auth.users where id = $1", [A]); assert.equal((await db.query("select count(*)::int n from vault.secrets where name like 'rac_drive_%'")).rows[0].n, 0, "conta apagada leva o segredo");
  assert.match(S, /cron\.schedule\('rac-backup-drive', '40 9 \* \* \*'/); assert.ok(!/eyJ|sb_secret_|GOCSPX/.test(S));
});

/* ---------- a tela ---------- */
for (const tema of ["light", "dark"]) test(`Segurança no iPhone (${tema}): conectar, acompanhar a cópia, erro com o que fazer e desligar`, { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ tema, largura: 440, altura: 956, hash: "#seguranca", tabelas: { pessoal: [], drive_backup: [] }, contexto: { isMobile: true, hasTouch: true } });
  try {
    const foto = async (n) => { if (!process.env.RAC_FOTO) return; await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: `${process.env.RAC_FOTO}/drive-${n}-${tema}.png` }); };
    pag.on("dialog", (d) => d.accept()); const c = pag.locator(".seg-copia > .rac-card", { hasText: "Cópia no Google Drive" }); await c.getByText(/Crie antes a chave de recuperação/).waitFor({ timeout: 30000 });
    await pag.evaluate(() => { PESSOAL.backupChave = { id: "abc", criado: "2026-12-22" }; window.__d = null; window.__ped = []; drvLer = () => Promise.resolve(window.__d && { ...window.__d });
      SB.functions.invoke = async (n, o) => { window.__ped.push(o.body); if (o.body.tipo === "drive_desligar") window.__d = null; return { data: o.body.tipo === "drive_iniciar" ? { ok: true, url: "https://evil.com/" } : { ok: true, falta: window.__falta || null, projeto: "123456789" } }; };
      SB.rpc = async (n) => { if (n !== "drive_backup_agora") return { data: null }; setTimeout(() => { window.__d = { ...window.__d, tentado_em: "t2", ultimo_em: "u2", ultimo_dia: hojeISO(), ultimo_tamanho: 3200000, guardadas: 1, erro: null }; }, 300); return { data: true }; };
      window.__corpo = () => { const k = [...document.querySelectorAll(".seg-copia > .rac-card")].find((x) => /Google Drive/.test(x.querySelector("h3").textContent)); return k.querySelector(".rac-pilha"); }; drvDesenhar(window.__corpo(), null); });
    await c.getByRole("button", { name: "Conectar o Google Drive" }).tap(); await c.getByText(/resposta inesperada/).waitFor(); await foto("conectar");
    await pag.evaluate(() => { window.__d = { estado: "ativa", conta: "dono@gmail.example", conectado_em: "c", ultimo_em: null, ultimo_dia: null, tentado_em: null, erro: null }; drvConcluir(window.__corpo(), { drive: true, state: "s", code: "c" }); });
    assert.ok((await pag.evaluate(() => new Promise((ok) => setTimeout(() => ok(Object.values(ATU.tarefas)), 1000)))).some((x) => /Google Drive/.test(x)), "a atualização da página espera a cópia"); await c.getByText("Cópia guardada no Drive e conferida.").waitFor({ timeout: 20000 }); assert.equal(await pag.evaluate(() => Object.values(ATU.tarefas).filter((x) => /Google Drive/.test(x)).length), 0); assert.match(await c.innerText(), /1 guardada · próxima em/); assert.match(await c.innerText(), /começam depois da próxima cópia/);
    await pag.evaluate(() => { window.__d = { ...window.__d, arquivos_total: 442, arquivos_prontos: 120, arquivos_bytes: 3.1e8, arquivos_erro: "arquivo" }; drvDesenhar(window.__corpo(), null); }); await c.getByText(/120 de 442 guardados/).waitFor(); await c.getByText(/Alguns arquivos não foram/).waitFor(); await c.getByRole("button", { name: "Abrir fotos e PDFs baixados" }).waitFor(); await foto("pronto");
    await c.locator("input[multiple]").setInputFiles({ name: "x.racarq", mimeType: "application/octet-stream", buffer: Buffer.from("estragado") }); await c.getByText(/1 arquivo escolhido/).waitFor(); const ck = await site.copGerar(); await c.locator("input[accept^='.txt']").setInputFiles({ name: "k.txt", mimeType: "text/plain", buffer: Buffer.from(ck.arquivo) }); await c.getByText(/0 arquivos abertos; 1 com problema/).waitFor(); await foto("abrir");
    await pag.evaluate(() => { window.__falta = "api_desligada"; window.__d = { ...window.__d, ultimo_em: null, ultimo_dia: null, erro: "api_desligada" }; drvConcluir(window.__corpo(), { drive: true, state: "s", code: "c" }); }); const l = c.getByRole("link", { name: "Ligar a Drive API" }); await l.waitFor(); assert.match(await l.getAttribute("href"), /^https:\/\/console\.cloud\.google\.com\/apis\/library\/drive\.googleapis\.com\?project=123456789$/); await foto("api");
    await pag.evaluate(() => { window.__d = { ...window.__d, estado: "invalida", erro: "autorizacao", ultimo_dia: "2026-12-20" }; drvDesenhar(window.__corpo(), null); }); await c.getByRole("button", { name: "Conectar de novo" }).waitFor(); assert.equal(await c.getByRole("button", { name: "Copiar agora" }).count(), 0);
    await pag.evaluate(() => { window.__d = { ...window.__d, estado: "ativa", erro: null, ultimo_em: "2026-12-20T10:00:00Z", tentado_em: new Date(Date.now() - 4e5).toISOString() }; drvDesenhar(window.__corpo(), null); }); await c.getByText(/foi interrompida antes do fim/).waitFor();
    assert.deepEqual(await pag.evaluate(() => [{ tentado_em: new Date(Date.now() - 6e4).toISOString() }, { tentado_em: null }, { tentado_em: "2026-12-20T10:00:00Z", ultimo_em: "2026-12-20T10:00:30Z" }, { tentado_em: "2026-12-20T10:00:00Z", erro: "indisponivel" }].map(drvCaiu)), [false, false, false, false]);
    await c.getByRole("button", { name: "Desligar" }).tap(); await c.getByText(/Cópia no Drive desligada/).waitFor(); assert.deepEqual((await pag.evaluate(() => window.__ped)).at(-1), { tipo: "drive_desligar" });
    await pag.evaluate(() => { drvLer = () => Promise.reject(new Error("x")); drvDesenhar(window.__corpo(), null); }); await c.getByRole("button", { name: "Tentar de novo" }).waitFor();
    assert.equal(await pag.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
