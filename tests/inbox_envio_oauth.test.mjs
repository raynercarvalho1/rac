// RAC Inbox · I4 lote 4 · ENVIAR pelo Gmail e pelo Outlook (verbo `enviar`, o mesmo que envio.ts usa com o Worker do iCloud): MIME do Gmail, resposta encadeada, resultado incerto nunca confundido com falha.
// Provedores de MENTIRA: nada vai ao Google nem à Microsoft. TUDO FICTÍCIO (só endereços @example.*).
import { test } from "node:test";
import assert from "node:assert/strict";
import { criarWorkerGmail, montarMime } from "../supabase/functions/rac-inbox/gmail.ts";

const ACESSO = "ya29.acesso-ficticio-0123456789";
const ENTRADA = { dono: "d", conta: "c" }, repoFalso = { pastaIdPorNome: async () => "p", idsExternos: async () => new Map(), maiorUid: async () => 0, idExterno: async () => null };
const decB64u = (t) => Buffer.from(t, "base64url").toString("utf8");
const PEDIDO = { de: "eu@example.com", para: ["ana@example.com"], cc: [], cco: [], assunto: "Reunião às 15h", texto: "Olá,\nnos vemos amanhã.\n", message_id: "<e1@example.com>", data: "2026-11-21T14:00:00Z" };
const cabecalhos = (mime) => Object.fromEntries(mime.split("\r\n\r\n")[0].replace(/\r\n /g, " ").split("\r\n").map((l) => [l.slice(0, l.indexOf(":")).toLowerCase(), l.slice(l.indexOf(":") + 1).trim()]));
const palavra = (v) => v.replace(/=\?UTF-8\?B\?([^?]*)\?=\s*/g, (_m, b) => Buffer.from(b, "base64").toString("utf8"));

test("montarMime: cabeçalhos, assunto com acento em palavra codificada, corpo em base64 com linhas de até 76 e \\r\\n, Bcc só quando há, In-Reply-To e References só em resposta", () => {
  const m = montarMime({ ...PEDIDO, cco: ["oculta@example.com"], cc: ["bia@example.com", "caio@example.com"] }), c = cabecalhos(m);
  assert.deepEqual([c.from, c.to, c.cc, c.bcc, c["message-id"], c["mime-version"], c["content-type"], c["content-transfer-encoding"]], ["eu@example.com", "ana@example.com", "bia@example.com, caio@example.com", "oculta@example.com", "<e1@example.com>", "1.0", "text/plain; charset=UTF-8", "base64"]);
  assert.equal(palavra(c.subject), "Reunião às 15h"); assert.equal(c.date, "Sat, 21 Nov 2026 14:00:00 +0000"); assert.ok(!("in-reply-to" in c) && !("references" in c));
  const corpo = m.split("\r\n\r\n")[1]; assert.equal(Buffer.from(corpo.replace(/\r\n/g, ""), "base64").toString("utf8"), "Olá,\r\nnos vemos amanhã.\r\n", "o texto vai com \\r\\n"); assert.ok(corpo.split("\r\n").every((l) => l.length <= 76));
  const semBcc = cabecalhos(montarMime(PEDIDO)); assert.ok(!("bcc" in semBcc) && !("cc" in semBcc));
  const r = cabecalhos(montarMime({ ...PEDIDO, em_resposta_a: "<orig@mail.example>", referencias: ["<a@mail.example>", "<orig@mail.example>"] })); assert.deepEqual([r["in-reply-to"], r.references], ["<orig@mail.example>", "<a@mail.example> <orig@mail.example>"]);
});
test("montarMime: assunto longo com acentos é dividido em palavras codificadas de até 75 caracteres sem partir letras; quebras de linha no assunto viram espaço; assunto simples fica como está", () => {
  const longo = "Ação ".repeat(60).trim(), c = montarMime({ ...PEDIDO, assunto: longo }).split("\r\n\r\n")[0];
  assert.ok(c.split("\r\n").every((l) => l.length <= 78), "nenhuma linha passa do limite do cabeçalho"); assert.equal(palavra(cabecalhos(montarMime({ ...PEDIDO, assunto: longo })).subject), longo);
  assert.equal(palavra(cabecalhos(montarMime({ ...PEDIDO, assunto: "linha1\r\nBcc: x@example.com" })).subject), "linha1 Bcc: x@example.com"); assert.ok(!("bcc" in cabecalhos(montarMime({ ...PEDIDO, assunto: "a\r\nBcc: x@example.com" }))), "injeção de cabeçalho barrada");
  assert.equal(cabecalhos(montarMime({ ...PEDIDO, assunto: "Simples" })).subject, "Simples");
});

/* ---------- Gmail de mentira (só o que o envio usa) ---------- */
function gmailEnvio(resp = {}) {
  const chamadas = []; let falha = null;
  const r = (status, corpo) => ({ ok: status >= 200 && status < 300, status, json: async () => corpo });
  const http = async (url, init = {}) => {
    const metodo = init.method ?? "GET", ct = (init.headers || {})["Content-Type"] || "", multi = ct.startsWith("multipart/related");
    chamadas.push({ metodo, url, corpo: init.body && !multi ? JSON.parse(init.body) : null, bruto: multi ? init.body : null, ct });   // Lote 5: o envio com anexos vai pelo endpoint de upload (multipart/related)
    if (falha) { const f = falha(metodo, url); if (f instanceof Error) throw f; if (f) return r(f.status, f.corpo ?? {}); }
    if ((init.headers || {}).Authorization !== "Bearer " + ACESSO) return r(401, { error: {} });
    const u = new URL(url);
    if (metodo === "POST" && u.pathname.endsWith("/messages/send")) return r(200, { id: "abc123", threadId: "T9", labelIds: ["SENT"] });
    if (metodo === "GET" && u.pathname.endsWith("/messages")) return r(200, resp.busca ?? {});
    return r(404, {});
  };
  return { chamadas, http, falha: (f) => { falha = f; }, envios: () => chamadas.filter((c) => c.metodo === "POST") };
}
const workerGmail = (cx) => criarWorkerGmail({ acesso: ACESSO, http: cx.http, banco: repoFalso, ...ENTRADA });

test("Gmail · enviar: mensagem nova vai em raw (base64url do MIME), sem threadId, e a resposta é só 'enviado'", async () => {
  const cx = gmailEnvio(), w = workerGmail(cx), r = await w.executar("enviar", PEDIDO);
  assert.deepEqual([r.ok, r.dados], [true, { resultado: "enviado" }]); const e = cx.envios(); assert.equal(e.length, 1); assert.ok(!("threadId" in e[0].corpo));
  const mime = decB64u(e[0].corpo.raw), c = cabecalhos(mime); assert.deepEqual([c.to, palavra(c.subject)], ["ana@example.com", "Reunião às 15h"]); assert.ok(!JSON.stringify(r).includes("abc123"), "o ID do Gmail não sai");
});
test("Gmail · responder: acha a conversa pelo Message-ID e envia com threadId e In-Reply-To; se não achar, envia mesmo assim (sem threadId)", async () => {
  const cx = gmailEnvio({ busca: { messages: [{ id: "aaa111", threadId: "T7" }] } }), w = workerGmail(cx);
  const r = await w.executar("enviar", { ...PEDIDO, em_resposta_a: "<orig@mail.example>", referencias: ["<orig@mail.example>"] }); assert.equal(r.ok, true);
  assert.ok(cx.chamadas.some((c) => c.metodo === "GET" && decodeURIComponent(c.url).includes("rfc822msgid:orig@mail.example")), "a busca usa o Message-ID sem < >");
  const e = cx.envios()[0].corpo; assert.equal(e.threadId, "T7"); assert.equal(cabecalhos(decB64u(e.raw))["in-reply-to"], "<orig@mail.example>");
  const sem = gmailEnvio({ busca: {} }), r2 = await workerGmail(sem).executar("enviar", { ...PEDIDO, em_resposta_a: "<nao@mail.example>" }); assert.equal(r2.ok, true);
  const e2 = sem.envios()[0].corpo; assert.ok(!("threadId" in e2)); assert.equal(cabecalhos(decB64u(e2.raw))["in-reply-to"], "<nao@mail.example>");
});
test("Gmail · enviar: endereço inválido é recusado ANTES de qualquer chamada; 400 = envio_recusado; 401 = smtp_autenticacao_recusada; rede, timeout e 5xx depois do pedido = envio_incerto", async () => {
  const cx = gmailEnvio(), w = workerGmail(cx);
  assert.deepEqual([(await w.executar("enviar", { ...PEDIDO, para: ["ana@example.com", "lixo sem arroba"] })).erro, cx.chamadas.length], ["destinatario_invalido", 0]);
  assert.equal((await w.executar("enviar", { ...PEDIDO, para: ["a@example.com>\r\nBcc: x@example.com"] })).erro, "destinatario_invalido", "injeção por endereço barrada");
  for (const [f, esperado] of [[{ status: 400, corpo: { error: { message: "SEGREDO-GOOGLE" } } }, "envio_recusado"], [{ status: 401, corpo: {} }, "smtp_autenticacao_recusada"], [{ status: 503, corpo: {} }, "envio_incerto"], [{ status: 429, corpo: {} }, "envio_incerto"], [new Error("SEGREDO-DE-REDE"), "envio_incerto"]]) {
    cx.falha((m) => (m === "POST" ? f : null)); const r = await w.executar("enviar", PEDIDO); assert.deepEqual([r.ok, r.erro], [false, esperado]); assert.ok(!JSON.stringify(r).includes("SEGREDO"));
  }
});

/* ---------- Outlook / Graph de mentira (só o que o envio usa) ---------- */
import { criarWorkerOutlook } from "../supabase/functions/rac-inbox/outlook.ts";
function graphEnvio({ original = "AAMk-Orig=" } = {}) {
  const chamadas = []; let falha = null;
  const r = (status, corpo, vazio = false) => ({ ok: status >= 200 && status < 300, status, json: async () => { if (vazio) throw new Error("sem corpo"); return corpo; } });
  const http = async (url, init = {}) => {
    const metodo = init.method ?? "GET", p = decodeURIComponent(new URL(url).pathname.replace("/v1.0/me/", "")); chamadas.push({ metodo, p, url: decodeURIComponent(url), corpo: init.body ? JSON.parse(init.body) : null, ct: (init.headers || {})["Content-Type"] });
    if (falha) { const f = falha(metodo, p); if (f instanceof Error) throw f; if (f) return r(f.status, f.corpo ?? {}); }
    if ((init.headers || {}).Authorization !== "Bearer " + ACESSO) return r(401, { error: { code: "InvalidAuthenticationToken" } });
    if (metodo === "POST" && p === "sendMail") return r(202, null, true);
    if (metodo === "GET" && p === "messages") return r(200, { value: original ? [{ id: original }] : [] });
    if (metodo === "POST" && p.endsWith("/createReply")) return r(201, { id: "AAMk-Draft=" });
    if (metodo === "PATCH" && p === "messages/AAMk-Draft=") return r(200, { id: "AAMk-Draft=" });
    if (metodo === "POST" && p === "messages/AAMk-Draft=/send") return r(202, null, true);
    if (metodo === "DELETE" && p === "messages/AAMk-Draft=") return r(204, null, true);
    if (metodo === "POST" && p === "messages/AAMk-Draft=/attachments") return r(201, { id: "AAMk-Anexo=" });
    return r(404, { error: { code: "ErrorItemNotFound" } });
  };
  return { chamadas, http, falha: (f) => { falha = f; }, ordem: () => chamadas.map((c) => c.metodo + " " + c.p.replace(/\?.*$/, "")) };
}
const workerMs = (cx) => criarWorkerOutlook({ acesso: ACESSO, http: cx.http, banco: repoFalso, ...ENTRADA });
const RESP = { ...PEDIDO, em_resposta_a: "<orig@mail.example>", referencias: ["<orig@mail.example>"] };

test("Outlook · enviar mensagem nova: sendMail em texto puro; 202 SEM corpo é sucesso; salva em Enviados; só 'enviado' volta", async () => {
  const cx = graphEnvio(), r = await workerMs(cx).executar("enviar", { ...PEDIDO, cc: ["bia@example.com"], cco: ["oculta@example.com"] });
  assert.deepEqual([r.ok, r.dados], [true, { resultado: "enviado" }]); assert.deepEqual(cx.ordem(), ["POST sendMail"]);
  const m = cx.chamadas[0].corpo; assert.equal(m.saveToSentItems, true); assert.deepEqual([m.message.subject, m.message.body, m.message.toRecipients, m.message.ccRecipients, m.message.bccRecipients],
    ["Reunião às 15h", { contentType: "Text", content: PEDIDO.texto }, [{ emailAddress: { address: "ana@example.com" } }], [{ emailAddress: { address: "bia@example.com" } }], [{ emailAddress: { address: "oculta@example.com" } }]]);
});
test("Outlook · responder: acha a mensagem pelo Message-ID e faz createReply → PATCH do rascunho com o SEU texto → send, nessa ordem; sem DELETE", async () => {
  const cx = graphEnvio(), r = await workerMs(cx).executar("enviar", RESP); assert.equal(r.ok, true);
  assert.deepEqual(cx.ordem(), ["GET messages", "POST messages/AAMk-Orig=/createReply", "PATCH messages/AAMk-Draft=", "POST messages/AAMk-Draft=/send"]); assert.ok(cx.chamadas[0].url.includes("internetMessageId eq '<orig@mail.example>'"));
  assert.equal(cx.chamadas[2].corpo.body.content, PEDIDO.texto, "o texto já traz a citação: a Graph não acrescenta outra"); assert.ok(!cx.chamadas.some((c) => c.metodo === "DELETE"));
});
test("Outlook · responder a algo que o provedor não acha: envia como mensagem nova em vez de falhar", async () => {
  const cx = graphEnvio({ original: null }), r = await workerMs(cx).executar("enviar", RESP); assert.equal(r.ok, true); assert.deepEqual(cx.ordem(), ["GET messages", "POST sendMail"]);
});
test("Outlook · falha ANTES do envio (createReply ou PATCH) é falha confirmada e apaga só o rascunho que o próprio envio criou; recusa no send também; nada é enviado", async () => {
  let cx = graphEnvio(); cx.falha((m, p) => (m === "PATCH" ? { status: 400, corpo: { error: { message: "SEGREDO-MS" } } } : null));
  let r = await workerMs(cx).executar("enviar", RESP); assert.deepEqual([r.ok, r.erro], [false, "envio_recusado"]); assert.deepEqual(cx.ordem().slice(-2), ["PATCH messages/AAMk-Draft=", "DELETE messages/AAMk-Draft="]); assert.ok(!cx.ordem().some((o) => o.endsWith("/send"))); assert.ok(!JSON.stringify(r).includes("SEGREDO"));
  cx = graphEnvio(); cx.falha((m, p) => (p.endsWith("/createReply") ? { status: 503 } : null)); r = await workerMs(cx).executar("enviar", RESP); assert.deepEqual([r.ok, r.erro], [false, "envio_recusado"], "nada foi enviado: falha confirmada"); assert.ok(!cx.ordem().some((o) => o.startsWith("DELETE")), "sem rascunho para apagar");
  cx = graphEnvio(); cx.falha((m, p) => (p.endsWith("/send") ? { status: 400 } : null)); r = await workerMs(cx).executar("enviar", RESP); assert.deepEqual([r.ok, r.erro], [false, "envio_recusado"]); assert.equal(cx.ordem().at(-1), "DELETE messages/AAMk-Draft=");
});
test("Outlook · rede ou 5xx NO send/sendMail = envio_incerto (o rascunho NÃO é apagado); 401 = smtp_autenticacao_recusada; endereço inválido não faz chamada", async () => {
  for (const f of [{ status: 503 }, { status: 429 }, new Error("SEGREDO-DE-REDE")]) {
    let cx = graphEnvio(); cx.falha((m, p) => (p.endsWith("/send") ? f : null)); let r = await workerMs(cx).executar("enviar", RESP); assert.deepEqual([r.ok, r.erro], [false, "envio_incerto"]); assert.ok(!cx.ordem().some((o) => o.startsWith("DELETE")), "pode ter saído: o rascunho fica"); assert.ok(!JSON.stringify(r).includes("SEGREDO"));
    cx = graphEnvio(); cx.falha((m, p) => (p === "sendMail" ? f : null)); r = await workerMs(cx).executar("enviar", PEDIDO); assert.deepEqual([r.ok, r.erro], [false, "envio_incerto"]);
  }
  const cx = graphEnvio(); cx.falha(() => ({ status: 401 })); assert.equal((await workerMs(cx).executar("enviar", PEDIDO)).erro, "smtp_autenticacao_recusada");
  const nada = graphEnvio(); assert.deepEqual([(await workerMs(nada).executar("enviar", { ...PEDIDO, para: ["lixo"] })).erro, nada.chamadas.length], ["destinatario_invalido", 0]);
});

test("Gmail · resposta sem lista de referências leva References = o Message-ID respondido; cabeçalhos To/Cc/Bcc longos são dobrados (cada linha ≤ 998) e desdobram para a mesma lista", () => {
  const r = cabecalhos(montarMime({ ...PEDIDO, em_resposta_a: "<orig@mail.example>" })); assert.deepEqual([r["in-reply-to"], r.references], ["<orig@mail.example>", "<orig@mail.example>"]);
  const muitos = Array.from({ length: 40 }, (_, i) => `pessoa-com-nome-bem-comprido-${i}@dominio-bem-comprido-${i}.example.com`), m = montarMime({ ...PEDIDO, para: muitos, cc: muitos.slice(0, 5) });
  assert.ok(m.split("\r\n\r\n")[0].split("\r\n").every((l) => l.length <= 200), "linhas de cabeçalho curtas"); assert.equal(cabecalhos(m).to, muitos.join(", "), "desdobrado é a mesma lista");
});
test("Outlook · o Message-ID vai ao $filter com aspas dobradas; createReply e send não levam Content-Type quando não há corpo (a Graph recusa 'Empty Payload' nesse caso)", async () => {
  const cx = graphEnvio(), r = await workerMs(cx).executar("enviar", { ...PEDIDO, em_resposta_a: "<o'rig@mail.example>" }); assert.equal(r.ok, true);
  assert.ok(cx.chamadas[0].url.includes("internetMessageId eq '<o''rig@mail.example>'"), "aspa dobrada: nenhuma quebra do filtro");
  const cy = graphEnvio(), ok = await workerMs(cy).executar("enviar", RESP); assert.equal(ok.ok, true);
  for (const c of cy.chamadas.filter((c) => c.p.endsWith("/createReply") || c.p.endsWith("/send"))) assert.equal(c.ct, undefined, c.p + " sem corpo = sem Content-Type");
  assert.equal(cy.chamadas.find((c) => c.metodo === "PATCH").ct, "application/json");
});

/* ---------- Lote 5 (06/12/2026): anexos ---------- */
const PDF = Buffer.from("%PDF-1.4 conteúdo de teste").toString("base64"), FOTO = Buffer.alloc(400, 9).toString("base64");
const ANEXOS = [{ nome: "contrato.pdf", tipo: "application/pdf", base64: PDF }, { nome: "Foto ação.jpg", tipo: "image/jpeg", base64: FOTO }];
test("montarMime com anexos: multipart/mixed com o texto e cada arquivo em base64 (linhas de 76), nome com acento em palavra codificada; sem anexos o MIME continua igual ao de antes", () => {
  const m = montarMime({ ...PEDIDO, anexos: ANEXOS }, "=_rac_teste"), c = cabecalhos(m);
  assert.equal(c["content-type"], 'multipart/mixed; boundary="=_rac_teste"');
  const partes = m.split("--=_rac_teste"); assert.equal(partes.length, 5, "preâmbulo, texto, 2 anexos e o fim"); assert.ok(m.endsWith("\r\n--=_rac_teste--\r\n"));
  assert.match(partes[1], /Content-Type: text\/plain; charset=UTF-8/);
  assert.match(partes[2], /Content-Type: application\/pdf; name="contrato\.pdf"\r\nContent-Disposition: attachment; filename="contrato\.pdf"\r\nContent-Transfer-Encoding: base64/);
  assert.equal(Buffer.from(partes[2].split("\r\n\r\n")[1].replace(/\r\n/g, ""), "base64").toString(), "%PDF-1.4 conteúdo de teste");
  const nome = /filename="(=\?UTF-8\?B\?[^"]+\?=)"/.exec(partes[3])[1]; assert.equal(palavra(nome), "Foto ação.jpg");
  assert.ok(partes[3].split("\r\n\r\n")[1].split("\r\n").every((l) => l.length <= 76));
  assert.equal(montarMime(PEDIDO), montarMime({ ...PEDIDO, anexos: [] }), "sem anexos: idêntico");
});
test("Gmail · enviar com anexos usa o endpoint de UPLOAD (multipart/related: metadados com threadId + message/rfc822); sem anexos continua no raw; 4xx = recusado, rede = incerto", async () => {
  const cx = gmailEnvio(), r = await workerGmail(cx).executar("enviar", { ...PEDIDO, anexos: ANEXOS });
  assert.deepEqual([r.ok, r.dados], [true, { resultado: "enviado" }]);
  const e = cx.envios()[0]; assert.match(e.url, /^https:\/\/gmail\.googleapis\.com\/upload\/gmail\/v1\/users\/me\/messages\/send\?uploadType=multipart$/); assert.match(e.ct, /^multipart\/related; boundary=rac_upload_[0-9a-f]{16}$/);
  const b = /boundary=(.+)$/.exec(e.ct)[1]; assert.match(e.bruto, new RegExp("^--" + b + "\\r\\nContent-Type: application/json; charset=UTF-8\\r\\n\\r\\n\\{\\}\\r\\n--" + b + "\\r\\nContent-Type: message/rfc822\\r\\n\\r\\nFrom: eu@example.com"));
  assert.ok(e.bruto.includes('filename="contrato.pdf"') && e.bruto.endsWith("--" + b + "--"));
  const sem = gmailEnvio(); await workerGmail(sem).executar("enviar", PEDIDO); assert.ok(sem.envios()[0].url.endsWith("/gmail/v1/users/me/messages/send") && sem.envios()[0].corpo.raw, "sem anexos: o caminho de sempre");
  const rec = gmailEnvio(); rec.falha((m) => (m === "POST" ? { status: 400 } : null)); assert.equal((await workerGmail(rec).executar("enviar", { ...PEDIDO, anexos: ANEXOS })).erro, "envio_recusado");
  const inc = gmailEnvio(); inc.falha((m) => (m === "POST" ? new Error("rede") : null)); assert.equal((await workerGmail(inc).executar("enviar", { ...PEDIDO, anexos: ANEXOS })).erro, "envio_incerto");
  assert.equal((await workerGmail(gmailEnvio()).executar("enviar", { ...PEDIDO, anexos: [{ nome: "x", tipo: "nada", base64: "QQ==" }] })).erro, "destinatario_invalido", "anexo fora do esquema: recusado antes de qualquer chamada");
});
test("Outlook · anexos: sendMail leva fileAttachment (nome, tipo, base64); resposta com anexos: createReply → PATCH → POST de cada anexo → send; falha num anexo apaga o rascunho e nada sai", async () => {
  const cx = graphEnvio({ original: null }), r = await workerMs(cx).executar("enviar", { ...PEDIDO, anexos: ANEXOS });
  const envio = (c) => c.chamadas.find((x) => x.p === "sendMail").corpo;
  assert.equal(r.ok, true); assert.deepEqual(envio(cx).message.attachments, ANEXOS.map((a) => ({ "@odata.type": "#microsoft.graph.fileAttachment", name: a.nome, contentType: a.tipo, contentBytes: a.base64 })));
  const sem = graphEnvio({ original: null }); await workerMs(sem).executar("enviar", PEDIDO); assert.ok(!("attachments" in envio(sem).message), "sem anexos: a mensagem de sempre");
  const resp = graphEnvio(); assert.equal((await workerMs(resp).executar("enviar", { ...RESP, anexos: ANEXOS })).ok, true);
  assert.deepEqual(resp.ordem(), ["GET messages", "POST messages/AAMk-Orig=/createReply", "PATCH messages/AAMk-Draft=", "POST messages/AAMk-Draft=/attachments", "POST messages/AAMk-Draft=/attachments", "POST messages/AAMk-Draft=/send"]);
  const f = graphEnvio(); f.falha((m, p) => (p === "messages/AAMk-Draft=/attachments" ? { status: 413 } : null));
  assert.equal((await workerMs(f).executar("enviar", { ...RESP, anexos: ANEXOS })).erro, "envio_recusado"); assert.ok(f.ordem().includes("DELETE messages/AAMk-Draft=") && !f.ordem().includes("POST messages/AAMk-Draft=/send"));
});

/* ---------- Evolução Lote 4: a versão em HTML (assinatura formatada) ---------- */
const HTML = '<div>Olá,<br>nos vemos amanhã.<br><br><b>Rayner</b><br><img src="https://exemplo.com/logo.png" alt="logo"></div>';
const partesAlt = (mime, b) => mime.split("--" + b).slice(1, -1).map((p) => { const [cab, ...resto] = p.replace(/^\r\n/, "").split("\r\n\r\n"); return { cab, corpo: Buffer.from(resto.join("\r\n\r\n").replace(/\r\n/g, ""), "base64").toString("utf8") }; });
test("Lote 4 · montarMime com HTML: multipart/alternative com o texto primeiro e o HTML por último (base64, linhas ≤ 76); com anexos, a alternativa entra dentro do mixed", () => {
  const m = montarMime({ ...PEDIDO, html: HTML }, "F1"), c = cabecalhos(m);
  assert.equal(c["content-type"], 'multipart/alternative; boundary="F1_alt"'); assert.ok(!("content-transfer-encoding" in c));
  const ps = partesAlt(m, "F1_alt"); assert.deepEqual(ps.map((p) => p.cab.split("\r\n")[0]), ["Content-Type: text/plain; charset=UTF-8", "Content-Type: text/html; charset=UTF-8"]);
  assert.equal(ps[0].corpo, "Olá,\r\nnos vemos amanhã.\r\n"); assert.equal(ps[1].corpo, HTML); assert.ok(m.endsWith("--F1_alt--\r\n"));
  assert.ok(m.split("\r\n").every((l) => l.length <= 998)); 
  const comAnexo = montarMime({ ...PEDIDO, html: HTML, anexos: [{ nome: "a.pdf", tipo: "application/pdf", base64: Buffer.from("PDF").toString("base64") }] }, "F2");
  assert.equal(cabecalhos(comAnexo)["content-type"], 'multipart/mixed; boundary="F2"');
  assert.ok(comAnexo.includes('--F2\r\nContent-Type: multipart/alternative; boundary="F2_alt"\r\n\r\n--F2_alt\r\nContent-Type: text/plain'), "a alternativa é a 1ª parte do mixed");
  assert.equal(partesAlt(comAnexo, "F2_alt")[1].corpo, HTML); assert.ok(comAnexo.includes('filename="a.pdf"'));
  assert.equal(cabecalhos(montarMime(PEDIDO))["content-type"], "text/plain; charset=UTF-8", "sem HTML, igual a antes");
});
test("Lote 4 · Gmail enviar com HTML leva a alternativa; rascunho ignora o HTML; HTML perigoso nem chega ao MIME", async () => {
  const cx = gmailEnvio(), r = await workerGmail(cx).executar("enviar", { ...PEDIDO, html: HTML }); assert.equal(r.ok, true);
  const mime = decB64u(cx.envios()[0].corpo.raw); assert.match(cabecalhos(mime)["content-type"], /^multipart\/alternative/); assert.ok(mime.includes("text/html"));
  const cx2 = gmailEnvio(); await workerGmail(cx2).executar("enviar", { ...PEDIDO, html: "<script>x()</script>" }); assert.equal(cabecalhos(decB64u(cx2.envios()[0].corpo.raw))["content-type"], "text/plain; charset=UTF-8", "só o texto");
});
test("Lote 4 · Outlook enviar com HTML: corpo HTML no sendMail e no PATCH da resposta; sem HTML, texto puro como antes", async () => {
  const cx = graphEnvio(); assert.equal((await workerMs(cx).executar("enviar", { ...PEDIDO, html: HTML })).ok, true);
  assert.deepEqual(cx.chamadas[0].corpo.message.body, { contentType: "HTML", content: HTML });
  const cr = graphEnvio(); assert.equal((await workerMs(cr).executar("enviar", { ...RESP, html: HTML })).ok, true);
  assert.deepEqual(cr.chamadas.find((c) => c.metodo === "PATCH").corpo.body, { contentType: "HTML", content: HTML });
});
