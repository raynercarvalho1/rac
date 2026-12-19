// Evolução do Inbox · Lote 3 (19/12/2026): Contatos, modelos de resposta, assinatura por conta e IA (inbox.resumo, inbox.extrair, inbox.resposta + migration 100).
// Núcleo puro, as ações da rac-ia, a migration num Postgres de verdade (PGlite) e a TELA num DOM de mentira. TUDO FICTÍCIO; nenhuma chamada paga e nenhuma rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import { lerArq } from "./_rotas.mjs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ACOES, montarPedido } from "../supabase/functions/rac-ia/acoes.ts";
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
  const dados = { contas: CONTAS3, credenciais: Object.keys(CRED3).map((k) => ({ conta_id: k, estado: "ativa" })), pastas: PASTAS3(), sincs: [],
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
test("contatos: vêm de quem escreveu e de para quem você escreveu (Enviados), sem os seus endereços nem os rascunhos; o nome com que a pessoa assina vale mais", () => {
  const contas = [{ id: C_PES, endereco: "Eu@Gmail.example" }], pastas = [{ id: "pe-in", uso: "entrada" }, { id: "pe-env", uso: "enviados" }, { id: "pe-ras", uso: "rascunhos" }];
  const msgs = [L({ id: "1", de: "ana@a.com", nome: "Ana Souza", quando: "2026-12-02T10:00:00Z" }), L({ id: "2", pasta: "pe-env", para: ["ana@a.com", "bia@b.com"], paraNomes: ["aninha", "Bia Lima"], quando: "2026-12-03T10:00:00Z" }),
    L({ id: "3", pasta: "pe-ras", para: ["rascunho@z.com"] }), L({ id: "4", de: "eu@gmail.example", nome: "Eu" }), L({ id: "5", de: "ana.souza@outro.com", nome: "ANA SOUZA", conta: C_PRO })];
  const l = N.inbContatos(msgs, contas, pastas, undefined);
  assert.deepEqual(l.map((c) => c.id).sort(), ["ana.souza@outro.com", "ana@a.com", "bia@b.com"], "sem o próprio endereço e sem rascunho");
  const ana = l.find((c) => c.id === "ana@a.com"); assert.equal(ana.nome, "Ana Souza", "o nome recebido vence o digitado ao enviar"); assert.equal(ana.recebidas, 1); assert.equal(ana.enviadas, 1); assert.equal(ana.ultima, "2026-12-03T10:00:00Z");
  const dups = N.inbContatosDuplicados(l, undefined); assert.equal(dups.length, 1, "mesmo nome completo, endereços diferentes: só marca");
  assert.deepEqual(N.inbContatosDuplicados([{ id: "a@x.com", nome: "Ana" }, { id: "b@x.com", nome: "Ana" }], undefined), [], "só o primeiro nome não basta");
  /* unir junta os endereços num contato; separar tira a marca; nada disso vai ao provedor */
  const unido = N.inbContatoUnir(undefined, dups[0][0], dups[0][1]), l2 = N.inbContatos(msgs, contas, pastas, unido);
  assert.equal(l2.length, 2); const u = l2.find((c) => c.ends.length === 2); assert.ok(u); assert.equal(u.recebidas, 2); assert.deepEqual(u.contas.sort(), [C_PRO, C_PES].sort());
  assert.equal(N.inbContatosDuplicados(l2, unido).length, 0);
  const sep = N.inbContatoSeparar(undefined, dups[0][0], dups[0][1]); assert.equal(N.inbContatosDuplicados(N.inbContatos(msgs, contas, pastas, sep), sep).length, 0, "são pessoas diferentes: a marca some");
  /* editar: favorito primeiro, grupo e observação; remover esconde */
  let p = N.inbContatoSalvar(undefined, l.find((c) => c.id === "bia@b.com"), { fav: true, grupo: " Trabalho ", nota: "Contadora\r\nliga cedo", nome: "Bia L." });
  const l3 = N.inbContatos(msgs, contas, pastas, p); assert.equal(l3[0].id, "bia@b.com", "favorito primeiro"); assert.equal(l3[0].nome, "Bia L."); assert.equal(l3[0].grupo, "Trabalho"); assert.equal(l3[0].nota, "Contadora\nliga cedo");
  assert.deepEqual(N.inbContatosGrupos(l3), ["Trabalho"]);
  assert.deepEqual(N.inbContatosFiltrar(l3, "", "fav").map((c) => c.id), ["bia@b.com"]); assert.deepEqual(N.inbContatosFiltrar(l3, "", "g:Trabalho").map((c) => c.id), ["bia@b.com"]);
  assert.deepEqual(N.inbContatosFiltrar(l3, "contadora", "todos").map((c) => c.id), ["bia@b.com"], "a busca acha a observação"); assert.deepEqual(N.inbContatosFiltrar(l3, "outro.com", "todos").map((c) => c.id), ["ana.souza@outro.com"]);
  p = N.inbContatoSalvar(p, l.find((c) => c.id === "ana@a.com"), { oculto: true }); assert.ok(!N.inbContatos(msgs, contas, pastas, p).some((c) => c.id === "ana@a.com"), "removido da lista");
  assert.deepEqual(N.inbContatosPref({ contatos: { "x": { nome: "sem endereço" }, "ok@a.com": { nome: "A\u0000B", ends: ["ok@a.com", "ruim", "OK@a.com"] } }, distintos: ["a@a.com|a@a.com", 3] }),
    { contatos: { "ok@a.com": { nome: "A B", ends: ["ok@a.com"], fav: false, grupo: "", nota: "", oculto: false } }, distintos: [] }, "preferência salva é sempre normalizada");
});

/* ---------- núcleo: modelos e assinatura ---------- */
test("modelos: só os válidos; variáveis trocadas pelo que se sabe; o que falta fica entre colchetes (nunca inventado); agrupados por categoria", () => {
  const l = N.inbModelos([{ id: "m1abc", titulo: " Obrigado ", categoria: "Pessoal", texto: "Oi {primeiro_nome}," }, { id: "x", titulo: "id curto", texto: "a" }, { id: "m2abc", titulo: "", texto: "sem título" }, { id: "m1abc", titulo: "repetido", texto: "b" }, { id: "m3abc", titulo: "Boleto", texto: "Segue em {data}." }]);
  assert.deepEqual(l.map((m) => m.id), ["m1abc", "m3abc"]); assert.equal(l[0].titulo, "Obrigado");
  assert.deepEqual(N.inbModelosAgrupados(l, "").map((g) => g.categoria), ["Pessoal", "Sem categoria"]); assert.deepEqual(N.inbModelosAgrupados(l, "boleto").map((g) => g.modelos[0].id), ["m3abc"]);
  const r = N.inbModeloAplicar("Olá {nome} ({email}), hoje {data}. Assunto: {assunto}. De {minha_conta}. {outra}", { nome: "Ana Souza", email: "ANA@a.com", agora: new Date(2026, 11, 19), assunto: "Re: aluguel", conta: "eu@x.com" });
  assert.equal(r.texto, "Olá Ana Souza (ana@a.com), hoje 19/12/2026. Assunto: Re: aluguel. De eu@x.com. {outra}"); assert.deepEqual(r.faltam, []);
  const f = N.inbModeloAplicar("Oi {primeiro_nome}, {nome}", { nome: "ana@a.com" }); assert.equal(f.texto, "Oi [primeiro_nome], [nome]", "endereço não vira nome"); assert.deepEqual(f.faltam, ["primeiro_nome", "nome"]);
  assert.ok(N.inbModeloValidar({ titulo: "", texto: "" }).titulo); assert.ok(N.inbModeloValidar({ titulo: "a", texto: "x".repeat(5001) }).texto); assert.deepEqual(N.inbModeloValidar({ titulo: "a", texto: "b" }), {});
});
test("assinatura por conta: sem a da conta vale a padrão; a de respostas é opcional; trocar a conta troca a assinatura só se ela estiver intacta", () => {
  const por = { [C_PES]: { nova: "Abraço,\nR.", resposta: "" }, [C_PRO]: { nova: "Att.,\nRayner Carvalho", resposta: "Att." }, "nao-uuid": { nova: "x" } };
  assert.deepEqual(Object.keys(N.inbAssinaturas(por)).sort(), [C_PES, C_PRO].sort());
  assert.equal(N.inbAssinaturaPara("Padrão", por, C_ANT, "novo"), "Padrão"); assert.equal(N.inbAssinaturaPara(undefined, {}, C_ANT, "novo"), N.inbAssinatura(undefined), "sem nada: a padrão de sempre");
  assert.equal(N.inbAssinaturaPara("Padrão", por, C_PES, "responder"), "Abraço,\nR.", "resposta vazia = a mesma das novas"); assert.equal(N.inbAssinaturaPara("Padrão", por, C_PRO, "responder"), "Att."); assert.equal(N.inbAssinaturaPara("Padrão", por, C_PRO, "novo"), "Att.,\nRayner Carvalho");
  assert.equal(N.inbTrocarAssinatura("\n\nAbraço,\nR.", "Abraço,\nR.", "Att."), "\n\nAtt.");
  assert.equal(N.inbTrocarAssinatura("Oi Ana\n\nAbraço,\nR.\n\n> citado", "Abraço,\nR.", "Att."), "Oi Ana\n\nAtt.\n\n> citado");
  assert.equal(N.inbTrocarAssinatura("Oi Ana\n\nAbraço editado", "Abraço,\nR.", "Att."), "Oi Ana\n\nAbraço editado", "assinatura mexida: não troca");
  assert.equal(N.inbTrocarAssinatura("Oi\n\nAbraço,\nR.", "Abraço,\nR.", ""), "Oi", "conta sem assinatura: tira"); assert.equal(N.inbTrocarAssinatura("Oi", "", "Att."), "Oi\n\nAtt.");
});

/* ---------- núcleo: IA ---------- */
test("IA (site): texto enviado sem citações nem links longos, da mais antiga à mais nova e com teto; chave do cache por mensagem, conversa e tom; formatos conferidos", () => {
  const t = N.inbIaTexto([{ de: "Ana <ana@a.com>", data: "1", assunto: "A \"x\"", texto: "Oi\n> citado antigo\nveja https://exemplo.com/" + "a".repeat(60) + " ok" }, { de: "Eu", data: "2", assunto: "Re: A", texto: "Resposta" }]);
  assert.ok(t.indexOf("Oi") < t.indexOf("Resposta"), "da mais antiga à mais nova"); assert.ok(!/citado antigo/.test(t)); assert.match(t, /veja \[link\] ok/); assert.match(t, /<msg de="Ana <ana@a.com>" data="1" assunto="A 'x'">/);
  assert.ok(N.inbIaTexto([{ texto: "a".repeat(9000) }, { texto: "b".repeat(9000) }]).length <= N.INB_IA_TEXTO_MAX + 10, "teto do texto");
  const id = MSG(1).id; assert.equal(N.inbIaRef([id]), id); assert.match(N.inbIaRef([MSG(2).id, id]), /^c-[0-9a-f]{16}$/); assert.equal(N.inbIaRef([id, MSG(2).id]), N.inbIaRef([MSG(2).id, id]), "a ordem não importa");
  assert.equal(N.inbIaRef([id], "formal"), id + ":formal"); assert.equal(N.inbIaRef([]), null);
  assert.deepEqual(N.inbIaPrefs(undefined), { resumo: true, extrair: true, resposta: true, prioridade: true, busca: true }); assert.deepEqual(N.inbIaPrefs({ extrair: false }), { resumo: true, extrair: false, resposta: true, prioridade: true, busca: true });
  assert.equal(N.inbIaResumoOk({ resumo: " " }), null); assert.deepEqual(N.inbIaResumoOk({ resumo: "Pedido de reunião.", pontos: ["a", "", 3] }).pontos, ["a", "3"]);
  const it = N.inbIaExtracaoOk({ itens: [{ tipo: "conta", titulo: "Boleto", data: "2026-12-20", hora: "25:00", valor: 1234.5, codigo: "123", trecho: "vence dia 20", conferido: true }, { tipo: "??", titulo: "x" }, { titulo: "" }] });
  assert.equal(it.length, 2); assert.equal(it[0].hora, null); assert.equal(it[0].conferido, true); assert.equal(it[1].tipo, "outro"); assert.equal(it[1].conferido, false);
  const cap = N.inbIaTextoCaptura(it[0], { assunto: "Boleto de dezembro", remetente: "Banco", recebida: "2026-12-10T10:00:00Z" });
  assert.match(cap, /^Cobrança ou vencimento: Boleto\nData: 20\/12\/2026\nValor: R\$ 1234,50\nCódigo: 123\n\nOrigem: e-mail "Boleto de dezembro" de Banco \(10\/12\/2026\)\nTrecho: "vence dia 20"$/);
  assert.equal(N.inbIaRespostaOk({ resposta: "" }), null); assert.deepEqual(N.inbIaRespostaOk({ resposta: "Olá, Ana.", conferir: ["data"] }), { resposta: "Olá, Ana.", conferir: ["data"] });
});

/* ---------- ações da rac-ia ---------- */
test("ações inbox.*: Haiku, só dono, só REAL (sem demonstração), módulo inbox, sem imagens; o e-mail entra como dado", () => {
  for (const id of ["inbox.resumo", "inbox.extrair", "inbox.resposta"]) {
    const a = ACOES[id]; assert.ok(a, id); assert.equal(a.modelo, "claude-haiku-5-5"); assert.deepEqual(a.papeis, ["dono"]); assert.equal(a.real, true); assert.equal(a.modulo, "inbox"); assert.equal(a.imagensMax, 0);
    assert.ok(a.maxTokens <= 1500 && a.textoMax <= 12500, id); assert.equal(temDemo(id), false, id + " sem demonstração");
    assert.match(a.sistema, /não invente fatos/); assert.match(a.sistema, /Não escreva links/);
  }
  const p = montarPedido(ACOES["inbox.resumo"], { texto: "<msg de=\"a\">oi</msg>", imagens: [] }, { alcance: "mensagem" }); assert.match(p.conteudo[0].text, /<dados>/);
});
test("inbox.resumo e inbox.resposta: contexto obrigatório; número do rascunho que não está no e-mail vira ponto a conferir (não recusa)", () => {
  const r = ACOES["inbox.resumo"].validar;
  assert.equal(r({ resumo: "Ana pede a reunião na sexta.", pontos: ["a"], decisoes: [], pendencias: [], perguntas: [] }, { alcance: "outro" }).ok, false);
  const ok = r({ resumo: "Ana pede a reunião na sexta em https://x.com.", pontos: ["a", "b", "c", "d", "e", "f"], decisoes: [], pendencias: ["responder"], perguntas: [] }, { alcance: "conversa" });
  assert.equal(ok.ok, true); assert.equal(ok.resultado.pontos.length, 5); assert.ok(!/https?:/.test(ok.resultado.resumo));
  assert.equal(r({ resumo: "curto", pontos: [] }, { alcance: "mensagem" }).ok, false);
  const v = ACOES["inbox.resposta"].validar, e = { texto: "<msg>O aluguel é R$ 1.500,00 e vence dia 10.</msg>", imagens: [] };
  assert.equal(v({ resposta: "Olá, tudo certo.", conferir: [] }, { tom: "bravo" }, e).ok, false, "tom inválido");
  const s = v({ resposta: "Olá! Confirmo o valor de R$ 1.500,00 e pago R$ 1.800 no dia 10 de 2026.", conferir: [] }, { tom: "cordial", instrucao: "" }, e);
  assert.equal(s.ok, true); assert.deepEqual(s.resultado.conferir, ["Confira: 1800 não aparece na conversa."]);
  assert.deepEqual(v({ resposta: "Olá! Pago R$ 1.800 amanhã.", conferir: [] }, { tom: "curta", instrucao: "pagar 1800" }, e).resultado.conferir, [], "número da instrução do dono vale");
});
test("inbox.extrair: valor que não está no e-mail sai (com aviso); trecho que não está no e-mail fica marcado para conferir; data só de calendário", () => {
  const v = ACOES["inbox.extrair"].validar, e = { texto: "<msg>Seu boleto de R$ 1.234,56 vence em 20/12. Protocolo 998877.</msg>", imagens: [] };
  assert.equal(v({ itens: [] }, { data: "hoje" }, e).ok, false);
  const r = v({ itens: [{ tipo: "conta", titulo: "Boleto", data: "2026-12-20", hora: null, valor: 1234.56, codigo: null, trecho: "Seu boleto de R$ 1.234,56 vence em 20/12." },
    { tipo: "conta", titulo: "Multa", data: "2026-02-30", hora: null, valor: 99.9, codigo: null, trecho: "multa de 99,90" }, { tipo: "protocolo", titulo: "Protocolo", data: null, hora: null, valor: null, codigo: "998877", trecho: "Protocolo 998877" }] }, { data: "2026-12-19" }, e);
  assert.equal(r.ok, true); const [a, b, c] = r.resultado.itens;
  assert.equal(a.valor, 1234.56); assert.equal(a.conferido, true); assert.equal(b.valor, null); assert.equal(b.data, null, "30/02 não existe"); assert.equal(b.conferido, false); assert.equal(c.conferido, true);
  assert.match(r.avisos.join(" "), /valor 99\.9 não aparece no e-mail/);
});
test("código: a IA do Inbox só passa por racIA, só no clique, e o site nunca grava resultado DEMO; a extração só vira registro pelo Guardar (capCriar)", () => {
  const js = lerArq("js/inbox.js").replace(/\/\*[\s\S]*?\*\//g, ""), ia = js.slice(js.indexOf("function inboxIaPedir"), js.indexOf("function inboxIaBarra"));
  assert.ok(!/anthropic|api\.anthropic|x-api-key/i.test(lerArq("js/inbox.js")), "nada fala com a Anthropic");
  assert.match(ia, /racIA\("inbox","inbox\."\+acao/); assert.match(ia, /x\.modo==="REAL"&&res&&!res\._demo&&x\.id/, "só REAL é aceito e guardado");
  assert.ok(ia.indexOf('from("inbox_ia").insert') > ia.indexOf("x.modo===\"REAL\""), "guarda depois de conferir");
  const rev = js.slice(js.indexOf("function inboxIaRevisar"), js.indexOf("function inboxIaRespostaForm")); assert.match(rev, /gua\.onclick=function\(\)\{[\s\S]*capCriar\(/, "só o clique em Guardar cria o item");
  assert.ok(!/setInterval|inboxIaPedir\([^)]*\)\s*;\s*\}\s*,\s*\d/.test(ia), "nada se repete sozinho");
});

/* ---------- migration 100 no Postgres (PGlite) ---------- */
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const pular = !PGlite;
test("no CI o PGlite está instalado (Inbox Lote 3)", () => { if (process.env.CI) assert.ok(PGlite, "sem PGlite no CI"); });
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
  /* ia_config e ia_uso como na produção de 19/12/2026 (lido por SELECT), só com as colunas que a 099 e a 100 usam */
  await db.exec(`
    insert into public.membros (membro, dono) values ('${F}', '${R}');
    create table public.ia_config (dono uuid primary key, modo text not null, acoes_reais text[] not null default '{}', acoes_reais_casa text[] not null default '{}',
      limites_modulo_usd jsonb not null default '{}', limite_brl numeric not null default 50, atualizado_em timestamptz,
      constraint ia_config_acoes_reais_casa_liberadas check (acoes_reais_casa <@ acoes_reais));
    insert into public.ia_config (dono, modo, acoes_reais, acoes_reais_casa, limites_modulo_usd) values ('${R}', 'REAL',
      array['newsletter.resumo','hoje.analise','fiscal.nota','saude.resumo','sinais.explicar','compras.explicar','abastecimento.interpretar'], array['fiscal.nota','compras.explicar','abastecimento.interpretar'], '{"sinais":5}');
    create table public.ia_uso (id uuid primary key default gen_random_uuid(), dono uuid, user_id uuid, acao text, estado text, idempotencia text);
  `);
  await db.exec(ler("supabase/099_saude_ia.sql"));
  return db;
}
async function como(db, uid, sql, params = []) {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: "authenticated", aal: "aal2" })]);
  await db.exec("set role authenticated");
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const tenta = async (f) => { try { await f(); return null; } catch (e) { return String(e.message || e); } };

test("100: liga as três ações só para o dono, teto de US$ 5 do Inbox e não mexe no resto; roda de novo sem erro", { skip: pular }, async () => {
  const db = await banco(), sql = ler("supabase/100_inbox_ia.sql");
  await db.exec(sql); await db.exec(sql);
  const c = (await db.query("select * from public.ia_config")).rows[0];
  for (const a of ["inbox.resumo", "inbox.extrair", "inbox.resposta", "saude.dia"]) assert.equal(c.acoes_reais.filter((x) => x === a).length, 1, a + " uma vez só");
  assert.deepEqual(c.acoes_reais_casa, ["fiscal.nota", "compras.explicar", "abastecimento.interpretar"]); assert.deepEqual(c.limites_modulo_usd, { sinais: 5, saude: 5, inbox: 5 }); assert.equal(Number(c.limite_brl), 50);
  assert.match(await tenta(() => db.exec("update public.ia_config set acoes_reais_casa = array_append(acoes_reais_casa, 'inbox.resumo')")), /ia_config_inbox_so_dono/, "a casa nunca");
  assert.match(await tenta(() => db.exec("update public.ia_config set acoes_reais = array_append(acoes_reais, 'inbox.outra')")), /ia_config_acoes_reais_permitidas/);
});
test("100: inbox_ia só aceita com chamada REAL concluída da mesma ação e chave; não se altera; a casa e o anon não veem", { skip: pular }, async () => {
  const db = await banco(); await db.exec(ler("supabase/100_inbox_ia.sql"));
  const uso = async (acao, chave, estado = "concluido", user = R) => (await db.query("insert into public.ia_uso (dono, user_id, acao, estado, idempotencia) values ($1,$2,$3,$4,$5) returning id", [R, user, acao, estado, chave])).rows[0].id;
  const ins = (uid, tipo, ref, id, chave) => como(db, uid, "insert into public.inbox_ia (tipo, ref, resultado, modelo, ia_uso_id, chave) values ($1,$2,'{\"resumo\":\"x\"}','claude-haiku-5-5',$3,$4)", [tipo, ref, id, chave]);
  const ref = MSG(1).id, k1 = "chave-resumo-0001", u1 = await uso("inbox.resumo", k1);
  await ins(R, "resumo", ref, u1, k1);
  assert.match(await tenta(() => ins(R, "resumo", "c-0011223344556677", u1, "chave-outra-0001")), /sem chamada REAL concluída/, "chave diferente");
  const k2 = "chave-extrair-0001", u2 = await uso("inbox.extrair", k2); assert.match(await tenta(() => ins(R, "resumo", "c-aa", u2, k2)), /sem chamada REAL concluída/, "ação diferente");
  const k3 = "chave-incerta-0001", u3 = await uso("inbox.resposta", k3, "incerto"); assert.match(await tenta(() => ins(R, "resposta", ref + ":cordial", u3, k3)), /sem chamada REAL concluída/, "não concluída");
  await ins(R, "extrair", ref, u2, k2);
  assert.match(await tenta(() => db.exec("update public.inbox_ia set modelo = 'outro-modelo'")), /não se altera/);
  assert.match(await tenta(() => ins(R, "resumo", "ref com espaço", u1, k1)), /inbox_ia_ref_check|violates check/);
  assert.equal((await como(db, R, "select tipo from public.inbox_ia")).length, 2); assert.equal((await como(db, F, "select tipo from public.inbox_ia")).length, 0, "a casa não vê");
  const kf = "chave-casa-00001", uf = await uso("inbox.resumo", kf, "concluido", F); assert.ok(await tenta(() => ins(F, "resumo", "c-ff", uf, kf)), "a casa não grava");
  await como(db, R, "delete from public.inbox_ia where tipo = 'resumo'"); assert.equal((await como(db, R, "select tipo from public.inbox_ia")).length, 1, "gerar de novo apaga a análise antiga");
  assert.match(await tenta(() => db.exec("set role anon").then(() => db.query("select * from public.inbox_ia")).finally(() => db.exec("reset role"))), /permission denied/, "anon sem acesso");
  const pol = (await db.query("select policyname, permissive from pg_policies where tablename = 'inbox_ia' order by policyname")).rows; assert.deepEqual(pol.map((p) => [p.policyname, p.permissive]), [["mfa", "RESTRICTIVE"], ["so o dono", "PERMISSIVE"]]);
});

/* ---------- tela ---------- */
const LER_OK = (texto) => (n, o) => o.body.operacao === "ler_mensagem" ? ok({ mensagem: { texto: texto || "Oi Rayner, o boleto de R$ 350,00 vence em 20/12.", formato: "texto", truncado: false, anexos: [] } }) : o.body.operacao === "buscar_mensagens" ? ok({ ids: [] }) : ok({});
function comIA(a, { resposta, guardada = null } = {}) {
  const ia = { pedidos: [], inserts: [], deletes: 0, leituras: 0 }, orig = a.ctx.SB.from;
  a.ctx.SB.from = (t) => {
    if (t !== "inbox_ia") return orig(t);
    const q = { select() { return q; }, eq() { return q; }, limit() { return q; }, insert(l) { ia.inserts.push(l); q._w = 1; return q; }, delete() { ia.deletes++; q._w = 1; return q; },
      then(ok2, er) { if (!q._w) ia.leituras++; const linha = !q._w && guardada ? guardada() : null; return Promise.resolve({ data: q._w ? [] : (linha ? [linha] : []), error: null }).then(ok2, er); } };
    return q;
  };
  a.ctx.iaNovaChave = () => "chave-teste-" + String(ia.pedidos.length + 1).padStart(4, "0");
  a.ctx.racIA = (modulo, acao, entrada, contexto, chave) => { ia.pedidos.push({ modulo, acao, entrada, contexto, chave }); return Promise.resolve(resposta ? resposta(acao, contexto) : { ok: true, modo: "REAL", id: "99999999-9999-4999-8999-999999999999", resultado: {}, consumo: { modelo: "claude-haiku-5-5", estimado_rac_usd: 0.0021 } }); };
  a.ctx.logErro = () => {}; a.capturas = []; a.ctx.capCriar = (o) => { a.capturas.push(o); return Promise.resolve({}); };
  return ia;
}
const REAL_IA = (resultado) => () => ({ ok: true, modo: "REAL", id: "99999999-9999-4999-8999-999999999999", resultado, consumo: { modelo: "claude-haiku-5-5", estimado_rac_usd: 0.0021 }, avisos: [] });

test("tela · Contatos: no menu, lista das mensagens, busca, editar (favorito, grupo, observação) grava só a preferência do dono; duplicados só com confirmação", async () => {
  const a = montarB(LER_OK()); a.dados.mensagens[0].remetente_nome = "Cliente Silva"; a.dados.mensagens.push(MSG(3, { conta_id: C_PES, pasta_id: P_PES, remetente_endereco: "cliente@outra.com", remetente_nome: "cliente silva" }));
  await a.abrir(); await assentar();
  const ir = todos(a.raiz).find((n) => n.attrs && n.attrs["data-vista"] === "contatos"); assert.ok(ir, "Contatos no menu"); ir.onclick(); await assentar();
  assert.match(texto(a.raiz), /Contatos/); const linhas = comClasse(a.raiz, "inb-ct-linha"); assert.ok(linhas.length >= 3);
  assert.ok(!todos(a.raiz).some((n) => n.attrs && n.attrs["data-contato"] === "pro@icloud.example"), "os seus endereços não são contatos");
  a.ctx.INBX.ctBusca = "empresa"; a.ctx.inboxDesenhar(); assert.deepEqual(comClasse(a.raiz, "inb-ct-linha").map((n) => n.attrs["data-contato"]), ["cliente@empresa.com"]);
  comClasse(a.raiz, "inb-ct-linha")[0].onclick(); const ed = comClasse(a.raiz, "inb-ct-editor")[0]; assert.ok(ed);
  const campo = (suf) => todos(ed).find((n) => n.attrs && n.attrs.id && n.attrs.id.endsWith(suf));
  campo("-grupo").value = "Trabalho"; campo("-nota").value = "Contrato até março"; campo("-fav").checked = true; botao(ed, "Salvar").onclick();
  assert.equal(a.grav.at(-1)[0], "inboxContatos"); assert.deepEqual(a.grav.at(-1)[1].contatos["cliente@empresa.com"], { nome: "Cliente Silva", ends: ["cliente@empresa.com"], fav: true, grupo: "Trabalho", nota: "Contrato até março", oculto: false });
  a.ctx.INBX.ctBusca = ""; a.ctx.inboxDesenhar(); assert.ok(comClasse(a.raiz, "inb-ct-dups")[0], "Cliente Silva com 2 endereços: marcado como possível duplicado");
  let perguntou = 0; a.ctx.window.confirm = () => { perguntou++; return false; }; botao(comClasse(a.raiz, "inb-ct-dups")[0], "Unir").onclick(); assert.equal(perguntou, 1); assert.equal(a.grav.at(-1)[1].distintos.length, 0, "sem confirmar, nada muda");
  assert.ok(!Object.values(a.grav.at(-1)[1].contatos).some((c) => c.ends.length > 1));
  botao(comClasse(a.raiz, "inb-ct-dups")[0], "São pessoas diferentes").onclick(); await assentar(); assert.equal(comClasse(a.raiz, "inb-ct-dups").length, 0);
  assert.deepEqual(a.gravacoes.filter((g) => /^inbox_/.test(g[0])), [], "nada vai às tabelas do Inbox nem ao provedor");
  assert.equal(a.ctx.inboxVoltar(), true); assert.equal(a.ctx.INBX.vista, null, "voltar fecha a tela");
});
test("tela · Modelos: criar com variáveis; no escrever, inserir troca as variáveis e põe o texto antes da assinatura; nada é enviado", async () => {
  const a = montarB(LER_OK()); await a.abrir(); await assentar();
  a.ctx.inboxAbrirVista("modelos"); assert.match(texto(a.raiz), /Nenhum modelo ainda/);
  botao(a.raiz, "Novo modelo").onclick(); botao(a.raiz, "Salvar modelo").onclick(); assert.match(texto(a.raiz), /Dê um título ao modelo/);
  const el = (id) => todos(a.raiz).find((n) => n.attrs && n.attrs.id === id);
  el("inb-md-titulo").value = "Confirmação"; el("inb-md-cat").value = "Trabalho"; el("inb-md-texto").value = "Olá {primeiro_nome}, confirmado para {data}."; botao(a.raiz, "Salvar modelo").onclick();
  const md = a.grav.at(-1); assert.equal(md[0], "inboxModelos"); assert.equal(md[1].length, 1); assert.equal(md[1][0].titulo, "Confirmação");
  a.ctx.PESSOAL.inboxAssinatura = "Abraço,\nR.";
  a.ctx.inboxFecharVista(); a.ctx.inboxCompor("novo"); const C = a.ctx.INBX.compor; C.para = "cliente@empresa.com"; await assentar();
  todos(a.raiz).find((n) => n.attrs && n.attrs["data-acao"] === "modelos").onclick();
  const opc = comClasse(a.raiz, "inb-md-opc")[0]; assert.ok(opc); opc.onclick();
  assert.match(C.texto, /^Olá Cliente, confirmado para \d{2}\/\d{2}\/\d{4}\.\n\nAbraço,\nR\.$/, "nome do contato, data de hoje e antes da assinatura");
  assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "enviar_mensagem").length, 0, "inserir nunca envia");
});
test("tela · assinatura por conta: a do Pessoal entra na mensagem nova; trocar o De para o Profissional troca a assinatura; resposta usa a de respostas da conta que recebeu", async () => {
  const a = montarB(LER_OK()); a.ctx.PESSOAL.inboxAssinatura = "Padrão"; a.ctx.PESSOAL.inboxAssinaturas = { [C_PES]: { nova: "Abraço,\nR.", resposta: "" }, [C_PRO]: { nova: "Att.,\nRayner Carvalho", resposta: "Att." } };
  await a.abrir(); await assentar();
  a.ctx.inboxCompor("novo"); let C = a.ctx.INBX.compor; assert.equal(C.conta_id, C_PES); assert.equal(C.texto, "\n\nAbraço,\nR.");
  a.ctx.inboxTrocarDe(a.ctx.INBX.contas.find((c) => c.id === C_PRO), true); assert.equal(C.texto, "\n\nAtt.,\nRayner Carvalho"); assert.equal(C.inicial, C.texto, "sem texto digitado: continua sem alterações");
  a.ctx.inboxTrocarDe(a.ctx.INBX.contas.find((c) => c.id === C_ANT), true); assert.equal(C.texto, "\n\nPadrão", "conta sem assinatura própria: a padrão");
  a.ctx.INBX.compor = null; a.ctx.inboxAbrirMsg(MSG(1).id); await assentar(); a.ctx.inboxCompor("responder", a.ctx.inboxLinhaPorId(MSG(1).id)); C = a.ctx.INBX.compor;
  assert.equal(C.conta_id, C_PRO); assert.match(C.texto, /^\n\nAtt\.\n/, "a de respostas da conta que recebeu");
  a.ctx.INBX.compor = null; a.ctx.inboxAbrirGerenciar(); assert.ok(comClasse(a.raiz, "inb-assin-conta").length === 3, "uma linha por conta em Gerenciar"); assert.ok(comClasse(a.raiz, "inb-gc-ia")[0], "cartão da IA");
});
test("tela · IA: Resumir chama racIA uma vez (Haiku, dono), mostra e guarda só REAL; de novo vem do cache sem custo; DEMO e teto não guardam; desligado some", async () => {
  const a = montarB(LER_OK()); await a.abrir(); await assentar();
  const ia = comIA(a, { resposta: (acao) => REAL_IA({ resumo: "O cliente cobra o boleto de R$ 350,00 até 20/12.", pontos: ["Boleto de R$ 350,00"], decisoes: [], pendencias: ["Pagar até 20/12"], perguntas: [] })() });
  a.ctx.inboxAbrirMsg(MSG(1).id); await assentar();
  const bar = comClasse(a.raiz, "inb-ia-barra")[0]; assert.ok(bar, "barra da IA na leitura"); assert.deepEqual(todos(bar).filter((n) => n.attrs && n.attrs["data-ia"]).map((n) => n.attrs["data-ia"]), ["resumo", "extrair", "resposta"], "conversa de uma mensagem só: sem Resumir conversa");
  assert.equal(ia.pedidos.length, 0, "nada roda sozinho");
  todos(bar).find((n) => n.attrs["data-ia"] === "resumo").onclick(); await assentar(); await assentar();
  assert.equal(ia.pedidos.length, 1); const p = ia.pedidos[0]; assert.equal(p.modulo, "inbox"); assert.equal(p.acao, "inbox.resumo"); assert.deepEqual(JSON.parse(JSON.stringify(p.contexto)), { alcance: "mensagem" }); assert.match(p.entrada.texto, /<msg de="Cliente <cliente@empresa.com>"/); assert.match(p.entrada.texto, /boleto de R\$ 350,00/);
  assert.match(texto(a.raiz), /O cliente cobra o boleto/); assert.match(texto(a.raiz), /Pendências/); assert.match(texto(a.raiz), /Custo estimado: US\$ 0\.0021/);
  assert.equal(ia.inserts.length, 1); assert.deepEqual([ia.inserts[0].tipo, ia.inserts[0].ref, ia.inserts[0].ia_uso_id, ia.inserts[0].chave], ["resumo", MSG(1).id, "99999999-9999-4999-8999-999999999999", p.chave]);
  /* abrir de novo: vem do cache (inbox_ia), sem nova chamada */
  const ia2 = comIA(a, { guardada: () => ({ resultado: { resumo: "Guardado antes.", pontos: [] }, criado: "2026-12-19T10:00:00Z" }) }); a.ctx.INBX.iaVer = null;
  a.ctx.inboxIaPedir(a.ctx.inboxLinhaPorId(MSG(1).id), "resumo", false); await assentar(); await assentar();
  assert.equal(ia2.pedidos.length, 0, "cache: sem custo"); assert.match(texto(a.raiz), /Guardado antes/); assert.match(texto(a.raiz), /sem custo novo/);
  /* DEMO / teto: mensagem clara, nada guardado */
  const ia3 = comIA(a, { resposta: () => ({ ok: false, versao: 1, modo: "REAL", erro: { codigo: "orcamento_esgotado", mensagem: "x" } }) });
  a.ctx.inboxIaPedir(a.ctx.inboxLinhaPorId(MSG(1).id), "extrair", false); await assentar(); await assentar(); assert.match(texto(a.raiz), /US\$ 5 por mês/); assert.equal(ia3.inserts.length, 0);
  const ia4 = comIA(a, { resposta: () => ({ ok: true, modo: "DEMO", resultado: { resumo: "Demonstração qualquer.", _demo: true } }) });
  a.ctx.inboxIaPedir(a.ctx.inboxLinhaPorId(MSG(1).id), "resumo_conv", false); await assentar(); await assentar(); assert.equal(ia4.inserts.length, 0, "DEMO nunca é guardado"); assert.ok(!/Demonstração qualquer/.test(texto(a.raiz)));
  a.ctx.PESSOAL.inboxIa = { resumo: false, extrair: false, resposta: true }; a.ctx.inboxDesenhar();
  assert.deepEqual(todos(comClasse(a.raiz, "inb-ia-barra")[0]).filter((n) => n.attrs && n.attrs["data-ia"]).map((n) => n.attrs["data-ia"]), ["resposta"], "o que foi desligado some");
});
test("tela · IA: extrair mostra a origem e marca o que não confere; Revisar e guardar só cria na Caixa de entrada no clique, com a origem", async () => {
  const a = montarB(LER_OK()); await a.abrir(); await assentar();
  comIA(a, { resposta: () => REAL_IA({ itens: [{ tipo: "conta", titulo: "Boleto", data: "2026-12-20", hora: null, valor: 350, codigo: null, trecho: "o boleto de R$ 350,00 vence em 20/12", conferido: true }, { tipo: "tarefa", titulo: "Ligar", data: null, hora: null, valor: null, codigo: null, trecho: "ligue amanhã", conferido: false }] })() });
  a.ctx.inboxAbrirMsg(MSG(1).id); await assentar(); a.ctx.inboxIaPedir(a.ctx.inboxLinhaPorId(MSG(1).id), "extrair", false); await assentar(); await assentar();
  const itens = comClasse(a.raiz, "inb-ia-item"); assert.equal(itens.length, 2); assert.match(texto(itens[0]), /No e-mail: “o boleto de R\$ 350,00 vence em 20\/12”/); assert.match(texto(itens[0]), /20\/12\/2026 · R\$ 350,00/);
  assert.equal(comClasse(itens[0], "inb-ia-alerta").length, 0); assert.equal(comClasse(itens[1], "inb-ia-alerta").length, 1, "trecho que não confere: alerta");
  assert.equal(a.capturas.length, 0); botao(itens[1], "Revisar e guardar").onclick();
  const rev = comClasse(a.raiz, "inb-ia-rev")[0]; assert.ok(rev); todos(rev).find((n) => n.tag === "input" && n.attrs.type === "text").value = "Ligar para o cliente";
  botao(rev, "Guardar na Caixa de entrada").onclick(); await assentar();
  assert.equal(a.capturas.length, 1); assert.equal(a.capturas[0].tipo, "tarefa"); assert.equal(a.capturas[0].origem, "app"); assert.match(a.capturas[0].texto, /^Tarefa: Ligar para o cliente\n\nOrigem: e-mail "Contrato de aluguel" de Cliente/);
  assert.match(texto(a.raiz), /✓ Guardado na Caixa de entrada/);
});
test("tela · IA: resposta sugerida com tom; Usar na resposta abre o Responder com o rascunho antes da assinatura e da citação; nada é enviado", async () => {
  const a = montarB(LER_OK()); a.ctx.PESSOAL.inboxAssinatura = "Abraço,\nR."; await a.abrir(); await assentar();
  const ia = comIA(a, { resposta: (acao, ctx) => REAL_IA({ resposta: "Olá! Recebi o boleto e pago até [confirmar data].", conferir: ["Data do pagamento"] })() });
  a.ctx.inboxAbrirMsg(MSG(1).id); await assentar();
  todos(comClasse(a.raiz, "inb-ia-barra")[0]).find((n) => n.attrs["data-ia"] === "resposta").onclick(); assert.equal(ia.pedidos.length, 0, "abrir o painel não chama a IA");
  botao(a.raiz, "Formal").onclick(); const ins = todos(a.raiz).find((n) => n.attrs && n.attrs.id === "inb-ia-instr"); ins.value = "aceitar e pedir o boleto"; ins.oninput();
  botao(a.raiz, "Gerar rascunho").onclick(); await assentar(); await assentar();
  assert.equal(ia.pedidos[0].acao, "inbox.resposta"); assert.deepEqual(JSON.parse(JSON.stringify(ia.pedidos[0].contexto)), { tom: "formal", instrucao: "aceitar e pedir o boleto", nome: "" });
  assert.match(ia.inserts[0].ref, /^c-[0-9a-f]{16}:formal$/, "com instrução: a chave do cache inclui a instrução");
  assert.match(texto(a.raiz), /Data do pagamento/); botao(a.raiz, "Usar na resposta").onclick(); await assentar();
  const C = a.ctx.INBX.compor; assert.equal(C.modo, "responder"); assert.match(C.texto, /^Olá! Recebi o boleto e pago até \[confirmar data\]\.\n\nAbraço,\nR\.\n/); assert.notEqual(C.texto, C.inicial, "Cancelar pergunta antes de descartar");
  assert.equal(a.chamadas.filter((c) => c[1].body.operacao === "enviar_mensagem").length, 0, "nunca envia sozinho");
});
