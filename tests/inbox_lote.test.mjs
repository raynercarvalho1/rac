// RAC Inbox · Lote 1 (substituir o Spark): busca, seleção múltipla, ações em lote e atualização automática. Núcleo puro e a TELA num DOM de mentira com um servidor simulado que registra cada chamada. TUDO FICTÍCIO.
// Prova: cada mensagem vai ao servidor pelo MESMO verbo da ação individual, uma por vez; a lista só muda depois da confirmação; "em andamento" espera e repete, incerto nunca repete; o iCloud sem MOVE não insiste; excluir confirma.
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

const P_ARQ = "aaaaaaaa-0000-4000-8000-0000000000a3", P_LIX = "aaaaaaaa-0000-4000-8000-0000000000a4", P_SPM = "aaaaaaaa-0000-4000-8000-0000000000a5", P_PRJ = "aaaaaaaa-0000-4000-8000-0000000000a6", P_OFF = "aaaaaaaa-0000-4000-8000-0000000000a7", P_OUTRA = "aaaaaaaa-0000-4000-8000-0000000000b1";
const UUID2 = "22222222-2222-4222-8222-222222222222";
const PASTAS_G = () => [...PASTAS(), { id: P_ARQ, conta_id: UUID, nome_externo: "Archive", nome_exibicao: "Arquivo", uso: "arquivo", total: 0, nao_lidas: 0, ativa: true }, { id: P_LIX, conta_id: UUID, nome_externo: "Deleted Messages", nome_exibicao: "Lixeira", uso: "lixo", total: 0, nao_lidas: 0, ativa: true },
  { id: P_SPM, conta_id: UUID, nome_externo: "Junk", nome_exibicao: "Spam", uso: "spam", total: 0, nao_lidas: 0, ativa: true }, { id: P_PRJ, conta_id: UUID, nome_externo: "Projetos", nome_exibicao: "Projetos", uso: "outra", total: 0, nao_lidas: 0, ativa: true },
  { id: P_OFF, conta_id: UUID, nome_externo: "Pai", nome_exibicao: "Pai (não selecionável)", uso: "outra", total: 0, nao_lidas: 0, ativa: false }, { id: P_OUTRA, conta_id: UUID2, nome_externo: "Archive", nome_exibicao: "Arquivo da outra conta", uso: "arquivo", total: 0, nao_lidas: 0, ativa: true }];
const LEIT = ok({ mensagem: { texto: "Olá, mundo", formato: "texto", truncado: false, anexos: [] } });

/* ambiente com um "servidor" que guarda o cache: aoOrganizar(corpo) devolve a resposta e, se confirmar, muda o cache que a tela relê */
function montar({ aoOrganizar, extra = {} } = {}) {
  const dados = REAL({ pastas: PASTAS_G(), mensagens: [MSG(1), MSG(2), MSG(3)], ...extra });
  const a = ambiente({ ...dados, invoke: (nome, o) => { const op = o.body.operacao; if (op === "ler_mensagem") return LEIT; if (op === "organizar_mensagem") return aoOrganizar(o.body, dados); return ok({}); } });
  a.dados = dados; a.org = () => a.chamadas.filter((c) => c[1].body.operacao === "organizar_mensagem"); return a;
}
const abrirMsg = async (a, n = 0) => { await a.abrir(UUID); await assentar(); comClasse(a.raiz, "inb-linha")[n].onclick(); await assentar(); };
const acaoBtn = (a, rotulo) => comClasse(comClasse(a.raiz, "inb-leitura")[0], "inb-btn-ico").find((b) => b.attrs["aria-label"] === rotulo);
const maisMenu = async (a) => { acaoBtn(a, "Mais").onclick(); await esperar(); return comClasse(a.raiz, "inb-menu")[0]; };
const item = (menu, t) => todos(menu).find((n) => n.tag === "button" && (n.attrs.role === "menuitem") && texto(n).replace(/\s+/g, " ").trim().startsWith(t));
const lidaSim = (a, id) => { const m = a.dados.mensagens.find((x) => x.id === id); m.lida = true; };

/* ---------- núcleo ---------- */
const LM = (n, extra = {}) => N.inbLinhaMensagem(MSG(n, extra));

test("busca: sem acento e sem caixa, todas as palavras precisam aparecer (remetente, endereço, assunto ou destinatários); termo vazio devolve tudo", () => {
  const l = [LM(1, { remetente_nome: "João Ação", assunto: "Fatura de dezembro" }), LM(2, { assunto: "Reunião" }), LM(3)];
  assert.equal(N.inbBuscar(l, "").length, 3);
  assert.deepEqual(N.inbBuscar(l, "JOAO fatura").map((m) => m.uid), [1]);
  assert.deepEqual(N.inbBuscar(l, "reuniao").map((m) => m.uid), [2]);
  assert.deepEqual(N.inbBuscar(l, "ana3@exemplo").map((m) => m.uid), [3]);
  assert.equal(N.inbBuscar(l, "fatura reuniao").length, 0, "todas as palavras, não qualquer uma");
});

test("plano do lote: só as mensagens que aceitam a ação; as outras são puladas com motivo; mover exige destino da mesma conta; iCloud sem MOVE pula tudo da conta", () => {
  const ps = PASTAS_G(), l = [LM(1), LM(2), LM(3, { pasta_id: P_ARQ })];
  let p = N.inbLotePlano(l, "arquivar", ps, {});
  assert.deepEqual(p.aplicar.map((m) => m.uid), [1, 2]); assert.equal(p.pulados, 1); assert.match(p.motivo, /Arquivo/);
  p = N.inbLotePlano(l, "marcar_lida", ps, {}); assert.deepEqual(p.aplicar.map((m) => m.uid), [1], "só a não lida");
  p = N.inbLotePlano(l, "arquivar", ps, { [UUID]: true }); assert.equal(p.aplicar.length, 0); assert.match(p.motivo, /não oferece mover/);
  const prj = ps.find((x) => x.id === P_PRJ), outra = ps.find((x) => x.id === P_OUTRA);
  assert.equal(N.inbLotePlano(l, "mover", ps, {}, prj).aplicar.length, 3);
  assert.equal(N.inbLotePlano(l, "mover", ps, {}, outra).aplicar.length, 0, "destino de outra conta nunca");
  assert.equal(N.inbLotePlano(l, "expunge", ps, {}).aplicar.length, 0, "ação fora da lista nunca");
});

test("opções da barra: lida alterna conforme a seleção; mover só com uma conta; frase final diz confirmadas, incertas, falhas e puladas", () => {
  const ps = PASTAS_G();
  let o = N.inbLoteOpcoes([LM(1), LM(2)], ps, {}); assert.equal(o.lida, "marcar_lida"); assert.equal(o.mover.ok, true);
  o = N.inbLoteOpcoes([LM(2), LM(3)], ps, {}); assert.equal(o.lida, "marcar_nao_lida");
  o = N.inbLoteOpcoes([LM(2), N.inbLinhaMensagem(MSG(3, { conta_id: UUID2 }))], ps, {}); assert.equal(o.mover.ok, false); assert.match(o.mover.motivo, /uma só conta/);
  assert.equal(N.inbLoteRepetir("acao_em_andamento"), true); assert.equal(N.inbLoteRepetir("acao_incerta"), false);
  const f = N.inbFraseLote("arquivar", { ok: 2, incertos: 1, falhas: 1, erros: { rede: 1 }, pulados: 1 });
  assert.equal(f.tipo, "aviso"); assert.match(f.t, /^2 mensagens arquivadas\./); assert.match(f.t, /1 ficou sem confirmação/); assert.match(f.t, /1 falhou/); assert.match(f.t, /1 selecionada não aceita/);
  assert.equal(N.inbFraseLote("excluir", { ok: 1 }).t, "1 mensagem movida para a Lixeira.");
  assert.equal(N.inbFraseLote("arquivar", { falhas: 2, erros: { rede: 2 } }).tipo, "erro");
});

/* ---------- tela ---------- */
const linhas = (a) => comClasse(a.raiz, "inb-linha");
const selAcao = (a, t) => comClasse(a.raiz, "inb-sel-acao").find((b) => texto(b).replace(/\s+/g, " ").trim() === t);
const avatarEv = (a, n) => ({ target: { closest: (s) => (s === ".inb-avatar" ? {} : null) } });
const tirar = (dados, corpo, destino) => { const m = dados.mensagens.find((x) => x.uid === corpo.uid && x.pasta_id === corpo.pasta_id); if (m) m.pasta_id = destino; };

test("selecionar: o avatar marca sem abrir; o botão Selecionar liga o modo; Selecionar todas pega a lista à vista; Cancelar limpa", async () => {
  const a = montar({ aoOrganizar: () => ok({}) }); await a.abrir(UUID); await assentar();
  assert.ok(botao(a.raiz, "Selecionar"), "o botão Selecionar aparece com mensagens");
  linhas(a)[0].onclick(avatarEv()); await esperar();
  assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "ler_mensagem").length, 0, "tocar no avatar não abre a mensagem");
  assert.equal(comClasse(a.raiz, "inb-selbar").length, 1); assert.match(texto(comClasse(a.raiz, "inb-selbar-n")[0]), /1 selecionada/);
  linhas(a)[1].onclick({ target: null }); await esperar(); assert.match(texto(comClasse(a.raiz, "inb-selbar-n")[0]), /2 selecionadas/, "no modo de seleção a linha inteira marca");
  botao(a.raiz, "Todas (3)").onclick(); await esperar(); assert.match(texto(comClasse(a.raiz, "inb-selbar-n")[0]), /3 selecionadas/);
  botao(a.raiz, "Cancelar").onclick(); await esperar(); assert.equal(comClasse(a.raiz, "inb-selbar").length, 0);
  assert.equal(a.org().length, 0, "selecionar nunca altera nada no provedor");
});

test("arquivar em lote: UMA chamada organizar_mensagem por mensagem, em ordem; a lista só muda depois; a frase soma o que o servidor confirmou", async () => {
  const a = montar({ aoOrganizar: (c, d) => { tirar(d, c, P_ARQ); return ok({ resultado: "aplicada", acao: "arquivar", cache: "atualizado", destino_pasta_id: P_ARQ }); } });
  await a.abrir(UUID); await assentar(); botao(a.raiz, "Selecionar").onclick(); await esperar(); botao(a.raiz, "Todas (3)").onclick(); await esperar();
  selAcao(a, "Arquivar").onclick(); await assentar(); await assentar();
  assert.deepEqual(a.org().map((c) => [c[1].body.acao, c[1].body.uid]), [["arquivar", 1], ["arquivar", 2], ["arquivar", 3]]);
  assert.equal(linhas(a).length, 0, "as três saíram da Caixa de Entrada (relida do banco)");
  assert.match(texto(a.raiz), /3 mensagens arquivadas\./);
  assert.equal(comClasse(a.raiz, "inb-selbar").length, 0, "seleção vazia fecha a barra");
});

test("lote resiliente: 'em andamento' espera e repete (até 3 vezes); incerto não repete e a mensagem continua selecionada; iCloud sem MOVE não insiste nas outras", async () => {
  let tent = 0;
  const a = montar({ aoOrganizar: (c, d) => {
    if (c.uid === 1) { tent++; if (tent < 3) return erroHttp(409, "acao_em_andamento"); tirar(d, c, P_LIX); return ok({ resultado: "aplicada", acao: "excluir", cache: "atualizado", destino_pasta_id: P_LIX }); }
    if (c.uid === 2) return erroHttp(409, "acao_incerta");
    return erroHttp(422, "acao_indisponivel"); } });
  vm.runInContext("INB_LOTE_ESPERA=0", a.ctx);
  await a.abrir(UUID); await assentar(); botao(a.raiz, "Selecionar").onclick(); await esperar(); botao(a.raiz, "Todas (3)").onclick(); await esperar();
  selAcao(a, "Excluir").onclick(); for (let i = 0; i < 6; i++) await assentar();
  assert.deepEqual(a.org().map((c) => c[1].body.uid), [1, 1, 1, 2, 3], "repetiu só a recusada por andamento; a incerta foi uma vez");
  const t = texto(a.raiz).replace(/\s+/g, " ");
  assert.match(t, /1 mensagem movida para a Lixeira\./); assert.match(t, /1 ficou sem confirmação/); assert.match(t, /1 falhou/);
  assert.match(texto(comClasse(a.raiz, "inb-selbar-n")[0]), /2 selecionadas/, "as que não foram confirmadas continuam selecionadas para tentar de novo");
});

test("excluir em lote pede confirmação (e cancelar não chama o servidor); o exemplo não tem seleção; a busca filtra a lista sem ir ao servidor", async () => {
  const a = montar({ aoOrganizar: () => ok({}) }); a.ctx.confirm = () => false; a.ctx.clearTimeout = clearTimeout;
  await a.abrir(UUID); await assentar(); botao(a.raiz, "Selecionar").onclick(); await esperar(); botao(a.raiz, "Todas (3)").onclick(); await esperar();
  selAcao(a, "Excluir").onclick(); await assentar(); assert.equal(a.org().length, 0);
  botao(a.raiz, "Cancelar").onclick(); await esperar();
  const campo = todos(a.raiz).find((n) => n.attrs && n.attrs.id === "inb-busca-campo"); assert.ok(campo, "a busca é um campo de verdade");
  const antes = a.chamadas.length; campo.value = "Assunto 2"; campo.oninput(); await new Promise((r) => setTimeout(r, 220)); await assentar();
  assert.equal(linhas(a).length, 1); assert.equal(a.chamadas.length, antes, "buscar não chama o servidor");
  const d = ambiente(REAL({ pastas: PASTAS_G() })); await d.abrir(UUID); await assentar(); botao(d.raiz, "Ver exemplo da interface").onclick(); await assentar();
  assert.equal(botao(d.raiz, "Selecionar"), undefined, "o exemplo não seleciona"); linhas(d)[0].onclick(avatarEv()); await esperar();
  assert.equal(comClasse(d.raiz, "inb-selbar").length, 0); assert.equal(d.chamadas.length, 0);
});

test("atualização automática: só com a seção do Inbox à vista; sincroniza as contas que leem, em silêncio, e não roda de novo antes de 1 minuto", async () => {
  const a = montar({ aoOrganizar: () => ok({}) });
  await a.abrir(UUID); await assentar();
  assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "sincronizar_pasta").length, 0, "fora da seção do Inbox (sem data-sec) nada roda");
  a.ctx.document.documentElement = { getAttribute: (k) => (k === "data-sec" ? "inbox" : null) };
  const sinc = () => a.chamadas.filter((c) => c[1].body.operacao === "sincronizar_pasta").length;
  await a.ctx.inboxAutoAtualizar(false); await assentar(); assert.equal(sinc(), 1);
  await a.ctx.inboxAutoAtualizar(false); await assentar(); assert.equal(sinc(), 1, "menos de 1 minuto depois: não repete");
  await a.ctx.inboxAutoAtualizar(true); await assentar(); assert.equal(sinc(), 2, "o relógio de 2 minutos força");
  a.ctx.document.hidden = true; await a.ctx.inboxAutoAtualizar(true); assert.equal(sinc(), 2, "app em segundo plano: nada");
});

/* ----- Lote 3 (05/12/2026): conta que perdeu a autorização avisa na lista (antes só o ponto vermelho e o cartão de Gerenciar contas) ----- */
test("núcleo: contas sem autorização (credencial inválida ou erro_autenticacao; desconectada não) e a frase do aviso", () => {
  const g1 = { id: "g1", apelido: "Gmail pessoal", provedor: "gmail", estado: "erro_autenticacao" }, g2 = { id: "g2", apelido: "Gmail trabalho", provedor: "gmail", estado: "conectada" },
    ic = { id: "i", apelido: "iCloud", provedor: "icloud", estado: "conectada" }, off = { id: "o", apelido: "Velha", provedor: "gmail", estado: "desconectada" };
  assert.deepEqual(N.inbContasSemAutorizacao([g1, g2, ic, off], { g1: "invalida", g2: "invalida", i: "ativa", o: "invalida" }).map((c) => c.id), ["g1", "g2"]);
  assert.deepEqual(N.inbContasSemAutorizacao([g1], {}).map((c) => c.id), ["g1"], "o estado da conta basta (a credencial pode não ter sido lida)");
  assert.deepEqual(N.inbContasSemAutorizacao(null, null), []);
  assert.equal(N.inbFraseSemAutorizacao([g1]), "Gmail pessoal parou de sincronizar: a autorização expirou. Reconecte a conta para voltar a receber e-mails dela aqui.");
  assert.match(N.inbFraseSemAutorizacao([g1, g2, ic]), /^Gmail pessoal, Gmail trabalho e iCloud pararam de sincronizar: .*Reconecte as contas .*delas aqui\.$/);
  assert.equal(N.inbFraseSemAutorizacao([]), "");
});
test("tela: o aviso aparece no topo da lista com um Reconectar por conta; o do Gmail abre o OAuth; o do iCloud abre o formulário em Gerenciar contas; sem conta inválida, nada", async () => {
  const G = "33333333-3333-4333-8333-333333333333", I2 = "44444444-4444-4444-8444-444444444444";
  const contas = [CONTA_OK, { id: G, apelido: "Gmail pessoal", endereco: "g@gmail.example", estado: "erro_autenticacao", provedor: "gmail" }, { id: I2, apelido: "iCloud antigo", endereco: "x@icloud.example", estado: "erro_autenticacao", provedor: "icloud" }];
  const a = ambiente({ contas, credenciais: [{ conta_id: UUID, estado: "ativa" }, { conta_id: G, estado: "invalida" }, { conta_id: I2, estado: "invalida" }], pastas: PASTAS(), mensagens: [MSG(1)],
    invoke: (nome, o) => (o.body.operacao === "oauth_iniciar" ? { data: { ok: false, erro: "configuracao" }, error: null } : ok({})) });
  await a.abrir(); await assentar();
  const av = comClasse(a.raiz, "inb-aut"); assert.equal(av.length, 1, "um aviso só, para todas as contas");
  assert.equal(av[0].attrs.role, "alert"); assert.match(texto(av[0]), /Gmail pessoal e iCloud antigo pararam de sincronizar: a autorização expirou/);
  botao(av[0], "Reconectar Gmail pessoal").onclick(); await assentar();
  assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "oauth_iniciar" && c[1].body.conta_id === G).length, 1, "o Gmail vai direto ao OAuth do Google");
  botao(comClasse(a.raiz, "inb-aut")[0], "Reconectar iCloud antigo").onclick(); await assentar();
  assert.equal(a.ctx.INBX.gerenciar, true); assert.equal(a.ctx.INBX.credForm, I2, "o iCloud abre o formulário da senha de app da conta certa");
  assert.equal(a.gravacoes.length, 0, "o aviso nunca grava nada sozinho");
  const b = ambiente({ contas: [CONTA_OK], credenciais: [{ conta_id: UUID, estado: "ativa" }], pastas: PASTAS(), mensagens: [MSG(1)] }); await b.abrir(); await assentar();
  assert.equal(comClasse(b.raiz, "inb-aut").length, 0, "tudo em ordem: sem aviso");
});

/* ----- Lote 4 (06/12/2026): estrela ----- */
const estrela = (d, c, v) => { const m = d.mensagens.find((x) => x.uid === c.uid && x.pasta_id === c.pasta_id); if (m) m.sinalizada = v; };
test("estrela na leitura: o botão chama organizar_mensagem com 'sinalizar', a mensagem continua aberta e o botão vira 'Remover estrela'; a linha mostra a estrela", async () => {
  const a = montar({ aoOrganizar: (c, d) => { estrela(d, c, c.acao === "sinalizar"); return ok({ resultado: "aplicada", acao: c.acao, cache: "atualizado", sinalizada: c.acao === "sinalizar" }); } });
  await abrirMsg(a); acaoBtn(a, "Marcar com estrela").onclick(); await assentar();
  assert.deepEqual(a.org().map((c) => c[1].body.acao), ["sinalizar"]); assert.ok(a.ctx.INBX.msg, "a mensagem continua aberta");
  const b = acaoBtn(a, "Remover estrela"); assert.ok(b, "o botão alterna"); assert.equal(b.attrs["aria-pressed"], "true");
  assert.equal(comClasse(a.raiz, "inb-ico--estrela").length, 1, "a linha da lista mostra a estrela"); assert.match(texto(a.raiz), /Estrela adicionada\./);
});
test("estrela em lote: 'Estrela' marca só as que não têm; iCloud sem a atualização (acao_indisponivel) desliga só a estrela da conta, não o mover", async () => {
  const a = montar({ aoOrganizar: (c, d) => { estrela(d, c, true); return ok({ resultado: "aplicada", acao: "sinalizar", cache: "atualizado", sinalizada: true }); }, extra: { mensagens: [MSG(1), MSG(2, { sinalizada: true }), MSG(3)] } });
  await a.abrir(UUID); await assentar(); botao(a.raiz, "Selecionar").onclick(); await esperar(); botao(a.raiz, "Todas (3)").onclick(); await esperar();
  selAcao(a, "Estrela").onclick(); await assentar(); await assentar();
  assert.deepEqual(a.org().map((c) => [c[1].body.acao, c[1].body.uid]), [["sinalizar", 1], ["sinalizar", 3]], "a que já tinha estrela é pulada"); assert.match(texto(a.raiz), /2 mensagens marcadas com estrela\./);
  const v = montar({ aoOrganizar: () => erroHttp(422, "acao_indisponivel") });
  await v.abrir(UUID); await assentar(); botao(v.raiz, "Selecionar").onclick(); await esperar(); botao(v.raiz, "Todas (3)").onclick(); await esperar();
  selAcao(v, "Estrela").onclick(); await assentar(); await assentar();
  assert.equal(v.org().length, 1, "depois da primeira recusa não insiste nas outras da conta"); assert.match(texto(v.raiz), /estrela ainda não está disponível/);
  assert.equal(v.ctx.INBX.semSinal[UUID], true); assert.ok(!v.ctx.INBX.semMover[UUID], "mover continua oferecido");
});

/* ----- Lote 5 (06/12/2026): anexos no envio ----- */
test("núcleo: anexos validados como na função (5 arquivos, 2,5 MB reais, nome sem barra, tipo simples); o rascunho leva os anexos à entrada; o pedido aceita o campo", () => {
  const b64 = (n) => Buffer.alloc(n, 1).toString("base64"), A = (x = {}) => ({ nome: "a.pdf", tipo: "application/pdf", base64: b64(10), ...x });
  assert.deepEqual(N.inbAnexosValidos([A()]), { ok: true, total: 10 }); assert.equal(N.inbBytesBase64(b64(11)), 11);
  assert.equal(N.inbAnexosValidos([A({ nome: "x/y.pdf" })]).erro, "anexo_invalido"); assert.equal(N.inbAnexosValidos([A({ tipo: "pdf" })]).erro, "anexo_invalido");
  const ic = N.inbLimiteAnexos("icloud"); assert.equal(N.inbAnexosValidos(Array.from({ length: 6 }, () => A()), ic).erro, "anexos_demais"); assert.equal(N.inbAnexosValidos([A({ base64: b64(2621441) })], ic).erro, "anexos_grandes_demais");
  assert.equal(N.inbAnexosValidos(Array.from({ length: 10 }, () => A()), N.inbLimiteAnexos("gmail")).ok, true); assert.equal(N.inbAnexosValidos(Array.from({ length: 11 }, () => A())).erro, "anexos_demais", "sem limite: o maior (10)");
  assert.equal(N.inbTipoAnexo("Image/JPEG"), "image/jpeg"); assert.equal(N.inbTipoAnexo(""), "application/octet-stream"); assert.equal(N.inbTipoAnexo("text/html; charset=x"), "application/octet-stream");
  const r = N.inbValidarRascunho({ modo: "novo", para: "b@example.com", assunto: "Oi", texto: "x", anexos: [A({ nome: " a.pdf " })] });
  assert.deepEqual(r.entrada.anexos, [A()]); assert.equal(N.inbValidarRascunho({ modo: "novo", para: "b@example.com", assunto: "Oi", texto: "x" }).entrada.anexos, undefined);
  assert.match(N.inbValidarRascunho({ modo: "novo", para: "b@example.com", assunto: "Oi", texto: "x", anexos: [A({ base64: b64(2621441) })] }).erros.anexos, /2,5 MB/);
  assert.equal(N.inbPedido("enviar_mensagem", { conta_id: UUID, envio_id: UUID, modo: "novo", para: ["b@example.com"], cc: [], cco: [], assunto: "Oi", texto: "x", anexos: [A()] }).ok, true);
  assert.equal(N.inbPedido("enviar_mensagem", { conta_id: UUID, envio_id: UUID, modo: "novo", para: ["b@example.com"], cc: [], cco: [], assunto: "Oi", texto: "x", anexos: [A({ nome: "" })] }).erro, "anexo_invalido");
  assert.match(N.inbErroTexto("anexos_indisponiveis"), /ainda não envia anexos/);
});
test("tela: Anexar arquivos lê no aparelho, lista nome e tamanho com Remover; arquivo grande demais nem é lido; a revisão mostra os anexos e o envio leva o base64", async () => {
  const lidos = [];
  const a = montar({ aoOrganizar: () => ok({}) }); await a.abrir(UUID); await assentar();
  a.ctx.FileReader = class { readAsDataURL(f) { lidos.push(f.name); setTimeout(() => { this.result = "data:" + f.type + ";base64," + Buffer.from(f.conteudo).toString("base64"); this.onload(); }, 0); } };
  a.ctx.inboxCompor("novo"); await assentar();
  const C = a.ctx.INBX.compor; C.para = "bia@example.com"; C.assunto = "Contrato"; C.texto = "Segue.";
  assert.ok(botao(a.raiz, "Anexar arquivos"), "o botão aparece na composição");
  a.ctx.inboxAnexar(C, [{ name: "contrato.pdf", type: "application/pdf", size: 6, conteudo: "%PDF-1" }, { name: "grande.mov", type: "video/quicktime", size: 3e6, conteudo: "" }]); await assentar();
  assert.deepEqual(lidos, ["contrato.pdf"], "o arquivo acima do limite nem é lido"); assert.equal(C.anexos.length, 1); assert.match(texto(a.raiz), /grande\.mov.*passa do limite de 2,5 MB/);
  assert.equal(comClasse(a.raiz, "inb-anexo-item").length, 1); assert.match(texto(comClasse(a.raiz, "inb-anexo-item")[0]), /contrato\.pdf\s+6 B/);
  a.ctx.inboxRevisar(); await assentar(); assert.equal(C.etapa, "revisar"); assert.match(texto(a.raiz), /Anexos\s+contrato\.pdf \(6 B\)/);
  a.ctx.inboxEnviar(); await assentar();
  const env = a.chamadas.find((c) => c[1].body.operacao === "enviar_mensagem"); assert.deepEqual(env[1].body.anexos, [{ nome: "contrato.pdf", tipo: "application/pdf", base64: Buffer.from("%PDF-1").toString("base64") }]);
  a.ctx.INBX.compor = null; a.ctx.inboxCompor("novo"); const D = a.ctx.INBX.compor; D.para = "x@example.com";
  a.ctx.inboxAnexar(D, [{ name: "b.txt", type: "", size: 2, conteudo: "oi" }]); await assentar(); assert.equal(D.anexos[0].tipo, "application/octet-stream");
  comClasse(a.raiz, "inb-anexo-rm")[0].onclick(); await esperar(); assert.equal(D.anexos.length, 0, "Remover tira o anexo");
});

/* ----- Lote 7 (06/12/2026): rascunhos na própria conta ----- */
const P_RAS = "aaaaaaaa-0000-4000-8000-0000000000a8";
test("núcleo: salvar rascunho não exige destinatário mas exige algo escrito; a resposta é de esquema fechado; o rascunho lido vira campos (longo ou com anexo é preservado)", () => {
  assert.deepEqual(N.inbValidarRascunhoSalvar({ para: "", assunto: " Ideia ", texto: "" }), { ok: true, entrada: { para: [], cc: [], cco: [], assunto: "Ideia", texto: "" } });
  assert.match(N.inbValidarRascunhoSalvar({}).erros.texto, /Escreva algo/); assert.match(N.inbValidarRascunhoSalvar({ para: "x@", texto: "a" }).erros.para, /inválido/);
  assert.equal(N.inbPedido("salvar_rascunho", { conta_id: UUID, rascunho_id: UUID, para: [], cc: [], cco: [], assunto: "", texto: "a" }).ok, true, "Para vazio é aceito no rascunho");
  assert.equal(N.inbPedido("enviar_mensagem", { conta_id: UUID, envio_id: UUID, modo: "novo", para: [], cc: [], cco: [], assunto: "", texto: "a" }).erro, "destinatario_invalido", "no envio não");
  assert.equal(N.inbPedido("salvar_rascunho", { conta_id: UUID, rascunho_id: UUID, para: [], cc: [], cco: [], assunto: "", texto: "a", substituir_uid: 3 }).erro, "origem_invalida");
  assert.equal(N.inbPedido("salvar_rascunho", { conta_id: UUID, rascunho_id: UUID, para: [], cc: [], cco: [], assunto: "", texto: "a", anexos: [] }).erro, "campos_inesperados", "anexos não vão no rascunho");
  assert.deepEqual(N.inbRespostaRascunho({ ok: true, resultado: "salvo", pasta_id: P_RAS, uid: 9, anterior: "na_lixeira" }), { ok: true, pasta_id: P_RAS, uid: 9, anterior: "na_lixeira" });
  assert.equal(N.inbRespostaRascunho({ ok: true, resultado: "salvo", pasta_id: P_RAS, uid: null, anterior: "nenhum" }).ok, true);
  assert.equal(N.inbRespostaRascunho({ ok: true, resultado: "salvo", pasta_id: "x", uid: 9, anterior: "nenhum" }).erro, "resposta_invalida");
  const r = N.inbRascunhoDaLeitura({ para: [{ nome: "B", endereco: "b@example.com" }], cc: [], texto: "Oi", truncado: false, anexos: [] }, "Plano");
  assert.deepEqual([r.para, r.assunto, r.texto, r.preservar], [["b@example.com"], "Plano", "Oi", false]);
  assert.equal(N.inbRascunhoDaLeitura({ texto: "x", truncado: true, anexos: [] }, "").preservar, true); assert.equal(N.inbRascunhoDaLeitura({ texto: "x", anexos: [{ nome: "a" }] }, "").preservar, true);
  assert.match(N.inbFraseRascunho({ anterior: "ficou" }, new Date(2026, 11, 6, 9, 5), true), /09:05.*continua em Rascunhos.*Os anexos não vão no rascunho/);
});
test("tela: Salvar rascunho grava na conta e o segundo Salvar substitui o primeiro; Fechar sem mudança não pergunta; abrir um rascunho mostra Editar rascunho e, enviado, ele vai para a Lixeira", async () => {
  let uid = 40; const pedidos = [];
  const dados = REAL({ pastas: [...PASTAS_G(), { id: P_RAS, conta_id: UUID, nome_externo: "Drafts", nome_exibicao: "Rascunhos", uso: "rascunhos", total: 1, nao_lidas: 0, ativa: true }], mensagens: [MSG(1), MSG(5, { pasta_id: P_RAS, assunto: "Plano da viagem" })] });
  const a = ambiente({ ...dados, invoke: (nome, o) => { const b = o.body; pedidos.push(b);
    if (b.operacao === "salvar_rascunho") return ok({ resultado: "salvo", pasta_id: P_RAS, uid: ++uid, anterior: b.substituir_uid ? "na_lixeira" : "nenhum" });
    if (b.operacao === "ler_mensagem") return ok({ mensagem: { para: [{ nome: "Bia", endereco: "bia@example.com" }], cc: [], texto: "Rascunho antigo", formato: "texto", truncado: false, anexos: [] } });
    if (b.operacao === "enviar_mensagem") return ok({ resultado: "enviado", message_id: "<x@icloud.example>", enviados: "atualizada" });
    if (b.operacao === "organizar_mensagem") return ok({ resultado: "aplicada", acao: b.acao, cache: "atualizado", destino_pasta_id: P_LIX });
    return ok({}); } });
  let perguntas = 0; a.ctx.confirm = () => { perguntas++; return true; };
  await a.abrir(UUID); await assentar();
  a.ctx.inboxCompor("novo"); await assentar(); const C = a.ctx.INBX.compor; C.assunto = "Ideia"; C.texto = "Começo";
  botao(a.raiz, "Salvar rascunho").onclick(); await assentar();
  let s = pedidos.filter((p) => p.operacao === "salvar_rascunho"); assert.equal(s.length, 1); assert.deepEqual([s[0].para, s[0].assunto, s[0].substituir_uid], [[], "Ideia", undefined]);
  assert.match(texto(a.raiz), /Rascunho salvo às \d\d:\d\d na pasta Rascunhos/); assert.deepEqual([C.rascunho.pasta_id, C.rascunho.uid], [P_RAS, 41]);
  C.texto = "Começo e meio"; botao(a.raiz, "Salvar rascunho").onclick(); await assentar();
  s = pedidos.filter((p) => p.operacao === "salvar_rascunho"); assert.deepEqual([s[1].substituir_pasta_id, s[1].substituir_uid], [P_RAS, 41], "o segundo Salvar substitui o primeiro");
  assert.notEqual(s[0].rascunho_id, s[1].rascunho_id, "cada versão tem identidade própria"); assert.match(texto(a.raiz), /versão anterior foi para a Lixeira/);
  botao(a.raiz, "Fechar").onclick(); await assentar(); assert.equal(perguntas, 0, "salvo e sem mudança: fecha sem perguntar"); assert.equal(a.ctx.INBX.compor, null);
  /* abrir o rascunho da pasta Rascunhos */
  a.ctx.inboxIr(UUID, P_RAS); await assentar(); comClasse(a.raiz, "inb-linha")[0].onclick(); await assentar();
  assert.ok(acaoBtn(a, "Editar rascunho"), "na pasta Rascunhos a ação é Editar rascunho"); assert.ok(!acaoBtn(a, "Responder"), "sem Responder");
  acaoBtn(a, "Editar rascunho").onclick(); await assentar();
  const D = a.ctx.INBX.compor; assert.deepEqual([D.para, D.assunto, D.texto, D.rascunho.uid], ["bia@example.com", "Plano da viagem", "Rascunho antigo", 5]);
  a.ctx.inboxRevisar(); await assentar(); a.ctx.inboxEnviar(); await assentar(); await assentar();
  const org = pedidos.filter((p) => p.operacao === "organizar_mensagem"); assert.deepEqual(org.map((p) => [p.acao, p.pasta_id, p.uid]), [["excluir", P_RAS, 5]], "enviado: o rascunho vai para a Lixeira");
  assert.match(texto(a.raiz), /O rascunho foi para a Lixeira\./);
});
test("tela: rascunho com resultado incerto ou Worker antigo mantém o texto e diz o que houve; sem mudança desde o salvar não há pergunta, com mudança há", async () => {
  const a = ambiente({ ...REAL(), invoke: (n, o) => (o.body.operacao === "salvar_rascunho" ? ({ data: { ok: false, erro: "rascunho_incerto" }, error: null }) : ok({})) });
  await a.abrir(UUID); await assentar(); a.ctx.inboxCompor("novo"); await assentar(); const C = a.ctx.INBX.compor; C.texto = "Texto";
  botao(a.raiz, "Salvar rascunho").onclick(); await assentar();
  assert.match(texto(a.raiz), /Não consegui confirmar se o rascunho foi salvo/); assert.equal(C.texto, "Texto"); assert.equal(C.salvo, null);
  const b = ambiente({ ...REAL(), invoke: (n, o) => (o.body.operacao === "salvar_rascunho" ? erroHttp(422, "rascunhos_indisponiveis") : ok({})) });
  await b.abrir(UUID); await assentar(); b.ctx.inboxCompor("novo"); await assentar(); b.ctx.INBX.compor.texto = "x"; botao(b.raiz, "Salvar rascunho").onclick(); await assentar();
  assert.match(texto(b.raiz), /ainda não salva rascunhos/);
  let perguntou = 0; b.ctx.confirm = () => { perguntou++; return false; }; botao(b.raiz, "Descartar").onclick(); assert.equal(perguntou, 1, "não salvo: pergunta antes de descartar");
});

/* ----- Lote 9 (06/12/2026): anexos maiores no Gmail e no Outlook (10 MB); iCloud em 2,5 MB; encaminhar leva os anexos da original ----- */
test("tela: o limite de anexos segue a conta (iCloud 2,5 MB e 5; Gmail 10 MB e 10) e a frase mostra o limite certo", async () => {
  const a = montar({ aoOrganizar: () => ok({}) }); await a.abrir(UUID); await assentar();
  a.ctx.FileReader = class { readAsDataURL(f) { setTimeout(() => { this.result = "data:x;base64," + Buffer.alloc(f.size, 1).toString("base64"); this.onload(); }, 0); } };
  a.ctx.inboxCompor("novo"); await assentar(); const C = a.ctx.INBX.compor;
  assert.equal(C.lim.rotulo, "2,5 MB"); assert.match(texto(a.raiz), /Até 5 arquivos e 2,5 MB no total nesta conta/);
  a.ctx.inboxAnexar(C, [{ name: "g.bin", type: "", size: 3 * 1048576 }]); await assentar(); assert.match(texto(a.raiz), /passa do limite de 2,5 MB/); assert.equal(C.anexos.length, 0);
  C.lim = N.inbLimiteAnexos("gmail"); C.erros = {}; a.ctx.inboxAnexar(C, [{ name: "g.bin", type: "", size: 3 * 1048576 }]); await assentar(); await assentar();
  assert.equal(C.anexos.length, 1, "no Gmail 3 MB cabe"); assert.match(texto(a.raiz), /Até 10 arquivos e 10 MB no total nesta conta/);
});
test("tela: encaminhar baixa os anexos da original e os anexa; o que passa de 3 MB ou do limite da conta fica de fora, com aviso; inline não vai", async () => {
  const dados = REAL({ pastas: PASTAS_G(), mensagens: [MSG(1)] }), baixados = [];
  const a = ambiente({ ...dados, invoke: (n, o) => { const b = o.body;
    if (b.operacao === "ler_mensagem") return ok({ mensagem: { texto: "Original", formato: "texto", truncado: false, anexos: [
      { parte: "2", nome: "plano.pdf", tipo: "application/pdf", tamanho: 9, inline: false }, { parte: "3", nome: "logo.png", tipo: "image/png", tamanho: 5, inline: true }, { parte: "4", nome: "video.mov", tipo: "video/quicktime", tamanho: 4 * 1048576, inline: false }] } });
    if (b.operacao === "baixar_anexo") { baixados.push(b.parte); return ok({ anexo: { nome: "plano.pdf", tipo: "application/pdf", tamanho_bytes: 9, base64: Buffer.from("123456789").toString("base64") } }); }
    return ok({}); } });
  await abrirMsg(a); acaoBtn(a, "Encaminhar").onclick(); await assentar(); await assentar();
  assert.deepEqual(baixados, ["2"], "só o anexo que cabe; o inline e o de 4 MB não são baixados");
  const C = a.ctx.INBX.compor; assert.equal(C.anexos.length, 1); assert.equal(C.anexos[0].nome, "plano.pdf");
  assert.match(texto(a.raiz), /1 anexo da mensagem original não coube.*video\.mov/);
});

/* ---------- Lote 11: assinatura e desfazer envio ---------- */
test("Lote 11 · núcleo: assinatura padrão, vazia = sem assinatura, limpa controles e entra antes do texto citado", () => {
  assert.equal(DESFAZER_SEG, 5);
  assert.equal(N.inbAssinatura(undefined), "Atenciosamente,\nRayner Carvalho");
  assert.equal(N.inbAssinatura(""), ""); assert.equal(N.inbAssinatura("Abs\r\nRC  \n\n"), "Abs\nRC"); assert.equal(N.inbAssinatura("a\u0007b"), "ab"); assert.equal(N.inbAssinatura("x".repeat(2000)).length, 1000);
  assert.equal(N.inbComAssinatura("", undefined), "\n\nAtenciosamente,\nRayner Carvalho");
  assert.equal(N.inbComAssinatura("\n\nEm ontem, Ana escreveu:\n> oi", "Abs"), "\n\nAbs\n\nEm ontem, Ana escreveu:\n> oi");
  assert.equal(N.inbComAssinatura("texto", ""), "texto");
});

test("Lote 11 · tela: a assinatura entra na mensagem nova e na resposta (antes da citação); o cartão Assinatura em Gerenciar contas grava em PESSOAL", async () => {
  const a = ambiente({ ...REAL(), invoke: (nome, o) => (o.body.operacao === "ler_mensagem" ? LEIT : ok({})) });
  const gravou = []; a.ctx.PESSOAL = { inboxAssinatura: "Abraço,\nR." }; a.ctx.pessoalGravar = (k, v, pronto) => { gravou.push([k, v]); a.ctx.PESSOAL[k] = v; if (pronto) pronto("ok"); };
  await abrirMsg(a);
  acaoBtn(a, "Responder").onclick();
  const t = todos(a.raiz).find((n) => n.attrs.id === "inb-c-texto").value; assert.match(t, /^\n\nAbraço,\nR\.\n\nEm .* escreveu:\n> Olá, mundo/);
  botao(a.raiz, "Cancelar").onclick();
  botao(a.raiz, "Gerenciar contas").onclick();
  const ta = todos(a.raiz).find((n) => n.attrs.id === "inb-assinatura"); assert.equal(ta.value, "Abraço,\nR.");
  ta.value = "Atenciosamente,\nRayner Carvalho\n"; botao(a.raiz, "Salvar assinatura").onclick();
  assert.deepEqual(gravou, [["inboxAssinatura", "Atenciosamente,\nRayner Carvalho"]]); assert.deepEqual(a.gravacoes, [], "nada vai às tabelas do Inbox");
});

test("Lote 11 · tela: Enviar espera os segundos de desfazer; Desfazer volta a editar sem nada sair; sem desfazer, sai UMA vez quando o tempo acaba", async () => {
  N.INB_DESFAZER_SEG = 3;
  try {
    const timers = []; const a = ambiente({ ...REAL(), invoke: (nome, o) => (o.body.operacao === "enviar_mensagem" ? ok({ resultado: "enviado", message_id: "<x@y>", enviados: "atualizada" }) : ok({})) });
    const todosT = []; a.ctx.setTimeout = (f, ms) => { todosT.push(f); if (ms === 1000) timers.push(f); return todosT.length; }; a.ctx.clearTimeout = (i) => { const f = todosT[i - 1]; const k = timers.indexOf(f); if (k >= 0) timers[k] = null; };   // só os passos de 1 s do desfazer
    const envios = () => a.chamadas.filter((c) => c[1].body.operacao === "enviar_mensagem");
    await a.abrir(UUID); await assentar();
    todos(a.raiz).find((n) => n.tag === "button" && /Nova mensagem/.test(texto(n))).onclick();
    const pre = (id, v) => { const c = todos(a.raiz).find((n) => n.attrs.id === id); c.value = v; c.oninput(); };
    pre("inb-c-para", "bia@x.com"); pre("inb-c-texto", "Oi");
    botao(a.raiz, "Revisar e enviar").onclick(); assert.match(texto(a.raiz), /3 segundos para desfazer/);
    botao(a.raiz, "Enviar").onclick();
    assert.match(texto(a.raiz), /Enviando em 3 s/); assert.ok(botao(a.raiz, "Desfazer (3 s)")); assert.equal(envios().length, 0, "nada sai antes do tempo");
    assert.equal(todos(a.raiz).find((n) => n.tag === "button" && /Cancelar/.test(texto(n))).attrs.disabled, "disabled");
    timers.shift()(); assert.ok(botao(a.raiz, "Desfazer (2 s)"));
    botao(a.raiz, "Desfazer (2 s)").onclick(); timers.forEach((f) => f && f()); await assentar();
    assert.equal(envios().length, 0, "desfeito: nada saiu"); assert.match(texto(a.raiz), /Envio desfeito/); assert.equal(todos(a.raiz).find((n) => n.attrs.id === "inb-c-texto").value, "Oi");
    timers.length = 0; botao(a.raiz, "Revisar e enviar").onclick(); botao(a.raiz, "Enviar").onclick();
    while (timers.length) { const f = timers.shift(); if (f) f(); } await assentar(); await assentar();
    assert.equal(envios().length, 1, "um único envio ao fim do tempo"); assert.match(texto(a.raiz), /Enviado e confirmado/);
  } finally { N.INB_DESFAZER_SEG = 0; }
});


/* ---------- Lote 11: categorias (só no RAC) ---------- */
test("Lote 11 · núcleo das categorias: padrão do Documento 10, chave por conta + Message-ID, marcar/desmarcar sem alterar o salvo, nova, remover, filtrar e contar", () => {
  assert.deepEqual(N.inbCatDefs(undefined).map((d) => d.nome), ["Pessoal", "Trabalho", "Financeiro", "Compras", "Entregas", "Newsletters", "Notificações", "Promoções"]);
  const a = { id: "l1", conta_id: "c1", mid: "<A@x>" }, b = { id: "l2", conta_id: "c1", mid: null }, outraConta = { id: "l3", conta_id: "c2", mid: "<A@x>" };
  assert.equal(N.inbCatChave(a), "c1|<a@x>"); assert.equal(N.inbCatChave(b), "id:l2"); assert.notEqual(N.inbCatChave(outraConta), N.inbCatChave(a));
  const s0 = Object.freeze({ defs: undefined, m: Object.freeze({}) });
  const s1 = N.inbCatMarcar(s0, [N.inbCatChave(a), N.inbCatChave(b)], "trabalho", true);
  assert.deepEqual(Object.keys(s0.m), [], "o salvo não é alterado");
  assert.deepEqual(N.inbCatDaMensagem(s1, a).map((d) => d.id), ["trabalho"]); assert.deepEqual(N.inbCatDaMensagem(s1, { ...a, id: "outro-id", pasta_id: "arquivo" }).map((d) => d.id), ["trabalho"], "mover de pasta não perde a categoria");
  const s2 = N.inbCatMarcar(s1, [N.inbCatChave(a)], "trabalho"); assert.deepEqual(N.inbCatDaMensagem(s2, a), []); assert.equal(Object.keys(s2.m).length, 1, "sem categoria, a chave sai");
  assert.deepEqual(N.inbCatMarcar(s1, [N.inbCatChave(a)], "inexistente").m, s1.m);
  const n = N.inbCatNova(s1, "  Viagem  "); assert.equal(n.ok, true); assert.equal(n.id, "u-viagem"); assert.equal(n.salvo.defs.at(-1).nome, "Viagem");
  assert.equal(N.inbCatNova(n.salvo, "viagem").ok, false); assert.equal(N.inbCatNova(s1, "").erro, "Dê um nome à categoria."); assert.equal(N.inbCatNova(s1, "x".repeat(31)).ok, false);
  const r = N.inbCatRemover(s1, "trabalho"); assert.ok(!r.defs.some((d) => d.id === "trabalho")); assert.deepEqual(r.m, {});
  const linhas = [a, b, outraConta]; assert.deepEqual(N.inbCatFiltrar(linhas, s1, "trabalho").map((m) => m.id), ["l1", "l2"]); assert.equal(N.inbCatFiltrar(linhas, s1, null).length, 3);
  assert.deepEqual(N.inbCatContar(linhas, s1), { trabalho: 2 });
  let grande = { m: {} }; for (let i = 0; i < 3005; i++) grande.m["k" + i] = ["pessoal"]; grande = N.inbCatMarcar(grande, ["novo"], "pessoal", true);
  assert.equal(Object.keys(grande.m).length, 3000); assert.ok(grande.m.novo && !grande.m.k0, "o limite tira as mais antigas e mantém a recém-marcada");
});

test("Lote 11 · tela: categoria pela leitura (Mais → Categorias), etiqueta na linha, filtro pela pílula Categoria, em lote e no Gerenciar contas; nada vai ao servidor nem às tabelas do Inbox", async () => {
  const a = montar({ aoOrganizar: () => ok({}), extra: { mensagens: [MSG(1, { message_id: "<m1@x>" }), MSG(2, { message_id: "<m2@x>" }), MSG(3, { message_id: null })] } });
  const gravou = []; a.ctx.PESSOAL = {}; a.ctx.pessoalGravar = (k, v) => { gravou.push(k); a.ctx.PESSOAL[k] = v; };
  await abrirMsg(a);
  const menu = await maisMenu(a); item(menu, "Categorias").onclick();
  const trab = () => todos(a.raiz).find((n) => n.attrs.role === "menuitemcheckbox" && /Trabalho/.test(texto(n)));
  assert.equal(trab().attrs["aria-checked"], "false"); trab().onclick(); assert.equal(trab().attrs["aria-checked"], "true");
  assert.deepEqual(gravou, ["inboxCategorias"]); assert.deepEqual(Object.values(a.ctx.PESSOAL.inboxCategorias.m), [["trabalho"]]);
  assert.ok(comClasse(a.raiz, "inb-cats").some((c) => /Trabalho/.test(texto(c))), "a etiqueta aparece na linha");
  todos(a.raiz).find((n) => n.attrs["aria-label"] === "Filtrar por categoria").onclick({ preventDefault() {} }); const esc = comClasse(a.raiz, "inb-cat-escolha")[0]; assert.ok(esc);
  todos(esc).find((n) => n.tag === "button" && /Trabalho/.test(texto(n))).onclick();
  assert.equal(comClasse(a.raiz, "inb-linha").length, 1, "o filtro mostra só a mensagem com a categoria"); assert.match(texto(a.raiz), /Categoria:\s+Trabalho/);
  botao(a.raiz, "Mostrar todas").onclick(); assert.equal(comClasse(a.raiz, "inb-linha").length, 3);
  botao(a.raiz, "Selecionar").onclick(); comClasse(a.raiz, "inb-linha")[1].onclick(); comClasse(a.raiz, "inb-linha")[2].onclick();
  todos(a.raiz).find((n) => n.tag === "button" && /^Categoria$/.test(texto(n).trim())).onclick();
  todos(comClasse(a.raiz, "inb-selbar")[0]).find((n) => n.attrs.role === "menuitemcheckbox" && /Compras/.test(texto(n))).onclick();
  assert.equal(Object.values(a.ctx.PESSOAL.inboxCategorias.m).filter((l) => l.includes("compras")).length, 2, "em lote: as duas selecionadas (uma sem Message-ID)");
  botao(a.raiz, "Cancelar").onclick();
  botao(a.raiz, "Gerenciar contas").onclick();
  const nova = todos(a.raiz).find((n) => n.attrs.id === "inb-cat-nova"); nova.value = "Viagem"; botao(a.raiz, "Adicionar categoria").onclick();
  assert.ok(a.ctx.PESSOAL.inboxCategorias.defs.some((d) => d.nome === "Viagem"));
  todos(a.raiz).find((n) => n.attrs["aria-label"] === "Remover a categoria Compras").onclick();
  assert.ok(!Object.values(a.ctx.PESSOAL.inboxCategorias.m).some((l) => l.includes("compras")), "remover tira de todas as mensagens");
  assert.equal(a.org().length, 0, "categoria não vai ao provedor"); assert.deepEqual(a.gravacoes, []);
});

/* ---------- Lote 12: e-mail formatado (HTML) com segurança ---------- */
test("Lote 12 · limpeza do HTML: tira script, moldura, objeto, formulário, meta, eventos, javascript:/vbscript:/data: (fora imagem), mesmo disfarçados; links abrem em aba nova sem acesso de volta", () => {
  const L = N.inbHtmlLimpo;
  const ataques = ['<p onclick="x()">oi</p>', "<script>alert(1)</script>", "<SCRIPT >alert(1)</script >", '<img src=x onerror=alert(1)>', "<iframe src=//e></iframe>", "<object data=x></object>", "<embed src=x>", '<form action="//e"><input name=a></form>',
    '<meta http-equiv="refresh" content="0;url=//e">', '<base href="//e">', '<link rel=stylesheet href=//e>', "<svg onload=alert(1)><script>1</script></svg>", '<a href="javascript:alert(1)">a</a>', '<a href="JaVaScRiPt:alert(1)">a</a>',
    '<a href="jav&#x09;ascript:alert(1)">a</a>', '<a href="&#106;avascript:x">a</a>', '<a href="java&Tab;script:x">a</a>', '<a href=" vbscript:x">a</a>', '<img src="data:text/html,<b>">', '<div style="width:expression(alert(1))">x</div>', '<div style="background:url(javascript:x)">x</div>',
    "<math><mi xlink:href=javascript:x>m</mi></math>", "<template><script>x</script></template>", '<a href="//e" target="_self" rel="opener">a</a>', '<p xmlns:x="y" x:onload="z">p</p>', "<!-- <script>x</script> -->c", "<textarea><script>x</script></textarea>"];
  for (const a of ataques) {
    const r = L(a);
    assert.doesNotMatch(r, /<script|<iframe|<object|<embed|<form|<input|<meta|<base|<link|<svg|<math|<template|<textarea|\son[a-z]+=|javascript:|vbscript:|jav&#|&#106;|java&tab;|data:text|expression\(|target="_self"|rel="opener"|xmlns|x:/i, a + " → " + r);
  }
  assert.equal(L('<a href="https://exemplo.com/x?a=1&b=2">ok</a>'), '<a target="_blank" rel="noopener noreferrer" href="https://exemplo.com/x?a=1&b=2">ok</a>');
  assert.match(L('<table width="600" style="color:red"><tr><td><b>Fatura</b></td></tr></table><img src="data:image/png;base64,AAAA" alt="logo">'), /<table width="600" style="color:red">[\s\S]*<b>Fatura<\/b>[\s\S]*<img src="data:image\/png;base64,AAAA" alt="logo">/, "formatação comum e imagem embutida ficam");
  assert.equal(N.inbHtmlTemImagensRemotas('<img src="https://t.example/p.gif">'), true); assert.equal(N.inbHtmlTemImagensRemotas('<td style="background:url(//t.example/b.png)">'), true); assert.equal(N.inbHtmlTemImagensRemotas('<img src="cid:abc">'), false);
  const doc = N.inbHtmlDocumento("<p>oi</p>", false), docImg = N.inbHtmlDocumento("<p>oi</p>", true);
  assert.match(doc, /^<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; form-action 'none'/, "a política vem primeiro e bloqueia tudo de fora");
  assert.match(docImg, /img-src data: https: http:;/); assert.doesNotMatch(docImg, /script-src|default-src \*/);
  assert.match(doc, /html:root,html:root>body\{height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important\}<\/style>/, "a altura da página é a do conteúdo");
  assert.equal(N.inbHtmlAltura(1176.2, 900), 1177); assert.equal(N.inbHtmlAltura(30), 120); assert.equal(N.inbHtmlAltura(99999), 20000);
  assert.equal(N.inbHtmlAltura(0, NaN, undefined), null, "sem medida não mexe na moldura"); assert.equal(N.inbHtmlAltura("500"), 500);
  assert.equal(N.inbRespostaLeitura({ ok: true, mensagem: { texto: "t", formato: "texto", anexos: [], html: "x".repeat(200001) } }).html, undefined, "HTML grande demais não passa");
});

test("Lote 12 · tela: com HTML, a mensagem aparece formatada numa moldura sandbox SEM scripts; imagens da internet carregam sempre (decisão do dono, 17/12/2026); Ver como texto e Ver formatado", async () => {
  const HTML = '<p>Olá <b>Rayner</b></p><img src="https://rastreio.example/p.gif"><script>alert(1)</script>';
  const a = ambiente({ ...REAL(), invoke: (nome, o) => (o.body.operacao === "ler_mensagem" ? ok({ mensagem: { texto: "Olá Rayner", formato: "texto", truncado: false, anexos: [], html: HTML } }) : ok({})) });
  await abrirMsg(a);
  const fr = () => todos(a.raiz).find((n) => n.tag === "iframe");
  assert.ok(fr(), "moldura presente"); assert.equal(fr().attrs.sandbox, "allow-same-origin allow-popups allow-popups-to-escape-sandbox"); assert.doesNotMatch(fr().attrs.sandbox, /allow-scripts/);
  assert.match(fr().srcdoc, /img-src data: https: http:;/); assert.match(fr().srcdoc, /default-src 'none'/); assert.doesNotMatch(fr().srcdoc, /<script|alert/); assert.match(fr().srcdoc, /<b>Rayner<\/b>/);
  assert.ok(!botao(a.raiz, "Mostrar imagens"), "sem o passo Mostrar imagens"); assert.doesNotMatch(texto(a.raiz), /Imagens da internet bloqueadas/);
  botao(a.raiz, "Ver como texto").onclick(); assert.ok(!fr()); assert.match(texto(a.raiz), /Olá Rayner/);
  botao(a.raiz, "Ver formatado").onclick(); assert.ok(fr());
});
