// Lote 4 da auditoria de 20/12/2026: as notas que chegam por e-mail aparecem sozinhas na Central Fiscal (XML lido no aparelho, PDF só com o toque, aviso sem anexo com atalho
// para o e-mail) e a Lista de compras dá baixa sozinha, com "Desfazer", quando a nota entra. Regras puras no núcleo; a tela (js/fiscal.js) num contexto simulado, sem rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");

test("lstBaixaDaNota: só itens a comprar, todas as palavras do item, a primeira palavra abre a descrição; plural e acento não importam; cada linha casa uma vez", () => {
  const lista = [
    { id: 1, tipo: "compra", item: "Leite" }, { id: 2, tipo: "compra", item: "Bananas" }, { id: 3, tipo: "compra", item: "Pão de forma" },
    { id: 4, tipo: "compra", item: "Leite zero" }, { id: 5, tipo: "tarefa", item: "Leite" }, { id: 6, tipo: "compra", item: "Café", feito: true },
    { id: 7, tipo: "compra", item: "Doce de leite" }, { id: 8, tipo: "compra", item: "Leite" }, { id: 9, tipo: "compra", item: "2" },
  ];
  const desc = ["DOCE DE LEITE 400G", "LEITE UHT INTEGRAL PIRACANJUBA 1L", "BANANA PRATA KG", "PAO DE FORMA PULLMAN 500G", "CAFE PILAO 500G"];
  const r = N.lstBaixaDaNota(lista, desc);
  assert.deepEqual(r.map((x) => [x.id, x.descricao]), [[1, "LEITE UHT INTEGRAL PIRACANJUBA 1L"], [2, "BANANA PRATA KG"], [3, "PAO DE FORMA PULLMAN 500G"], [7, "DOCE DE LEITE 400G"]]);
  assert.ok(!r.some((x) => x.id === 4), "Leite zero não é o leite integral (a palavra a mais impede)");
  assert.ok(!r.some((x) => x.id === 8), "a mesma linha da nota não dá baixa em dois itens");
  assert.deepEqual(N.lstBaixaDaNota([], desc), []); assert.deepEqual(N.lstBaixaDaNota(lista, []), []);
});

test("fxeEhNota e fxeAnexos: assunto com cara de nota (sem confundir 'conferência'), XML e PDF separados, imagem embutida fora", () => {
  assert.equal(N.fxeEhNota({ assunto: "A NF-e da compra #123 já está disponível" }), true);
  assert.equal(N.fxeEhNota({ assunto: "O Rastreio do seu Pedido e sua Nota Fiscal - DANFE - XML" }), true);
  assert.equal(N.fxeEhNota({ assunto: "PR run failed: conferência de testes" }), false);
  assert.equal(N.fxeEhNota({ assunto: "Promoção de fim de ano" }), false);
  const a = N.fxeAnexos([{ nome: "35261.XML", tipo: "application/octet-stream" }, { nome: "danfe.pdf", tipo: "application/pdf" }, { nome: "logo.png", tipo: "image/png", inline: true }, { nome: "x.txt", tipo: "text/plain" }]);
  assert.deepEqual([a.xml.map((x) => x.nome), a.pdf.map((x) => x.nome)], [["35261.XML"], ["danfe.pdf"]]);
});

/* ---------- a tela, num contexto simulado ---------- */
function ambiente({ msgs = [], anexos = {}, lista = [], feitos = [] } = {}) {
  const el = (tag, attrs, ...kids) => { const e = { tag, attrs: { ...(attrs || {}) }, children: [], hidden: !!(attrs && "hidden" in attrs), textContent: (attrs && attrs.text) || "", className: (attrs && attrs.class) || "", disabled: false };
    const add = (k) => { if (Array.isArray(k)) k.forEach(add); else if (k != null && k !== false) { if (typeof k === "object") k.parentNode = e; e.children.push(k); } }; kids.forEach(add);
    e.appendChild = (c) => { c.parentNode = e; e.children.push(c); return c; }; e.removeChild = (c) => { e.children.splice(e.children.indexOf(c), 1); }; return e; };
  const texto = (e) => (e == null ? "" : typeof e === "string" ? e : [e.hidden ? "" : e.textContent, ...(e.children || []).map(texto)].filter(Boolean).join(" "));
  const db = { lista: lista.map((x) => ({ ...x })), escritas: [], chamadas: [] };
  const SB = { from(t) { const st = { t, f: [], op: "select" }, q = { select: () => q, eq: (c, v) => { st.f.push([c, v]); return q; }, gte: () => q, order: () => q, limit: () => q, in: (c, v) => { st.f.push(["in:" + c, v]); return q; },
      update: (p) => { st.op = "update"; st.p = p; return q; },
      then: (ok, no) => { const casa = (r) => st.f.every(([c, v]) => (c.startsWith("in:") ? v.includes(r[c.slice(3)]) : r[c] === v));
        if (t === "inbox_mensagens_ref") return Promise.resolve({ data: msgs, error: null }).then(ok, no);
        if (t === "lista" && st.op === "select") return Promise.resolve({ data: db.lista.filter(casa).map((x) => ({ ...x })), error: null }).then(ok, no);
        if (t === "lista" && st.op === "update") { db.escritas.push(JSON.stringify(st.p) + " " + JSON.stringify(st.f)); db.lista.filter(casa).forEach((r) => Object.assign(r, st.p)); return Promise.resolve({ data: null, error: null }).then(ok, no); }
        return Promise.resolve({ data: [], error: null }).then(ok, no); } }; return q; } };
  const PESSOAL = { fiscalEmail: { feitos } }, filas = [];
  const ctx = vm.createContext({ NUCLEO: N, SB, PESSOAL, h: el, console, Promise, JSON, Object, Array, String, Date, Math, Number, Uint8Array, File, atob, setTimeout, crypto,
    sbOk: (r) => { if (r.error) throw new Error(r.error.message); return r.data; }, logErro() {}, precisa: () => Promise.resolve(), dataBR: (d) => d.split("-").reverse().join("/"),
    pessoalGravar: (k, v) => { PESSOAL[k] = v; }, hojeISO: () => "2026-12-20", brl: (v) => "R$ " + v, rkRecolher: (t, r, f) => el("details", null, el("summary", { text: t }), f),
    inboxChamar: (op, e) => { db.chamadas.push(op + ":" + e.uid); if (op === "ler_mensagem") return Promise.resolve({ ok: true, anexos: anexos[e.uid] || [] });
      if (op === "baixar_anexo") return Promise.resolve({ ok: true, nome: "x", tipo: "application/octet-stream", base64: Buffer.from("<nfeProc/>").toString("base64") }); return Promise.resolve({ ok: false, erro: "x" }); } });
  vm.runInContext(ler("js/fiscal.js"), ctx); vm.runInContext(ler("js/fiscal-email.js"), ctx);
  ctx.fxFila = (files) => { filas.push(files.map((f) => f.name + "|" + f.type)); return Promise.resolve([]); };
  return { ctx, db, texto, PESSOAL, filas };
}
const espera = () => new Promise((r) => setTimeout(r, 30));
const M = (id, uid, assunto, anexo) => ({ id, conta_id: "c1", pasta_id: "p1", uid, recebida_em: "2026-12-15T10:00:00Z", assunto, remetente_nome: "Loja", anexo_provavel: anexo });

test("Central Fiscal · e-mail: XML é baixado e vai sozinho para a leitura; PDF espera o toque; sem anexo vira atalho para o e-mail; o resolvido não volta", async () => {
  const a = ambiente({ msgs: [M("m1", 11, "Sua Nota Fiscal - DANFE - XML", true), M("m2", 12, "NF-e do pedido 9 foi emitida", false), M("m3", 13, "Nota fiscal em PDF", true), M("m4", 14, "Promoção", true), M("m5", 15, "NF-e antiga", false)],
    anexos: { 11: [{ parte: "2", nome: "35261.xml", tipo: "application/xml", tamanho: 9 }, { parte: "3", nome: "danfe.pdf", tipo: "application/pdf", tamanho: 9 }], 13: [{ parte: "2", nome: "danfe.pdf", tipo: "application/pdf", tamanho: 9 }] }, feitos: ["m5"] });
  const corpo = { children: [] }, box = a.ctx.fxEmailPainel(corpo, {}); await espera(); await espera();
  const t = a.texto(box);
  assert.equal(box.hidden, false); assert.match(t, /Notas que chegaram por e-mail/);
  assert.equal(JSON.stringify(a.filas), JSON.stringify([["35261.xml|text/xml"]]), "só o XML foi para a leitura, sozinho");
  assert.match(t, /XML da nota lido/); assert.match(t, /Ler o PDF com a IA/); assert.match(t, /Sem anexo: a loja mandou só o aviso/);
  assert.doesNotMatch(t, /Promoção|NF-e antiga/, "nem e-mail sem cara de nota nem o já resolvido");
  assert.ok(!a.db.chamadas.includes("ler_mensagem:12"), "sem anexo não pede o e-mail ao servidor");
  assert.ok(!a.db.chamadas.some((c) => c.startsWith("baixar_anexo:13")), "o PDF só é baixado com o toque (a IA custa)");
  assert.deepEqual(a.db.escritas, [], "nada gravado sem o Estou de acordo");
  /* gravar (ou ver que já existia) marca o e-mail como resolvido */
  a.ctx.fxeResolvido({ arquivo: { name: "35261.xml" } }); assert.equal(JSON.stringify(a.PESSOAL.fiscalEmail.feitos), JSON.stringify(["m5", "m1"]));
});

test("Central Fiscal · Não dar entrada: a nota do e-mail some, fica guardada em Sem entrada, não volta por outro e-mail com a mesma chave e pode ser trazida de volta", async () => {
  const a = ambiente({ msgs: [M("m1", 11, "Sua Nota Fiscal - XML", true), M("m2", 12, "NF-e do pedido 9 foi emitida", false)], anexos: { 11: [{ parte: "2", nome: "n1.xml", tipo: "text/xml", tamanho: 9 }] } });
  const achar = (e, t, l = []) => { if (e && e.tag === "button" && e.textContent === t) l.push(e); for (const c of (e && e.children) || []) achar(c, t, l); return l; };
  const box = a.ctx.fxEmailPainel({ children: [] }, {}); await espera(); await espera(); const li = a.ctx.FXE.li;
  assert.equal(achar(li.m2, "Não dar entrada").length, 1); achar(li.m2, "Não dar entrada")[0].onclick();
  assert.equal(li.m2.hidden, true); assert.equal(li.m1.hidden, false); assert.match(a.texto(box), /Sem entrada \(1\)/); assert.equal(JSON.stringify(a.PESSOAL.fiscalEmail.feitos), '["m2"]');
  /* no cartão da nota lida (veio do e-mail m1) */
  const r = { arquivo: { name: "n1.xml" }, nota: { chave: "CHAVE1", emitente: { nome: "Loja Fictícia" }, valores: { total: 197.5 }, itens: [] } };
  assert.equal(a.ctx.fxeDispensar(r), true); assert.equal(li.m1.hidden, true); assert.deepEqual(a.db.escritas, [], "nada gravado na Central");
  assert.equal(JSON.stringify(a.PESSOAL.fiscalEmail.dispensadas[1]), JSON.stringify({ id: "m1", chave: "CHAVE1", t: "Loja Fictícia", v: 197.5, em: "2026-12-20" }));
  a.ctx.FXE.arq["copia.xml"] = "m9"; assert.equal(a.ctx.fxeJaDispensada({ arquivo: { name: "copia.xml" }, nota: r.nota }), true, "a mesma nota noutro e-mail também sai");
  assert.equal(a.ctx.fxeJaDispensada({ arquivo: { name: "manual.xml" }, nota: r.nota }), false, "arquivo escolhido à mão: a pessoa quer ver a nota");
  a.ctx.fxeVoltar(r); assert.equal(li.m1.hidden, false); assert.deepEqual([...a.PESSOAL.fiscalEmail.feitos], ["m2"], "trazer de volta desfaz as duas cópias");
  assert.equal(a.ctx.fxeDispensar({ arquivo: { name: "manual.xml" }, nota: r.nota }), false, "arquivo escolhido à mão só sai da tela");
});

test("Central Fiscal · e-mail: sem nota no e-mail o quadro nem aparece; a pessoa já lendo outras notas não é atropelada", async () => {
  const a = ambiente({ msgs: [M("m4", 14, "Promoção", true)] }); const box = a.ctx.fxEmailPainel({ children: [] }, {}); await espera();
  assert.equal(box.hidden, true);
  const b = ambiente({ msgs: [M("m1", 11, "Nota Fiscal", true)], anexos: { 11: [{ parte: "2", nome: "n.xml", tipo: "text/xml", tamanho: 9 }] } });
  const box2 = b.ctx.fxEmailPainel({ children: [{}] }, {}); await espera(); await espera();
  assert.deepEqual(b.filas, []); assert.match(b.texto(box2), /Ver a nota do e-mail/);
});

test("Lista dá baixa quando a nota entra, só no que a nota comprou, e Desfazer volta tudo", async () => {
  const a = ambiente({ lista: [{ id: 1, tipo: "compra", item: "Leite", feito: false }, { id: 2, tipo: "compra", item: "Sabão em pó", feito: false }, { id: 3, tipo: "compra", item: "Banana", feito: false }, { id: 4, tipo: "tarefa", item: "Leite", feito: false }] });
  const box = a.ctx.fxBaixaLista({ itens: [{ descricao: "LEITE UHT INTEGRAL 1L" }, { descricao: "BANANA NANICA KG" }, { descricao: "ARROZ 5KG" }] }); await espera();
  assert.equal(box.hidden, false); assert.match(a.texto(box), /Leite, Banana foram marcados como comprados/);
  assert.deepEqual(a.db.lista.filter((x) => x.feito).map((x) => x.id), [1, 3]);
  const des = (function achar(e) { if (e && e.tag === "button" && e.textContent === "Desfazer") return e; for (const c of (e && e.children) || []) { const r = achar(c); if (r) return r; } return null; })(box);
  des.onclick(); await espera();
  assert.deepEqual(a.db.lista.filter((x) => x.feito).map((x) => x.id), []); assert.match(a.texto(box), /voltaram para a Lista/);
  const b = ambiente({ lista: [{ id: 1, tipo: "compra", item: "Café", feito: false }] }); const nada = b.ctx.fxBaixaLista({ itens: [{ descricao: "ARROZ 5KG" }] }); await espera();
  assert.equal(nada.hidden, true); assert.deepEqual(b.db.escritas, [], "nada a dar baixa: nada é escrito");
});

test("código: o quadro do e-mail é só do dono e a baixa da Lista acontece depois do Estou de acordo, nunca antes", () => {
  const fx = ler("js/fiscal.js"), src = ler("js/fiscal-email.js").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(fx, /precisa\(\["fiscal-email"\]\)\.then\(function\(\)\{fxeMontar\(root,corpo,st\)\}/); assert.match(src, /function fxeMontar\(root,corpo,st\)\{if\(typeof isOwner==="function"&&isOwner\(\)/, "o quadro do e-mail é só do dono");
  assert.match(fx, /\.then\(function\(x\)\{[\s\S]*?r\.confirmado=[\s\S]*?fxePosGravar\(r,n,novo\)/, "a baixa vem junto do resultado gravado (depois do Estou de acordo)");
  assert.match(src, /function fxePosGravar\(r,n,novo\)\{fxeResolvido\(r\);novo\.appendChild\(fxBaixaLista\(n\)\);/); assert.match(src, /garDaNota\(gar,id\)/, "Lote 6: a nota confirmada oferece guardar a garantia, só com o toque");
  assert.doesNotMatch(src, /racIA|rac-ia|fxRpc|nota_fiscal_|fxSalvar|\.insert\(|\.delete\(|\.upsert\(/, "o módulo nunca grava nota nem chama IA sozinho");
  assert.deepEqual([...new Set([...src.matchAll(/SB\.from\("([a-z_]+)"\)/g)].map((m) => m[1]))].sort(), ["inbox_mensagens_ref", "lista"], "lê o Inbox e a Lista; escreve só a Lista");
});
