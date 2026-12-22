// Lote 8 da excelência (22/12/2026): cópia cifrada no Cloudflare R2, ensaio de restauração e folha de continuidade. Criptografia de verdade; R2 e dados falsos.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pular, abrirApp } from "./_app_simulado.mjs";
import * as C from "../supabase/functions/garmin/copia.ts";
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const site = new Function("hojeISO", ler("js/copia.js") + "\nreturn {copGerar,copLerChave,copAbrir,copId,cntSuspeito,copAbridor};")(() => "2026-12-22");
const TEXTO = JSON.stringify({ versao: 1, tabelas: { lista: [{ id: 1, item: "pão com acento ✓" }] }, falhas: [] });
const CONF = { conta: "a".repeat(32), chave: "C".repeat(32), segredo: "S".repeat(64), balde: "rac-backup" };

test("o que o servidor cifra só o arquivo da chave abre; byte trocado, chave errada e arquivo estranho são recusados", async () => {
  const k = await site.copGerar(), v = await C.chaveValida({ id: k.id, publica: k.publica }); assert.ok(v); assert.deepEqual(Object.keys(k.publica).sort(), ["e", "kty", "n"], "a parte secreta não vai para a conta");
  const u = await C.cifrar(TEXTO, v, "2026-12-22T12:00:00Z"), ch = await site.copLerChave(k.arquivo); assert.equal(ch.id, k.id); assert.equal(await site.copAbrir(u, ch), TEXTO);
  assert.ok(!Buffer.from(u).toString("latin1").includes("lista")); assert.notDeepEqual(u, await C.cifrar(TEXTO, v, "2026-12-22T12:00:00Z"), "chave e IV novos a cada cópia");
  for (const i of [u.length - 1, u.indexOf(10) + 5]) { const x = u.slice(); x[i] ^= 1; await assert.rejects(site.copAbrir(x, ch), /incompleto ou alterado/); }
  const cab = Buffer.from(u).toString("latin1").replace("2026-12-22T12", "2026-12-21T12"); await assert.rejects(site.copAbrir(new Uint8Array(Buffer.from(cab, "latin1")), ch), /incompleto ou alterado/, "o cabeçalho também é autenticado");
  const o = await site.copGerar(); await assert.rejects(site.copAbrir(u, await site.copLerChave(o.arquivo)), /outra chave/); await assert.rejects(site.copAbrir(new Uint8Array([1, 2, 3]), ch), /não é uma cópia/);
  await assert.rejects(site.copLerChave("qualquer texto"), /não é a chave/); await assert.rejects(site.copLerChave(k.arquivo.replace(/\n[^\n]{64}\n/, "\n")), /danificado/);
  for (const ruim of [null, {}, { id: "x", publica: k.publica }, { id: k.id, publica: { ...k.publica, d: "segredo" } }, { id: k.id, publica: { ...k.publica, n: "abc" } }, { id: k.id, publica: { ...k.publica, e: "AQ" } }]) assert.equal(await C.chaveValida(ruim), null);
});

test("assinatura S3: igual ao exemplo oficial da AWS (GET com Range)", async () => {
  const a = await C.assinar({ metodo: "GET", host: "examplebucket.s3.amazonaws.com", caminho: "/test.txt", cabecalhos: { Range: "bytes=0-9" }, corpoSha: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", quando: new Date("2013-05-24T00:00:00Z"), regiao: "us-east-1", chave: "AKIAIOSFODNN7" + "EXAMPLE", segredo: "wJalrXUtnFEMI/K7MDENG" + "/bPxRfiCYEXAMPLEKEY" });
  assert.match(a.cabecalhos.Authorization, /Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41$/);
});

function r2Falso() { const g = new Map(), pedidos = [], o = { g, pedidos, trocar: null, erro: 0 };
  o.fetch = async (url, op) => { const u = new URL(url), k = decodeURIComponent(u.pathname).replace("/rac-backup/", ""); pedidos.push(op.method + " " + u.host + " " + k); assert.equal(op.redirect, "error");
    if (o.erro) return new Response("<Error><AWSAccessKeyId>" + CONF.chave + "</AWSAccessKeyId></Error>", { status: o.erro });
    if (op.method === "PUT") { g.set(k, new Uint8Array(op.body)); return new Response(""); } if (op.method === "DELETE") { g.delete(k); return new Response(null, { status: 204 }); }
    if (u.searchParams.get("list-type")) { const p = u.searchParams.get("prefix"); return new Response("<R>" + [...g].filter(([x]) => x.startsWith(p)).map(([x, b]) => `<Contents><Key>${x}</Key><Size>${b.length}</Size></Contents>`).join("") + "</R>"); }
    if (!g.has(k)) return new Response("", { status: 404 }); const b = g.get(k).slice(); if (o.trocar) b[b.length - 1] ^= 1; return new Response(b); };
  return o; }
test("copiar: envia, lê de volta, guarda 26 e só mexe na pasta da conta; erro do R2 não repete a chave de acesso", async () => {
  const k = await site.copGerar(), v = { id: k.id, publica: k.publica }, r = r2Falso(), antes = globalThis.fetch; globalThis.fetch = r.fetch;
  try {
    for (let i = 1; i <= 28; i++) r.g.set(`rac/u1/2026-01-${String(i).padStart(2, "0")}-090000.racbkp`, new Uint8Array(3)); r.g.set("rac/u2/2026-01-01.racbkp", new Uint8Array(3)); r.g.set("rac/u1/outra-coisa.txt", new Uint8Array(3));
    const x = await C.copiar(CONF, v, "u1", "2026-12-20", TEXTO); assert.match(x.nome, /^2026-12-20-\d{6}\.racbkp$/, "a hora evita passar por cima da cópia do mesmo dia"); assert.equal(x.guardadas, 26);
    assert.equal([...r.g.keys()].filter((y) => /^rac\/u1\/.*racbkp$/.test(y)).length, 26); assert.ok(r.g.has("rac/u2/2026-01-01.racbkp") && r.g.has("rac/u1/outra-coisa.txt")); assert.ok(!r.g.has("rac/u1/2026-01-01-090000.racbkp"));
    assert.equal(await site.copAbrir(await C.baixarR2(CONF, "u1", x.nome), await site.copLerChave(k.arquivo)), TEXTO); assert.ok(r.pedidos.every((p) => p.includes(CONF.conta + ".r2.cloudflarestorage.com")));
    await assert.rejects(C.baixarR2(CONF, "u1", "../u2/2026-01-01.racbkp"), /inválido/); await assert.rejects(C.copiar(CONF, v, "u1", "../x", TEXTO), /inválida/);
    const n = r.g.size; r.trocar = true; await assert.rejects(C.copiar(CONF, v, "u1", "2026-12-27", TEXTO), /não bateu/); assert.equal(r.g.size, n + 1, "cópia ruim não apaga as antigas"); r.trocar = null;
    r.erro = 403; await assert.rejects(C.listarR2(CONF, "u1"), (e) => /403/.test(e.message) && !e.message.includes(CONF.chave));
  } finally { globalThis.fetch = antes; }
});

test("configuração: sem os quatro segredos certos nada sai; a rotina e os pedidos do site têm as travas", () => {
  const E = { R2_ENDPOINT: `https://${CONF.conta}.r2.cloudflarestorage.com/rac-arquivos`, R2_BUCKET: "rac-arquivos", COPIA_R2_ACCESS_KEY_ID: CONF.chave, COPIA_R2_SECRET_ACCESS_KEY: CONF.segredo }; assert.deepEqual(C.configR2((k) => E[k]), CONF, "nunca o balde das Memórias");
  for (const [k, v] of [["R2_ENDPOINT", "https://evil.com/"], ["COPIA_R2_ACCOUNT_ID", "evil.com/"], ["COPIA_R2_BUCKET", "../x"], ["COPIA_R2_SECRET_ACCESS_KEY", ""], ["COPIA_R2_ACCESS_KEY_ID", undefined]]) assert.equal(C.configR2((x) => (x === k ? v : E[x])), null, k);
  const T = ler("supabase/functions/garmin/index.ts"); assert.match(T, /if \(verificado\) try \{ copia = await copiaExterna/); assert.match(T, /if \(falhas\.length\) throw/); assert.match(ler("nucleo.js"), /SEG_CHAVES_FORA=\{[^}]*backupChave/, "a chave não volta por restauração"); assert.match(T, /await sb\.from\("pessoal"\)\.select\("valor"\)\.eq\("user_id", uid\)\.eq\("chave", "backupChave"\)/, "a porta é o RLS da pessoa");
  const i = T.indexOf("async function atender"); assert.ok(T.indexOf('"copia_baixar"].includes', i) > T.indexOf("faça login no site", i), "só depois do login"); assert.doesNotMatch(ler("js/copia.js"), /Storage\.setItem|COPIA_R2_SECRET_ACCESS_KEY["']?\s*:/);
});

test("folha de continuidade: recusa o que parece senha, CPF ou cartão; aceita telefone e texto comum", () => {
  for (const t of ["senha: abc123", "PIN = 4321", "senha 1234", "PIN 4321", "Senha: abacaxi", "cpf 12345678909", "código do cofre: 99-88", "cpf 123.456.789-09", "4111 1111 1111 1111"]) assert.ok(site.cntSuspeito(t), t);
  for (const t of ["Maria (irmã) 15 99999-0000", "Senhas no app Senhas do iPhone", "15999990000", "O código do cofre está com a Fernanda", "Luz vence dia 10, débito automático", ""]) assert.ok(!site.cntSuspeito(t), t);
});

for (const tema of ["light", "dark"]) test(`Segurança no iPhone (${tema}): a chave só vale depois de conferir o arquivo; o ensaio abre a cópia; a folha imprime`, { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ tema, largura: 440, altura: 956, hash: "#seguranca", tabelas: { pessoal: [] }, contexto: { isMobile: true, hasTouch: true } });
  try {
    pag.on("dialog", (d) => d.accept()); const c = pag.locator(".seg-copia"); await c.getByRole("button", { name: "Criar a chave" }).waitFor({ timeout: 30000 });
    await pag.evaluate(() => { window.pessoalGravar = (k, v, p) => { window.PESSOAL[k] = v; setTimeout(() => p && p(null), 0); }; window.__previa = null; window.segPrevia = (f) => { window.__previa = f.ler(); }; });
    await c.getByRole("button", { name: "Criar a chave" }).tap(); const bx = c.getByRole("button", { name: "Baixar a chave" }); await bx.waitFor({ timeout: 30000 });
    const [d] = await Promise.all([pag.waitForEvent("download"), bx.tap()]), arq = fs.readFileSync(await d.path(), "utf8"); assert.match(arq, /BEGIN PRIVATE KEY/); assert.equal(await pag.evaluate(() => PESSOAL.backupChave), undefined, "ainda não vale");
    const outra = await site.copGerar(), inp = c.locator("input[type=file]").first(); await inp.setInputFiles({ name: "x.txt", mimeType: "text/plain", buffer: Buffer.from(outra.arquivo) }); await c.getByText(/arquivo de outra chave/).waitFor();
    if (process.env.RAC_FOTO) { await c.scrollIntoViewIfNeeded(); await pag.screenshot({ path: `${process.env.RAC_FOTO}/copia-${tema}.png` }); }
    /* a cópia de verdade, cifrada com a chave pública que a tela gravou */
    await pag.evaluate(() => { window.__copia = null; SB.functions.invoke = async (n, o) => ({ data: o.body.tipo === "copia_baixar" ? new Blob([new Uint8Array(window.__copia)]) : { ok: true, configurado: true, copias: window.__copia ? [{ nome: "2026-12-20-090000.racbkp", tamanho: 900000 }] : [] } }); });
    await inp.setInputFiles({ name: "chave.txt", mimeType: "text/plain", buffer: Buffer.from(arq) }); await c.getByText(/Nenhuma cópia ainda/).waitFor();
    const g = await pag.evaluate(() => PESSOAL.backupChave); assert.ok(!JSON.stringify(g).includes("PRIVATE")); const u = await C.cifrar(TEXTO, await C.chaveValida(g), "2026-12-20T09:00:00Z");
    await pag.evaluate((b) => { window.__copia = b; copDesenhar(document.querySelector(".seg-copia .rac-pilha"), SEG.areaRestaurar, null); }, [...u]); await c.getByRole("button", { name: "Ensaiar" }).waitFor();
    if (process.env.RAC_FOTO) await pag.screenshot({ path: `${process.env.RAC_FOTO}/copia-pronta-${tema}.png` });
    await c.locator("li input[type=file]").setInputFiles({ name: "chave.txt", mimeType: "text/plain", buffer: Buffer.from(arq) }); await pag.waitForFunction(() => window.__previa); assert.equal((await pag.evaluate(() => window.__previa)).json.tabelas.lista[0].item, "pão com acento ✓"); assert.equal(await pag.evaluate(() => PESSOAL.ensaioCopia.arquivo), "2026-12-20-090000.racbkp");
    await c.getByText("Preencher a folha").tap(); await c.getByLabel("Onde estão os acessos").fill("senha: abc123"); await c.getByRole("button", { name: "Abrir a folha" }).tap(); await c.getByText(/parece ter uma senha/).waitFor(); assert.equal(await pag.locator("#impressao").count(), 0);
    await c.getByLabel("Onde estão os acessos").fill("No app Senhas"); assert.equal(await pag.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0); if (process.env.RAC_FOTO) await pag.screenshot({ path: `${process.env.RAC_FOTO}/continuidade-${tema}.png` });
    await c.getByRole("button", { name: "Abrir a folha" }).tap(); assert.match(await pag.locator("#impressao").innerText(), /No app Senhas/); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("abridor: uma página sozinha abre a cópia sem o RAC, sem login e sem internet", { skip: pular, timeout: 60000 }, async () => {
  const { chromium } = await import("playwright").catch(() => import("playwright-core")), nav = await chromium.launch({ executablePath: process.env.RAC_CHROMIUM || undefined }), ctx = await nav.newContext({ offline: true, acceptDownloads: true }), pag = await ctx.newPage(), dir = fs.mkdtempSync("/tmp/rac-abridor-");
  try {
    const k = await site.copGerar(), u = await C.cifrar(TEXTO, { id: k.id, publica: k.publica }, "2026-12-20T09:00:00Z"), html = site.copAbridor(); assert.doesNotMatch(html, /https?:\/\//); fs.writeFileSync(dir + "/a.html", html); await pag.goto("file://" + dir + "/a.html");
    await pag.locator("#a").setInputFiles({ name: "c.racbkp", mimeType: "application/octet-stream", buffer: Buffer.from(u) }); await pag.locator("#k").setInputFiles({ name: "k.txt", mimeType: "text/plain", buffer: Buffer.from(k.arquivo) });
    await pag.locator("#b").click(); const l = pag.getByText("Baixar os dados abertos"); await l.waitFor({ timeout: 15000 }); const [d] = await Promise.all([pag.waitForEvent("download"), l.click()]); assert.equal(fs.readFileSync(await d.path(), "utf8"), TEXTO);
  } finally { await nav.close(); fs.rmSync(dir, { recursive: true }); }
});
