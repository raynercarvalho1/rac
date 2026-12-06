// RAC Inbox · Lote 7 · RASCUNHOS na própria conta (supabase/functions/rac-inbox/rascunho.ts, contrato.ts, servico.ts, gmail.ts e outlook.ts). TUDO SIMULADO: Worker, adaptadores, cofre e banco são de mentira.
// Prova: esquema fechado do pedido; pasta Rascunhos identificada pelo servidor; o novo é gravado ANTES de o anterior ir para a Lixeira; resultado incerto nunca repetido; Worker antigo = "rascunhos_indisponiveis";
// o UID do rascunho novo volta para o próximo Salvar; credencial, endereços, assunto e texto nunca vão para o registro. Endereços fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import { validarPedido, ERROS, empacotar, VERSAO_FUNCAO } from "../supabase/functions/rac-inbox/contrato.ts";
import { atender } from "../supabase/functions/rac-inbox/servico.ts";
import { completarUsos } from "../supabase/functions/rac-inbox/sync.ts";
import { criarWorkerGmail, montarMime } from "../supabase/functions/rac-inbox/gmail.ts";
import { criarWorkerOutlook } from "../supabase/functions/rac-inbox/outlook.ts";

const U1 = "11111111-1111-4111-8111-111111111111", C1 = "aaaaaaaa-0000-4000-8000-000000000001", R1 = "cccccccc-0000-4000-8000-000000000001";
const P_RAS = "bbbbbbbb-0000-4000-8000-000000000003", P_LIX = "bbbbbbbb-0000-4000-8000-000000000004";
const USUARIO = "ana@icloud.com", SENHA = "abcd-efgh-ijkl-mnop";
const PED = (x = {}) => ({ operacao: "salvar_rascunho", conta_id: C1, rascunho_id: R1, para: ["bia@exemplo.com"], cc: [], cco: [], assunto: "Rascunho secreto", texto: "Texto secreto do rascunho", ...x });

test("contrato: salvar_rascunho é esquema fechado; o Para pode ficar vazio; substituir exige pasta E uid; sem anexos", () => {
  assert.equal(VERSAO_FUNCAO, "rac-inbox@i4.11");
  assert.deepEqual([ERROS.rascunho_recusado, ERROS.rascunho_incerto, ERROS.rascunhos_indisponiveis], [422, 202, 422]);
  const ok = validarPedido(PED({ para: [], assunto: "", texto: "" })); assert.equal(ok.ok, true); assert.deepEqual(ok.pedido.para, []);
  assert.deepEqual(validarPedido(PED({ para: ["Bia@Exemplo.com"], cc: ["bia@exemplo.com"] })).pedido, { operacao: "salvar_rascunho", conta_id: C1, rascunho_id: R1, para: ["bia@exemplo.com"], cc: [], cco: [], assunto: "Rascunho secreto", texto: "Texto secreto do rascunho" }, "minúsculas e sem duplicidade, como no envio");
  for (const [x, erro] of [[{ rascunho_id: "x" }, "id_invalido"], [{ substituir_pasta_id: P_RAS }, "origem_invalida"], [{ substituir_uid: 3 }, "origem_invalida"], [{ substituir_pasta_id: P_RAS, substituir_uid: 0 }, "origem_invalida"],
    [{ anexos: [] }, "campos_inesperados"], [{ para: ["nao-e-email"] }, "destinatario_invalido"], [{ assunto: "a\nb" }, "assunto_invalido"], [{ texto: "x".repeat(100001) }, "texto_grande_demais"],
    [{ para: Array.from({ length: 21 }, (_, i) => "p" + i + "@exemplo.com") }, "destinatarios_demais"]]) assert.equal(validarPedido(PED(x)).erro, erro, JSON.stringify(x).slice(0, 60));
  assert.equal(validarPedido(PED({ substituir_pasta_id: P_RAS, substituir_uid: 7 })).pedido.substituir_uid, 7);
  assert.equal(validarPedido({ operacao: "enviar_mensagem", conta_id: C1, envio_id: R1, modo: "novo", para: [], cc: [], cco: [], assunto: "", texto: "" }).erro, "destinatario_invalido", "o envio continua exigindo Para");
});

test("a pasta Drafts do iCloud (sem atributo) passa a ser Rascunhos; o atributo do servidor continua valendo", () => {
  assert.equal(completarUsos([{ nome: "Drafts", nome_exibicao: "Drafts", uso: "outra", selecionavel: true }])[0].uso, "rascunhos");
  const l = completarUsos([{ nome: "Drafts", nome_exibicao: "Drafts", uso: "outra", selecionavel: true }, { nome: "Rasc", nome_exibicao: "Rasc", uso: "rascunhos", selecionavel: true }]);
  assert.deepEqual(l.map((p) => p.uso), ["outra", "rascunhos"]);
});

/* ---------- serviço (iCloud: Worker de mentira) ---------- */
function cofreFalso() { const chamadas = []; return { chamadas, async guardar() {}, async ler() { return empacotar(USUARIO, SENHA); }, async remover() { return true; }, async estado() { return "ativa"; }, async marcar(d, c, e) { chamadas.push(["marcar", e]); } }; }
function bancoFalso({ semRascunhos = false, cache = [] } = {}) {
  const log = [], msgs = cache.slice();
  const pastas = { [P_RAS]: { id: P_RAS, nome_externo: "Drafts", uso: "rascunhos" }, [P_LIX]: { id: P_LIX, nome_externo: "Deleted Messages", uso: "lixo" } };
  return { log, msgs,
    async contaEndereco() { return USUARIO; }, async contaProvedor() { return { provedor: "icloud", endereco: USUARIO }; },
    async pastaPorUso(d, c, uso) { return uso === "rascunhos" ? (semRascunhos ? null : pastas[P_RAS]) : uso === "lixo" ? pastas[P_LIX] : null; },
    async pasta(d, c, id) { return pastas[id] ?? null; }, async pastaDetalhe(d, c, id) { return pastas[id] ?? null; },
    async estadoSync() { return { uidvalidity: 9, uidnext: 20 }; },
    async mensagemRef(d, c, pid, uid) { const m = msgs.find((x) => x.pasta === pid && x.uid === uid); return m ? { id: "m" + uid, uid, uidvalidity: 9, message_id: m.mid ?? null, tamanho: null, lida: true } : null; },
    async aplicarOrganizacao(d, c, a) { log.push(["aplicarOrganizacao", a.tipo]); },
    async uidPorMessageId(d, c, pid, mid) { const m = msgs.find((x) => x.pasta === pid && x.mid === mid); return m ? m.uid : null; },
    async travar() { log.push(["travar"]); return true; }, async destravar() { log.push(["destravar"]); },
    async aplicarSync(d, c, pid, a) { log.push(["aplicarSync", pid]); for (const m of a.mensagens) msgs.push({ pasta: pid, uid: m.uid, mid: m.message_id }); return { novas: a.mensagens.length, atualizadas: 0, removidas: 0 }; },
    async falhaSync() {}, async estadoConta(d, c, e) { log.push(["estadoConta", e]); }, async salvarPastas() { return []; },
  };
}
function workerFalso({ salvar = { ok: true, dados: { resultado: "salvo", destino: { uidvalidity: 9, uid: 21 } } }, mover = { ok: true, dados: { resultado: "aplicada" } } } = {}) {
  const chamadas = [];
  return { chamadas, async executar(op, ped) {
    chamadas.push([op, structuredClone(ped)]);
    if (op === "salvar_rascunho") { if (salvar instanceof Error) throw salvar; return salvar; }
    if (op === "mover_mensagem") return mover;
    if (op === "listar_mensagens") return { ok: true, dados: { exame: { uidvalidity: 9, uidnext: 22 }, mensagens_na_pasta: 1, mais: false, duracao_ms: 5, mensagens: [{ uid: 21, assunto: "x", message_id: "<" + R1 + "@icloud.com>" }] } };
    return { ok: false, erro: "operacao_desconhecida" };
  } };
}
const ctx = ({ worker = workerFalso(), banco = bancoFalso(), cofre = cofreFalso() } = {}) => { const logs = []; return { c: { usuario: { id: U1, mfaOk: true }, cofre, banco, worker: worker, agora: () => new Date("2026-12-06T10:00:00.500Z"), registrar: (e) => logs.push(e) }, logs, worker, banco, cofre }; };
const SEGREDOS = [SENHA, "Texto secreto", "Rascunho secreto", "bia@exemplo.com"];
const semSegredo = (x) => { const t = JSON.stringify(x); for (const s of SEGREDOS) assert.ok(!t.includes(s), "vazou: " + s); };

test("salvar (iCloud): UM pedido ao Worker na pasta Rascunhos, com Message-ID do rascunho; depois sincroniza e devolve o UID novo", async () => {
  const x = ctx(), r = await atender(PED(), x.c);
  assert.equal(r.status, 200); assert.deepEqual(r.corpo, { ok: true, resultado: "salvo", pasta_id: P_RAS, uid: 21, anterior: "nenhum" });
  const s = x.worker.chamadas.filter((c) => c[0] === "salvar_rascunho"); assert.equal(s.length, 1);
  assert.deepEqual(s[0][1], { conta_id: C1, pasta: "Drafts", de: USUARIO, para: ["bia@exemplo.com"], cc: [], cco: [], assunto: "Rascunho secreto", texto: "Texto secreto do rascunho", message_id: "<" + R1 + "@icloud.com>", data: "2026-12-06T10:00:00Z" });
  assert.ok(!x.worker.chamadas.some((c) => c[0] === "mover_mensagem"), "sem substituir, nada vai para a Lixeira"); semSegredo(x.logs); semSegredo(r.corpo);
});

test("substituir: o NOVO é salvo primeiro e só depois o anterior vai para a Lixeira; se a Lixeira falhar, o rascunho continua salvo ('ficou')", async () => {
  const x = ctx({ banco: bancoFalso({ cache: [{ pasta: P_RAS, uid: 7, mid: "<velho@icloud.com>" }] }) }), r = await atender(PED({ substituir_pasta_id: P_RAS, substituir_uid: 7 }), x.c);
  assert.equal(r.corpo.anterior, "na_lixeira"); const ops = x.worker.chamadas.map((c) => c[0]);
  assert.ok(ops.indexOf("salvar_rascunho") < ops.indexOf("mover_mensagem"), "ordem: salvar, depois Lixeira");
  assert.deepEqual(x.worker.chamadas.find((c) => c[0] === "mover_mensagem")[1].destino, "Deleted Messages");
  const y = ctx({ banco: bancoFalso({ cache: [{ pasta: P_RAS, uid: 7 }] }), worker: workerFalso({ mover: { ok: false, erro: "acao_recusada" } }) }), r2 = await atender(PED({ substituir_pasta_id: P_RAS, substituir_uid: 7 }), y.c);
  assert.deepEqual([r2.status, r2.corpo.resultado, r2.corpo.anterior], [200, "salvo", "ficou"]);
  const z = ctx(), r3 = await atender(PED({ substituir_pasta_id: "bbbbbbbb-0000-4000-8000-000000000009", substituir_uid: 7 }), z.c);
  assert.equal(r3.corpo.erro, "origem_invalida", "só se substitui o que está em Rascunhos"); assert.equal(z.worker.chamadas.length, 0);
});

test("falhas: sem pasta Rascunhos, Worker antigo, incerto, recusa e login recusado; nada é repetido e nada vaza", async () => {
  const sem = ctx({ banco: bancoFalso({ semRascunhos: true }) }); assert.equal((await atender(PED(), sem.c)).corpo.erro, "destino_ausente"); assert.equal(sem.worker.chamadas.length, 0);
  for (const [salvar, erro, status] of [[{ ok: false, erro: "operacao_divergente" }, "rascunhos_indisponiveis", 422], [{ ok: false, erro: "acao_incerta" }, "rascunho_incerto", 202], [new Error("canal_falhou"), "rascunho_incerto", 202],
    [{ ok: false, erro: "acao_recusada" }, "rascunho_recusado", 422], [{ ok: true, dados: { resultado: "talvez" } }, "rascunho_incerto", 202], [{ ok: false, erro: "mensagem_grande_demais" }, "texto_grande_demais", 413]]) {
    const x = ctx({ worker: workerFalso({ salvar }) }), r = await atender(PED(), x.c);
    assert.deepEqual([r.status, r.corpo.erro], [status, erro], JSON.stringify(salvar));
    assert.equal(x.worker.chamadas.filter((c) => c[0] === "salvar_rascunho").length, 1, "uma tentativa só"); semSegredo(x.logs);
  }
  const a = ctx({ worker: workerFalso({ salvar: { ok: false, erro: "autenticacao_recusada" } }) }), ra = await atender(PED(), a.c);
  assert.equal(ra.corpo.erro, "credencial_invalida"); assert.deepEqual(a.cofre.chamadas, [["marcar", "invalida"]]);
});

/* ---------- adaptadores (Gmail e Outlook de mentira) ---------- */
const ACESSO = "acesso-ficticio-0123456789", ENT = { dono: "d", conta: "c" }, repo = { pastaIdPorNome: async () => "p", idsExternos: async () => new Map(), maiorUid: async () => 0, idExterno: async () => null };
const PEDW = { pasta: "DRAFT", de: "eu@example.com", para: [], cc: [], cco: ["oculta@example.com"], assunto: "Ideia", texto: "Olá", message_id: "<r1@example.com>", data: "2026-12-06T10:00:00Z" };
function httpFalso(resposta) {
  const chamadas = [];
  return { chamadas, http: async (url, init = {}) => { chamadas.push({ url, metodo: init.method ?? "GET", corpo: init.body ? JSON.parse(init.body) : null }); const [status, corpo] = typeof resposta === "function" ? resposta(url) : resposta; if (corpo instanceof Error) throw corpo; return { ok: status >= 200 && status < 300, status, json: async () => corpo }; } };
}

test("Gmail · salvar_rascunho: drafts.create com o MIME (sem To quando o Para está vazio); devolve o ID da mensagem do rascunho; incerto e recusado separados", async () => {
  const h = httpFalso([200, { id: "r-123", message: { id: "18c0ffee0001", threadId: "t" } }]), w = criarWorkerGmail({ acesso: ACESSO, http: h.http, banco: repo, ...ENT });
  const r = await w.executar("salvar_rascunho", PEDW); assert.deepEqual(r, { ok: true, dados: { resultado: "salvo", ext: "18c0ffee0001" } });
  assert.equal(h.chamadas.length, 1); assert.match(h.chamadas[0].url, /\/users\/me\/drafts$/); assert.equal(h.chamadas[0].metodo, "POST");
  const mime = Buffer.from(h.chamadas[0].corpo.message.raw, "base64url").toString("utf8"); assert.ok(!/^To:/m.test(mime.split("\r\n\r\n")[0]), "sem To"); assert.match(mime, /^Bcc: oculta@example\.com/m);
  assert.ok(/^To: a@example\.com/m.test(montarMime({ ...PEDW, para: ["a@example.com"] })));
  for (const [resp, erro] of [[[503, {}], "rascunho_incerto"], [[400, {}], "rascunho_recusado"], [[401, {}], "autenticacao_recusada"], [[0, new Error("rede")], "rascunho_incerto"]])
    assert.equal((await criarWorkerGmail({ acesso: ACESSO, http: httpFalso(resp).http, banco: repo, ...ENT }).executar("salvar_rascunho", PEDW)).erro, erro);
  assert.equal((await w.executar("salvar_rascunho", { ...PEDW, de: "x" })).erro, "rascunho_recusado", "pedido fora do esquema não chega ao Google");
});

test("Outlook · salvar_rascunho: POST messages (vai para Rascunhos) com Para, Cc, Cco, assunto e texto; devolve o ID imutável", async () => {
  const h = httpFalso([201, { id: "AAMk-Rasc1=" }]), w = criarWorkerOutlook({ acesso: ACESSO, http: h.http, banco: repo, ...ENT });
  const r = await w.executar("salvar_rascunho", { ...PEDW, pasta: "drafts", para: ["ana@example.com"] }); assert.deepEqual(r, { ok: true, dados: { resultado: "salvo", ext: "AAMk-Rasc1=" } });
  assert.match(h.chamadas[0].url, /\/me\/messages$/); assert.deepEqual(h.chamadas[0].corpo, { subject: "Ideia", body: { contentType: "Text", content: "Olá" }, toRecipients: [{ emailAddress: { address: "ana@example.com" } }], ccRecipients: [], bccRecipients: [{ emailAddress: { address: "oculta@example.com" } }] });
  assert.equal((await criarWorkerOutlook({ acesso: ACESSO, http: httpFalso([429, {}]).http, banco: repo, ...ENT }).executar("salvar_rascunho", PEDW)).erro, "rascunho_incerto");
});
