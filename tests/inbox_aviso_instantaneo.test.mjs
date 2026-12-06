// RAC Inbox · Lote 10: aviso instantâneo do Gmail (Pub/Sub) e do Outlook (assinatura da Graph). Prova, sem rede real: o handshake da Graph, o clientState conferido por hash, o token OIDC do
// Google (assinado aqui com uma chave RSA de mentira), o disparo único da rotina, a renovação diária na rotina, as chamadas exatas ao Gmail (watch) e à Graph (PATCH/POST subscriptions)
// e o SQL da 082 no PGlite (segredo só como hash; renovar sem segredo novo mantém o anterior). TUDO FICTÍCIO.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { atenderAviso, verificarOidc, hashSegredo } from "../supabase/functions/rac-inbox-aviso/aviso.ts";
import { precisaRenovar, rodarRotina } from "../supabase/functions/rac-inbox/rotina.ts";
import { criarWorkerGmail } from "../supabase/functions/rac-inbox/gmail.ts";
import { criarWorkerOutlook } from "../supabase/functions/rac-inbox/outlook.ts";
import { criarRepositorio } from "../supabase/functions/rac-inbox/repositorio.ts";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const C1 = "cccccccc-0000-4000-8000-000000000001", R = "11111111-1111-4111-8111-111111111111";
const pedido = (p, extra = {}) => ({ metodo: "POST", consulta: new URLSearchParams(p), autorizacao: null, corpo: "", ...extra });
function bancoAviso(contas = {}) {
  const ev = { disparos: 0, renovar: [] };
  return { ev, banco: {
    async outlook(sub, hash) { return contas["o:" + sub + ":" + hash] ?? null; },
    async gmail(end) { return contas["g:" + end] ?? null; },
    async renovar(c) { ev.renovar.push(c); },
    async disparar() { ev.disparos++; return true; },
  } };
}
const CFG = { audienciaGmail: "https://x.supabase.co/functions/v1/rac-inbox-aviso?p=gmail", contaServicoGmail: "push@projeto-x.iam.gserviceaccount.com" };

test("Outlook: o handshake devolve o validationToken como texto puro; token estranho é recusado; nada é disparado", async () => {
  const { ev, banco } = bancoAviso();
  const r = await atenderAviso(pedido("p=outlook&validationToken=Validation%3A+Testing+client+application"), { banco, cfg: CFG, oidc: async () => null });
  assert.deepEqual([r.status, r.corpo, r.tipo], [200, "Validation: Testing client application", "text/plain"]);
  const ruim = await atenderAviso(pedido("p=outlook&validationToken=" + encodeURIComponent("a\nb")), { banco, cfg: CFG, oidc: async () => null });
  assert.equal(ruim.status, 400); assert.equal(ev.disparos, 0);
  assert.equal((await atenderAviso({ ...pedido("p=outlook&validationToken=x"), metodo: "GET" }, { banco, cfg: CFG, oidc: async () => null })).status, 405);
});

test("Outlook: só a notificação com o clientState certo (hash) dispara a rotina, uma vez por lote; aviso de ciclo de vida pede renovação", async () => {
  const seg = "segredo-ficticio-0123456789abcdefghijklmnop", h = await hashSegredo(seg);
  assert.match(h, /^[0-9a-f]{64}$/); assert.notEqual(h, seg);
  const { ev, banco } = bancoAviso({ ["o:sub-1:" + h]: C1 });
  const corpo = (itens) => JSON.stringify({ value: itens });
  const ok = await atenderAviso(pedido("p=outlook", { corpo: corpo([{ subscriptionId: "sub-1", clientState: seg, changeType: "created" }, { subscriptionId: "sub-1", clientState: seg }]) }), { banco, cfg: CFG, oidc: async () => null });
  assert.deepEqual([ok.status, ok.codigo, ev.disparos], [202, "disparado", 1]);
  const errado = await atenderAviso(pedido("p=outlook", { corpo: corpo([{ subscriptionId: "sub-1", clientState: "outro-segredo-qualquer-123456" }, { subscriptionId: "sub-2", clientState: seg }]) }), { banco, cfg: CFG, oidc: async () => null });
  assert.deepEqual([errado.status, errado.codigo, ev.disparos], [202, "ignorado", 1]);
  const ciclo = await atenderAviso(pedido("p=outlook", { corpo: corpo([{ subscriptionId: "sub-1", clientState: seg, lifecycleEvent: "reauthorizationRequired" }]) }), { banco, cfg: CFG, oidc: async () => null });
  assert.deepEqual([ciclo.codigo, ev.renovar, ev.disparos], ["ciclo_de_vida", [C1], 2]);
  assert.equal((await atenderAviso(pedido("p=outlook", { corpo: "não é json" }), { banco, cfg: CFG, oidc: async () => null })).status, 400);
  assert.equal((await atenderAviso(pedido("p=yahoo"), { banco, cfg: CFG, oidc: async () => null })).status, 404);
});

/* ---- token OIDC de mentira, assinado com uma chave RSA gerada aqui ---- */
const b64u = (b) => Buffer.from(b).toString("base64url");
async function chaveEToken(claims, kid = "k1") {
  const par = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", par.publicKey)), kid };
  const cab = b64u(JSON.stringify({ alg: "RS256", kid, typ: "JWT" })), corpo = b64u(JSON.stringify(claims));
  const ass = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", par.privateKey, new TextEncoder().encode(cab + "." + corpo));
  return { jwk, token: cab + "." + corpo + "." + b64u(new Uint8Array(ass)) };
}
const AGORA = 1796560000;
const CLAIMS = { iss: "https://accounts.google.com", aud: CFG.audienciaGmail, email: CFG.contaServicoGmail, email_verified: true, iat: AGORA - 10, exp: AGORA + 3600 };

test("Gmail: o token OIDC só vale com assinatura, emissor, audiência, conta de serviço e validade certos", async () => {
  const cfg = { audiencia: CFG.audienciaGmail, conta: CFG.contaServicoGmail };
  const { jwk, token } = await chaveEToken(CLAIMS);
  assert.ok(await verificarOidc(token, [jwk], cfg, AGORA));
  for (const [nome, mud] of [["audiência", { aud: "https://outro" }], ["conta", { email: "outra@x.iam.gserviceaccount.com" }], ["emissor", { iss: "https://evil.example" }], ["vencido", { exp: AGORA - 120 }], ["não verificada", { email_verified: false }]]) {
    const t = await chaveEToken({ ...CLAIMS, ...mud });
    assert.equal(await verificarOidc(t.token, [t.jwk], cfg, AGORA), null, nome);
  }
  const outra = await chaveEToken(CLAIMS);
  assert.equal(await verificarOidc(token, [outra.jwk], cfg, AGORA), null, "assinado por outra chave");
  const [a, b] = token.split("."), adulterado = a + "." + b64u(JSON.stringify({ ...CLAIMS, email: "x@y.z" })) + "." + token.split(".")[2];
  assert.equal(await verificarOidc(adulterado, [jwk], cfg, AGORA), null, "corpo adulterado");
});

test("Gmail: o push do Pub/Sub sem token válido é 401; com token, dispara só para endereço com aviso ativo; sem configuração, 503", async () => {
  const { ev, banco } = bancoAviso({ "g:eu@gmail.example": C1 });
  const dados = (e) => JSON.stringify({ message: { data: Buffer.from(JSON.stringify({ emailAddress: e, historyId: "123" })).toString("base64"), messageId: "1" }, subscription: "projects/x/subscriptions/y" });
  const { jwk, token } = await chaveEToken(CLAIMS), oidc = (t) => verificarOidc(t, [jwk], { audiencia: CFG.audienciaGmail, conta: CFG.contaServicoGmail }, AGORA);
  const semCfg = await atenderAviso(pedido("p=gmail", { corpo: dados("eu@gmail.example") }), { banco, cfg: { ...CFG, contaServicoGmail: null }, oidc });
  assert.equal(semCfg.status, 503);
  assert.equal((await atenderAviso(pedido("p=gmail", { corpo: dados("eu@gmail.example") }), { banco, cfg: CFG, oidc })).status, 401);
  assert.equal((await atenderAviso(pedido("p=gmail", { autorizacao: "Bearer " + token.slice(0, -4) + "AAAA", corpo: dados("eu@gmail.example") }), { banco, cfg: CFG, oidc })).status, 401);
  const ok = await atenderAviso(pedido("p=gmail", { autorizacao: "Bearer " + token, corpo: dados("EU@gmail.example") }), { banco, cfg: CFG, oidc });
  assert.deepEqual([ok.status, ok.codigo, ev.disparos], [204, "disparado", 1]);
  const outro = await atenderAviso(pedido("p=gmail", { autorizacao: "Bearer " + token, corpo: dados("ninguem@gmail.example") }), { banco, cfg: CFG, oidc });
  assert.deepEqual([outro.status, outro.codigo, ev.disparos], [204, "ignorado", 1]);
});

test("rotina: renovar quando nunca feita, pedida, vencendo em menos de 12 h ou renovada há mais de 20 h; depois de erro, espera 1 h", () => {
  const H = 3600_000, t = Date.parse("2026-12-06T12:00:00Z"), iso = (ms) => new Date(ms).toISOString();
  const base = { externo_id: "s", expira_em: iso(t + 40 * H), renovada_em: iso(t - 2 * H), renovar: false, tentativa_em: iso(t - 2 * H), erro: null };
  assert.equal(precisaRenovar(null, t), true);
  assert.equal(precisaRenovar(base, t), false);
  assert.equal(precisaRenovar({ ...base, renovar: true }, t), true);
  assert.equal(precisaRenovar({ ...base, expira_em: iso(t + 6 * H) }, t), true);
  assert.equal(precisaRenovar({ ...base, renovada_em: iso(t - 21 * H) }, t), true);
  assert.equal(precisaRenovar({ ...base, expira_em: null, erro: "aviso_recusado", tentativa_em: iso(t - 10 * 60_000) }, t), false);
  assert.equal(precisaRenovar({ ...base, expira_em: null, erro: "aviso_recusado", tentativa_em: iso(t - 2 * H) }, t), true);
});

const resp = (status, corpo) => ({ ok: status >= 200 && status < 300, status, json: async () => corpo });
const bancoG = { async pastaIdPorNome() { return null; }, async idsExternos() { return new Map(); }, async maiorUid() { return 0; }, async idExterno() { return null; } };

test("Gmail: assinar_aviso chama users.watch só na caixa de entrada, com o tópico; sem tópico válido, nada é chamado", async () => {
  const chamadas = [], agora = () => Date.parse("2026-12-06T12:00:00Z");
  const http = async (url, init) => { chamadas.push([url, init.method, JSON.parse(init.body)]); return resp(200, { historyId: "99", expiration: String(agora() + 7 * 86400_000) }); };
  const w = criarWorkerGmail({ acesso: "a", http, banco: bancoG, dono: R, conta: C1, agora });
  assert.deepEqual(await w.executar("assinar_aviso", { topico: "nada" }), { ok: false, erro: "aviso_nao_configurado" }); assert.equal(chamadas.length, 0);
  const r = await w.executar("assinar_aviso", { topico: "projects/rac-inbox-123/topics/gmail-aviso" });
  assert.deepEqual(r, { ok: true, dados: { expira_em: "2026-12-13T12:00:00.000Z", criada: true } });
  assert.deepEqual(chamadas, [["https://gmail.googleapis.com/gmail/v1/users/me/watch", "POST", { topicName: "projects/rac-inbox-123/topics/gmail-aviso", labelIds: ["INBOX"], labelFilterBehavior: "INCLUDE" }]]);
});

test("Outlook: assinar_aviso renova com PATCH; se a assinatura sumiu (404), cria outra na caixa de entrada com o clientState e a URL da função", async () => {
  const chamadas = [], agora = () => Date.parse("2026-12-06T12:00:00Z"); let patch = 200;
  const http = async (url, init) => { chamadas.push([init.method, url, JSON.parse(init.body)]); if (init.method === "PATCH") return resp(patch, patch === 200 ? { expirationDateTime: "2026-12-08T12:00:00.0000000Z" } : { error: { code: "ResourceNotFound" } }); return resp(201, { id: "nova-sub-1", expirationDateTime: "2026-12-08T12:00:00Z" }); };
  const w = criarWorkerOutlook({ acesso: "a", http, banco: bancoG, dono: R, conta: C1, agora });
  const ped = { url: "https://x.supabase.co/functions/v1/rac-inbox-aviso", segredo: "S".repeat(43), externo_id: "velha-sub", minutos: 2880 };
  assert.deepEqual(await w.executar("assinar_aviso", { ...ped, url: "https://evil.example/hook" }), { ok: false, erro: "aviso_nao_configurado" });
  assert.deepEqual(await w.executar("assinar_aviso", ped), { ok: true, dados: { externo_id: "velha-sub", expira_em: "2026-12-08T12:00:00.000Z", criada: false } });
  assert.deepEqual(chamadas[0], ["PATCH", "https://graph.microsoft.com/v1.0/subscriptions/velha-sub", { expirationDateTime: "2026-12-08T12:00:00.000Z" }]);
  patch = 404; chamadas.length = 0;
  assert.deepEqual(await w.executar("assinar_aviso", ped), { ok: true, dados: { externo_id: "nova-sub-1", expira_em: "2026-12-08T12:00:00.000Z", criada: true } });
  assert.deepEqual(chamadas[1], ["POST", "https://graph.microsoft.com/v1.0/subscriptions", { changeType: "created", notificationUrl: ped.url + "?p=outlook", lifecycleNotificationUrl: ped.url + "?p=outlook", resource: "me/mailFolders('inbox')/messages", expirationDateTime: "2026-12-08T12:00:00.000Z", clientState: "S".repeat(43) }]);
  patch = 403; assert.deepEqual(await w.executar("assinar_aviso", ped), { ok: false, erro: "aviso_recusado" });
});

test("rotina: depois da sincronização, a conta Outlook ganha a assinatura e só o HASH do segredo vai ao banco; erro fica registrado e não derruba a rodada", async () => {
  const salvos = [], falhas = [], pedidos = [];
  let assinatura = null, falhar = false;
  const banco = {
    async contasAutomaticas() { return [{ conta: C1, dono: R, provedor: "outlook", apelido: "o", notificar: false, pasta_id: "dddddddd-0000-4000-8000-000000000001", falhas: 0, ultima_tentativa_em: null, endereco: "Eu@Outlook.example" }]; },
    async travar() { return true; }, async destravar() {}, async pasta() { return { id: "p", nome_externo: "inbox" }; }, async estadoSync() { return null; },
    async aplicarSync() { return { novas: 0, atualizadas: 0, removidas: 0 }; }, async falhaSync() {}, async estadoConta() {}, async pendentes() { return []; }, async marcarNotificadas() {},
    async assinatura() { return assinatura; }, async salvarAssinatura(d, c, a) { salvos.push(a); }, async falhaAssinatura(d, c, a) { falhas.push(a); },
  };
  const wk = { async executar(op, ped) {
    if (op === "listar_mensagens") return { ok: true, dados: { exame: { uidvalidity: 1, uidnext: 1 }, mensagens: [], mensagens_na_pasta: 0, mais: false } };
    if (op === "assinar_aviso") { pedidos.push(ped); return falhar ? { ok: false, erro: "aviso_recusado" } : { ok: true, dados: { externo_id: "sub-9", expira_em: "2026-12-08T12:00:00.000Z", criada: true } }; }
    return { ok: false, erro: "nao_esperado" };
  } };
  const cofre = { async ler() { return "x"; } }, logs = [];
  const rodar = () => rodarRotina({ banco, cofre, worker: wk, aviso: null, registrar: (e) => logs.push(e), workerDaConta: async () => ({ ok: true, worker: wk }), avisoInstantaneo: { url: "https://x.supabase.co/functions/v1/rac-inbox-aviso", topicoGmail: null } });
  const r = await rodar();
  assert.equal(r.falhas, 0);
  assert.equal(pedidos.length, 1); assert.match(pedidos[0].segredo, /^[A-Za-z0-9_-]{43}$/);
  assert.deepEqual(salvos, [{ provedor: "outlook", endereco: "eu@outlook.example", externo_id: "sub-9", segredo_hash: await hashSegredo(pedidos[0].segredo), expira_em: "2026-12-08T12:00:00.000Z" }]);
  assert.ok(!JSON.stringify(salvos).includes(pedidos[0].segredo), "o segredo nunca vai ao banco");
  assinatura = { externo_id: "sub-9", expira_em: new Date(Date.now() + 40 * 3600_000).toISOString(), renovada_em: new Date().toISOString(), renovar: false, tentativa_em: new Date().toISOString(), erro: null };
  await rodar(); assert.equal(pedidos.length, 1, "em dia: nenhuma chamada a mais");
  assinatura = null; falhar = true; const r2 = await rodar();
  assert.equal(r2.falhas, 0); assert.deepEqual(falhas, [{ provedor: "outlook", endereco: "eu@outlook.example", erro: "aviso_recusado" }]);
  assert.ok(logs.some((l) => l.codigo === "aviso_assinatura_falhou" && l.detalhe === "aviso_recusado"));
});

/* ---------- SQL da 082 (PGlite) ---------- */
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
test("no CI o PGlite está instalado: o teste da 082 não pode ser pulado", () => { if (process.env.CI) assert.ok(PGlite, "sem PGlite no CI"); });
const sessaoDe = (q) => ({ exec: async (t, p = []) => (await q.query(t, p)).rows, transacao: (f) => f(sessaoDe(q)) });

test("PGlite · 082: tabelas no schema privado sem acesso de anon/authenticated; salvar guarda só o hash e renovar sem segredo novo mantém o anterior; disparo segura repetição", { skip: !PGlite }, async () => {
  const db = await PGlite.create();
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create table public.inbox_contas (id uuid, dono uuid, provedor text, endereco text, primary key (id), unique (id, dono));
    create schema inbox_cofre; insert into public.inbox_contas values ('${C1}', '${R}', 'outlook', 'eu@outlook.example');`);
  const sql = ler("supabase/082_inbox_aviso_instantaneo.sql");
  await db.exec(sql); await db.exec(sql);   // pode rodar de novo
  const repo = criarRepositorio(sessaoDe(db)), H1 = "a".repeat(64);
  assert.equal(await repo.assinatura(R, C1), null);
  await repo.salvarAssinatura(R, C1, { provedor: "outlook", endereco: "eu@outlook.example", externo_id: "sub-1", segredo_hash: H1, expira_em: "2026-12-08T12:00:00.000Z" });
  await repo.salvarAssinatura(R, C1, { provedor: "outlook", endereco: "eu@outlook.example", externo_id: "sub-1", segredo_hash: null, expira_em: "2026-12-09T12:00:00.000Z" });
  const l = (await db.query("select externo_id, segredo_hash, expira_em, renovar, erro from inbox_cofre.assinaturas")).rows[0];
  assert.deepEqual([l.externo_id, l.segredo_hash, new Date(l.expira_em).toISOString(), l.renovar, l.erro], ["sub-1", H1, "2026-12-09T12:00:00.000Z", false, null]);
  await repo.falhaAssinatura(R, C1, { provedor: "outlook", endereco: "eu@outlook.example", erro: "aviso_recusado" });
  const a = await repo.assinatura(R, C1); assert.equal(a.erro, "aviso_recusado"); assert.equal(a.externo_id, "sub-1");
  assert.equal(await repo.assinatura("33333333-3333-4333-8333-333333333333", C1), null, "filtra pelo dono");
  await assert.rejects(db.query("insert into inbox_cofre.assinaturas (conta_id, dono, provedor, endereco, segredo_hash) values ($1, $2, 'outlook', 'x@y.z', 'segredo-em-claro')", [C1, R]), "só hash hexadecimal");
  for (const papel of ["anon", "authenticated"]) {
    await db.exec("set role " + papel);
    try { await assert.rejects(db.query("select * from inbox_cofre.assinaturas"), papel); } finally { await db.exec("reset role"); }
  }
  assert.match(sql, /interval '8 seconds'/); assert.match(sql, /revoke all on function inbox_cofre\.disparar_rotina\(\) from public, anon, authenticated, service_role/);
  assert.match(sql, /'rac_chave_publica'/); assert.match(sql, /'rac_rotina'/); assert.doesNotMatch(sql, /service_role_key|eyJ/);
});

test("a função rac-inbox-aviso: sem escape \\uXXXX no fonte, sem gravar corpo nem e-mail no log, e só lê as tabelas privadas", () => {
  const idx = ler("supabase/functions/rac-inbox-aviso/index.ts"), av = ler("supabase/functions/rac-inbox-aviso/aviso.ts");
  for (const t of [idx, av]) assert.doesNotMatch(t, /\\u[0-9a-fA-F]{4}|\\u\{/);
  assert.doesNotMatch(idx, /console\.log\([^)]*corpo/); assert.match(idx, /rac_inbox_aviso: e/);
  assert.doesNotMatch(idx + av, /api\.anthropic|insert into|delete from/i);
});

test("Lote 12 · Outlook: a leitura pede o corpo em HTML, devolve o texto convertido e o HTML original (até o limite); Gmail devolve o HTML alternativo junto do texto", async () => {
  const pedidos = [];
  const banco = { async pastaIdPorNome() { return "p1"; }, async idsExternos() { return new Map(); }, async maiorUid() { return 0; }, async idExterno() { return "AAMk-Msg_0001="; } };
  const http = async (url, init) => { pedidos.push(init.headers.Prefer || ""); return resp(200, { id: "AAMk-Msg_0001=", subject: "Fatura", isRead: true, hasAttachments: false, body: { contentType: "html", content: "<p>Olá <b>Rayner</b></p>" } }); };
  const w = criarWorkerOutlook({ acesso: "a", http, banco, dono: R, conta: C1 });
  const r = await w.executar("ler_mensagem", { pasta: "inbox", uid: 1 });
  assert.equal(r.ok, true); assert.match(pedidos[0], /outlook\.body-content-type="html"/);
  assert.deepEqual([r.dados.mensagem.texto, r.dados.mensagem.formato, r.dados.mensagem.html], ["Olá Rayner", "html_convertido", "<p>Olá <b>Rayner</b></p>"]);
});
