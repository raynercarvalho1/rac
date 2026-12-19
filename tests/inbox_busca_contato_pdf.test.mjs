// Evolução do Inbox · Lote 2 (19/12/2026): busca nas contas (local + provedor), histórico por contato, duplicadas e PDF. Núcleo puro e a TELA num DOM de mentira com servidor simulado. TUDO FICTÍCIO.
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
  const dados = { contas: CONTAS3, credenciais: Object.keys(CRED3).map((k) => ({ conta_id: k, estado: "ativa" })), pastas: PASTAS3(), sincs: [],
    mensagens: mensagens || [MSG(1, { message_id: "<m1@x>" }), MSG(2), MSG(5, { conta_id: C_PES, pasta_id: P_PES, remetente_endereco: "amiga@x.com", message_id: "<m5@x>" }), MSG(6, { conta_id: C_ANT, pasta_id: P_ANT })] };
  const a = ambiente({ ...dados, invoke: invoke || (() => ok({})) });
  a.ctx.clearTimeout = clearTimeout; a.grav = []; a.ctx.PESSOAL = { inboxContas: PREF }; a.ctx.pessoalGravar = (k, v) => { a.ctx.PESSOAL[k] = v; a.grav.push([k, v]); };
  a.dados = dados; return a;
}
const opcoesDe = (a) => comClasse(a.raiz, "inb-de-opc");

/* ---------- núcleo ---------- */
const L = (o) => ({ id: o.id, conta_id: o.conta || C_PES, pasta_id: o.pasta || P_PES, endereco: o.de || "", paraEnd: o.para || [], assunto: o.assunto || "x", recebida: o.quando || "2026-12-01T10:00:00Z", mid: o.mid || null, remetente: o.de || "", para: [] });
test("termo do provedor: 3 a 100 letras, sem controle; o pedido é fechado", () => {
  assert.equal(N.inbTermoProvedor("ab"), null); assert.equal(N.inbTermoProvedor("  nota   fiscal "), "nota fiscal"); assert.equal(N.inbTermoProvedor("x".repeat(101)), null);
  assert.deepEqual(N.inbPedido("buscar_mensagens", { conta_id: C_PES, termo: " contrato " }).pedido, { operacao: "buscar_mensagens", conta_id: C_PES, termo: "contrato" });
  for (const t of ["ab", "a\nbc", 5]) assert.equal(N.inbPedido("buscar_mensagens", { conta_id: C_PES, termo: t }).erro, "termo_invalido");
  assert.equal(N.inbPedido("buscar_mensagens", { conta_id: C_PES, termo: "abc", pasta_id: P_PES }).erro, "campos_inesperados");
  assert.deepEqual(N.inbRespostaBusca({ ok: true, ids: [P_PES, P_PES] }), { ok: true, ids: [P_PES] });
  for (const r of [null, { ok: true }, { ok: true, ids: ["x"] }, { ok: true, ids: Array(21).fill(P_PES) }]) assert.equal(N.inbRespostaBusca(r).erro, "resposta_invalida");
});
test("busca: todas as pastas menos Lixeira e Spam; achados do provedor entram mesmo sem bater no texto", () => {
  const ps = [{ id: "e", conta_id: "c", uso: "entrada" }, { id: "s", conta_id: "c", uso: "spam" }, { id: "l", conta_id: "c", uso: "lixo" }, { id: "a", conta_id: "c", uso: "arquivo" }, { id: "o", conta_id: "d", uso: "entrada" }];
  assert.deepEqual(Object.keys(N.inbPastasDaBusca(ps, "c")).sort(), ["a", "e"]); assert.deepEqual(Object.keys(N.inbPastasDaBusca(ps, null)).sort(), ["a", "e", "o"]);
  const ms = [L({ id: "1", assunto: "Contrato" }), L({ id: "2", assunto: "Outro" }), L({ id: "3", assunto: "Mais um" })];
  assert.deepEqual(N.inbBuscarComProvedor(ms, "contrato", ["3"]).map((m) => m.id), ["1", "3"]);
});
test("histórico com um contato: recebidas e enviadas, todas as contas, do mais novo ao mais antigo; resumo", () => {
  const ms = [L({ id: "1", de: "Cliente@Empresa.com", quando: "2026-11-01T10:00:00Z", conta: C_PRO }), L({ id: "2", de: "eu@x.com", para: ["cliente@empresa.com"], quando: "2026-12-01T10:00:00Z" }), L({ id: "3", de: "outro@x.com" })];
  const h = N.inbHistoricoContato(ms, "cliente@empresa.com"); assert.deepEqual(h.map((m) => m.id), ["2", "1"]);
  const r = N.inbResumoContato(h, "cliente@empresa.com"); assert.deepEqual([r.total, r.recebidas, r.enviadas, r.primeira, r.contas.length], [2, 1, 1, "2026-11-01T10:00:00Z", 2]);
  assert.equal(N.inbMesAno("2026-11-01T10:00:00Z"), "nov/2026"); assert.equal(N.inbMesAno("x"), "");
});
test("duplicadas: o mesmo Message-ID em contas diferentes é marcado nas duas; na mesma conta, não", () => {
  const d = N.inbDuplicadas([L({ id: "1", mid: "<A@x>", conta: C_PES }), L({ id: "2", mid: "<a@x>", conta: C_PRO }), L({ id: "3", mid: "<b@x>", conta: C_PES }), L({ id: "4", mid: "<b@x>", conta: C_PES, pasta: "z" }), L({ id: "5" })]);
  assert.deepEqual(d, { 1: [C_PRO], 2: [C_PES] });
});
test("conversa: mesmo assunto-base com participante em comum, da mais antiga à mais nova, sem repetir a cópia de outra conta", () => {
  assert.equal(N.inbAssuntoBase("RES: Fwd: Re[2]: Proposta  Nova"), "proposta nova");
  const m = L({ id: "3", assunto: "Re: Proposta", de: "ana@x.com", quando: "2026-12-03T10:00:00Z", mid: "<c@x>" });
  const ms = [L({ id: "1", assunto: "Proposta", de: "eu@x.com", para: ["ana@x.com"], quando: "2026-12-01T10:00:00Z" }), L({ id: "2", assunto: "Proposta", de: "estranho@x.com", quando: "2026-12-02T10:00:00Z" }), m, L({ id: "4", assunto: "RE: proposta", de: "ana@x.com", quando: "2026-12-03T10:00:00Z", mid: "<C@x>", conta: C_PRO })];
  assert.deepEqual(N.inbConversa(ms, m).map((x) => x.id), ["1", "3"]);
  assert.deepEqual(N.inbSemCopias([L({ id: "a", mid: "<M@x>" }), L({ id: "b", mid: "<m@x>" }), L({ id: "c" })]).map((m) => m.id), ["a", "c"]);
  assert.match(N.inbNomePdf("x", "Conversa: Proposta Nº 5", new Date(2026, 11, 19)), /^rac-inbox-conversa-proposta-n-5-20261219$/);
});

/* ---------- tela ---------- */
const P_ENV_PES = "aaaaaaaa-0000-4000-8000-0000000000c6", ID_NOVA = "eeeeeeee-0000-4000-8000-000000000001";
function montarB(invoke) {
  const a = montar3({ invoke, mensagens: [MSG(1, { message_id: "<m1@x>", assunto: "Contrato de aluguel", remetente_endereco: "cliente@empresa.com", remetente_nome: "Cliente" }), MSG(2),
    MSG(5, { conta_id: C_PES, pasta_id: P_PES, remetente_endereco: "amiga@x.com", message_id: "<m1@x>", assunto: "Contrato de aluguel" }), MSG(6, { conta_id: C_ANT, pasta_id: P_ANT }),
    MSG(7, { pasta_id: P_ARQ_PRO, assunto: "Contrato antigo", remetente_endereco: "cliente@empresa.com" }), MSG(8, { pasta_id: P_LIX_PRO, assunto: "Contrato no lixo" })] });
  a.dados.pastas.push({ id: P_ENV_PES, conta_id: C_PES, nome_externo: "SENT", nome_exibicao: "Enviados", uso: "enviados", total: 0, nao_lidas: 0, ativa: true });
  a.extras.inbox_mensagens_ref = [...a.dados.mensagens, MSG(9, { id: ID_NOVA, conta_id: C_PES, pasta_id: P_ENV_PES, assunto: "Proposta assinada", remetente_endereco: "pes@gmail.example", destinatarios: [{ nome: "", endereco: "cliente@empresa.com" }] })];
  return a;
}
const buscar = async (a, t) => { const c = todos(a.raiz).find((n) => n.attrs && n.attrs.id === "inb-busca-campo"); c.value = t; c.oninput(); await new Promise((r) => setTimeout(r, 1000)); await assentar(); };
const linhasTxt = (a) => comClasse(a.raiz, "inb-assunto").map((n) => texto(n).trim());
test("busca na tela: olha todas as pastas (menos Lixeira), pede ao Gmail (não ao iCloud), traz o achado do provedor e diz onde buscou", async () => {
  const a = montarB((n, o) => o.body.operacao === "buscar_mensagens" ? (o.body.conta_id === C_PES ? ok({ ids: [ID_NOVA] }) : ok({ ids: [] })) : ok({}));
  await a.abrir(); await assentar();
  await buscar(a, "contrato");
  const pedidos = a.chamadas.filter((c) => c[1].body.operacao === "buscar_mensagens").map((c) => c[1].body.conta_id).sort();
  assert.deepEqual(pedidos, [C_PES, C_ANT].sort(), "só Gmail e Outlook vão ao provedor; o iCloud busca no que está sincronizado");
  const l = linhasTxt(a); assert.ok(l.includes("Contrato antigo"), "acha no Arquivo"); assert.ok(!l.includes("Contrato no lixo"), "Lixeira fica de fora"); assert.ok(l.includes("Proposta assinada"), "achado do provedor (bateu no corpo) entra");
  assert.ok(a.lidas.some((x) => Array.isArray(x) && x[1] === "in" && x[2].includes(ID_NOVA)), "a linha nova é lida do cache pelo id");
  const st = texto(comClasse(a.raiz, "inb-busca-estado")[0]); assert.match(st, /Busca completa em Pessoal e Antigo/); assert.match(st, /Profissional: só nas mensagens já sincronizadas/);
  assert.ok(comClasse(a.raiz, "inb-pasta-marca").some((n) => texto(n).includes("Arquivo")), "a linha mostra a pasta quando não é a entrada");
  await buscar(a, "ab"); assert.match(texto(comClasse(a.raiz, "inb-busca-estado")[0]), /3 letras ou mais/);
});
test("duplicada: a mesma mensagem em duas contas mostra 'Também em' nas duas, sem esconder nenhuma", async () => {
  const a = montarB(); await a.abrir(); await assentar();
  const d = comClasse(a.raiz, "inb-dup"); assert.equal(d.length, 2); assert.ok(texto(d[0]).includes("Também em"));
  assert.equal(linhasTxt(a).filter((t) => t === "Contrato de aluguel").length, 2);
});
test("histórico por contato: tocar no remetente abre as conversas de todas as contas, com resumo, Escrever e PDF", async () => {
  const a = montarB((n, o) => o.body.operacao === "ler_mensagem" ? ok({ mensagem: { texto: "Oi", formato: "texto", truncado: false, anexos: [] } }) : o.body.operacao === "buscar_mensagens" ? (o.body.conta_id === C_PES ? ok({ ids: [ID_NOVA] }) : ok({ ids: [] })) : ok({}));
  await a.abrir(); await assentar();
  a.ctx.inboxAbrirMsg(MSG(1).id); await assentar();
  const nome = comClasse(a.raiz, "inb-de-nome")[0]; assert.ok(nome, "o remetente vira botão"); nome.onclick(); await assentar(); await assentar();
  assert.match(texto(a.raiz), /Conversas/); const card = comClasse(a.raiz, "inb-contato")[0]; assert.ok(card);
  assert.match(texto(card), /cliente@empresa\.com/); assert.match(texto(card), /2 recebidas · 1 enviada/);
  assert.deepEqual(linhasTxt(a).sort(), ["Contrato antigo", "Contrato de aluguel", "Proposta assinada"]);
  assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "buscar_mensagens" && c[1].body.termo === "cliente@empresa.com").length, 2, "busca o endereço nas contas Gmail");
  botao(card, "Escrever").onclick(); await assentar(); assert.equal(a.ctx.INBX.compor.para, "cliente@empresa.com");
});
test("PDF: lê o texto de cada selecionada (uma por vez), monta a folha e só gera o arquivo no clique (Compartilhar); Fechar devolve a tela", async () => {
  const lidas = [];
  const a = montarB((n, o) => { if (o.body.operacao === "ler_mensagem") { lidas.push(o.body.uid); return ok({ mensagem: { texto: "Texto " + o.body.uid, formato: "texto", truncado: false, anexos: [{ parte: "2", nome: "nota.pdf", tipo: "application/pdf", tamanho: 9, inline: false }], de: { nome: "Ana", endereco: "ana@x.com" }, para: [], cc: [] } }); } return ok({}); });
  const corpo = new No("body"), html = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); } } }; let impresso = 0;
  a.ctx.document.body = corpo; a.ctx.document.documentElement = html; a.ctx.document.title = "RAC"; a.ctx.print = () => { impresso++; }; a.ctx.scrollTo = () => {};
  const partilhas = []; a.ctx.File = class { constructor(p, n, o) { this.partes = p; this.name = n; this.type = o.type; } };
  a.ctx.navigator = { canShare: (d) => !!(d && d.files), share: (d) => { partilhas.push(d); return Promise.resolve(); } };
  await a.abrir(); await assentar();
  a.ctx.INBX.selModo = true; a.ctx.INBX.sel[MSG(1).id] = true; a.ctx.INBX.sel[MSG(2).id] = true; a.ctx.inboxDesenhar();
  botao(a.raiz, "PDF").onclick(); await assentar(); await assentar();
  assert.deepEqual(lidas.sort(), [1, 2]); const folha = corpo.filhos.find((n) => n.attrs.id === "impressao"); assert.ok(folha, "a folha aparece");
  assert.ok(html.classList.s.has("imprimindo")); assert.match(texto(folha), /Texto 1/); assert.match(texto(folha), /nota\.pdf/); assert.match(texto(folha), /Na conta|Profissional/);
  assert.match(a.ctx.document.title, /^rac-inbox-/); assert.equal(impresso, 0, "nada é impresso sem o clique");
  botao(folha, "Salvar PDF").onclick(); await assentar();
  assert.equal(impresso, 0, "não usa a impressão do navegador (não funciona no app do iPhone)");
  assert.equal(partilhas.length, 1, "o arquivo vai para o Compartilhar"); const arq = partilhas[0].files[0];
  assert.equal(arq.type, "application/pdf"); assert.match(arq.name, /^rac-inbox-.*\.pdf$/);
  const bytes = Buffer.from(arq.partes[0]).toString("latin1"); assert.match(bytes, /^%PDF-1\.4/); assert.match(bytes, /\(Texto 1\) Tj/); assert.match(bytes, /nota\.pdf/);
  folha.parentNode = corpo; corpo.removeChild = (n) => { corpo.filhos = corpo.filhos.filter((x) => x !== n); };
  botao(folha, "Fechar").onclick(); assert.ok(!html.classList.s.has("imprimindo")); assert.equal(a.ctx.document.title, "RAC");
});
test("PDF: mais de 20 selecionadas é recusado com o motivo", async () => {
  const a = montarB(); await a.abrir(); await assentar();
  a.ctx.INBX.selModo = true; for (let i = 0; i < 21; i++) a.ctx.INBX.sel["x" + i] = true;
  a.ctx.inboxSelecionadas = () => Array.from({ length: 21 }, (_, i) => ({ id: "x" + i })); a.ctx.inboxDesenhar();
  const b = botao(a.raiz, "PDF"); assert.equal(b.attrs["aria-disabled"], "true");
});

test("Correção do Lote 2 · PDF gerado no aparelho: acentos em WinAnsi, quebra de linha e de página, arquivo válido", () => {
  assert.equal(N.inbPdfTexto("Olá ação — “x” 😀\u00a0fim"), "Olá ação \u0097 \u0093x\u0094 \u00a0fim".replace("\u00a0", " ").replace(" \u00a0", "  "));
  assert.equal(N.inbPdfTexto("ŝ"), "s", "letra fora da tabela vira a letra sem acento");
  assert.equal(N.inbPdfCorpo("a  \n\n\n\n\nb\n"), "a\n\nb", "sem sequência de linhas vazias");
  const ls = N.inbPdfQuebrar(N.inbPdfTexto("palavra ".repeat(60).trim()), 10, 200, false);
  assert.ok(ls.length > 3 && ls.every((l) => N.inbPdfLargura(l) * 10 / 1000 <= 200));
  assert.ok(N.inbPdfQuebrar("x".repeat(300), 10, 100, false).length >= 5, "palavra maior que a linha é cortada");
  const itens = Array.from({ length: 3 }, (_, i) => ({ assunto: "Assunto (" + i + ")", campos: [["De", "Ana <a@x.com>"], ["Cc", ""]], texto: "Linha com \\ barra\n".repeat(40), avisos: [] }));
  const pdf = N.inbPdfGerar(N.inbPdfBlocos({ titulo: "Conversa", sub: "3 mensagens", itens }));
  assert.match(pdf, /^%PDF-1\.4\n/); assert.match(pdf, /%%EOF\n$/); assert.match(pdf, /\/BaseFont \/Helvetica \/Encoding \/WinAnsiEncoding/);
  assert.ok((pdf.match(/\/Type \/Page /g) || []).length >= 2, "mais de uma página"); assert.match(pdf, /\(Assunto \\\(0\\\)\) Tj/, "parênteses escapados"); assert.match(pdf, /Linha com \\\\ barra/);
  assert.doesNotMatch(pdf, /\(Cc\)/, "campo vazio não aparece");
  const xref = Number(pdf.match(/startxref\n(\d+)/)[1]); assert.equal(pdf.slice(xref, xref + 4), "xref", "tabela de posições no lugar certo");
  const off = pdf.slice(xref).split("\n").slice(3, 6).map((l) => Number(l.slice(0, 10)));
  off.forEach((o, i) => assert.ok(pdf.slice(o).startsWith((i + 1) + " 0 obj"), "objeto " + (i + 1)));
  assert.ok([...N.inbPdfBytes("aé")].every((b) => b < 256)); assert.deepEqual([...N.inbPdfBytes("aé")], [97, 233]);
});
test("Correção do Lote 2 · e-mail largo cabe na tela (escala) e a moldura não arrasta a página", () => {
  assert.equal(N.inbHtmlEscala(400, 400), 1); assert.equal(N.inbHtmlEscala(400, 380), 1); assert.equal(N.inbHtmlEscala(382, 646), 0.591);
  assert.equal(N.inbHtmlEscala(300, 5000), 0.35, "nunca menor que 0,35"); assert.equal(N.inbHtmlEscala(0, 600), 1); assert.equal(N.inbHtmlEscala(NaN, 600), 1);
  const doc = N.inbHtmlDocumento("<p>oi</p>", true);
  assert.match(doc, /<body><div id="rac-caixa"><div id="rac-corpo"><p>oi<\/p><\/div><\/div><\/body>/); assert.match(doc, /overflow-x:hidden!important/);
  const js = lerArq("js/inbox.js"), css = lerArq("css/rac.css");
  assert.match(js, /NUCLEO\.inbHtmlEscala\(cx\.clientWidth,co\.scrollWidth\)/); assert.doesNotMatch(js, /window\.print\(\)/, "o Inbox não depende da impressão do navegador");
  assert.match(css, /\.inb-html\{width:1px;min-width:100%;max-width:100%\}/);
  assert.match(css, /html\.imprimindo\.logado\.rt \.app,html\.imprimindo \.inb-janela/, "a folha do PDF esconde a tela de trás também no RAC Tech");
});

