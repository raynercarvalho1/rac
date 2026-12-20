// Evolução do Inbox · Lote 6 (20/12/2026): contexto de outros módulos ("No RAC") na leitura, por regras, sem IA, só mostrando.
// Núcleo puro e a TELA num DOM de mentira, com a busca global dos provedores simulada. TUDO FICTÍCIO; nenhuma rede.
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



/* ---------- núcleo ---------- */
test("consultas: números do assunto primeiro (sem datas e horas), depois o remetente sem palavras genéricas e a organização do domínio (e-mail pessoal não conta); no máximo 3", () => {
  const C = (o) => N.inbContextoConsultas(o).map((q) => [q.texto, q.motivo]);
  assert.deepEqual(C({ assunto: "Seu pedido #2000012345678 foi enviado", remetente: "Mercado Livre", endereco: "noreply@mail.mercadolivre.com.br" }), [["2000012345678", "o número 2000012345678"], ["mercado livre", "o remetente"]], "o domínio já está no nome");
  assert.deepEqual(C({ assunto: "Reunião 20/12/2026 às 14h30", remetente: "Maria Oliveira", endereco: "maria@gmail.com" }), [["maria oliveira", "o remetente"]], "data e hora não são números de pedido; gmail não é organização");
  assert.deepEqual(C({ assunto: "Protocolo 2026-000123 recebido", remetente: "Equipe de Atendimento", endereco: "atendimento@prefeitura.sp.gov.br" }), [["2026-000123", "o número 2026-000123"], ["prefeitura", "o domínio prefeitura"]]);
  assert.deepEqual(C({ assunto: "NF 12345 e pedido 678901 e 777888", remetente: "Loja", endereco: "vendas@lojaexemplo.com" }), [["12345", "o número 12345"], ["678901", "o número 678901"], ["loja", "o remetente"]], "até 2 números e 3 consultas");
  assert.deepEqual(C({ assunto: "Oi", remetente: "joao", endereco: "joao@icloud.com" }), [], "nome igual ao endereço e e-mail pessoal: nada");
  assert.deepEqual(C({}), []);
  assert.equal(N.inbContextoOrg("x@em.nubank.com.br"), "nubank"); assert.equal(N.inbContextoOrg("x@outlook.com"), ""); assert.equal(N.inbContextoNome("Notificações do Banco Exemplo", "a@b.com"), "banco exemplo");
});
test("juntar: sem repetir, só os módulos do contexto (nunca o próprio Inbox), mais motivos primeiro, até 8; o motivo vira frase", () => {
  const J = N.inbContextoJuntar([{ consulta: { motivo: "o número 1" }, itens: [{ id: "a", dominio: "compras", quando: "2026-12-01" }, { id: "x", dominio: "inbox" }, { id: "p", dominio: "paginas" }] },
    { consulta: { motivo: "o remetente" }, itens: [{ id: "b", dominio: "agenda", quando: "2026-12-10" }, { id: "a", dominio: "compras" }, { id: "c", dominio: "fiscal", quando: "2026-12-15" }] }]);
  assert.deepEqual(J.map((x) => [x.id, x.motivos]), [["a", ["o número 1", "o remetente"]], ["c", ["o remetente"]], ["b", ["o remetente"]]]);
  const muitos = N.inbContextoJuntar([{ consulta: { motivo: "o remetente" }, itens: Array.from({ length: 12 }, (_, i) => ({ id: "i" + i, dominio: "agenda" })) }]); assert.equal(muitos.length, N.INB_CTX_MAX);
  assert.equal(N.inbContextoMotivo(["o número 123", "o remetente"]), "Pelo número 123 e pelo remetente"); assert.equal(N.inbContextoMotivo([]), "");
  assert.ok(!N.INB_CTX_DOMINIOS.includes("inbox") && !N.INB_CTX_DOMINIOS.includes("newsletter"));
});

/* ---------- tela ---------- */
function montar6(respostas, { falha = false } = {}) {
  const a = montar3({ invoke: LER_OK(), mensagens: [MSG(1, { assunto: "Seu pedido #2000012345678 foi enviado", remetente_nome: "Loja Exemplo", remetente_endereco: "vendas@lojaexemplo.example" }), MSG(2, { assunto: "Oi", remetente_nome: "joao", remetente_endereco: "joao@icloud.com" }), MSG(3)] });
  a.buscas = []; a.mods = []; a.rpc = 0; a.hash = [];
  a.ctx.precisa = (l) => { a.mods.push(...l); return Promise.resolve(); };
  a.ctx.SB.rpc = (n) => { a.rpc++; return Promise.resolve({ data: [{ id: "esp-p", tipo: "pessoal" }], error: null }); };
  a.ctx.provBuscar = (op) => { a.buscas.push(op); if (falha) return Promise.reject(new Error("fora do ar")); return Promise.resolve({ itens: (respostas[op.texto] || []), parcial: false }); };
  a.ctx.RACcat = { deMeta: () => a.ctx.h("span", { class: "cat-ico" }) };
  a.ctx.dataBR = (iso) => iso.split("-").reverse().join("/"); a.ctx.logErro = () => {}; a.ctx.route = () => {};
  a.ctx.location = { set hash(v) { a.hash.push(v); }, get hash() { return ""; } };
  return a;
}
const ITEM = (id, dominio, titulo, extra = {}) => ({ id, dominio, titulo, origem: dominio === "fiscal" ? "Central Fiscal" : dominio === "agenda" ? "Agenda" : "Compras", link: "#" + dominio, quando: "2026-12-10", tipo: dominio + ".item", categoria: "compras", ...extra });
test("tela: ao abrir o e-mail, busca uma vez nos módulos (só leitura) e mostra \"No RAC\" com o motivo; tocar leva à tela do item; nada é gravado", async () => {
  const a = montar6({ "2000012345678": [ITEM("n1", "fiscal", "Nota da Loja Exemplo")], "loja exemplo": [ITEM("n1", "fiscal", "Nota da Loja Exemplo"), ITEM("c1", "compras", "Compra na Loja Exemplo")] });
  await a.abrir(); await assentar();
  assert.equal(a.buscas.length, 0, "a lista não consulta nada");
  a.ctx.inboxAbrirMsg(MSG(1).id); await assentar();
  assert.deepEqual(a.buscas.map((b) => b.texto), ["2000012345678", "loja exemplo"], "o domínio já está no nome");
  assert.ok(a.buscas.every((b) => JSON.stringify(b.filtros.dominios) === JSON.stringify(N.INB_CTX_DOMINIOS) && b.espacos.length === 1));
  assert.ok(a.mods.includes("prov-fiscal") && a.mods.includes("prov-agenda") && !a.mods.includes("prov-inbox"));
  const box = comClasse(a.raiz, "inb-ctx")[0]; assert.ok(box, "o cartão aparece");
  assert.match(texto(box), /No RAC/); assert.match(texto(box), /2 itens ligados a este e-mail/);
  const itens = comClasse(box, "inb-ctx-item"); assert.equal(itens.length, 2); assert.match(texto(itens[0]), /Nota da Loja Exemplo/); assert.match(texto(itens[0]), /Pelo número 2000012345678 e pelo remetente/);
  let parou = false; itens[1].onclick({ preventDefault() { parou = true; } }); assert.ok(parou); assert.deepEqual(a.hash, ["#compras"], "abre a tela do item");
  a.ctx.inboxDesenhar(); await assentar(); assert.equal(a.buscas.length, 2, "a mesma mensagem não busca de novo");
  assert.deepEqual(a.gravacoes.filter((g) => !/^inbox_contas/.test(g[0])), [], "nada é gravado");
  assert.equal(a.chamadas.filter((c) => c[1].body.operacao !== "ler_mensagem" && c[1].body.operacao !== "buscar_mensagens").length, 0, "nada vai ao provedor de e-mail");
});
test("tela: sem consulta possível, sem resultado ou com erro, o cartão não aparece (só quando há algo); a casa e o exemplo não buscam", async () => {
  const a = montar6({}); await a.abrir(); await assentar();
  a.ctx.inboxAbrirMsg(MSG(2).id); await assentar(); assert.equal(a.buscas.length, 0, "\"Oi\" de e-mail pessoal: nada a buscar"); assert.equal(comClasse(a.raiz, "inb-ctx").length, 0);
  a.ctx.inboxAbrirMsg(MSG(1).id); await assentar(); assert.ok(a.buscas.length > 0); assert.equal(comClasse(a.raiz, "inb-ctx").length, 0, "sem resultado: nada");
  const b = montar6({}, { falha: true }); await b.abrir(); await assentar(); b.ctx.inboxAbrirMsg(MSG(1).id); await assentar(); assert.equal(comClasse(b.raiz, "inb-ctx").length, 0, "erro: nada, sem quebrar a leitura"); assert.ok(comClasse(b.raiz, "inb-leitura-assunto").length);
  const c = montar6({ "loja exemplo": [ITEM("c1", "compras", "Compra")] }); c.ctx.isOwner = () => false; assert.equal(c.ctx.inboxContextoCartao({ id: MSG(1).id, assunto: "x", remetente: "Loja Exemplo", endereco: "v@lojaexemplo.example" }), null); assert.equal(c.buscas.length, 0);
});
test("código: o Lote 6 não usa IA, não grava, não lê telas de outros módulos (só a busca dos provedores) e os módulos carregados existem com os domínios do contexto", () => {
  const ui = ler("js/inbox.js"), bloco = ui.slice(ui.indexOf("/* ---- Evolução Lote 6:"), ui.indexOf("function inboxAbrirVista("));
  assert.ok(bloco.length > 1000);
  assert.ok(!/racIA\(|\.insert\(|\.update\(|\.upsert\(|\.delete\(|pessoalGravar|inboxChamar\(/.test(bloco), "só lê");
  assert.ok(!/SB\.from\(/.test(bloco), "nada de ler tabela de outro módulo direto: só provBuscar");
  const mods = bloco.match(/INB_CTX_MODS=\[([^\]]+)\]/)[1].match(/"([a-z-]+)"/g).map((x) => x.slice(1, -1)), doms = new Set();
  for (const m of mods) { const t = ler("js/" + m + ".js"); (t.match(/dominio:"([a-z_]+)"/g) || []).forEach((d) => doms.add(d.slice(9, -1))); }
  for (const d of N.INB_CTX_DOMINIOS) assert.ok(doms.has(d), "provedor carregado para " + d);
  assert.match(ui, /var ctx=inboxContextoCartao\(m\)/);
});
