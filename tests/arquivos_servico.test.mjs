// RAC Memórias · serviço da função rac-arquivos com banco e R2 DE MENTIRA (sem rede, sem Deno; o Node 24 lê os .ts direto).
// Prova: sem Secrets nada acontece; o banco decide a permissão; envio multipart com URLs só das partes que faltam; conclusão confere tamanho no R2; exclusão definitiva só da lixeira e,
// se o R2 falhar, a linha fica para a próxima limpeza; nenhuma credencial do R2 aparece em resposta ou registro.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { atender, r2DoAmbiente, diagnosticoR2 } from "../supabase/functions/rac-arquivos/servico.ts";
import { validar, partesDe } from "../supabase/functions/rac-arquivos/contrato.ts";

const SEG = "SEGREDO-de-mentira-123", ID = "AKIA-mentira";
const R2 = { endpoint: "https://conta.r2.example", bucket: "rac-arquivos", cred: { id: ID, segredo: SEG } };
const U = "11111111-1111-4111-8111-111111111111", X = "33333333-3333-4333-8333-333333333333", E = "eeeeeeee-0000-4000-8000-000000000001", A = "aaaaaaaa-0000-4000-8000-000000000001";
const MB = 1048576, H = "c".repeat(64);
const PED = (extra = {}) => ({ operacao: "iniciar_envio", espaco_id: E, modulo: "memorias", ext: "mov", tipo: "video/quicktime", tamanho: 25 * MB, hash: H, capturado_em: "2025-07-14T09:30:05", origem_data: "exif", largura: 3840, altura: 2160, duracao: 61.5, ...extra });

function bancoFalso({ negar = false, existente = false, linha = {}, leitor = false, momentoSumiu = false } = {}) {
  const ch = [], L = { id: A, espaco_id: E, ext: "mov", tipo: "video/quicktime", tamanho: 25 * MB, estado: "enviando", upload_id: null, excluido: false, criado_por: U, ...linha };
  const nega = () => { if (negar) throw new Error("sem_permissao"); };
  return { ch, L,
    async iniciar(p) { ch.push(["iniciar", p.espaco_id]); nega(); return { id: A, existente, upload_id: L.upload_id }; },
    async obter(ids) { ch.push(["obter", ids]); nega(); return ids.includes(L.id) ? [L] : []; },
    async upload(id, up) { ch.push(["upload", id, up]); L.upload_id = up; },
    async concluir(id, pes, mo) { ch.push(["concluir", id, pes, mo]); if (mo && momentoSumiu) throw new Error("momento_invalido"); L.estado = "pronto"; },
    async exigirEditar(esp) { ch.push(["exigirEditar", esp]); if (leitor) throw new Error("sem_permissao"); },
    async apagarLinha(id) { ch.push(["apagarLinha", id]); },
    async vencidos() { return [{ id: A, ext: "mov", upload_id: null, estado: "pronto" }]; } };
}
/* R2 de mentira: responde pelo método e pela consulta; registra cada chamada */
function r2Falso({ partes = [], tamanhoHead = 25 * MB, falhaDelete = false, listar404 = false, head404 = false } = {}) {
  const ch = [];
  const http = async (url, init = {}) => {
    const u = new URL(url), m = init.method || "GET"; ch.push([m, u.pathname, u.search]);
    const resp = (status, body = "", hd = {}) => ({ status, ok: status >= 200 && status < 300, text: async () => body, headers: { get: (n) => hd[n.toLowerCase()] ?? null } });
    if (m === "POST" && u.searchParams.has("uploads")) return resp(200, "<InitiateMultipartUploadResult><UploadId>UP-1</UploadId></InitiateMultipartUploadResult>");
    if (m === "GET" && u.searchParams.has("uploadId") && listar404) return resp(404);
    if (m === "HEAD" && head404) return resp(404);
    if (m === "GET" && u.searchParams.has("uploadId")) return resp(200, "<ListPartsResult>" + partes.map((p) => `<Part><PartNumber>${p.n}</PartNumber><ETag>"e${p.n}"</ETag><Size>${p.t}</Size></Part>`).join("") + "</ListPartsResult>");
    if (m === "POST" && u.searchParams.has("uploadId")) return resp(200, "<CompleteMultipartUploadResult/>");
    if (m === "HEAD") return resp(200, "", { "content-length": String(tamanhoHead) });
    if (m === "DELETE") return resp(falhaDelete ? 500 : 204);
    return resp(400);
  };
  return { ch, http };
}
const ctx = (o = {}) => { const logs = []; const b = o.banco ?? bancoFalso(), r = o.r2f ?? r2Falso(); return { logs, b, r, c: { usuario: o.usuario === undefined ? { id: U, mfaOk: true } : o.usuario, banco: b, r2: o.semR2 ? null : R2, http: r.http, agora: () => new Date("2026-12-02T15:20:00Z"), registrar: (e) => logs.push(e) } }; };
/* a CHAVE SECRETA nunca sai; o ID da chave aparece nas URLs assinadas por desenho do SigV4 (X-Amz-Credential) e não é segredo */
const semSegredo = (...x) => { const t = JSON.stringify(x); assert.ok(!t.includes(SEG), "vazou a chave secreta"); };

test("validação: só os campos conhecidos; tamanho, hash, tipo e data com formato fechado", () => {
  assert.ok(validar(PED()));
  for (const ruim of [{ tamanho: 0 }, { hash: "x" }, { tipo: "text/html" }, { ext: "JPG!" }, { capturado_em: "ontem" }, { modulo: "fiscal" }, { espaco_id: "1" }]) assert.equal(validar(PED(ruim)), null, JSON.stringify(ruim));
  assert.equal(validar({ operacao: "apagar_tudo" }), null);
  assert.equal(validar({ operacao: "urls_leitura", ids: Array(121).fill(A), variante: "mini" }), null);
  assert.deepEqual(partesDe(25 * MB), [1, 2, 3]);
});

test("sem Secrets do R2: r2_nao_configurado e nada é chamado; sem login, sem MFA", async () => {
  const k = ctx({ semR2: true });
  assert.equal((await atender(PED(), k.c)).corpo.erro, "r2_nao_configurado");
  assert.equal(k.b.ch.length + k.r.ch.length, 0);
  assert.equal((await atender(PED(), ctx({ usuario: null }).c)).status, 401);
  assert.equal((await atender(PED(), ctx({ usuario: { id: U, mfaOk: false } }).c)).corpo.erro, "mfa_exigida");
  assert.equal(r2DoAmbiente(() => undefined), null);
  assert.deepEqual(r2DoAmbiente((k) => ({ R2_ACCESS_KEY_ID: "i", R2_SECRET_ACCESS_KEY: "s", R2_ENDPOINT: "https://c.r2.example/rac-arquivos" })[k]), { endpoint: "https://c.r2.example", bucket: "rac-arquivos", cred: { id: "i", segredo: "s" } });
  assert.equal(r2DoAmbiente((k) => ({ R2_ACCESS_KEY_ID: "i", R2_SECRET_ACCESS_KEY: "s", R2_ENDPOINT: "http://c" })[k]), null, "só HTTPS");
});

test("quem não pode no espaço recebe sem_permissao e o R2 nem é chamado", async () => {
  const k = ctx({ banco: bancoFalso({ negar: true }), usuario: { id: X, mfaOk: true } });
  const r = await atender(PED(), k.c);
  assert.equal(r.corpo.erro, "sem_permissao"); assert.equal(r.status, 403);
  assert.equal(k.r.ch.length, 0);
});

test("iniciar: cria o multipart, guarda o uploadId e devolve URLs das 3 partes e dos derivados (capa para vídeo); duplicado não sobe", async () => {
  const k = ctx(), r = await atender(PED(), k.c);
  assert.equal(r.corpo.ok, true);
  assert.deepEqual(r.corpo.partes.map((p) => p.n), [1, 2, 3]);
  assert.match(r.corpo.partes[0].url, /\/rac-arquivos\/eeeeeeee-0000-4000-8000-000000000001\/aaaaaaaa-0000-4000-8000-000000000001\/original\.mov\?.*partNumber=1.*uploadId=UP-1/);
  assert.deepEqual(Object.keys(r.corpo.derivados).sort(), ["capa", "mini"]);
  assert.deepEqual(k.b.ch.find((c) => c[0] === "upload"), ["upload", A, "UP-1"]);
  semSegredo(r, k.logs);
  const d = await atender(PED(), ctx({ banco: bancoFalso({ existente: true }) }).c);
  assert.deepEqual([d.corpo.existente, d.corpo.partes], [true, undefined]);
});

test("retomar (Foco 3): com uploadId, só as partes que faltam ganham URL nova; parte com tamanho errado conta como faltando", async () => {
  const k = ctx({ banco: bancoFalso({ linha: { upload_id: "UP-9" } }), r2f: r2Falso({ partes: [{ n: 1, t: 10 * MB }, { n: 2, t: 3 }] }) });
  const r = await atender({ operacao: "estado_envio", id: A }, k.c);
  assert.deepEqual(r.corpo.faltam, [2, 3]);
  assert.deepEqual(r.corpo.partes.map((p) => p.n), [2, 3]);
  const r2 = await atender(PED(), k.c);
  assert.deepEqual(r2.corpo.partes.map((p) => p.n), [2, 3], "iniciar de novo o mesmo arquivo também retoma");
});

test("concluir: as partes vêm da lista do R2; faltando parte ou tamanho divergente = envio_incompleto e nada é marcado", async () => {
  const TODAS = [{ n: 1, t: 10 * MB }, { n: 2, t: 10 * MB }, { n: 3, t: 5 * MB }];
  let k = ctx({ banco: bancoFalso({ linha: { upload_id: "UP-1" } }), r2f: r2Falso({ partes: TODAS.slice(0, 2) }) });
  assert.equal((await atender({ operacao: "concluir_envio", id: A }, k.c)).corpo.erro, "envio_incompleto");
  k = ctx({ banco: bancoFalso({ linha: { upload_id: "UP-1" } }), r2f: r2Falso({ partes: TODAS, tamanhoHead: 5 }) });
  assert.equal((await atender({ operacao: "concluir_envio", id: A }, k.c)).corpo.erro, "envio_incompleto");
  assert.ok(!k.b.ch.some((c) => c[0] === "concluir"));
  k = ctx({ banco: bancoFalso({ linha: { upload_id: "UP-1" } }), r2f: r2Falso({ partes: TODAS }) });
  const r = await atender({ operacao: "concluir_envio", id: A, pessoas: ["Olivia"], momento_id: null }, k.c);
  assert.equal(r.corpo.ok, true);
  assert.deepEqual(k.b.ch.find((c) => c[0] === "concluir"), ["concluir", A, ["Olivia"], null]);
});

test("leitura: URL temporária por variante, a mesma dentro da hora; 'baixar' pede anexo", async () => {
  const k = ctx({ banco: bancoFalso({ linha: { estado: "pronto" } }) });
  const a = await atender({ operacao: "urls_leitura", ids: [A], variante: "leve" }, k.c);
  assert.match(a.corpo.urls[A], /capa\.jpg\?.*X-Amz-Date=20261202T150000Z.*X-Amz-Expires=7200/);
  const b = await atender({ operacao: "urls_leitura", ids: [A], variante: "leve" }, k.c);
  assert.equal(a.corpo.urls[A], b.corpo.urls[A]);
  const c = await atender({ operacao: "urls_leitura", ids: [A], variante: "baixar" }, k.c);
  assert.match(decodeURIComponent(c.corpo.urls[A]), /response-content-disposition=attachment; filename="memoria-aaaaaaaa\.mov"/);
});

test("excluir de vez (Foco 5): só da lixeira; falha no R2 deixa a linha; a limpeza conta a falha", async () => {
  let k = ctx({ banco: bancoFalso({ linha: { estado: "pronto" } }) });
  assert.equal((await atender({ operacao: "excluir_definitivo", id: A }, k.c)).corpo.erro, "fora_da_lixeira");
  k = ctx({ banco: bancoFalso({ linha: { estado: "pronto", excluido: true } }), r2f: r2Falso({ falhaDelete: true }) });
  assert.equal((await atender({ operacao: "excluir_definitivo", id: A }, k.c)).corpo.erro, "r2_indisponivel");
  assert.ok(!k.b.ch.some((c) => c[0] === "apagarLinha"), "a linha fica");
  k = ctx({ banco: bancoFalso({ linha: { estado: "pronto", excluido: true } }) });
  assert.equal((await atender({ operacao: "excluir_definitivo", id: A }, k.c)).corpo.ok, true);
  assert.deepEqual(k.r.ch.filter((c) => c[0] === "DELETE").map((c) => c[1].split("/").pop()).sort(), ["capa.jpg", "leve.jpg", "mini.jpg", "original.mov"]);
  const f = await atender({ operacao: "purgar_vencidos", espaco_id: E }, ctx({ r2f: r2Falso({ falhaDelete: true }) }).c);
  assert.deepEqual([f.corpo.apagados, f.corpo.falhas], [0, 1]);
});

test("diagnóstico do R2: diz quais Secrets existem (sim/não) e testa escrever, ler e apagar um objeto temporário fora dos espaços", async () => {
  const guardado = {};
  const http = async (url, init = {}) => {
    const u = new URL(url), m = init.method || "GET";
    const resp = (status, body = "", hd = {}) => ({ status, ok: status >= 200 && status < 300, text: async () => body, headers: { get: (n) => hd[n.toLowerCase()] ?? null } });
    assert.match(u.pathname, /^\/rac-arquivos\/diagnostico\/[0-9a-f-]{36}\.txt$/);
    if (m === "OPTIONS") return resp(200, "", { "access-control-allow-origin": "https://raynercarvalho.com.br", "access-control-allow-methods": "GET, PUT, HEAD" });
    if (m === "PUT") { guardado.t = init.body; return resp(200, "", { "access-control-expose-headers": "ETag" }); }
    if (m === "GET") return resp(200, guardado.t);
    if (m === "DELETE") { delete guardado.t; return resp(204); }
    if (m === "HEAD") return resp(guardado.t ? 200 : 404);
    return resp(400);
  };
  const env = (k) => ({ R2_ACCESS_KEY_ID: ID, R2_SECRET_ACCESS_KEY: SEG, R2_ENDPOINT: "https://conta.r2.example" })[k];
  const d = await diagnosticoR2(env, http, () => new Date("2026-12-02T15:20:00Z"));
  assert.deepEqual(d.secrets, { R2_ACCESS_KEY_ID: true, R2_SECRET_ACCESS_KEY: true, R2_ENDPOINT: true });
  assert.equal(d.escrita.etag_exposto, true); assert.equal(d.leitura.conteudo_igual, true); assert.equal(d.apagado_confirmado, true);
  semSegredo(d);
  assert.deepEqual((await diagnosticoR2(() => undefined, http, () => new Date())).secrets, { R2_ACCESS_KEY_ID: false, R2_SECRET_ACCESS_KEY: false, R2_ENDPOINT: false });
});

test("index.ts: verify_jwt documentado, claims do usuário na transação, senha da rotina só para o diagnóstico, só código fechado no registro", () => {
  const t = fs.readFileSync(new URL("../supabase/functions/rac-arquivos/index.ts", import.meta.url), "utf8");
  assert.match(t, /set_config\('request\.jwt\.claims', \$1, true\)/);
  assert.match(t, /rac_rotina_ok/);
  assert.ok(!/console\.log\([^)]*(corpo|texto|jwt|R2_SECRET)/.test(t));
});

test("revisão: quem só lê o espaço não apaga nada no R2 (excluir de vez e abortar conferem 'editar' ANTES)", async () => {
  let k = ctx({ banco: bancoFalso({ leitor: true, linha: { estado: "pronto", excluido: true } }) });
  const r = await atender({ operacao: "excluir_definitivo", id: A }, k.c);
  assert.equal(r.corpo.erro, "sem_permissao"); assert.equal(k.r.ch.length, 0, "nenhuma chamada ao R2");
  k = ctx({ banco: bancoFalso({ leitor: true, linha: { upload_id: "UP-1" } }) });
  assert.equal((await atender({ operacao: "abortar_envio", id: A }, k.c)).corpo.erro, "sem_permissao"); assert.equal(k.r.ch.length, 0);
});

test("revisão: R2 já concluiu mas o banco falhou: concluir de novo só grava no banco; iniciar de novo diz 'completo'; uploadId morto abre outro", async () => {
  let k = ctx({ banco: bancoFalso({ linha: { upload_id: "UP-1" } }), r2f: r2Falso({ listar404: true }) });
  assert.equal((await atender({ operacao: "concluir_envio", id: A }, k.c)).corpo.ok, true);
  assert.ok(!k.r.ch.some((c) => c[0] === "POST"), "não tenta concluir o multipart de novo");
  assert.ok(k.b.ch.some((c) => c[0] === "concluir"));
  k = ctx({ banco: bancoFalso({ linha: { upload_id: "UP-1", ext: "mov" } }), r2f: r2Falso({ listar404: true }) });
  const r = await atender(PED({ ext: "qt" }), k.c);
  assert.deepEqual([r.corpo.completo, r.corpo.partes.length], [true, 0]);
  k = ctx({ banco: bancoFalso({ linha: { upload_id: "UP-1" } }), r2f: r2Falso({ listar404: true, head404: true }) });
  const m = await atender(PED({ ext: "qt" }), k.c);
  assert.deepEqual(m.corpo.partes.map((p) => p.n), [1, 2, 3]);
  assert.match(m.corpo.partes[0].url, /original\.mov\?.*uploadId=UP-1\b/, "a extensão vem do registro, não do pedido; o uploadId novo vem do R2");
  assert.deepEqual(k.b.ch.find((c) => c[0] === "upload"), ["upload", A, "UP-1"]);
});

test("revisão: momento apagado no meio do envio: a foto entra sem momento, nunca se perde", async () => {
  const k = ctx({ banco: bancoFalso({ momentoSumiu: true, linha: { upload_id: "UP-1" } }), r2f: r2Falso({ partes: [{ n: 1, t: 10 * MB }, { n: 2, t: 10 * MB }, { n: 3, t: 5 * MB }] }) });
  const r = await atender({ operacao: "concluir_envio", id: A, momento_id: "bbbbbbbb-0000-4000-8000-000000000001" }, k.c);
  assert.equal(r.corpo.ok, true);
  assert.deepEqual(k.b.ch.filter((c) => c[0] === "concluir").map((c) => c[3]), ["bbbbbbbb-0000-4000-8000-000000000001", null]);
});
