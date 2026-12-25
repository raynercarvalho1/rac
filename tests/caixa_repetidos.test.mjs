// Caixa de entrada sem arquivo repetido (113; 24/12/2026): conteúdo igual não entra de novo pelo atalho nem pelo site; foto parecida só é indicada. Dados fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { fraseRepetido, fraseVarios, hashArquivo } from "../supabase/functions/garmin/captura.ts";
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sha = (x) => createHash("sha256").update(x).digest("hex");

test("a identidade é a do conteúdo e igual à de Memórias (SHA-256 da lista de SHA-256 das partes)", async () => {
  assert.equal(await hashArquivo([new TextEncoder().encode("foto")]), sha(sha("foto")));
  assert.equal(await hashArquivo([Buffer.from("a"), Buffer.from("b")]), sha(sha("a") + sha("b")), "mais de 10 MiB: um hash por pedaço");
  assert.match(ler("js/arquivos.js"), /digest\("SHA-256",new TextEncoder\(\)\.encode\(hs\.join\(""\)\)\)/, "se a de Memórias mudar, a do atalho muda junto");
});
test("as frases dizem onde está e que nada foi guardado de novo", () => {
  assert.equal(fraseRepetido(true, { onde: "memorias" }, ""), "Esta foto já está em Memórias. Não guardei de novo.");
  assert.match(fraseRepetido(false, { onde: "caixa", estado: "classificado" }, "obs"), /^Este arquivo já está na Caixa de entrada, em Encaminhados\. Não guardei de novo\. A observação não foi guardada\.$/);
  assert.equal(fraseVarios([{ lat: 1 }, { lat: 1 }], [], 1), "2 fotos na Caixa de entrada, com local. 1 já estava no RAC e não entrou de novo.");
  assert.equal(fraseVarios([], [], 3), "3 já estavam no RAC e não entraram de novo.");
  assert.match(fraseVarios([], [], 2, "obs"), /A observação não foi guardada\.$/); assert.doesNotMatch(fraseVarios([null], [], 1, "obs"), /observação/); assert.match(N.cpRepetidoTexto({ naFila: true, erro: true }), /não subiu/);
  assert.match(N.cpRepetidoTexto({ onde: "memorias" }), /em Memórias\. Não guardei/); assert.match(N.cpRepetidoTexto({ naFila: true }), /neste aparelho/);
});
test("foto parecida: mesmo segundo de outra pendente ou de Memórias; a que tem local fica; sem data não acusa", () => {
  const f = (id, data, lat = null, em = id) => ({ id, data, lat, em });
  assert.deepEqual(N.cpParecidas([f("1", "2026-12-24T10:00:00"), f("2", "2026-12-24T10:00:00", -10), f("3", "2026-12-24T10:00:01")], []), ["1"]);
  assert.deepEqual(N.cpParecidas([f("1", "2026-12-24T10:00:00")], ["2026-12-24T10:00:00"]), ["1"]); assert.deepEqual(N.cpParecidas([f("1", null), f("2", null)], [null]), []);
  assert.deepEqual(N.cpParecidas([{ id: "1", hash: "a", em: "1" }, { id: "2", hash: "a", em: "2" }], null), ["2"]); assert.deepEqual(N.cpParecidas([{ id: "1", hash: "a", em: "1" }, { id: "2", em: "2" }], null, ["a"]), ["1"]);
});
test("a função apaga a cópia que subiu e não manda aviso quando o arquivo já existe", () => {
  const G = ler("supabase/functions/garmin/index.ts"); assert.match(G, /hash = await hashArquivo\(f\.pedacos\)/); assert.match(G, /if \(error \|\| !x\.ok \|\| x\.ja_guardado\) \{[^\n]*\n\s*await adm\.storage\.from\("captura"\)\.remove\(\[s\.path\]\)/);
  assert.ok(G.indexOf("if (g.ja) return resp(fraseRepetido(") < G.indexOf("else await capAvisar(adm, uid, g);"));
});

/* ---------- banco ---------- */
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
test("no CI o PGlite está instalado", () => { if (process.env.CI) assert.ok(PGlite); });
const CI = ler("tests/caixa_inteligente.test.mjs"), S113 = ler("supabase/113_caixa_sem_repetidos.sql");
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333", u = (n) => "aaaaaaaa-0000-4000-8000-" + String(n).padStart(12, "0");
/* o mesmo banco de tests/caixa_inteligente.test.mjs, mais a 113 */
const banco = async () => { const corpo = CI.slice(CI.indexOf("async function banco() {"), CI.indexOf("const com = async"));
  const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
  const db = await new Function("PGlite", "trecho", "ler", "fs", "R", "F", "X", "S112", "URL", corpo.replace(/new URL\("\.\.\/supabase\/", import\.meta\.url\)/, "URL") + "return banco()")(PGlite, trecho, ler, fs, R, F, X, ler("supabase/112_caixa_inteligente_e_gps.sql"), new URL("../supabase/", import.meta.url));
  await db.exec(S113); await db.exec(S113); return db; };
const com = async (db, uid, sql, params = [], papel = "authenticated") => { await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: papel, aal: "aal1" })]); await db.exec(`set role ${papel}`); try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); } };
test("113: conteúdo igual não cria item; descartado e lixeira voltam a entrar; antigo sem hash vale nome e tamanho; ninguém consulta o de outro", { skip: !PGlite, timeout: 120000 }, async () => {
  const db = await banco(), pess = (await db.query("select id from public.espacos where dono = $1 and tipo = 'pessoal'", [R])).rows[0].id, casa = (await db.query("select id from public.espacos where casa_de = $1", [R])).rows[0].id;
  const A = "a".repeat(64), B = "b".repeat(64), C = "c".repeat(64);
  const guarda = async (n, hash, o = {}) => { const cam = `${pess}/${R}/${u(n)}/f.jpg`; await db.query("insert into storage.objects (bucket_id, name) values ('captura', $1)", [cam]);   /* a função sobe o arquivo antes de criar o item, e apaga a cópia recusada */
    const r = (await com(db, R, "select public.cap_atalho_arquivo($1,$2,'',$3) as r", [R, u(n), { path: cam, nome: "f.jpg", tipo: "image/jpeg", tamanho: 9, ...(hash ? { hash } : {}), ...o }], "service_role"))[0].r; if (!r.ok || r.ja_guardado) await db.query("delete from storage.objects where name = $1", [cam]); return r; };
  const total = async () => (await db.query("select count(*)::int n from public.captura_itens")).rows[0].n;
  assert.equal((await guarda(1, A)).repetido, false); assert.equal((await db.query("select anexos -> 0 ->> 'hash' h from public.captura_itens")).rows[0].h, A);
  assert.deepEqual((await guarda(2, A, { nome: "outro-nome.jpg" })).ja_guardado, { onde: "caixa", id: u(1), estado: "pendente" }); assert.equal(await total(), 1);
  assert.equal((await guarda(1, A)).repetido, true, "o mesmo id reenviado continua sendo a mesma gravação"); assert.equal((await guarda(3, B)).repetido, false);
  assert.equal((await guarda(4, "xyz")).erro, "entrada_invalida");
  await db.query("update public.captura_itens set estado = 'descartado' where id = $1", [u(1)]); assert.equal((await guarda(5, A)).repetido, false, "descartado: enviar de novo traz de volta");
  /* em Memórias, mesmo sem a cópia da Caixa */
  await db.query("insert into public.arquivos (id, espaco_id, criado_por, modulo, ext, tipo, tamanho, hash, estado, concluido_em) values ($1,$2,$3,'memorias','jpg','image/jpeg',10,$4,'pronto',now())", [u(11), casa, R, C]);
  assert.equal((await guarda(6, C)).ja_guardado.onde, "memorias");
  await db.query("update public.arquivos set excluido_em = now(), excluido_por = $2 where id = $1", [u(11), R]); assert.equal((await guarda(6, C)).repetido, false, "na lixeira de Memórias não conta");
  /* anexo antigo, sem hash */
  await guarda(7, null, { nome: "IMG_7.heic", tamanho: 2000001 }); assert.equal((await guarda(8, "d".repeat(64), { nome: "IMG_7.heic", tamanho: 2000001 })).ja_guardado.id, u(7)); assert.equal((await guarda(8, "d".repeat(64), { nome: "IMG_7.heic", tamanho: 2000002 })).repetido, false);
  /* item sem o arquivo no bucket (o envio falhou no meio): o reenvio entra, senão o arquivo se perderia */
  const E = "e".repeat(64); await guarda(9, E); await db.query("delete from storage.objects where name like $1", ["%" + u(9) + "%"]); assert.equal((await guarda(10, E)).repetido, false);
  /* o site */
  const meu = (uid, ig, h) => com(db, uid, "select public.cap_repetido_meu($1,$2,'x.jpg',5) as r", [ig, [h]]).then((l) => l[0].r);
  assert.equal((await meu(R, null, B)).id, u(3)); assert.equal(await meu(R, u(3), B), null, "a própria tentativa não se acusa"); assert.equal(await meu(F, null, B), null, "a Caixa é só do autor"); assert.equal(await meu(X, null, C), null);
  for (const p of ["authenticated", "anon"]) await assert.rejects(com(db, R, "select public.cap_repetido($1,null,$2,'x',5)", [R, [B]], p), /permission denied/);
  await assert.rejects(com(db, R, "select public.cap_repetido_meu(null,$1,'x',5)", [[B]], "anon"), /permission denied/);
  await db.close();
});
