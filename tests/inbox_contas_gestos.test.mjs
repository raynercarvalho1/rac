// Evolução do Inbox · Lote 1 (19/12/2026): clareza das contas (nome, cor, De inteligente, pílulas), Arquivadas unificada, gestos e desfazer. Núcleo puro e a TELA num DOM de mentira com servidor simulado. TUDO FICTÍCIO.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import { lerArq } from "./_rotas.mjs";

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
  const raiz = new No("div"), titulo = new No("h1"), gravacoes = [], lidas = [], chamadas = [];
  const doc = { createElement: (t) => new No(t), createTextNode: (t) => { const n = new No("#texto"); n.textContent = t; return n; }, getElementById: (id) => (id === "inbox-view" ? raiz : todos(raiz).find((n) => n.attrs && n.attrs.id === id) || null) };
  const tabela = (t) => { const q = { _acao: "ler", select() { return q; }, order() { return q; }, limit() { return q; }, insert(l) { q._acao = "insert"; q._l = l; gravacoes.push([t, "insert", l]); return q; },
    update(l) { gravacoes.push([t, "update", l]); return q; }, eq(c, v) { q._eq = [c, v]; return q; }, delete() { gravacoes.push([t, "delete"]); return q; }, upsert(l) { gravacoes.push([t, "upsert", l]); return q; },
    then(ok, er) { lidas.push(t); const dados = t === "inbox_contas" ? contas : t === "inbox_credenciais" ? credenciais : t === "inbox_mensagens_ref" ? mensagens : t === "inbox_sincronizacao" ? sincs : pastas;
      const r = erroMsgs && t === "inbox_mensagens_ref" ? { data: null, error: { code: "42703", message: 'column "recebida_em" does not exist' } } : q._acao === "insert" ? { data: erroGravar ? null : [{ id: "novo" }], error: erroGravar } : (erroLeitura && t !== "inbox_credenciais" ? { data: null, error: erroLeitura } : { data: q._eq ? dados.filter((x) => x[q._eq[0]] === q._eq[1]) : dados, error: null }); return Promise.resolve(r).then(ok, er); } }; return q; };
  const ctx = { console, Promise, Object, Array, JSON, String, Date, Math, Number, setTimeout, NUCLEO: N, document: doc, isOwner: () => dono, $: () => titulo, confirm: () => true,
    sbOk: (r) => { if (r.error) throw r.error; return r.data; }, SB: { from: tabela, functions: { invoke: (nome, o) => { chamadas.push([nome, JSON.parse(JSON.stringify(o))]); return Promise.resolve(invoke ? invoke(nome, o) : { data: { ok: true, credencial: "guardada" }, error: null }); } } }, racDica: { ligar() {}, em() {} },
    precisa: (l) => Promise.all(l.map((m) => { vm.runInContext(fs.readFileSync(new URL(`../js/${m}.js`, import.meta.url), "utf8"), ctx, { filename: `js/${m}.js` }); })) };
  ctx.window = ctx; vm.createContext(ctx);
  ctx.h = (tag, attrs, ...filhos) => { const e = doc.createElement(tag); if (attrs) Object.keys(attrs).forEach((k) => { const v = attrs[k]; if (v === undefined || v === null || v === false) return; if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else e.setAttribute(k, v); });
    const add = (c) => { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) { c.forEach(add); return; } e.appendChild(typeof c === "string" || typeof c === "number" ? doc.createTextNode(String(c)) : c); }; filhos.forEach(add); return e; };
  for (const a of ["js/graficos.js", "js/kit.js", "js/inbox-servico.js", "js/inbox.js"]) vm.runInContext(lerArq(a), ctx, { filename: a });
  vm.runInContext("INBS.publicado=" + (publicado ? "true" : "false"), ctx);
  return { ctx, raiz, titulo, gravacoes, lidas, chamadas, abrir: async (...a) => { await ctx.renderInbox(...a); } };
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

test("preferências das contas: limpa o que não serve", () => {
  assert.deepEqual(N.inbContasPref(null), { padrao: null, cor: {}, semSugestao: [] });
  assert.deepEqual(N.inbContasPref({ padrao: "x", cor: { a: 3, b: 9, c: "1" }, semSugestao: ["y", "y", 3] }), { padrao: "x", cor: { a: 3 }, semSugestao: ["y"] });
});
test("cor da conta: automática pela ordem e a escolhida vence", () => {
  assert.equal(N.inbCorConta(CONTAS3, null, C_PES), N.INB_CONTA_PALETA[1]);
  assert.equal(new Set(CONTAS3.map((c) => N.inbCorConta(CONTAS3, null, c.id))).size, 3, "contas diferentes, cores diferentes");
  assert.equal(N.inbCorConta(CONTAS3, { cor: { [C_PES]: 6 } }, C_PES), 6);
  assert.equal(N.inbRotuloConta({ apelido: "  ", endereco: "fulano@x.com" }), "fulano");
});
test("conta padrão de envio: a fixa; sem fixa, a primeira fora da sugestão nunca vem antes", () => {
  assert.equal(N.inbContaPadraoEnvio(CONTAS3, CRED3, PREF).id, C_PES);
  assert.equal(N.inbContaPadraoEnvio(CONTAS3, CRED3, { semSugestao: [C_PRO] }).id, C_PES);
  assert.equal(N.inbContaPadraoEnvio(CONTAS3, { [C_ANT]: "ativa" }, PREF).id, C_ANT);   // só ela escreve: o De mostra ela (troca manual)
  assert.equal(N.inbContaPadraoEnvio(CONTAS3, {}, PREF), null);
});
test("De inteligente: a conta da última conversa; nunca a conta fora da sugestão; sem histórico, a padrão", () => {
  const rows = [linha("1", C_PRO, "2026-12-10T10:00:00Z", "cliente@empresa.com"), linha("2", C_ANT, "2026-12-18T10:00:00Z", "pro@x", ["cliente@empresa.com"]), linha("3", C_PES, "2026-12-01T10:00:00Z", "amiga@x.com")];
  const s = N.inbSugerirConta(rows, CONTAS3, CRED3, PREF, "Cliente <CLIENTE@empresa.com>, outro@x.com");
  assert.equal(s.conta.id, C_PRO); assert.equal(s.motivo, "ultima");   // a do Antigo é mais nova, mas o Antigo nunca é sugerido
  assert.equal(N.inbSugerirConta(rows, CONTAS3, CRED3, PREF, "ninguem@x.com").conta.id, C_PES);
  assert.equal(N.inbSugerirConta(rows, CONTAS3, CRED3, PREF, "").motivo, "padrao");
  assert.equal(N.inbSugerirConta(rows, CONTAS3, CRED3, PREF, "amiga@x.com").conta.id, C_PES);
});
test("gestos: curto e longo para cada lado", () => {
  const m = { lida: false, sinalizada: false };
  assert.equal(N.inbGestoAcao(-40, 440, m), null);
  assert.equal(N.inbGestoAcao(-100, 440, m).acao, "arquivar");
  assert.equal(N.inbGestoAcao(-260, 440, m).acao, "excluir");
  assert.equal(N.inbGestoAcao(100, 440, m).acao, "marcar_lida");
  assert.equal(N.inbGestoAcao(100, 440, { lida: true }).acao, "marcar_nao_lida");
  assert.equal(N.inbGestoAcao(300, 440, m).acao, "sinalizar");
  assert.equal(N.inbGestoAcao(300, 440, { sinalizada: true }).acao, "remover_sinal");
  assert.equal(N.inbGestoAcao(-180, 200, m).acao, "excluir");   // tela estreita: longo a partir de 170 px
});
test("desfazer: estado pela ação inversa, pasta pelo Message-ID no destino", () => {
  assert.deepEqual(N.inbDesfazerPlano("marcar_lida"), { tipo: "inverso", acao: "marcar_nao_lida" });
  assert.deepEqual(N.inbDesfazerPlano("sinalizar"), { tipo: "inverso", acao: "remover_sinal" });
  assert.deepEqual(N.inbDesfazerPlano("arquivar"), { tipo: "voltar" });
  assert.equal(N.inbDesfazerPlano("enviar"), null);
  const rows = [{ id: "a", conta_id: "c", pasta_id: "p", message_id: "<X@Y>" }, { id: "b", conta_id: "c", pasta_id: "q", message_id: "<x@y>" }];
  assert.equal(N.inbAcharMovida(rows, "c", "q", "<X@y>").id, "b");
  assert.equal(N.inbAcharMovida(rows, "c", "q", null), null);
});

/* ---------- tela ---------- */
const PASTAS3 = () => [...PASTAS(), { id: P_ARQ_PRO, conta_id: C_PRO, nome_externo: "Archive", nome_exibicao: "Arquivo", uso: "arquivo", total: 0, nao_lidas: 0, ativa: true }, { id: P_LIX_PRO, conta_id: C_PRO, nome_externo: "Deleted Messages", nome_exibicao: "Lixeira", uso: "lixo", total: 0, nao_lidas: 0, ativa: true },
  { id: P_PES, conta_id: C_PES, nome_externo: "INBOX", nome_exibicao: "Caixa de entrada", uso: "entrada", total: 1, nao_lidas: 2 }, { id: P_ARQ_PES, conta_id: C_PES, nome_externo: "ARQUIVO", nome_exibicao: "Arquivo", uso: "arquivo", total: 0, nao_lidas: 0, ativa: true },
  { id: P_ANT, conta_id: C_ANT, nome_externo: "INBOX", nome_exibicao: "Caixa de entrada", uso: "entrada", total: 1, nao_lidas: 0 }];
function montar3({ invoke, mensagens } = {}) {
  const dados = { contas: CONTAS3, credenciais: Object.keys(CRED3).map((k) => ({ conta_id: k, estado: "ativa" })), pastas: PASTAS3(), sincs: [],
    mensagens: mensagens || [MSG(1, { message_id: "<m1@x>" }), MSG(2), MSG(5, { conta_id: C_PES, pasta_id: P_PES, remetente_endereco: "amiga@x.com", message_id: "<m5@x>" }), MSG(6, { conta_id: C_ANT, pasta_id: P_ANT })] };
  const a = ambiente({ ...dados, invoke: invoke || (() => ok({})) });
  a.ctx.clearTimeout = clearTimeout; a.grav = []; a.ctx.PESSOAL = { inboxContas: PREF }; a.ctx.pessoalGravar = (k, v) => { a.ctx.PESSOAL[k] = v; a.grav.push([k, v]); };
  a.dados = dados; return a;
}
const opcoesDe = (a) => comClasse(a.raiz, "inb-de-opc");

test("caixa unificada: cada linha mostra a conta de origem; pílulas com Todas, cada conta e Arquivadas", async () => {
  const a = montar3(); await a.abrir(); await assentar();
  const marcas = comClasse(a.raiz, "inb-conta-marca--linha").map((n) => texto(n).trim());
  assert.ok(marcas.includes("Pessoal") && marcas.includes("Profissional") && marcas.includes("Antigo"));
  const chips = comClasse(a.raiz, "inb-chip-conta").map((n) => texto(n).replace(/\s+/g, " ").trim());
  assert.deepEqual(chips.map((t) => t.replace(/\s\d+$/, "")), ["Todas", "Profissional", "Pessoal", "Antigo", "Arquivadas"]);
  comClasse(a.raiz, "inb-chip-conta")[2].onclick(); await assentar();
  assert.equal(comClasse(a.raiz, "inb-titulo")[0].textContent, "Pessoal");
  assert.equal(comClasse(a.raiz, "inb-conta-marca--linha").length, 0);   // dentro de uma conta não repete a marca
});
test("Arquivadas: abre a caixa de Arquivo de todas as contas e sincroniza a que nunca foi lida", async () => {
  const a = montar3(); await a.abrir(); await assentar();
  comClasse(a.raiz, "inb-chip-conta").find((n) => texto(n).includes("Arquivadas")).onclick(); await assentar();
  assert.equal(comClasse(a.raiz, "inb-titulo")[0].textContent, "Arquivadas");
  const sync = a.chamadas.filter((c) => c[1].body.operacao === "sincronizar_pasta").map((c) => c[1].body.pasta_id);
  assert.equal(sync[0], P_ARQ_PRO, "sincroniza o Arquivo (não a entrada) da conta");   // a resposta simulada não é de sincronização válida: a rodada para na primeira conta
});
test("nova mensagem na unificada: De visível com a padrão (Pessoal) e troca em um toque; Antigo aparece mas não é sugerido", async () => {
  const a = montar3(); await a.abrir(); await assentar();
  comClasse(a.raiz, "inb-topo-nova")[0].onclick(); await assentar();
  const ops = opcoesDe(a); assert.equal(ops.length, 3);
  assert.equal(ops.find((b) => b.attrs["aria-checked"] === "true").attrs["data-conta"], C_PES);
  ops.find((b) => b.attrs["data-conta"] === C_PRO).onclick(); await assentar();
  assert.equal(a.ctx.INBX.compor.conta_id, C_PRO); assert.equal(a.ctx.INBX.compor.deManual, true);
  assert.equal(a.ctx.INBX.compor.lim.rotulo, N.inbLimiteAnexos("icloud").rotulo);   // o limite de anexos segue a conta
});
test("De inteligente na tela: o destinatário com histórico puxa a conta da última conversa", async () => {
  const a = montar3({ mensagens: [MSG(1, { remetente_endereco: "cliente@empresa.com" }), MSG(6, { conta_id: C_ANT, pasta_id: P_ANT, remetente_endereco: "cliente@empresa.com", recebida_em: new Date().toISOString() })] });
  await a.abrir(); await assentar();
  comClasse(a.raiz, "inb-topo-nova")[0].onclick(); await assentar();
  a.ctx.INBX.compor.para = "cliente@empresa.com"; a.ctx.inboxDeSugerir(); await assentar();
  assert.equal(a.ctx.INBX.compor.conta_id, C_PRO); assert.equal(a.ctx.INBX.compor.deMotivo, "ultima");
  assert.ok(texto(a.raiz).includes("Sugerida: sua última conversa com cliente@empresa.com foi pela conta Profissional"));
});
test("responder: De fixo na conta que recebeu, sem opções", async () => {
  const a = montar3({ invoke: (n, o) => o.body.operacao === "ler_mensagem" ? ok({ mensagem: { texto: "Oi", formato: "texto", truncado: false, anexos: [] } }) : ok({}) });
  await a.abrir(); await assentar();
  const l = comClasse(a.raiz, "inb-linha").find((n) => texto(n).includes("Ana 5")); l.onclick(); await assentar();
  comClasse(comClasse(a.raiz, "inb-leitura")[0], "inb-btn-ico").find((b) => b.attrs["aria-label"] === "Responder").onclick(); await assentar();
  assert.equal(opcoesDe(a).length, 0); assert.equal(a.ctx.INBX.compor.conta_id, C_PES);
  assert.ok(texto(a.raiz).includes("Sai pela conta que recebeu a mensagem."));
});
test("gesto com desfazer: arquivar oferece Desfazer e desfazer move de volta pela pasta de origem", async () => {
  let movida = false;
  const a = montar3({ invoke: (n, o) => { const b = o.body;
    if (b.operacao === "organizar_mensagem" && b.acao === "arquivar") { movida = true; return ok({ resultado: "aplicada", acao: "arquivar", cache: "atualizado", destino_pasta_id: P_ARQ_PRO }); }
    if (b.operacao === "organizar_mensagem" && b.acao === "mover") return ok({ resultado: "aplicada", acao: "mover", cache: "atualizado", destino_pasta_id: b.destino_pasta_id });
    return ok({}); } });
  await a.abrir(); await assentar();
  const m = a.ctx.inboxLinhaPorId(MSG(1).id);
  await a.ctx.inboxGestoExecutar(m, "arquivar"); await assentar();
  assert.ok(movida); assert.ok(a.ctx.INBX.desfazer, "oferece desfazer");
  assert.ok(texto(a.raiz).includes("Arquivada."));
  a.dados.mensagens.push(MSG(9, { id: "dddddddd-0000-4000-8000-000000000099", pasta_id: P_ARQ_PRO, message_id: "<m1@x>" }));   // o cache já tem a mensagem no Arquivo
  await a.ctx.inboxDesfazer(); await assentar();
  const volta = a.chamadas.filter((c) => c[1].body.acao === "mover").map((c) => c[1].body);
  assert.equal(volta.length, 1); assert.equal(volta[0].pasta_id, P_ARQ_PRO); assert.equal(volta[0].destino_pasta_id, P_IN);
  assert.equal(a.ctx.INBX.desfazer, null);
});
test("gesto de excluir não pede confirmação (o desfazer substitui); o botão Excluir continua pedindo", async () => {
  let perguntas = 0;
  const a = montar3({ invoke: (n, o) => o.body.operacao === "organizar_mensagem" ? ok({ resultado: "aplicada", acao: "excluir", cache: "atualizado", destino_pasta_id: P_LIX_PRO }) : ok({}) });
  a.ctx.confirm = () => { perguntas++; return true; }; a.ctx.window.confirm = a.ctx.confirm;
  await a.abrir(); await assentar();
  await a.ctx.inboxGestoExecutar(a.ctx.inboxLinhaPorId(MSG(1).id), "excluir"); await assentar();
  assert.equal(perguntas, 0);
  await a.ctx.inboxOrganizar(a.ctx.inboxLinhaPorId(MSG(2).id), "excluir"); await assentar();
  assert.equal(perguntas, 1);
});
test("gesto indisponível não chama o servidor e explica o motivo", async () => {
  const a = montar3(); await a.abrir(); await assentar();
  await a.ctx.inboxGestoExecutar(a.ctx.inboxLinhaPorId(MSG(6, { conta_id: C_ANT, pasta_id: P_ANT }).id), "arquivar"); await assentar();
  assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "organizar_mensagem").length, 0);
  assert.ok(texto(a.raiz).includes("Não foi possível"));
});
test("Gerenciar contas: nome, cor, padrão e sugestão gravam nas preferências", async () => {
  const a = montar3(); await a.abrir(); await assentar();
  a.ctx.inboxAbrirGerenciar(); await assentar();
  const cor = comClasse(a.raiz, "inb-gc-cor").find((b) => b.attrs["aria-label"] === "Cor 5"); cor.onclick();
  const ultimo = a.grav[a.grav.length - 1]; assert.equal(ultimo[0], "inboxContas");
  assert.ok(Object.values(ultimo[1].cor).includes(N.INB_CONTA_PALETA[4]));
  assert.ok(texto(a.raiz).includes("Conta padrão para mensagens novas"));
  const sw = comClasse(a.raiz, "inb-sw").find((b) => texto(b).includes("Sugerir") && b.attrs["aria-checked"] === "true"); sw.onclick();
  assert.ok(a.grav[a.grav.length - 1][1].semSugestao.length >= 1);
  assert.ok(texto(a.raiz).includes("Sugerir esta conta no De"));
});
