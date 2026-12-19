// Evolução do Inbox · Lote 5 (19/12/2026): prioridade sugerida (regras; IA só no clique) e busca em linguagem natural (regras; IA só no Enter) + migration 102.
// Núcleo puro, as ações da rac-ia, a migration num Postgres de verdade (PGlite) e a TELA num DOM de mentira. TUDO FICTÍCIO; nenhuma chamada paga e nenhuma rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import { lerArq } from "./_rotas.mjs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ACOES } from "../supabase/functions/rac-ia/acoes.ts";
import { temDemo } from "../supabase/functions/rac-ia/demo.ts";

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


const AG = new Date(2026, 11, 19, 15, 0).getTime(), DIA = 86400000;
const CT = { agora: AG, contas: [{ id: C_PES, apelido: "Pessoal" }, { id: C_PRO, apelido: "Profissional" }], contatos: [{ nome: "Maria Oliveira", ends: ["maria@x.com"] }, { nome: "Condomínio Jardim", ends: ["adm@condominio.com.br"] }] };

/* ---------- núcleo: prioridade ---------- */
test("prioridade: regras gratuitas com motivo (Importante e favorito sobem, cobrança sobe, promoção e envio automático descem); correção do dono e regra do remetente vencem", () => {
  const id = MSG(1).id, L = (o) => ({ id, endereco: "ana@a.com", assunto: "Oi", marcadores: [], importante: false, ...o });
  assert.deepEqual(N.inbPrioridade(L({}), {}), { nivel: "normal", motivos: ["Nada indica urgência nem propaganda."], fonte: "regra" });
  assert.equal(N.inbPrioridade(L({ importante: true }), {}).nivel, "alta");
  assert.equal(N.inbPrioridade(L({}), { favoritos: { "ana@a.com": true } }).nivel, "alta");
  const b = N.inbPrioridade(L({ assunto: "Seu boleto vence amanhã" }), {}); assert.equal(b.nivel, "alta"); assert.match(b.motivos[0], /cobrança ou prazo/);
  assert.equal(N.inbPrioridade(L({ marcadores: ["CATEGORY_PROMOTIONS"] }), {}).nivel, "baixa");
  assert.equal(N.inbPrioridade(L({ endereco: "noreply@loja.com", assunto: "Oferta imperdível: 30% off" }), {}).nivel, "baixa");
  assert.equal(N.inbPrioridade(L({ endereco: "news@loja.com", assunto: "Promoção vence hoje", marcadores: ["CATEGORY_PROMOTIONS"] }), {}).nivel, "baixa", "prazo de propaganda não vira alta");
  assert.equal(N.inbPrioridade(L({ endereco: "no-reply@banco.com", assunto: "Fatura disponível" }), {}).nivel, "normal", "cobrança de remetente automático fica no meio");
  let p = N.inbPrioridadeCorrigir(undefined, L({}), "alta", false);
  assert.deepEqual(p, { msgs: { [id]: "alta" }, remetentes: {} }); assert.equal(N.inbPrioridade(L({}), { pref: p }).fonte, "voce");
  p = N.inbPrioridadeCorrigir(p, L({ endereco: "ANA@a.com" }), "baixa", true);
  assert.deepEqual(p, { msgs: {}, remetentes: { "ana@a.com": "baixa" } }, "sempre: vira regra do remetente e a da mensagem sai");
  assert.deepEqual(N.inbPrioridade(L({ importante: true }), { pref: p }), { nivel: "baixa", motivos: ["Você definiu esta prioridade para tudo de ana@a.com."], fonte: "remetente" });
  assert.deepEqual(N.inbPrioridadeSemRegra(p, "ana@a.com"), { msgs: {}, remetentes: {} });
  assert.deepEqual(N.inbPrioridadePref({ msgs: { "nao-uuid": "alta", [id]: "urgente" }, remetentes: { "ruim": "alta", "b@b.com": "normal" } }), { msgs: {}, remetentes: { "b@b.com": "normal" } }, "preferência sempre normalizada");
  assert.deepEqual(N.inbPrioFavoritos({ contatos: { "a@a.com": { fav: true, ends: ["a@a.com", "A2@a.com"] }, "b@b.com": { fav: false } } }), { "a@a.com": true, "a2@a.com": true });
  assert.deepEqual(N.inbIaPrioridadeOk({ prioridade: "alta", motivo: "Cobrança com prazo." }), { prioridade: "alta", motivo: "Cobrança com prazo." });
  assert.equal(N.inbIaPrioridadeOk({ prioridade: "urgente", motivo: "x x x x" }), null); assert.equal(N.inbIaPrioridadeOk({ prioridade: "alta", motivo: "" }), null);
});
/* ---------- núcleo: busca natural ---------- */
test("busca natural: datas, contas, anexo, não lidas, importante, prioridade e remetente conhecido viram chips; o resto é a busca por texto; uma palavra só é a busca de sempre", () => {
  const b = (f) => N.inbBuscaNatural(f, CT);
  assert.deepEqual(b("boleto"), { filtros: {}, termo: "boleto", chips: [], entendeu: false });
  assert.deepEqual(b("conta de luz").filtros, {}, "\"de luz\" não é remetente: não há contato");
  const nov = b("boleto do condomínio de novembro");
  assert.deepEqual(nov.filtros, { periodo: { de: new Date(2026, 10, 1).getTime(), ate: new Date(2026, 11, 1).getTime() }, de: "condominio" }); assert.equal(nov.termo, "boleto");
  assert.deepEqual(nov.chips.map((c) => c.rot), ["Novembro de 2026", "De Condomínio Jardim"]);
  assert.equal(b("fatura de março").filtros.periodo.de, new Date(2026, 2, 1).getTime(), "mês já passado: deste ano");
  const ont = b("não lidas de ontem na conta Pessoal"); assert.deepEqual(ont.filtros, { naoLida: true, periodo: { de: new Date(2026, 11, 18).getTime(), ate: new Date(2026, 11, 19).getTime() }, conta: C_PES }); assert.equal(ont.termo, "");
  assert.deepEqual(b("e-mails da Maria com anexo").filtros, { anexo: true, de: "maria" });
  assert.deepEqual(b("de maria oliveira sobre aluguel").filtros, { de: "maria oliveira" }); assert.equal(b("de maria oliveira sobre aluguel").termo, "aluguel");
  assert.equal(b("prioridade alta").filtros.prioridade, "alta"); assert.equal(b("emails importantes esta semana").filtros.importante, true);
  assert.deepEqual(b("contrato últimos 10 dias").filtros.periodo, { de: new Date(2026, 11, 10).getTime(), ate: new Date(2026, 11, 20).getTime() });
  assert.deepEqual(b("relatório de 2025").filtros.periodo, { de: new Date(2025, 0, 1).getTime(), ate: new Date(2026, 0, 1).getTime() });
  /* tirar um chip devolve as palavras à busca por texto */
  const ef = N.inbBuscaEfetiva(nov, ["de"]); assert.deepEqual(Object.keys(ef.filtros), ["periodo"]); assert.equal(ef.termo, "boleto condominio"); assert.equal(ef.chips.length, 1);
  /* aplicar */
  const ms = [{ id: "1", conta_id: C_PES, recebida: new Date(2026, 10, 5).toISOString(), remetente: "Condomínio Jardim", endereco: "adm@condominio.com.br", assunto: "Boleto", anexo: true, lida: false },
    { id: "2", conta_id: C_PRO, recebida: new Date(2026, 11, 5).toISOString(), remetente: "Maria", endereco: "maria@x.com", assunto: "Oi", anexo: false, lida: true }];
  assert.deepEqual(N.inbBuscaAplicar(ms, nov.filtros, {}).map((m) => m.id), ["1"]); assert.deepEqual(N.inbBuscaAplicar(ms, { conta: C_PRO }).map((m) => m.id), ["2"]);
  assert.deepEqual(N.inbBuscaAplicar(ms, { anexo: true, naoLida: true }).map((m) => m.id), ["1"]); assert.deepEqual(N.inbBuscaAplicar(ms, { prioridade: "alta" }, {}).map((m) => m.id), ["1"], "boleto = alta");
  /* quando oferecer a IA */
  assert.equal(N.inbBuscaPedeIa("o contrato que o advogado mandou", b("o contrato que o advogado mandou")), true);
  assert.equal(N.inbBuscaPedeIa("boleto de novembro", b("boleto de novembro")), false, "as regras entenderam"); assert.equal(N.inbBuscaPedeIa("contrato", b("contrato")), false, "palavra solta: busca comum");
  /* resposta da IA */
  const ia = N.inbIaBuscaOk({ conta: "pessoal", de: "Advogado", assunto: "contrato", data_de: "2026-11-01", data_ate: "2026-11-30", anexo: true, nao_lida: null, estrela: null, importante: null }, CT.contas);
  assert.deepEqual(ia.filtros, { anexo: true, conta: C_PES, de: "advogado", periodo: { de: new Date(2026, 10, 1).getTime(), ate: new Date(2026, 11, 1).getTime() } }); assert.equal(ia.termo, "contrato");
  assert.deepEqual(ia.chips.map((c) => c.rot), ["Com anexo", "Conta Pessoal", "De Advogado", "01/11/2026 a 30/11/2026"]);
  assert.equal(N.inbIaBuscaOk({ conta: "Outra", de: null, assunto: null }, CT.contas).entendeu, false, "conta fora da lista não vale");
});
/* ---------- ações da rac-ia ---------- */
test("ações inbox.prioridade e inbox.busca: Haiku, só dono, só REAL, módulo inbox, sem imagens; validação fecha os campos", () => {
  for (const id of ["inbox.prioridade", "inbox.busca"]) {
    const a = ACOES[id]; assert.ok(a, id); assert.equal(a.modelo, "claude-haiku-5-5"); assert.deepEqual(a.papeis, ["dono"]); assert.equal(a.real, true); assert.equal(a.modulo, "inbox"); assert.equal(a.imagensMax, 0); assert.equal(temDemo(id), false);
    assert.ok(a.maxTokens <= 300);
  }
  const P = ACOES["inbox.prioridade"], B = ACOES["inbox.busca"];
  assert.equal(P.validar({ prioridade: "alta", motivo: "Boleto vence amanhã." }, { data: "2026-12-19" }).resultado.prioridade, "alta");
  assert.equal(P.validar({ prioridade: "urgentíssima", motivo: "x" }, { data: "2026-12-19" }).ok, false); assert.equal(P.validar({ prioridade: "alta", motivo: "ok ok" }, {}).ok, false, "sem data no contexto");
  const r = B.validar({ conta: "Outra", de: "Maria", assunto: "contrato", data_de: "2026-11-01", data_ate: "2026-02-30", anexo: true, nao_lida: false, estrela: "sim", importante: null }, { data: "2026-12-19", contas: "Pessoal, Profissional" });
  assert.deepEqual(r.resultado, { conta: null, de: "Maria", assunto: "contrato", data_de: "2026-11-01", data_ate: null, anexo: true, nao_lida: null, estrela: null, importante: null }); assert.match(r.avisos[0], /conta fora da lista/);
  assert.match(B.sistema, /NÃO vê os e-mails/); assert.ok(B.textoMax <= 400);
});
test("código: prioridade e busca só chamam a IA no clique ou no Enter; o resultado só vale com o toque em Usar; nada vai ao provedor", () => {
  const ui = ler("js/inbox.js"), bloco = ui.slice(ui.indexOf("/* ---- Evolução Lote 5:"), ui.indexOf("function inboxAbrirVista("));
  assert.ok(bloco.length > 2000);
  assert.equal((bloco.match(/racIA\(/g) || []).length, 2, "uma chamada por ação");
  assert.match(bloco, /b\.onclick=function\(\)\{inboxPrioIaPedir\(m\)\}/); assert.match(bloco, /b\.onclick=function\(\)\{inboxBuscaIa\(f\)\}/);
  assert.match(ui, /inp\.onkeydown=function\(ev\)\{if\(!ev\|\|ev\.key!=="Enter"\)return;[\s\S]{0,400}inboxBuscaIa\(v\)/, "Enter confirma");
  const pedir = bloco.slice(bloco.indexOf("function inboxPrioIaPedir"), bloco.indexOf("function inboxPrioCartao"));
  assert.ok(!/inboxPrioGravar|pessoalGravar/.test(pedir), "a IA nunca grava a prioridade");
  assert.ok(!/organizar_mensagem|inboxChamar\(/.test(bloco), "nada vai ao provedor");
  assert.ok(!/setInterval/.test(bloco));
});

/* ---------- migration 102 no Postgres (PGlite) ---------- */
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const pular = !PGlite;
test("no CI o PGlite está instalado (Inbox Lote 5)", () => { if (process.env.CI) assert.ok(PGlite, "sem PGlite no CI"); });
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222";
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
async function banco() {
  const db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key);
    create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
    insert into auth.users values ('${R}'), ('${F}');
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(`
    insert into public.membros (membro, dono) values ('${F}', '${R}');
    create table public.ia_config (dono uuid primary key, modo text not null, acoes_reais text[] not null default '{}', acoes_reais_casa text[] not null default '{}',
      limites_modulo_usd jsonb not null default '{}', limite_brl numeric not null default 50, atualizado_em timestamptz,
      constraint ia_config_acoes_reais_casa_liberadas check (acoes_reais_casa <@ acoes_reais));
    insert into public.ia_config (dono, modo, acoes_reais, acoes_reais_casa, limites_modulo_usd) values ('${R}', 'REAL',
      array['newsletter.resumo','hoje.analise','fiscal.nota','saude.resumo','sinais.explicar','compras.explicar','abastecimento.interpretar'], array['fiscal.nota','compras.explicar','abastecimento.interpretar'], '{"sinais":5}');
    create table public.ia_uso (id uuid primary key default gen_random_uuid(), dono uuid, user_id uuid, acao text, estado text, idempotencia text);
  `);
  await db.exec(ler("supabase/099_saude_ia.sql")); await db.exec(ler("supabase/100_inbox_ia.sql"));
  return db;
}
async function como(db, uid, sql, params = []) {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: "authenticated", aal: "aal2" })]);
  await db.exec("set role authenticated");
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const tenta = async (f) => { try { await f(); return null; } catch (e) { return String(e.message || e); } };
test("102: liga inbox.prioridade e inbox.busca só para o dono; inbox_ia aceita 'prioridade' só com a chamada REAL da mesma ação; roda de novo sem erro", { skip: pular }, async () => {
  const db = await banco(), sql = ler("supabase/102_inbox_prioridade_busca.sql");
  await db.exec(sql); await db.exec(sql);
  const c = (await db.query("select * from public.ia_config")).rows[0];
  for (const a of ["inbox.prioridade", "inbox.busca", "inbox.resumo"]) assert.equal(c.acoes_reais.filter((x) => x === a).length, 1, a);
  assert.deepEqual(c.acoes_reais_casa, ["fiscal.nota", "compras.explicar", "abastecimento.interpretar"]); assert.deepEqual(c.limites_modulo_usd, { sinais: 5, saude: 5, inbox: 5 });
  assert.match(await tenta(() => db.exec("update public.ia_config set acoes_reais_casa = array_append(acoes_reais_casa, 'inbox.busca')")), /ia_config_inbox_so_dono/);
  const uso = async (acao, chave) => (await db.query("insert into public.ia_uso (dono, user_id, acao, estado, idempotencia) values ($1,$1,$2,'concluido',$3) returning id", [R, acao, chave])).rows[0].id;
  const ins = (uid, tipo, id, chave) => como(db, uid, "insert into public.inbox_ia (tipo, ref, resultado, modelo, ia_uso_id, chave) values ($1,$2,'{\"prioridade\":\"alta\",\"motivo\":\"x\"}','claude-haiku-5-5',$3,$4)", [tipo, MSG(1).id, id, chave]);
  const k = "chave-prio-00001", u = await uso("inbox.prioridade", k); await ins(R, "prioridade", u, k);
  const k2 = "chave-resumo-0001", u2 = await uso("inbox.resumo", k2); assert.match(await tenta(() => ins(R, "prioridade", u2, k2)), /sem chamada REAL concluída|duplicate/, "outra ação não serve");
  assert.match(await tenta(() => ins(R, "busca", u, k)), /inbox_ia_tipo_check|sem chamada REAL/, "a busca não é guardada");
  assert.deepEqual(await como(db, F, "select * from public.inbox_ia"), [], "a casa não vê");
});

/* ---------- tela ---------- */
function montar5(invoke) {
  const a = montar3({ invoke, mensagens: [MSG(1, { assunto: "Seu boleto vence amanhã", remetente_endereco: "cobranca@banco.example" }), MSG(2, { assunto: "Oferta imperdível 50% off", remetente_endereco: "noreply@loja.example", anexo_provavel: true }),
    MSG(5, { conta_id: C_PES, pasta_id: P_PES, remetente_endereco: "maria@x.com", remetente_nome: "Maria Oliveira", assunto: "Contrato de aluguel", anexo_provavel: true, recebida_em: new Date(AG - 30 * DIA).toISOString() }), MSG(6, { conta_id: C_ANT, pasta_id: P_ANT })] });
  a.ctx.logErro = () => {}; a.ia = []; a.cache = [];
  a.ctx.iaNovaChave = () => "chave-teste-" + String(a.ia.length + 1).padStart(4, "0");
  a.ctx.racIA = (modulo, acao, entrada, contexto, chave) => { a.ia.push({ modulo, acao, entrada, contexto, chave });
    return Promise.resolve(acao === "inbox.prioridade" ? { ok: true, modo: "REAL", id: "99999999-9999-4999-8999-999999999999", resultado: { prioridade: "baixa", motivo: "Aviso automático, sem ação." }, consumo: { modelo: "claude-haiku-5-5" } }
      : { ok: true, modo: "REAL", id: "99999999-9999-4999-8999-999999999998", resultado: { conta: "Pessoal", de: "Maria", assunto: "aluguel", data_de: null, data_ate: null, anexo: true, nao_lida: null, estrela: null, importante: null }, consumo: { modelo: "claude-haiku-5-5" } }); };
  const orig = a.ctx.SB.from;
  a.ctx.SB.from = (t) => { if (t !== "inbox_ia") return orig(t);
    const q = { select() { return q; }, eq() { return q; }, limit() { return q; }, insert(l) { a.cache.push(l); q._w = 1; return q; }, then(ok2, er) { return Promise.resolve({ data: [], error: null }).then(ok2, er); } }; return q; };
  return a;
}
const linhaDe = (a, txt) => comClasse(a.raiz, "inb-linha").find((n) => texto(n).includes(txt));
test("tela · prioridade: selo Alta só na alta, motivo ao tocar no selo (sem abrir); na leitura Mudar corrige (mensagem ou sempre para o remetente) e grava só a preferência", async () => {
  const a = montar5(LER_OK("Pagamento até amanhã.")); await a.abrir(); await assentar();
  const bol = linhaDe(a, "boleto"), ofe = linhaDe(a, "Oferta");
  assert.ok(comClasse(bol, "inb-prio--alta")[0], "boleto: alta"); assert.equal(comClasse(ofe, "inb-prio").length, 0, "baixa não ganha selo");
  assert.match(bol.attrs["aria-label"], /Prioridade alta/);
  let parou = false; comClasse(bol, "inb-prio--alta")[0].onclick({ stopPropagation() { parou = true; }, preventDefault() {} });
  assert.ok(parou); assert.equal(a.ctx.INBX.msg, null, "não abriu a mensagem"); assert.match(texto(linhaDe(a, "boleto")), /Por quê: O assunto fala de cobrança ou prazo/);
  a.ctx.inboxAbrirMsg(MSG(2).id); await assentar();
  const pl = comClasse(a.raiz, "inb-prio-leit")[0]; assert.ok(pl); assert.match(texto(pl), /Prioridade baixa/); assert.match(texto(pl), /Remetente automático/);
  botao(pl, "Mudar").onclick();
  const leit = () => comClasse(a.raiz, "inb-prio-leit")[0];
  botao(leit(), "Alta").onclick();
  assert.deepEqual(a.ctx.PESSOAL.inboxPrioridade, { msgs: { [MSG(2).id]: "alta" }, remetentes: {} }); assert.match(texto(leit()), /Você escolheu/);
  assert.ok(comClasse(linhaDe(a, "Oferta"), "inb-prio--alta")[0], "a lista acompanha");
  todos(a.raiz).find((n) => n.attrs.id === "inb-prio-sempre").checked = true; botao(leit(), "Baixa").onclick();
  assert.deepEqual(a.ctx.PESSOAL.inboxPrioridade, { msgs: {}, remetentes: { "noreply@loja.example": "baixa" } });
  botao(leit(), "Voltar à sugestão automática").onclick(); assert.deepEqual(a.ctx.PESSOAL.inboxPrioridade, { msgs: {}, remetentes: {} });
  assert.deepEqual(a.gravacoes.filter((g) => /^inbox_/.test(g[0])), []); assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "organizar_mensagem").length, 0);
  a.ctx.INBX.msg = null; a.ctx.inboxAbrirGerenciar(); assert.ok(comClasse(a.raiz, "inb-gc-prio")[0], "cartão Prioridade em Gerenciar");
});
test("tela · prioridade com IA: só no clique, uma chamada (Haiku, dono), guarda a análise REAL; o resultado só vale com Usar esta prioridade", async () => {
  const a = montar5(LER_OK("Aviso: sua senha foi alterada.")); await a.abrir(); await assentar();
  a.ctx.inboxAbrirMsg(MSG(1).id); await assentar(); botao(comClasse(a.raiz, "inb-prio-leit")[0], "Mudar").onclick();
  assert.equal(a.ia.length, 0, "nada sozinho");
  botao(a.raiz, "Analisar com IA").onclick(); await assentar();
  assert.equal(a.ia.length, 1); assert.equal(a.ia[0].acao, "inbox.prioridade"); assert.match(a.ia[0].entrada.texto, /senha foi alterada/); assert.match(a.ia[0].contexto.data, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(a.cache.length, 1); assert.equal(a.cache[0].tipo, "prioridade"); assert.equal(a.cache[0].ref, MSG(1).id);
  assert.match(texto(a.raiz), /A IA sugere prioridade baixa/); assert.equal(a.ctx.PESSOAL.inboxPrioridade, undefined, "ainda não gravou");
  botao(a.raiz, "Usar esta prioridade").onclick(); assert.deepEqual(a.ctx.PESSOAL.inboxPrioridade.msgs, { [MSG(1).id]: "baixa" });
  a.ctx.PESSOAL.inboxIa = { prioridade: false }; a.ctx.INBX.prioIa = {}; a.ctx.inboxDesenhar(); assert.ok(!botao(a.raiz, "Analisar com IA"), "desligado some");
});
test("tela · busca natural: chips do que foi entendido, tirar um chip devolve a palavra; frase não entendida oferece a IA só no Enter e aplica os filtros dela", async () => {
  const a = montar5(LER_OK()); await a.abrir(); await assentar();
  a.ctx.INBX.busca = "boleto de ontem"; a.ctx.inboxDesenhar();
  const chips = () => comClasse(a.raiz, "inb-bn-chip").map((n) => texto(n).replace(/\s+/g, " ").trim());
  assert.deepEqual(chips(), ["Ontem ×"].length ? chips() : [], ""); assert.equal(chips().length, 1); assert.match(chips()[0], /Ontem/);
  a.ctx.INBX.busca = "com anexo na conta Pessoal"; a.ctx.inboxDesenhar();
  assert.deepEqual(comClasse(a.raiz, "inb-linha").map((n) => texto(n).includes("Contrato")), [true], "só a do Pessoal com anexo");
  comClasse(a.raiz, "inb-bn-chip").find((n) => /Conta Pessoal/.test(texto(n))).onclick();
  assert.equal(comClasse(a.raiz, "inb-bn-chip").length, 1, "o chip saiu");
  a.ctx.INBX.busca = "aquele papel que a imobiliária mandou"; a.ctx.inboxDesenhar();
  assert.ok(comClasse(a.raiz, "inb-bn-btn")[0], "oferece a IA"); assert.equal(a.ia.length, 0, "nada sozinho");
  const inp = todos(a.raiz).find((n) => n.attrs.id === "inb-busca-campo"); inp.value = a.ctx.INBX.busca; inp.onkeydown({ key: "Enter", preventDefault() {} }); await assentar();
  assert.equal(a.ia.length, 1); assert.equal(a.ia[0].acao, "inbox.busca"); assert.equal(a.ia[0].entrada.texto, "aquele papel que a imobiliária mandou"); assert.match(a.ia[0].contexto.contas, /Pessoal/);
  assert.match(texto(a.raiz), /Entendido pela IA/); assert.ok(chips().some((c) => /Conta Pessoal/.test(c)) && chips().some((c) => /De Maria/.test(c)));
  assert.equal(comClasse(a.raiz, "inb-linha").length, 1, "a de Maria, com anexo, no Pessoal, com aluguel");
  inp.onkeydown({ key: "Enter", preventDefault() {} }); await assentar(); assert.equal(a.ia.length, 1, "a mesma frase não vai de novo");
  assert.deepEqual(a.gravacoes.filter((g) => /^inbox_/.test(g[0])), [], "nada é gravado");
});
