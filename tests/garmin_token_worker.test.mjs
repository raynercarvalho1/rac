// Worker rac-garmin-token (05/12/2026): autenticação por assinatura, destino fixo, chave da Garmin nunca devolvida, e a ligação com a função garmin.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const W = await import(new URL("../experimentos/rac-garmin-token-worker/src/index.mjs", import.meta.url));
const ler = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const b64u = (b) => Buffer.from(b).toString("base64url");
const par = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const env = { GARMIN_RELAY_PUBLICA: JSON.stringify(await crypto.subtle.exportKey("jwk", par.publicKey)) };
const assinar = async (ts, chave = par.privateKey) => b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, chave, new TextEncoder().encode("POST /token " + ts)));
const pedido = async (o = {}) => {
  const ts = "ts" in o ? o.ts : String(Math.floor(Date.now() / 1000));
  const h = { "x-rac-ts": ts, "x-rac-sig": "sig" in o ? o.sig : await assinar(ts), "x-garmin-key": "chave" in o ? o.chave : "CHAVE-SECRETA-DE-TESTE-123" };
  for (const k of Object.keys(h)) if (h[k] === null) delete h[k];
  return new Request("https://w.example/" + (o.caminho ?? "token"), { method: o.metodo ?? "POST", headers: h });
};
async function rodar(req, garmin) {
  const orig = globalThis.fetch, chamadas = [];
  globalThis.fetch = async (u, init) => { chamadas.push({ u: String(u), init }); return garmin(u, init); };
  try { const r = await W.default.fetch(req, env); return { r, corpo: await r.text(), chamadas }; } finally { globalThis.fetch = orig; }
}
const ok = async () => new Response("TOKEN-DA-GARMIN-ABC", { status: 200 });

test("sem assinatura, com assinatura errada, expirada ou de outra chave: 401 e a Garmin nem é chamada", async () => {
  const outra = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const velho = String(Math.floor(Date.now() / 1000) - 120), futuro = String(Math.floor(Date.now() / 1000) + 300);
  for (const o of [{ sig: null }, { ts: null }, { sig: "AAAA" }, { ts: velho, sig: await assinar(velho) }, { ts: futuro, sig: await assinar(futuro) }, { sig: await assinar(String(Math.floor(Date.now() / 1000)), outra.privateKey) }, { ts: "abc" }]) {
    const x = await rodar(await pedido(o), ok);
    assert.equal(x.r.status, 401, JSON.stringify(Object.keys(o))); assert.equal(x.chamadas.length, 0, "não chama a Garmin");
  }
});
test("só POST /token é atendido; o resto é 401 igual (não revela o Worker)", async () => {
  for (const o of [{ metodo: "GET" }, { caminho: "outro" }, { caminho: "token/x" }]) {
    const x = await rodar(o.metodo === "GET" ? new Request("https://w.example/token") : await pedido(o), ok); assert.equal(x.r.status, 401); assert.equal(x.chamadas.length, 0);
  }
});
test("pedido assinado: chama SÓ o endpoint fixo de token, com POST, Accept e ApiKey; devolve o token e nunca a chave", async () => {
  const x = await rodar(await pedido(), ok);
  assert.equal(x.r.status, 200); const j = JSON.parse(x.corpo);
  assert.deepEqual([j.ok, j.status, j.token, j.versao], [true, 200, "TOKEN-DA-GARMIN-ABC", W.VERSAO]);
  assert.equal(x.chamadas.length, 1); assert.equal(x.chamadas[0].u, W.DESTINO);
  assert.equal(x.chamadas[0].init.method, "POST"); assert.equal(x.chamadas[0].init.headers.Authorization, "ApiKey CHAVE-SECRETA-DE-TESTE-123"); assert.equal(x.chamadas[0].init.headers.Accept, "*/*");
  assert.ok(!x.corpo.includes("CHAVE-SECRETA-DE-TESTE-123"), "a chave não volta na resposta");
  assert.equal(W.DESTINO, "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token");
});
test("erro da Garmin (500, 401) e falha de rede viram resposta sem token e sem a chave", async () => {
  for (const g of [async () => new Response("", { status: 500 }), async () => new Response("", { status: 401 }), async () => { throw new Error("rede CHAVE-SECRETA-DE-TESTE-123"); }]) {
    const x = await rodar(await pedido(), g); const j = JSON.parse(x.corpo);
    assert.equal(j.ok, false); assert.ok(!("token" in j)); assert.ok(!x.corpo.includes("CHAVE-SECRETA-DE-TESTE-123"));
  }
  const a = JSON.parse((await rodar(await pedido(), async () => new Response("", { status: 500 }))).corpo); assert.equal(a.status, 500);
});
test("chave da Garmin ausente, vazia ou com caracteres estranhos: 400 sem chamar a Garmin", async () => {
  for (const chave of [null, "", "com espaço dentro", "x".repeat(500)]) { const x = await rodar(await pedido({ chave }), ok); assert.equal(x.r.status, 400); assert.equal(x.chamadas.length, 0); }
});
test("o Worker não escreve em log e não tem outro destino nem armazenamento", () => {
  const f = ler("experimentos/rac-garmin-token-worker/src/index.mjs").replace(/^\s*\/\/.*$/gm, "");
  assert.ok(!/console\./.test(f), "sem console"); assert.ok(!/KV|R2|D1|Durable|caches\./.test(f), "sem armazenamento");
  assert.equal((f.match(/https?:\/\//g) || []).length, 1, "um único destino");
  const c = JSON.parse(ler("experimentos/rac-garmin-token-worker/wrangler.jsonc").replace(/^\s*\/\/.*$/gm, ""));
  assert.equal(c.name, "rac-garmin-token"); assert.equal(c.observability.enabled, false);
  const pub = JSON.parse(c.vars.GARMIN_RELAY_PUBLICA); assert.equal(pub.kty, "EC"); assert.ok(!pub.d, "só a chave PÚBLICA vai ao repositório");
  assert.deepEqual(Object.keys(c.vars), ["GARMIN_RELAY_PUBLICA"]);
});

test("workflow de publicação: manual, só main, testes antes sem secrets, Wrangler do lockfile, nada de secret criado e URL fora do log", () => {
  const w = ler(".github/workflows/garmin-token-worker-publicar.yml");
  assert.match(w, /on:\s*\n\s*workflow_dispatch:/); assert.ok(!/\n\s*(push|pull_request|schedule)\s*:/.test(w), "nada dispara sozinho");
  assert.match(w, /permissions: \{\}/); assert.equal((w.match(/environment: cloudflare-production/g) || []).length, 1, "só o job publicar usa o Environment");
  const verificar = w.slice(w.indexOf("  verificar:"), w.indexOf("  publicar:")); assert.ok(!/secrets\.|environment:/.test(verificar), "o job de testes não tem secrets");
  assert.match(w, /refs\/heads\/main/); assert.match(w, /npm ci --prefix .* --ignore-scripts/); assert.match(w, /node --test tests\/garmin_token_worker\.test\.mjs/);
  assert.ok(!/secret (put|bulk)|wrangler secret/.test(w), "não cria nem troca secrets do Worker");
  assert.ok(!/GARMIN_PERSONAL_API_KEY/.test(w), "a chave da Garmin não passa pelo workflow");
  assert.match(w, /add-mask::\$URL/); assert.match(w, /workers\\\.dev#https:\/\/<oculto>/, "a URL é ocultada no log");
  for (const a of w.match(/uses: [^\s]+/g)) assert.match(a, /@[0-9a-f]{40}$/, "ação fixada por SHA: " + a);
});

test("função garmin: pede o token ao Worker com o pedido assinado, mantém o caminho direto como reserva e nunca registra a chave nem o token", () => {
  const f = ler("supabase/functions/garmin/index.ts"), t = f.slice(f.indexOf("let caminhoDoToken"), f.indexOf("async function garmin(tok"));
  assert.match(t, /"POST \/token " \+ ts/, "a mensagem assinada é a que o Worker confere");
  assert.match(ler("experimentos/rac-garmin-token-worker/src/index.mjs"), /"POST \/token " \+ ts/);
  assert.match(t, /\.eq\("chave", "garmin_relay"\)/); assert.match(t, /"x-garmin-key": key/); assert.match(t, /base \+ "\/token"/, "a chave vai em cabeçalho, nunca na URL");
  assert.ok(t.indexOf("tokenPeloWorker(key)") < t.indexOf("const pausas = [0, 2000, 5000, 9000]"), "Worker primeiro, direto depois");
  assert.match(t, /ApiKey " \+ key/, "o caminho direto continua existindo como reserva");
  assert.match(t, /r\.status === 401/, "chave recusada não repete");
  assert.ok(!/console\./.test(t), "sem log"); assert.ok(!/\+ key[^\n]*(Error|erro)/.test(t.replace(/Authorization: "ApiKey " \+ key/g, "")), "a chave não entra em mensagem de erro");
  assert.match(f, /res\["garmin_token_via"\] = caminhoDoToken/, "a rotina registra só o caminho (worker/direto)");
  assert.ok(/passo\("garmin_token"/.test(f) && /return "ok"/.test(f), "o resultado 'ok' do passo continua igual (monitor)");
});
