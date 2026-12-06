// RAC Inbox · Lote 9 · anexos maiores (decisão do dono, 06/12/2026): Gmail e Outlook até 10 MB e 10 arquivos; iCloud continua em 2,5 MB e 5 arquivos (Worker no plano gratuito da Cloudflare).
// Prova: o limite de CADA provedor é conferido antes de abrir o cofre; o Gmail usa o envio em etapas (resumable) acima de 5 MB, só para uma sessão do Google; o Outlook, acima de 3 MB, cria rascunho
// e manda os arquivos grandes por sessão de upload (pedaços múltiplos de 320 KiB, sem o token de acesso, só para host da Microsoft), e recusa confirmada apaga o rascunho. TUDO FICTÍCIO.
import { test } from "node:test";
import assert from "node:assert/strict";
import { anexosForaDoLimite, LIMITES_ANEXOS_PROVEDOR, empacotar } from "../supabase/functions/rac-inbox/contrato.ts";
import { atender } from "../supabase/functions/rac-inbox/servico.ts";
import { criarWorkerGmail, sessaoGoogleOk, LIMITE_MULTIPART } from "../supabase/functions/rac-inbox/gmail.ts";
import { criarWorkerOutlook, sessaoMicrosoftOk, ANEXO_DIRETO_MAX, PEDACO_UPLOAD } from "../supabase/functions/rac-inbox/outlook.ts";

const B64 = (n) => Buffer.alloc(n, 7).toString("base64"), ANX = (n, nome = "arquivo.bin") => ({ nome, tipo: "application/octet-stream", base64: B64(n) });
const MB = 1048576;

test("limites por provedor: Gmail e Outlook 10 MB e 10 arquivos; iCloud 2,5 MB e 5 arquivos", () => {
  assert.deepEqual(LIMITES_ANEXOS_PROVEDOR, { icloud: { quantidade: 5, bytes: 2621440 }, gmail: { quantidade: 10, bytes: 10485760 }, outlook: { quantidade: 10, bytes: 10485760 } });
  assert.equal(anexosForaDoLimite("gmail", [ANX(10 * MB)]), null); assert.equal(anexosForaDoLimite("outlook", [ANX(10 * MB + 1)]), "anexos_grandes_demais");
  assert.equal(anexosForaDoLimite("icloud", [ANX(2621441)]), "anexos_grandes_demais"); assert.equal(anexosForaDoLimite("icloud", Array.from({ length: 6 }, () => ANX(10))), "anexos_demais");
  assert.equal(anexosForaDoLimite("gmail", Array.from({ length: 10 }, () => ANX(10))), null); assert.equal(anexosForaDoLimite("gmail", undefined), null);
});

test("o serviço recusa anexo acima do limite do provedor ANTES de abrir o cofre ou chamar o Worker", async () => {
  const U = "11111111-1111-4111-8111-111111111111", C = "aaaaaaaa-0000-4000-8000-000000000001", E = "eeeeeeee-0000-4000-8000-000000000001";
  const chamadas = [], cofre = { async ler() { chamadas.push("cofre"); return empacotar("ana@icloud.com", "abcd-efgh-ijkl-mnop"); }, async marcar() {}, async guardar() {}, async remover() {}, async estado() { return "ativa"; } };
  const ctx = (provedor) => ({ usuario: { id: U, mfaOk: true }, cofre, worker: { async executar(op) { chamadas.push(op); return { ok: false, erro: "x" }; } }, registrar() {}, banco: { async contaProvedor() { return { provedor, endereco: "ana@icloud.com" }; } } });
  const ped = (anexos) => ({ operacao: "enviar_mensagem", conta_id: C, envio_id: E, modo: "novo", para: ["b@exemplo.com"], cc: [], cco: [], assunto: "a", texto: "b", anexos });
  const r = await atender(ped([ANX(3 * MB)]), ctx("icloud")); assert.deepEqual([r.status, r.corpo.erro], [413, "anexos_grandes_demais"]);
  assert.equal((await atender(ped(Array.from({ length: 6 }, () => ANX(10))), ctx("icloud"))).corpo.erro, "anexos_demais"); assert.deepEqual(chamadas, [], "nada foi lido nem chamado");
  assert.equal((await atender(ped([ANX(11 * MB)]), ctx("gmail"))).corpo.erro, "anexos_grandes_demais", "o contrato já recusa acima de 10 MB");
});

/* ---------- Gmail: envio em etapas ---------- */
const ACESSO = "acesso-ficticio-0123456789", ENT = { dono: "d", conta: "c" }, repo = { pastaIdPorNome: async () => "p", idsExternos: async () => new Map(), maiorUid: async () => 0, idExterno: async () => null };
const PED = (anexos) => ({ de: "eu@example.com", para: ["ana@example.com"], cc: [], cco: [], assunto: "Arquivos", texto: "Segue.", message_id: "<e9@example.com>", data: "2026-12-06T10:00:00Z", anexos });
function rede(rota) {
  const chamadas = [];
  return { chamadas, http: async (url, init = {}) => { const c = { url, metodo: init.method ?? "GET", headers: init.headers || {}, tamanho: init.body ? init.body.length : 0, binario: init.body instanceof Uint8Array }; chamadas.push(c);
    const [status, corpo, cab] = rota(c); if (corpo instanceof Error) throw corpo; return { ok: status >= 200 && status < 300, status, json: async () => corpo ?? {}, headers: { get: (n) => (cab || {})[n.toLowerCase()] ?? null } }; } };
}
const SESSAO = "https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=resumable&upload_id=XYZ";

test("Gmail: acima de 5 MB abre a sessão (nada sai) e manda o MIME inteiro num PUT binário para a sessão do Google; até 5 MB continua o multipart", async () => {
  assert.ok(sessaoGoogleOk(SESSAO)); for (const u of ["http://gmail.googleapis.com/upload/x", "https://evil.example/upload/x", "https://gmail.googleapis.com/gmail/v1/x", "https://u:p@www.googleapis.com/upload/x"]) assert.ok(!sessaoGoogleOk(u), u);
  const g = rede((c) => (c.metodo === "POST" ? [200, {}, { location: SESSAO }] : [200, { id: "m1" }]));
  const r = await criarWorkerGmail({ acesso: ACESSO, http: g.http, banco: repo, ...ENT }).executar("enviar", PED([ANX(6 * MB, "video.mp4")]));
  assert.deepEqual(r, { ok: true, dados: { resultado: "enviado" } });
  assert.deepEqual(g.chamadas.map((c) => [c.metodo, c.url.split("?")[1]]), [["POST", "uploadType=resumable"], ["PUT", "uploadType=resumable&upload_id=XYZ"]]);
  assert.equal(g.chamadas[0].headers["X-Upload-Content-Type"], "message/rfc822"); assert.ok(Number(g.chamadas[0].headers["X-Upload-Content-Length"]) > LIMITE_MULTIPART);
  assert.ok(g.chamadas[1].binario && g.chamadas[1].tamanho === Number(g.chamadas[0].headers["X-Upload-Content-Length"]), "o PUT leva os bytes exatos anunciados");
  const p = rede(() => [200, { id: "m2" }]); await criarWorkerGmail({ acesso: ACESSO, http: p.http, banco: repo, ...ENT }).executar("enviar", PED([ANX(2 * MB)]));
  assert.deepEqual(p.chamadas.map((c) => [c.metodo, c.url.split("?")[1]]), [["POST", "uploadType=multipart"]]);
});
test("Gmail em etapas: sessão inválida ou recusada = recusa confirmada (nada sai); depois do PUT, rede/5xx = incerto e 4xx = recusado", async () => {
  const caso = async (rota) => { const g = rede(rota); return [await criarWorkerGmail({ acesso: ACESSO, http: g.http, banco: repo, ...ENT }).executar("enviar", PED([ANX(6 * MB)])), g]; };
  let [r, g] = await caso((c) => (c.metodo === "POST" ? [200, {}, { location: "https://evil.example/upload/x" }] : [200, {}])); assert.equal(r.erro, "envio_recusado"); assert.ok(!g.chamadas.some((c) => c.metodo === "PUT"), "nunca manda para endereço fora do Google");
  [r] = await caso((c) => (c.metodo === "POST" ? [400, {}] : [200, {}])); assert.equal(r.erro, "envio_recusado");
  [r] = await caso((c) => (c.metodo === "POST" ? [0, new Error("rede")] : [200, {}])); assert.equal(r.erro, "envio_recusado", "a sessão não foi aberta: nada saiu");
  [r] = await caso((c) => (c.metodo === "POST" ? [200, {}, { location: SESSAO }] : [0, new Error("rede")])); assert.equal(r.erro, "envio_incerto");
  [r] = await caso((c) => (c.metodo === "POST" ? [200, {}, { location: SESSAO }] : [503, {}])); assert.equal(r.erro, "envio_incerto");
  [r] = await caso((c) => (c.metodo === "POST" ? [200, {}, { location: SESSAO }] : [400, {}])); assert.equal(r.erro, "envio_recusado");
});

/* ---------- Outlook: rascunho + sessão de upload ---------- */
const UP = "https://outlook.office.com/api/v2.0/Users('x')/Messages('y')/AttachmentSessions('z')?authtoken=abc";
function graph({ sessao = UP, putFalha = null, send = [202, {}] } = {}) {
  return rede((c) => {
    const u = new URL(c.url);
    if (c.metodo === "POST" && u.pathname.endsWith("/me/messages")) return [201, { id: "AAMk-Rasc=" }];
    if (c.metodo === "POST" && u.pathname.endsWith("/createUploadSession")) return [201, { uploadUrl: sessao }];
    if (c.metodo === "POST" && u.pathname.endsWith("/attachments")) return [201, {}];
    if (c.metodo === "PUT") return putFalha && putFalha(c) ? [500, {}] : [200, {}];
    if (c.metodo === "POST" && u.pathname.endsWith("/send")) return send;
    if (c.metodo === "DELETE") return [204, {}];
    if (c.metodo === "POST" && u.pathname.endsWith("/sendMail")) return [202, {}];
    return [404, {}];
  });
}
const enviarO = (g, anexos) => criarWorkerOutlook({ acesso: ACESSO, http: g.http, banco: repo, ...ENT }).executar("enviar", PED(anexos));

test("Outlook: acima de 3 MB cria rascunho, anexa o pequeno num POST e o grande por sessão de upload (pedaços de 320 KiB, sem o token), e só então envia", async () => {
  assert.ok(sessaoMicrosoftOk(UP)); for (const u of ["https://evil.example/x", "http://outlook.office.com/x", "https://outlook.office.com.evil.example/x"]) assert.ok(!sessaoMicrosoftOk(u), u);
  assert.equal(PEDACO_UPLOAD % 327680, 0); assert.equal(ANEXO_DIRETO_MAX, 3 * MB);
  const g = graph(), grande = 7 * MB, r = await enviarO(g, [ANX(1000, "nota.txt"), ANX(grande, "video.mp4")]);
  assert.deepEqual(r, { ok: true, dados: { resultado: "enviado" } });
  const passos = g.chamadas.map((c) => c.metodo + " " + new URL(c.url).pathname.split("/").pop());
  assert.deepEqual(passos.filter((x) => !x.startsWith("PUT")), ["POST messages", "POST attachments", "POST createUploadSession", "POST send"]);
  const puts = g.chamadas.filter((c) => c.metodo === "PUT");
  assert.equal(puts.length, Math.ceil(grande / PEDACO_UPLOAD)); assert.ok(puts.every((c) => c.binario && !("Authorization" in c.headers)), "o PUT leva bytes e nunca o token de acesso");
  assert.equal(puts[0].headers["Content-Range"], `bytes 0-${PEDACO_UPLOAD - 1}/${grande}`); assert.equal(puts.at(-1).headers["Content-Range"].split("/")[1], String(grande));
  assert.equal(puts.reduce((s, c) => s + c.tamanho, 0), grande, "o arquivo vai inteiro");
  const pequeno = graph(); await enviarO(pequeno, [ANX(2 * MB)]); assert.deepEqual(pequeno.chamadas.map((c) => new URL(c.url).pathname.split("/").pop()), ["sendMail"], "até 3 MB continua o sendMail de sempre");
});
test("Outlook grande: sessão fora da Microsoft ou pedaço recusado apagam o rascunho (nada saiu); envio sem resposta = incerto e o rascunho fica", async () => {
  let g = graph({ sessao: "https://evil.example/upload" }), r = await enviarO(g, [ANX(4 * MB)]);
  assert.equal(r.erro, "envio_recusado"); assert.ok(!g.chamadas.some((c) => c.metodo === "PUT")); assert.ok(g.chamadas.some((c) => c.metodo === "DELETE")); assert.ok(!g.chamadas.some((c) => c.url.endsWith("/send")));
  g = graph({ putFalha: (c) => !c.headers["Content-Range"].startsWith("bytes 0-") }); r = await enviarO(g, [ANX(4 * MB)]);
  assert.equal(r.erro, "envio_recusado"); assert.ok(g.chamadas.some((c) => c.metodo === "DELETE")); assert.ok(!g.chamadas.some((c) => c.url.endsWith("/send")));
  g = graph({ send: [503, {}] }); r = await enviarO(g, [ANX(4 * MB)]); assert.equal(r.erro, "envio_incerto"); assert.ok(!g.chamadas.some((c) => c.metodo === "DELETE"), "incerto: PODE ter saído, o rascunho fica");
});
