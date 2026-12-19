// Evolução do Inbox · Lote 4 (19/12/2026): marcadores e "Importante" do provedor (só leitura), .eml original, central de anexos, capacidade de cada conta e assinatura em HTML (migration 101).
// Núcleo puro e a TELA num DOM de mentira (o servidor tem os testes de inbox_gmail, inbox_outlook e inbox_envio_*). TUDO FICTÍCIO; nenhuma rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import { lerArq } from "./_rotas.mjs";
import path from "node:path";
import { pathToFileURL } from "node:url";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const DESFAZER_SEG = N.INB_DESFAZER_SEG; N.INB_DESFAZER_SEG = 0;   // Lote 11: os testes antigos enviam na hora; o desfazer tem os testes do fim do arquivo

class No {
  constructor(tag) { this.tag = tag; this.filhos = []; this.attrs = {}; this.className = ""; this.textContent = ""; this.onclick = null; this.value = ""; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { this.filhos.push(c); return c; } get lastChild() { return this.filhos[this.filhos.length - 1]; }
  set innerHTML(_) { this.filhos = []; this.textContent = ""; }
  get id() { return this.attrs.id; }
}
const todos = (n, f = []) => { f.push(n); (n.filhos || []).forEach((c) => todos(c, f)); return f; };
const texto = (n) => (n.textContent || "") + " " + (n.filhos || []).map(texto).join(" ");
const comClasse = (raiz, c) => todos(raiz).filter((n) => (" " + n.className + " ").includes(" " + c + " "));
const botao = (raiz, t) => todos(raiz).find((n) => n.tag === "button" && texto(n).replace(/\s+/g, " ").trim() === t);
const sincBtn = (raiz) => comClasse(raiz, "inb-topo-sinc")[0];   // o ícone de sincronizar no topo da lista (conexão em ordem: é o único controle visível)
const opcoes = (raiz) => { const b = comClasse(raiz, "inb-conexao-mais")[0]; if (b && b.attrs["aria-expanded"] !== "true") b.onclick(); };   // abre "Opções da conexão" (testar, substituir, desconectar)
const esperar = () => new Promise((r) => setTimeout(r, 0));
const UUID = "11111111-1111-4111-8111-111111111111", SENHA_APP = "abcd-efgh-ijkl-mnop";

/* o ambiente: h() como o da base, o kit real, o núcleo real, um banco de mentira que REGISTRA toda gravação, e "precisa" que carrega módulos de verdade */
function ambiente({ dono = true, contas = [], pastas = [], credenciais = [], mensagens = [], sincs = [], erroMsgs = false, erroLeitura = null, erroGravar = null, publicado = true, invoke = null } = {}) {
  const extras = {}, raiz = new No("div"), titulo = new No("h1"), gravacoes = [], lidas = [], chamadas = [];
  const doc = { createElement: (t) => new No(t), createTextNode: (t) => { const n = new No("#texto"); n.textContent = t; return n; }, getElementById: (id) => (id === "inbox-view" ? raiz : todos(raiz).find((n) => n.attrs && n.attrs.id === id) || null) };
  const tabela = (t) => { const q = { _acao: "ler", select() { return q; }, order() { return q; }, limit() { return q; }, insert(l) { q._acao = "insert"; q._l = l; gravacoes.push([t, "insert", l]); return q; },
    update(l) { gravacoes.push([t, "update", l]); return q; }, eq(c, v) { q._eq = [c, v]; return q; }, in(c, v) { q._in = [c, v]; lidas.push([t, "in", v]); return q; }, delete() { gravacoes.push([t, "delete"]); return q; }, upsert(l) { gravacoes.push([t, "upsert", l]); return q; },
    then(ok, er) { lidas.push(t); const dados = t === "inbox_contas" ? contas : t === "inbox_credenciais" ? credenciais : t === "inbox_mensagens_ref" ? mensagens : t === "inbox_sincronizacao" ? sincs : pastas;
      const r = erroMsgs && t === "inbox_mensagens_ref" ? { data: null, error: { code: "42703", message: 'column "recebida_em" does not exist' } } : q._acao === "insert" ? { data: erroGravar ? null : [{ id: "novo" }], error: erroGravar } : (erroLeitura && t !== "inbox_credenciais" ? { data: null, error: erroLeitura } : { data: q._in ? (extras[t] || dados).filter((x) => q._in[1].includes(x[q._in[0]])) : q._eq ? dados.filter((x) => x[q._eq[0]] === q._eq[1]) : dados, error: null }); return Promise.resolve(r).then(ok, er); } }; return q; };
  const ctx = { console, Promise, Object, Array, JSON, String, Date, Math, Number, setTimeout, NUCLEO: N, document: doc, isOwner: () => dono, $: () => titulo, confirm: () => true,
    sbOk: (r) => { if (r.error) throw r.error; return r.data; }, SB: { from: tabela, functions: { invoke: (nome, o) => { chamadas.push([nome, JSON.parse(JSON.stringify(o))]); return Promise.resolve(invoke ? invoke(nome, o) : { data: { ok: true, credencial: "guardada" }, error: null }); } } }, racDica: { ligar() {}, em() {} },
    precisa: (l) => Promise.all(l.map((m) => { vm.runInContext(fs.readFileSync(new URL(`../js/${m}.js`, import.meta.url), "utf8"), ctx, { filename: `js/${m}.js` }); })) };
  ctx.window = ctx; vm.createContext(ctx);
  ctx.h = (tag, attrs, ...filhos) => { const e = doc.createElement(tag); if (attrs) Object.keys(attrs).forEach((k) => { const v = attrs[k]; if (v === undefined || v === null || v === false) return; if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else e.setAttribute(k, v); });
    const add = (c) => { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) { c.forEach(add); return; } e.appendChild(typeof c === "string" || typeof c === "number" ? doc.createTextNode(String(c)) : c); }; filhos.forEach(add); return e; };
  for (const a of ["js/graficos.js", "js/kit.js", "js/inbox-servico.js", "js/inbox.js"]) vm.runInContext(lerArq(a), ctx, { filename: a });
  vm.runInContext("INBS.publicado=" + (publicado ? "true" : "false"), ctx);
  return { extras, ctx, raiz, titulo, gravacoes, lidas, chamadas, abrir: async (...a) => { await ctx.renderInbox(...a); } };
}
const CONTA = { id: UUID, apelido: "Pessoal", endereco: "pessoa@icloud.example", estado: "nova", provedor: "icloud" };

const assentar = async () => { for (let i = 0; i < 14; i++) await esperar(); };
const P_IN = "aaaaaaaa-0000-4000-8000-0000000000a1", P_ENV = "aaaaaaaa-0000-4000-8000-0000000000a2";
const CONTA_OK = { ...CONTA, estado: "conectada" };
const PASTAS = () => [{ id: P_IN, conta_id: UUID, nome_externo: "INBOX", nome_exibicao: "INBOX", uso: "entrada", total: 3, nao_lidas: 1 }, { id: P_ENV, conta_id: UUID, nome_externo: "Sent Messages", nome_exibicao: "Enviados", uso: "enviados", total: 1, nao_lidas: 0 }];
const AGORA = Date.now();
const MSG = (n, extra = {}) => ({ id: "dddddddd-0000-4000-8000-00000000000" + n, conta_id: UUID, pasta_id: P_IN, uid: n, uidvalidity: 700, recebida_em: new Date(AGORA - n * 3600000).toISOString(), assunto: "Assunto " + n, remetente_nome: "Ana " + n, remetente_endereco: "ana" + n + "@exemplo.com", destinatarios: [{ nome: "Eu", endereco: "eu@icloud.com" }], lida: n !== 1, sinalizada: false, respondida: false, tamanho: 1000, anexo_provavel: n === 2, ...extra });
const REAL = (extra = {}) => ({ contas: [CONTA_OK], credenciais: [{ conta_id: UUID, estado: "ativa" }], pastas: PASTAS(), mensagens: [MSG(1), MSG(2), MSG(3), MSG(4, { pasta_id: P_ENV, assunto: "Enviada" })], sincs: [{ pasta_id: P_IN, ultima_ok_em: "2026-11-14T10:20:00.000Z", erro: null, falhas_seguidas: 0 }], ...extra });
const ok = (dados) => ({ data: { ok: true, ...dados }, error: null });
const erroHttp = (status, cod) => ({ data: null, error: { name: "FunctionsHttpError", message: "texto cru do servidor", context: { status, json: () => Promise.resolve({ ok: false, erro: cod }) } } });

/* ---------- contas fictícias: Pessoal (Gmail), Profissional (iCloud), Antigo (Gmail, fora da sugestão) ---------- */
const C_PES = "33333333-3333-4333-8333-333333333333", C_PRO = UUID, C_ANT = "44444444-4444-4444-8444-444444444444";
const P_PES = "aaaaaaaa-0000-4000-8000-0000000000c1", P_ANT = "aaaaaaaa-0000-4000-8000-0000000000c2", P_ARQ_PES = "aaaaaaaa-0000-4000-8000-0000000000c3", P_ARQ_PRO = "aaaaaaaa-0000-4000-8000-0000000000c4", P_LIX_PRO = "aaaaaaaa-0000-4000-8000-0000000000c5";
const CONTAS3 = [{ id: C_PRO, apelido: "Profissional", endereco: "pro@icloud.example", estado: "conectada", provedor: "icloud" }, { id: C_PES, apelido: "Pessoal", endereco: "pes@gmail.example", estado: "conectada", provedor: "gmail" }, { id: C_ANT, apelido: "Antigo", endereco: "ant@gmail.example", estado: "conectada", provedor: "gmail" }];
const CRED3 = { [C_PRO]: "ativa", [C_PES]: "ativa", [C_ANT]: "ativa" };
const PREF = { padrao: C_PES, semSugestao: [C_ANT] };
const linha = (id, conta, data, de, para) => ({ id, conta_id: conta, recebida_em: data, remetente_endereco: de, destinatarios: (para || []).map((e) => ({ nome: "", endereco: e })) });

const PASTAS3 = () => [...PASTAS(), { id: P_ARQ_PRO, conta_id: C_PRO, nome_externo: "Archive", nome_exibicao: "Arquivo", uso: "arquivo", total: 0, nao_lidas: 0, ativa: true }, { id: P_LIX_PRO, conta_id: C_PRO, nome_externo: "Deleted Messages", nome_exibicao: "Lixeira", uso: "lixo", total: 0, nao_lidas: 0, ativa: true },
  { id: P_PES, conta_id: C_PES, nome_externo: "INBOX", nome_exibicao: "Caixa de entrada", uso: "entrada", total: 1, nao_lidas: 2 }, { id: P_ARQ_PES, conta_id: C_PES, nome_externo: "ARQUIVO", nome_exibicao: "Arquivo", uso: "arquivo", total: 0, nao_lidas: 0, ativa: true },
  { id: P_ANT, conta_id: C_ANT, nome_externo: "INBOX", nome_exibicao: "Caixa de entrada", uso: "entrada", total: 1, nao_lidas: 0 }];
function montar3({ invoke, mensagens } = {}) {
  const dados = { contas: CONTAS3.slice(), credenciais: Object.keys(CRED3).map((k) => ({ conta_id: k, estado: "ativa" })), pastas: PASTAS3(), sincs: [],
    mensagens: mensagens || [MSG(1, { message_id: "<m1@x>" }), MSG(2), MSG(5, { conta_id: C_PES, pasta_id: P_PES, remetente_endereco: "amiga@x.com", message_id: "<m5@x>" }), MSG(6, { conta_id: C_ANT, pasta_id: P_ANT })] };
  const a = ambiente({ ...dados, invoke: invoke || (() => ok({})) });
  a.ctx.clearTimeout = clearTimeout; a.grav = []; a.ctx.PESSOAL = { inboxContas: PREF }; a.ctx.pessoalGravar = (k, v) => { a.ctx.PESSOAL[k] = v; a.grav.push([k, v]); };
  a.dados = dados; return a;
}
const opcoesDe = (a) => comClasse(a.raiz, "inb-de-opc");

const P_ENV_PES = "aaaaaaaa-0000-4000-8000-0000000000c6", ID_NOVA = "eeeeeeee-0000-4000-8000-000000000001";
function montarB(invoke) {
  const a = montar3({ invoke, mensagens: [MSG(1, { message_id: "<m1@x>", assunto: "Contrato de aluguel", remetente_endereco: "cliente@empresa.com", remetente_nome: "Cliente" }), MSG(2),
    MSG(5, { conta_id: C_PES, pasta_id: P_PES, remetente_endereco: "amiga@x.com", message_id: "<m1@x>", assunto: "Contrato de aluguel" }), MSG(6, { conta_id: C_ANT, pasta_id: P_ANT }),
    MSG(7, { pasta_id: P_ARQ_PRO, assunto: "Contrato antigo", remetente_endereco: "cliente@empresa.com" }), MSG(8, { pasta_id: P_LIX_PRO, assunto: "Contrato no lixo" })] });
  a.dados.pastas.push({ id: P_ENV_PES, conta_id: C_PES, nome_externo: "SENT", nome_exibicao: "Enviados", uso: "enviados", total: 0, nao_lidas: 0, ativa: true });
  a.extras.inbox_mensagens_ref = [...a.dados.mensagens, MSG(9, { id: ID_NOVA, conta_id: C_PES, pasta_id: P_ENV_PES, assunto: "Proposta assinada", remetente_endereco: "pes@gmail.example", destinatarios: [{ nome: "", endereco: "cliente@empresa.com" }] })];
  return a;
}

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const L = (o) => ({ id: o.id, conta_id: o.conta || C_PES, pasta_id: o.pasta || "pe-in", endereco: o.de || "", remetente: o.nome || o.de || "", paraEnd: o.para || [], para: o.paraNomes || [], assunto: o.assunto || "x", recebida: o.quando || "2026-12-01T10:00:00Z" });

/* ---------- núcleo: contatos ---------- */
const LER_OK = (texto) => (n, o) => o.body.operacao === "ler_mensagem" ? ok({ mensagem: { texto: texto || "Oi Rayner, o boleto de R$ 350,00 vence em 20/12.", formato: "texto", truncado: false, anexos: [] } }) : o.body.operacao === "buscar_mensagens" ? ok({ ids: [] }) : ok({});

const P_LAB = "aaaaaaaa-0000-4000-8000-0000000000d1", C_OUT = "55555555-5555-4555-8555-555555555555", P_OUT = "aaaaaaaa-0000-4000-8000-0000000000d2";
const ID5 = MSG(5).id, ID7 = "dddddddd-0000-4000-8000-000000000007";

/* ---------- núcleo ---------- */
test("marcadores: Gmail mostra o nome da pasta do rótulo e as abas; Outlook mostra a categoria; iCloud não tem; rótulo sem pasta conhecida fica de fora", () => {
  const pastas = [{ id: P_LAB, conta_id: C_PES, nome_externo: "Label_1", nome_exibicao: "Clientes" }, { id: "x", conta_id: C_ANT, nome_externo: "Label_9", nome_exibicao: "De outra conta" }];
  assert.deepEqual(N.inbMarcadores({ conta_id: C_PES, marcadores: ["Label_1", "CATEGORY_UPDATES", "Label_9", "", 3] }, "gmail", pastas),
    [{ id: "Label_1", nome: "Clientes", tipo: "marcador" }, { id: "CATEGORY_UPDATES", nome: "Atualizações", tipo: "aba" }], "o Label_9 é de outra conta");
  assert.deepEqual(N.inbMarcadores({ conta_id: C_OUT, marcadores: ["Projeto X"] }, "outlook", []), [{ id: "Projeto X", nome: "Projeto X", tipo: "categoria" }]);
  assert.deepEqual(N.inbMarcadores({ conta_id: C_PRO, marcadores: ["Label_1"] }, "icloud", pastas), []);
  assert.deepEqual(N.inbMarcadores({}, "gmail", pastas), []);
  const l = N.inbLinhaMensagem(MSG(5, { marcadores: ["Label_1", "x".repeat(101)], importante: true }));
  assert.deepEqual(l.marcadores, ["Label_1"]); assert.equal(l.importante, true); assert.equal(N.inbLinhaMensagem(MSG(6)).importante, false);
});
test("capacidades: Gmail e Outlook com marcadores, Importante, .eml, HTML e busca; iCloud só o básico (à vista em Gerenciar contas)", () => {
  for (const p of ["gmail", "outlook"]) { const k = N.inbCapacidades(p); assert.ok(k.marcadores); assert.equal(k.importante, true); assert.equal(k.eml, true); assert.equal(k.html, true); assert.equal(k.busca, true); assert.ok(k.anexos); }
  const i = N.inbCapacidades("icloud"); assert.equal(i.marcadores, null); assert.equal(i.eml, false); assert.equal(i.html, false); assert.equal(i.busca, false); assert.ok(i.anexos);
  assert.deepEqual(N.inbCapacidades("desconhecido"), i);
});
test("central de anexos: só mensagens com anexo, da mais nova à mais antiga, por conta, período, busca e sem Lixeira/Spam; tipo do arquivo; nome e resposta do .eml", () => {
  const agora = Date.parse("2026-12-19T12:00:00Z"), d = (dias) => new Date(agora - dias * 864e5).toISOString();
  const L4 = (id, o) => ({ id, conta_id: o.conta || C_PES, pasta_id: o.pasta || "in", anexo: o.anexo !== false, recebida: o.quando, remetente: o.de || "Ana", endereco: "ana@a.com", assunto: o.assunto || "Nota" });
  const ls = [L4("1", { quando: d(1) }), L4("2", { quando: d(40), assunto: "Contrato" }), L4("3", { quando: d(200) }), L4("4", { quando: d(2), anexo: false }), L4("5", { quando: d(3), conta: C_PRO }), L4("6", { quando: d(4), pasta: "lixo" })];
  assert.deepEqual(N.inbAnexosCentral(ls, { agora, fora: ["lixo"] }).map((m) => m.id), ["1", "5", "2", "3"]);
  assert.deepEqual(N.inbAnexosCentral(ls, { agora, dias: 30, fora: ["lixo"] }).map((m) => m.id), ["1", "5"]);
  assert.deepEqual(N.inbAnexosCentral(ls, { agora, conta: C_PRO }).map((m) => m.id), ["5"]);
  assert.deepEqual(N.inbAnexosCentral(ls, { agora, busca: "contrató" }).map((m) => m.id), ["2"], "busca sem acento");
  assert.deepEqual(N.inbAnexosCentral(null, {}), []);
  assert.equal(N.inbTipoArquivo("Nota.PDF", ""), "pdf"); assert.equal(N.inbTipoArquivo("foto", "image/jpeg"), "imagem"); assert.equal(N.inbTipoArquivo("conta.xlsx", ""), "planilha");
  assert.equal(N.inbTipoArquivo("carta.docx", ""), "documento"); assert.equal(N.inbTipoArquivo("x.zip", "application/zip"), "outro");
  assert.match(N.inbNomeEml("Re: Contrato / março"), /^rac-inbox-re-contrato-marco-\d{8}\.eml$/);
  assert.deepEqual(N.inbRespostaEml({ ok: true, eml: { tamanho_bytes: 3, base64: "YWJj" } }), { ok: true, base64: "YWJj", tamanho: 3 });
  assert.equal(N.inbRespostaEml({ ok: true, eml: { tamanho_bytes: 3, base64: "não é base64" } }).ok, false); assert.equal(N.inbRespostaEml({ ok: true }).ok, false);
  const v = N.inbPedido("baixar_eml", { conta_id: C_PES, pasta_id: P_PES, uid: 5 }); assert.equal(v.ok, true); assert.deepEqual(Object.keys(v.pedido).sort(), ["conta_id", "operacao", "pasta_id", "uid"]);
  assert.equal(N.inbPedido("baixar_eml", { conta_id: C_PES, pasta_id: P_PES }).ok, false, "sem uid não sai");
});
test("assinatura em HTML: só tags e estilos simples (sem script, evento, javascript:, imagem fora de https); texto derivado; o envio só leva HTML com a assinatura intacta", () => {
  const sujo = '<p style="color:#123456;position:fixed">Rayner <b>C.</b></p><script>alert(1)</script><a href="javascript:alert(1)" onclick="x()">mal</a><a href="https://rac.example/a?b=1&c=2">site</a><img src="http://inseguro.example/l.png"><img src="https://rac.example/logo.png" onerror="x()" alt="logo" width="9999"><iframe src="https://x"></iframe>';
  const limpo = N.inbAssinaturaHtmlLimpa(sujo);
  assert.ok(!/script|onclick|onerror|javascript:|iframe|position|http:\/\//i.test(limpo), limpo);
  assert.match(limpo, /<b>C\.<\/b>/); assert.match(limpo, /color:\s*#123456/); assert.match(limpo, /href="https:\/\/rac\.example\/a\?b=1&amp;c=2"/); assert.match(limpo, /<img src="https:\/\/rac\.example\/logo\.png"/);
  assert.equal(N.inbHtmlEnvioOk(limpo), true, "o que o site limpa o servidor aceita");
  assert.equal(N.inbHtmlEnvioOk("<p onclick=x>a</p>"), false); assert.equal(N.inbHtmlEnvioOk('<a href="javascript:x">a</a>'), false); assert.equal(N.inbHtmlEnvioOk("<svg></svg>"), false); assert.equal(N.inbHtmlEnvioOk("x".repeat(N.INB_HTML_ENVIO_MAX + 1)), false);
  const ass = "<b>Rayner</b><br>RAC";
  assert.equal(N.inbTextoDeHtml(ass), "Rayner\nRAC"); assert.equal(N.inbTextoDeHtml("<p>A &amp; B</p><p>C</p>"), "A & B\nC");
  assert.deepEqual(Object.keys(N.inbAssinaturasHtml({ padrao: ass, [C_PES]: "<b>Pes</b>", "nao-uuid": ass, vazio: "" })).sort(), [C_PES, "padrao"].sort());
  const html = N.inbHtmlEnvio("Oi <Ana> & cia\n\nRayner\nRAC", [ass]);
  assert.ok(html.includes("Oi &lt;Ana&gt; &amp; cia<br><br>"), "o texto vai escapado"); assert.ok(html.includes('<div class="rac-assinatura"><b>Rayner</b><br>RAC</div>'));
  assert.equal(N.inbHtmlEnvio("Oi\n\nRayner\nRAC editado à mão", [ass]), null, "assinatura mexida: sai só o texto");
  assert.ok(N.inbHtmlEnvio("Oi\n\nRayner\nRAC\n\n> citado <b>", [ass]).includes("&gt; citado &lt;b&gt;"), "a citação depois da assinatura continua escapada");
  assert.equal(N.inbHtmlEnvio("Oi", []), null); assert.equal(N.inbHtmlEnvio("Oi\n\nRayner\nRAC", ["<script>x</script>"]), null);
  const env = { conta_id: C_PES, envio_id: "eeeeeeee-0000-4000-8000-0000000000e1", modo: "novo", para: ["a@b.com"], cc: [], cco: [], assunto: "x", texto: "y" };
  assert.equal(N.inbPedido("enviar_mensagem", { ...env, html: "<p>y</p>" }).pedido.html, "<p>y</p>");
  assert.equal(N.inbPedido("enviar_mensagem", { ...env, html: "<p onclick=x>y</p>" }).erro, "html_invalido"); assert.equal(N.inbPedido("enviar_mensagem", env).pedido.html, undefined);
});

/* ---------- tela ---------- */
function montar4(invoke) {
  const contas = [...CONTAS3, { id: C_OUT, apelido: "Trabalho", endereco: "eu@outlook.example", estado: "conectada", provedor: "outlook" }];
  const a = montar3({ invoke, mensagens: [MSG(1), MSG(2), MSG(5, { conta_id: C_PES, pasta_id: P_PES, assunto: "Proposta com anexo", anexo_provavel: true, marcadores: ["Label_1", "CATEGORY_UPDATES", "Label_9"], importante: true }), MSG(6, { conta_id: C_ANT, pasta_id: P_ANT }),
    MSG(7, { id: ID7, conta_id: C_OUT, pasta_id: P_OUT, assunto: "Relatório", anexo_provavel: true, marcadores: ["Projeto X"] })] });
  a.dados.contas.length = 0; contas.forEach((c) => a.dados.contas.push(c)); a.dados.credenciais.push({ conta_id: C_OUT, estado: "ativa" });
  a.dados.pastas.push({ id: P_LAB, conta_id: C_PES, nome_externo: "Label_1", nome_exibicao: "Clientes", uso: "outra", total: 0, nao_lidas: 0, ativa: true }, { id: P_OUT, conta_id: C_OUT, nome_externo: "inbox", nome_exibicao: "Caixa de entrada", uso: "entrada", total: 1, nao_lidas: 0, ativa: true });
  a.ctx.atob = (b) => Buffer.from(b, "base64").toString("latin1"); a.ctx.logErro = () => {};
  return a;
}
const EML_OK = (n, o) => o.body.operacao === "baixar_eml" ? ok({ eml: { tamanho_bytes: 3, base64: "YWJj" } }) : o.body.operacao === "ler_mensagem" ? ok({ mensagem: { texto: "Segue.", formato: "texto", truncado: false, anexos: [{ parte: "1", nome: "proposta.pdf", tipo: "application/pdf", tamanho: 2048, inline: false }, { parte: "2", nome: "logo.png", tipo: "image/png", tamanho: 10, inline: true }] } }) : o.body.operacao === "buscar_mensagens" ? ok({ ids: [] }) : ok({});

test("tela · marcadores e Importante do provedor: aparecem na lista e na leitura, o filtro mostra só as mensagens do marcador e nada é gravado no provedor", async () => {
  const a = montar4(EML_OK); await a.abrir(); await assentar();
  const chips = comClasse(a.raiz, "inb-marc").map((n) => texto(n).trim());
  assert.ok(chips.includes("Clientes") && chips.includes("Atualizações"), "Gmail: rótulo com o nome da pasta e a aba: " + chips.join("|"));
  assert.ok(chips.includes("Projeto X"), "Outlook: a categoria"); assert.ok(!chips.some((c) => /Label_9/.test(c)), "rótulo sem pasta conhecida não aparece");
  assert.ok(comClasse(a.raiz, "inb-ico--importante").length >= 1, "Importante do Gmail na linha");
  a.ctx.INBX.marcador = { conta: C_OUT, id: "Projeto X" }; a.ctx.inboxDesenhar();
  const assuntos = comClasse(a.raiz, "inb-linha").map((n) => texto(n));
  assert.equal(assuntos.length, 1, "só a mensagem da categoria"); assert.match(assuntos[0], /Relatório/);
  a.ctx.inboxIr(); assert.equal(a.ctx.INBX.marcador, null, "trocar de caixa limpa o filtro do marcador");
  a.ctx.inboxAbrirMsg(ID5); await assentar();
  const leit = comClasse(a.raiz, "inb-leit-marcs")[0]; assert.ok(leit, "marcadores na leitura"); assert.match(texto(leit), /Importante/); assert.match(texto(leit), /Clientes/);
  assert.deepEqual(a.chamadas.filter((c) => c[1].body.operacao === "organizar_mensagem"), [], "nada muda no provedor");
});
test("tela · .eml: Gmail pede baixar_eml e entrega o arquivo no aparelho (não guarda no RAC); no iCloud o item explica que ainda não há", async () => {
  const a = montar4(EML_OK); await a.abrir(); await assentar();
  const entregues = []; a.ctx.inboxEntregar = (bytes, nome, tipo, pronto) => { entregues.push({ n: bytes.length, nome, tipo }); pronto(true); };
  a.ctx.inboxAbrirMsg(ID5); await assentar(); a.ctx.INBX.menuMais = ID5; a.ctx.inboxDesenhar();
  const item = todos(a.raiz).find((n) => n.attrs && n.attrs["data-acao"] === "eml"); assert.ok(item, "Baixar original no Mais"); item.onclick(); await assentar();
  const ch = a.chamadas.filter((c) => c[1].body.operacao === "baixar_eml"); assert.equal(ch.length, 1); assert.equal(ch[0][1].body.uid, 5);
  assert.equal(entregues.length, 1); assert.equal(entregues[0].n, 3); assert.equal(entregues[0].tipo, "message/rfc822"); assert.match(entregues[0].nome, /\.eml$/);
  assert.match(a.ctx.INBX.aviso.t, /não fica guardado no RAC/);
  assert.deepEqual(a.gravacoes.filter((g) => /^inbox_/.test(g[0])), [], "o original não vai ao banco");
  a.ctx.inboxAbrirMsg(MSG(1).id); await assentar(); a.ctx.INBX.menuMais = MSG(1).id; a.ctx.inboxDesenhar();
  const ic = todos(a.raiz).find((n) => n.attrs && n.attrs["data-acao"] === "eml"); assert.equal(ic.attrs["aria-disabled"], "true"); ic.onclick();
  assert.match(a.ctx.INBX.aviso.t, /iCloud/); assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "baixar_eml").length, 1, "iCloud não chama o serviço");
});
test("tela · central de anexos: nas Ferramentas, lista as mensagens com anexo, filtra por conta, abre e lê os arquivos na hora (sem os embutidos)", async () => {
  const a = montar4(EML_OK); await a.abrir(); await assentar();
  const ir = todos(a.raiz).find((n) => n.attrs && n.attrs["data-vista"] === "anexos"); assert.ok(ir, "Central de anexos no menu"); ir.onclick(); await assentar();
  assert.match(texto(a.raiz), /Central de anexos/);
  const linhas = () => comClasse(a.raiz, "inb-ax-linha").map((n) => n.attrs["data-msg"]);
  assert.deepEqual(linhas(), [MSG(2).id, ID5, ID7], "as três com anexo, da mais nova à mais antiga");
  a.ctx.INBX.axConta = C_OUT; a.ctx.inboxDesenhar(); assert.deepEqual(linhas(), [ID7]);
  a.ctx.INBX.axConta = "todas"; a.ctx.INBX.axBusca = "proposta"; a.ctx.inboxDesenhar(); assert.deepEqual(linhas(), [ID5]);
  comClasse(a.raiz, "inb-ax-linha")[0].onclick(); await assentar();
  assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "ler_mensagem").length, 1);
  const det = comClasse(a.raiz, "inb-ax-det")[0]; assert.ok(det); assert.match(texto(det), /proposta\.pdf/); assert.ok(!/logo\.png/.test(texto(det)), "a imagem embutida fica de fora");
  assert.ok(comClasse(det, "inb-arquivo--pdf")[0], "o tipo do arquivo");
  comClasse(a.raiz, "inb-ax-linha")[0].onclick(); comClasse(a.raiz, "inb-ax-linha")[0].onclick(); await assentar();
  assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "ler_mensagem").length, 1, "reabrir usa o que já foi lido");
  a.ctx.INBX.axBusca = "nada assim"; a.ctx.inboxDesenhar(); assert.match(texto(a.raiz), /Nenhuma mensagem com anexo neste filtro/);
  assert.equal(a.ctx.inboxVoltar(), true); assert.equal(a.ctx.INBX.vista, null);
});
test("tela · Gerenciar: capacidade de cada conta à vista; assinatura formatada salva a versão HTML e a de texto; no envio vai html só pelo Gmail e pelo Outlook", async () => {
  const a = montar4(EML_OK); await a.abrir(); await assentar();
  a.ctx.inboxAbrirGerenciar();
  const caps = comClasse(a.raiz, "inb-cap-conta"); assert.equal(caps.length, 4, "uma por conta");
  const pro = caps.find((n) => n.attrs["data-conta"] === C_PRO), pes = caps.find((n) => n.attrs["data-conta"] === C_PES);
  assert.match(texto(pro), /o iCloud não tem/); assert.match(texto(pes), /Marcadores e abas do Gmail/); assert.match(texto(pes), /Baixar o original/);
  const ed = todos(a.raiz).find((n) => n.attrs && n.attrs.id === "inb-ash-editor"); assert.ok(ed, "editor da assinatura formatada");
  ed.innerHTML = ""; Object.defineProperty(ed, "innerHTML", { get: () => '<b>Rayner</b><br>RAC<script>x()</script>', set: () => {}, configurable: true });
  botao(a.raiz, "Salvar assinatura formatada").onclick();
  assert.deepEqual(a.ctx.PESSOAL.inboxAssinaturaHtml, { padrao: "<b>Rayner</b><br>RAC" }, "sem o script"); assert.equal(a.ctx.PESSOAL.inboxAssinatura, "Rayner\nRAC", "a versão em texto junto");
  const corpo = "Oi Ana\n\nRayner\nRAC";
  assert.ok(a.ctx.inboxHtmlDoEnvio(C_PES, corpo).includes("<b>Rayner</b>"), "Gmail leva html"); assert.ok(a.ctx.inboxHtmlDoEnvio(C_OUT, corpo), "Outlook leva html");
  assert.equal(a.ctx.inboxHtmlDoEnvio(C_PRO, corpo), null, "iCloud: só texto"); assert.equal(a.ctx.inboxHtmlDoEnvio(C_PES, "Oi Ana\n\nAbraço"), null, "assinatura mexida: só texto");
  assert.deepEqual(a.gravacoes.filter((g) => /^inbox_/.test(g[0])), [], "assinatura fica na preferência do dono");
});
test("código: o Lote 4 não grava no provedor (marcadores só leitura), o .eml não vai ao banco e o iCloud nunca recebe html", () => {
  const ui = ler("js/inbox.js"), envio = ler("supabase/functions/rac-inbox/envio.ts");
  assert.match(envio, /HTML_PROVEDORES\s*=\s*\["gmail",\s*"outlook"\]/);
  const bloco = ui.slice(ui.indexOf("/* ---- Evolução Lote 4: marcadores"), ui.indexOf("function inboxAbrirVista("));
  assert.ok(bloco.length > 1000); assert.ok(!/organizar_mensagem|\.insert\(|\.update\(|\.upsert\(/.test(bloco), "nada grava no provedor nem nas tabelas");
  assert.ok(!/racIA\(/.test(bloco), "sem IA no Lote 4");
});
