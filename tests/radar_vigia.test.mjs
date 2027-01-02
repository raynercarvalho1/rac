// Radar de Preços · vigia de preços (docs/radar.md, "Vigia de preços"; pedido do dono em 02/01/2027): leitura do catálogo do Confiança e das promoções do Atacadão e do Sam's Club
// (varredura.ts), a varredura em fatias com banco falso, a comparação com o que a casa compra, o aviso de mudança e o resumo das 8h, as migrations 124/125 (texto e Postgres de
// verdade no PGlite) e a tela Mudanças no iPhone 16 Pro Max (440 × 956). Dados fictícios; nenhuma chamada de rede real nem de IA.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import "../nucleo.js";
import * as C from "../supabase/functions/radar/catalogo.ts";
import * as V from "../supabase/functions/radar/varredura.ts";
import { resumoDoDono } from "../supabase/functions/radar/consulta.ts";
import { lerJson } from "../supabase/functions/radar/ssrf.ts";
import { pular, abrirApp } from "./_app_simulado.mjs";

const N = globalThis.RACnucleo;
const ler = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const semComent = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/--.*$/gm, "");
const S124 = ler("supabase/124_radar_vigia.sql"), S125 = ler("supabase/125_radar_vigia_agenda.sql");
const T0 = Date.parse("2027-01-10T08:00:00Z"), DIA = "2027-01-10", CONF = V.LOJAS_VIGIA[0], ATA = V.LOJAS_VIGIA[1];
/* produto no formato da API pública do site do Confiança */
const conf = (id, nome, preco, o = {}) => ({ id, displayName: nome, brand: o.marca ?? null, route: o.rota ?? "/p/x/" + id, active: o.ativo ?? true, x_unitOfMeasurement: o.un ?? "KG", x_ProductWeightLiteracy: o.peso ?? "0.5",
  childSKUs: [{ barcode: o.ean ?? "", active: true, x_activeConfiancaSorocaba: o.sorocaba ?? true, listPrices: { DefaultPriceListSorocaba: preco, ClubPriceListSorocaba: preco }, salePrices: { DefaultPriceListSorocaba: o.promo ?? null, ClubPriceListSorocaba: o.clube ?? null } }] });
const vtex = (id, nome, preco, de, o = {}) => ({ productId: id, productName: nome, brand: "", linkText: "x-" + id, items: [{ ean: o.ean ?? "", measurementUnit: o.un ?? "un", unitMultiplier: 1, sellers: [{ sellerId: "1", sellerDefault: true, commertialOffer: { Price: preco, ListPrice: de, AvailableQuantity: 5 } }] }] });
const item = (o) => Object.assign({ id: "i1", nome: "Café Exemplo Tradicional 500g", medida_valor: 500, medida_unidade: "g", qtd_embalagem: null, venda_por_kg: false, prioridade_sugerida: "baixa", gtin: null, removido_em: null, ativo: true, preco_alvo: null }, o);

/* ---------------- leitura das páginas ---------------- */
test("Confiança: promoção vale como preço, Clube só quando é menor, EAN de verdade, produto de balança com o peso, loja de Sorocaba", () => {
  const { linhas, total } = V.linhasConfianca({ totalResults: 9, items: [
    conf("1", "Café Exemplo 500g", 27.18, { ean: "7891021006125", promo: 19.9, clube: 18.5 }), conf("2", "Arroz Exemplo 5kg", 30, { ean: "7891000100103", clube: 30 }),
    conf("1145568", "Tomate Italiano 600g", 11.95, { ean: "3000011455681", peso: "0.6" }), conf("4", "Fora de Sorocaba", 5, { sorocaba: false }), conf("5", "Sem preço", null), conf("6", "Link ruim", 5, { rota: "//outro.site/x" }), conf("7", "Link com script", 5, { rota: "/p/<script>" }) ] });
  assert.equal(total, 9); assert.deepEqual(linhas.map((l) => l.codigo), ["1", "2", "1145568", "4"]);
  assert.deepEqual([linhas[0].preco, linhas[0].preco_normal, linhas[0].preco_clube, linhas[0].ean, linhas[0].por_kg], [19.9, 27.18, 18.5, "7891021006125", false]);
  assert.deepEqual([linhas[1].preco, linhas[1].preco_normal, linhas[1].preco_clube], [30, null, null], "sem promoção não há preço 'de' nem Clube");
  assert.deepEqual([linhas[2].ean, linhas[2].por_kg, linhas[2].peso_kg], [null, true, 0.6], "o código interno da loja não é EAN");
  assert.equal(linhas[3].disponivel, false); assert.equal(linhas[0].url, "https://www.confianca.com.br/p/x/1");
  assert.equal(V.candidatoDaFoto(linhas[2], true).preco, 19.92, "por kg: preço da embalagem ÷ peso"); assert.equal(V.candidatoDaFoto(linhas[2], false).preco, 11.95);
  assert.deepEqual(V.linhasConfianca(null), { linhas: [], total: 0 }); assert.deepEqual(V.linhasConfianca({ items: [{}, null] }).linhas, []);
});

test("páginas: Confiança por categoria, 250 por vez; VTEX só as 250 maiores promoções; nenhum endereço proibido no robots.txt; página vazia não trava", () => {
  const u = V.urlPagina(CONF, {}); assert.match(u, /^https:\/\/www\.confianca\.com\.br\/ccstore\/v1\/products\?categoryId=s_hortifruti&limit=250&offset=0&fields=totalResults,items\.id,/); assert.ok(!/Nrpp=|\/search/.test(u));
  assert.deepEqual(V.lerPaginaDaLoja(CONF, { c: 0, o: 0 }, { totalResults: 300, items: [conf("1", "A 1kg", 1)] }).proximo, { c: 0, o: 250 });
  assert.deepEqual(V.lerPaginaDaLoja(CONF, { c: 0, o: 250 }, { totalResults: 300, items: [conf("1", "A 1kg", 1)] }).proximo, { c: 1, o: 0 });
  assert.deepEqual(V.lerPaginaDaLoja(CONF, { c: 2, o: 0 }, { totalResults: 300, items: [] }).proximo, { c: 3, o: 0 });
  assert.equal(V.urlPagina(CONF, { c: V.CATEGORIAS_CONFIANCA.length, o: 0 }), null);
  assert.match(V.urlPagina(ATA, { o: 200 }), /O=OrderByBestDiscountDESC&_from=200&_to=249$/); assert.equal(V.urlPagina(ATA, { o: 250 }), null);
  const p = V.lerPaginaDaLoja(ATA, { o: 0 }, [vtex("9", "Azeite Exemplo 500ml", 20, 40)]); assert.deepEqual([p.linhas[0].preco, p.linhas[0].preco_normal, p.proximo], [20, 40, { o: 50 }]);
});

test("cabeçalhos da loja: vão no robots.txt e na leitura, com o nosso nome; sem eles, tudo como antes", async () => {
  const vistos = [], deps = { resolver: async () => ["200.1.1.1"], fetch: async (u, i) => { vistos.push([u, i.headers]); return /robots/.test(u) ? new Response("User-agent: *\nDisallow: /search", { headers: { "content-type": "text/plain" } }) : new Response('{"items":[]}', { headers: { "content-type": "application/json" } }); } };
  assert.ok((await lerJson(V.urlPagina(CONF, {}), [CONF.host], deps, new Map(), V.CABECALHOS_CONFIANCA)).ok);
  assert.equal(vistos.length, 2); for (const [, h] of vistos) { assert.equal(h["User-Agent"], "RAC-Radar/1.0"); assert.equal(h["x-ccsite"], "ConfiancaSorocaba"); }
  await lerJson("https://www.atacadao.com.br/api/x", [ATA.host], deps, new Map()); assert.match(vistos[2][1]["User-Agent"], /^RAC-Radar\/1\.0 \(leitor/); assert.equal(vistos[2][1]["x-ccsite"], undefined);
  assert.equal((await lerJson("https://www.confianca.com.br/search?x=1", [CONF.host], deps, new Map(), V.CABECALHOS_CONFIANCA)).codigo, "robots_nao");
});

test("produto estranho não derruba a página: EAN com zeros à esquerda, controle, quebra de linha, meio emoji, preço e peso que arredondam para zero; código de barras tem uma forma só", () => {
  assert.deepEqual(["0049000006346", "049000006346", "00000078912345", "7891021006125", "07891021006125", "4411"].map(C.gtinValido), ["049000006346", "049000006346", "78912345", "7891021006125", "7891021006125", null]);
  for (const g of ["0049000006346", "00000078912345", "0000001234567"]) { const u = C.gtinValido(g); assert.equal(C.gtinValido(u), u, "aplicar de novo não muda"); assert.match(u, /^(\d{8}|\d{12,14})$/); }
  const ls = V.lerPaginaDaLoja(CONF, {}, { totalResults: 4, items: [conf("1", "Bala\u0000 Exemplo\nLinha falsa", 5, { ean: "0049000006346", clube: 0.001, peso: "0.0002" }), conf("2", "x".repeat(199) + "😀", 5), conf("3", "De graça", 0.001), conf("4", "\u0000\n", 5)] }).linhas;
  assert.deepEqual(ls.map((l) => l.codigo), ["1", "2"]); assert.deepEqual([ls[0].nome, ls[0].ean, ls[0].preco_clube, ls[0].peso_kg], ["Bala Exemplo Linha falsa", "049000006346", null, null]); assert.equal(ls[1].nome, "x".repeat(199));
  assert.equal(V.lerPaginaDaLoja(ATA, {}, [vtex("9", "Azeite\nNo mercado: falso", 20, 40)]).linhas[0].nome, "Azeite No mercado: falso");
});
test("o que só dá para achar pelo código de barras da nota (sem medida, ex.: de farmácia) não vai para a busca das lojas, e o vigia o compara aqui dentro", () => {
  const f = item({ nome: "Pomada Exemplo", medida_valor: null, medida_unidade: null, gtin: "7891021006125", origem: "comprado" });
  assert.deepEqual(C.devidos([f], T0), []); assert.equal(C.consultavel(f), true); assert.equal(C.devidos([{ ...f, origem: "monitorado" }], T0).length, 1, "o que foi posto à mão continua sendo procurado"); assert.equal(C.devidos([item({ origem: "comprado", gtin: "7891021006125" })], T0).length, 1);
});

/* ---------------- varredura com banco falso ---------------- */
function bancoFalso(o = {}) {
  const B = { itens: o.itens ?? [], pagos: new Map(Object.entries(o.pagos ?? {})), lojas: [], ofertas: o.ofertas ?? [], precos: o.precos ?? [], alertas: [], coletas: [], varr: {}, foto: {}, enviados: [], limpezas: 0, eans: 0, mud: [], seq: 0 }, id = (p) => p + "-" + (++B.seq);
  B.api = {
    pushLigado: async () => true, itens: async () => B.itens, pagos: async () => B.pagos, lojas: async () => B.lojas,
    async criarLoja(_u, f) { const l = { id: "loja-" + f.chave, dominio: f.host, nome: f.nome }; B.lojas.push(l); return l.id; }, ofertas: async (_u, ids) => B.ofertas.filter((x) => ids.includes(x.item_id)).map((x) => ({ ...x })),
    async criarOferta(_u, x) { const n = { ...x, id: id("of"), situacao: "ativa" }; B.ofertas.push(n); return n.id; },
    async ultimosPrecos(_u, ids) { const m = new Map(); for (const p of B.precos) if (ids.includes(p.oferta_id)) m.set(p.oferta_id, p); return [...m.values()]; },
    async gravarPreco(_u, p) { const n = { ...p, id: id("p") }; B.precos.push(n); return n.id; }, ultimosAlertas: async (_u, ids) => B.alertas.filter((a) => ids.includes(a.oferta_id) && a.motivo !== "subiu"),
    async gravarAlerta(_u, a) { const n = { ...a, id: id("al"), enviado_em: null }; B.alertas.push(n); return n.id; }, async marcarEnviados(_u, ids, q) { for (const a of B.alertas) if (ids.includes(a.id)) a.enviado_em = q; },
    pendentes: async () => B.alertas.filter((a) => !a.enviado_em), nomes: async () => new Map(B.itens.map((i) => [i.id, { nome: i.nome, kg: !!i.venda_por_kg }])), nomesLojas: async () => new Map(B.ofertas.map((x) => [x.id, B.lojas.find((l) => l.id === x.loja_id)?.nome ?? "loja"])),
    async iniciarColeta(_u, l) { const c = { id: id("col"), loja: l }; B.coletas.push(c); return c.id; }, async terminarColeta(_u, i, r) { Object.assign(B.coletas.find((c) => c.id === i), r); },
    varredura: async (_u, l, d) => (B.varr[l + d] ? { ...B.varr[l + d] } : null), async salvarVarredura(_u, v) { B.varr[v.loja + v.dia] = { ...v }; },
    async gravarPagina(_u, l, linhas) { const f = (B.foto[l] ||= new Map()); for (const x of linhas) f.set(x.codigo, x); return { linhas: linhas.length, mudancas: 0 }; }, foto: async (_u, l) => [...(B.foto[l]?.values() ?? [])],
    async eanDasNotas() { B.eans++; return 0; }, async limpar() { B.limpezas++; },
    mudancasFortes: async () => B.mud, aConferir: async () => B.alertas.filter((a) => a.tipo === "tela").length, ultimasLeituras: async () => Object.values(B.varr).filter((v) => v.terminada_em),
  };
  return B;
}
const ctx = (B, responde, o = {}) => { const x = { t: o.agora ?? T0, pedidos: [], enviados: B.enviados };
  x.c = { banco: B.api, agora: () => x.t, dia: o.dia ?? DIA, orcamentoMs: o.orcamento, esperar: async () => { x.t += 2000; }, enviar: async (m) => { B.enviados.push(m); return "1 de 1 aparelhos"; }, lerJson: async (u, dom, _r, cab) => { x.pedidos.push([u, dom, cab]); return responde(u); } }; return x; };
const vazia = (u) => ({ ok: true, json: /ccstore/.test(u) ? { totalResults: 0, items: [] } : [] });
const comCafe = (preco, o = {}) => (u) => (/s_matinais/.test(u) ? { ok: true, json: { totalResults: 1, items: [conf("207", "Café a Vácuo Exemplo 500g", preco, { ean: "7891021006125", marca: "Exemplo", ...o })] } } : vazia(u));
const rodarTudo = async (x) => { const r = []; for (let i = 0; i < 30; i++) { const p = await V.varredura("dono", x.c); r.push(p); if (p.etapa === "nada") return r; } assert.fail("não terminou"); };

test("fatias: para no orçamento de tempo, continua de onde parou, compara em outra chamada e, no fim do dia, não faz mais nada", async () => {
  const B = bancoFalso({ itens: [item({ gtin: "7891021006125" })] }), x = ctx(B, comCafe(20), { orcamento: 9000 });
  const r = await rodarTudo(x), leituras = r.filter((p) => p.etapa === "ler" && p.loja === "confianca");
  assert.ok(leituras.length >= 3, "o Confiança levou várias chamadas"); assert.equal(x.pedidos.filter(([u]) => /ccstore/.test(u)).length, V.CATEGORIAS_CONFIANCA.length, "nenhuma página lida duas vezes");
  assert.deepEqual(r.filter((p) => p.etapa === "comparar").map((p) => p.loja), ["confianca", "atacadao", "samsclub"]); assert.deepEqual([B.limpezas, B.eans], [1, 1], "limpeza e EAN das notas uma vez por dia");
  for (const [u, dom, cab] of x.pedidos) { assert.deepEqual(dom, [new URL(u).host]); assert.equal(!!cab, /confianca/.test(u), "o cabeçalho só vai para o Confiança"); assert.ok(!/7891021006125|cafe exemplo/i.test(decodeURIComponent(u)), "o que a casa compra não sai daqui"); }
  const n = x.pedidos.length; assert.equal((await V.varredura("dono", x.c)).etapa, "nada"); assert.equal(x.pedidos.length, n);
});

test("loja que recusa para por hoje, sem contorno; falha passageira tenta de novo até 4 vezes; catálogo que mudou de formato é dito, não escondido", async () => {
  const B = bancoFalso(), x = ctx(B, (u) => (/ccstore/.test(u) ? { ok: false, codigo: "recusada", motivo: "403" } : vazia(u))); await rodarTudo(x);
  assert.equal(x.pedidos.filter(([u]) => /ccstore/.test(u)).length, 1, "uma recusa e para"); assert.equal(B.varr["confianca" + DIA].parada, "recusada");
  const B2 = bancoFalso(), y = ctx(B2, (u) => (/ccstore/.test(u) ? { ok: false, codigo: "tempo_ou_rede", motivo: "x" } : vazia(u))); await rodarTudo(y);
  assert.equal(y.pedidos.filter(([u]) => /ccstore/.test(u)).length, 4); assert.equal(B2.varr["confianca" + DIA].parada, "tempo_ou_rede"); assert.equal(B2.varr["atacadao" + DIA].parada, "formato_mudou", "leu tudo e não reconheceu nenhum produto");
});

test("banco que recusa a página não trava o vigia: conta a falha, para aquela loja no dia e segue para as outras", async () => {
  const B = bancoFalso(), g = B.api.gravarPagina, ce = console.error; B.api.gravarPagina = async (u, l, x) => { if (l === "confianca") throw new Error("check"); return g(u, l, x); }; console.error = () => {};
  try { await rodarTudo(ctx(B, (u) => (/ccstore/.test(u) ? comCafe(20)(u) : { ok: true, json: [vtex("9", "Azeite Exemplo 500ml", 20, 40)] }))); } finally { console.error = ce; }
  assert.deepEqual([B.varr["confianca" + DIA].parada, B.varr["confianca" + DIA].falhas], ["gravar", 4]); assert.ok(B.foto.atacadao.size && B.foto.samsclub.size);
});

test("falha na limpeza, no EAN das notas ou na comparação não trava: o vigia lê, tenta comparar de novo e segue para as outras lojas", async () => {
  const B = bancoFalso({ itens: [item({ gtin: "7891021006125" })] }), ce = console.error, lojas = B.api.lojas; let n = 0; B.api.limpar = B.api.eanDasNotas = async () => { throw new Error("fora"); }; B.api.lojas = async (...a) => { if (++n === 1) throw new Error("rede"); return lojas(...a); }; console.error = () => {};
  try { await rodarTudo(ctx(B, comCafe(20))); } finally { console.error = ce; } assert.equal(B.precos.length, 1); assert.ok(B.varr["samsclub" + DIA].comparada_em);
  const S = bancoFalso({ itens: [item({ gtin: "7891021006125" })] }); S.api.foto = async () => { throw new Error("sempre"); }; console.error = () => {}; try { await rodarTudo(ctx(S, comCafe(20))); } finally { console.error = ce; } assert.ok(S.varr["confianca" + DIA].comparada_em, "desiste no dia, sem laço");
});
test("oferta já ligada: a confirmada fora da foto não ganha 'provável' no lugar; a que o dono pôs por link é seguida pelo endereço; loja de mesmo nome é aproveitada", async () => {
  const of = (o) => ({ id: "x", item_id: "i1", loja_id: "minha", situacao: "ativa", equivalencia: "confirmada", codigo_loja: null, url: null, ...o });
  const A = bancoFalso({ itens: [item()], ofertas: [of({ codigo_loja: "999", url: "https://www.confianca.com.br/p/y/999" })] }); A.lojas.push({ id: "minha", dominio: null, nome: "confiança " }); await rodarTudo(ctx(A, comCafe(20))); assert.equal(A.ofertas.length, 1); assert.equal(A.precos.length, 0);
  const L = bancoFalso({ itens: [item()], ofertas: [of({ url: "https://www.confianca.com.br/p/x/207" })] }); L.lojas.push({ id: "minha", dominio: "www.confianca.com.br", nome: "Confiança" }); await rodarTudo(ctx(L, comCafe(20))); assert.equal(L.ofertas.length, 1); assert.deepEqual(L.precos.map((p) => p.oferta_id), ["x"]);
});

test("compara com o que a casa compra: EAN confirma sozinho; a mudança do dia seguinte entra no resumo, mesmo na prioridade Baixa; igual não grava de novo", async () => {
  const B = bancoFalso({ itens: [item({ gtin: "7891021006125" })] }); await rodarTudo(ctx(B, comCafe(20)));
  assert.equal(B.ofertas.length, 1); assert.deepEqual([B.ofertas[0].equivalencia, B.ofertas[0].codigo_loja, B.ofertas[0].loja_id], ["confirmada", "207", "loja-confianca"]); assert.equal(B.precos.length, 1); assert.equal(B.alertas.length, 0, "1º dia é só a linha de base");
  const dia = (n) => ({ agora: T0 + n * 864e5, dia: "2027-01-" + (10 + n) });
  await rodarTudo(ctx(B, comCafe(20), dia(1))); assert.equal(B.precos.length, 1, "mesmo preço no dia seguinte: nada gravado");
  await rodarTudo(ctx(B, comCafe(20, { promo: 16 }), dia(2))); assert.deepEqual(B.alertas.map((a) => [a.tipo, a.motivo, a.pct, a.referencia]), [["resumo", "caiu", -20, 20]]);
  await rodarTudo(ctx(B, comCafe(20), dia(3))); assert.deepEqual([B.alertas[1].motivo, B.alertas[1].pct], ["subiu", 25]);
  await rodarTudo(ctx(B, comCafe(20, { promo: 16 }), dia(4))); assert.equal(B.alertas.length, 2, "a mesma queda, já avisada há 2 dias, não repete"); assert.equal(B.ofertas.length, 1);
  await rodarTudo(ctx(B, comCafe(20, { promo: 16 }), dia(11))); assert.equal(B.precos.length, 5, "preço igual volta a ser anotado depois de 6 dias, para a oferta não parecer velha");
});

test("só pelo nome é 'provável': aparece na tela e não vai por push; recusada não volta; pausado não entra; produto por kg compara o quilo", async () => {
  const B = bancoFalso({ itens: [item({ nome: "Café Exemplo Vácuo 500g" }), item({ id: "i2", nome: "Café Exemplo 500g", prioridade_manual: "pausada" })], pagos: { i1: { ultimo_preco: 30, unidade: "un" } } });
  await rodarTudo(ctx(B, comCafe(20))); assert.deepEqual(B.ofertas.map((x) => [x.item_id, x.equivalencia]), [["i1", "provavel"]]); assert.deepEqual(B.alertas.map((a) => [a.tipo, a.motivo]), [["tela", "abaixo_do_pago"]]);
  B.ofertas[0].equivalencia = "rejeitada"; await rodarTudo(ctx(B, comCafe(10), { agora: T0 + 864e5, dia: "2027-01-11" })); assert.equal(B.ofertas.length, 1); assert.equal(B.precos.length, 1, "recusada não é seguida nem sugerida de novo");
  const K = bancoFalso({ itens: [item({ id: "t", nome: "Tomate Italiano", medida_valor: null, medida_unidade: null, venda_por_kg: true })] });
  await rodarTudo(ctx(K, (u) => (/s_hortifruti/.test(u) ? { ok: true, json: { totalResults: 1, items: [conf("1145568", "Tomate Italiano 600g - Aproximadamente 5 Unidades", 11.95, { ean: "3000011455681", peso: "0.6" })] } } : vazia(u)))); assert.equal(K.precos[0]?.preco_produto, 19.92);
});

test("mudança: 10% (5% no Urgente) e R$ 0,50, para cima e para baixo; Pausada nunca", () => {
  const m = (p, a, b) => C.decidirMudanca(p, a, b)?.motivo ?? null;
  assert.deepEqual([m("baixa", 10, 9), m("normal", 10, 11), m("alta", 10, 9.1), m("urgente", 10, 9.5), m("normal", 2, 1.6), m("pausada", 10, 5), m("alta", null, 5)], ["caiu", "subiu", null, "caiu", null, null, null]);
});

/* ---------------- resumo das 8h ---------------- */
test("resumo das 8h: o que você compra, as 3 maiores quedas do mercado, altas contadas e as ofertas a confirmar, num aviso só e curto", async () => {
  const B = bancoFalso({ itens: [item({ gtin: "7891021006125" })] }); await rodarTudo(ctx(B, comCafe(20))); await rodarTudo(ctx(B, comCafe(15), { agora: T0 + 864e5, dia: "2027-01-11" }));
  B.mud = [["Azeite", -50, 40, 20], ["Panetone", -60, 50, 20], ["Queijo", -30, 30, 21], ["Vinho", -25, 80, 60], ["Bala", -40, 2, 1.2], ["Arroz", 30, 20, 26]].map(([nome, pct, de, para]) => ({ nome, pct, de, para, loja: "confianca" }));
  const r = await resumoDoDono("dono", ctx(B, vazia, { agora: T0 + 864e5 + 3 * 36e5 }).c); assert.ok(r.enviado); assert.equal(B.enviados.length, 1); const m = B.enviados[0];
  assert.equal(m.titulo, "Radar: 1 mudança no que você compra"); assert.match(m.corpo, /^Café Exemplo Tradicional 500g: R\$ 15,00 no Confiança, caiu 25% \(era R\$ 20,00\)/);
  assert.match(m.corpo, /No mercado: Panetone −60% \(R\$ 20,00, Confiança\); Azeite −50% .*; Queijo −30% .*; 1 alta forte\./); assert.ok(!/Vinho|Bala/.test(m.corpo), "só 3, e nada abaixo de R$ 2,00 de diferença"); assert.ok(m.corpo.length <= 600); assert.ok(B.alertas.every((a) => a.enviado_em));
  B.mud = []; assert.equal((await resumoDoDono("dono", ctx(B, vazia, { agora: T0 + 864e5 + 4 * 36e5 }).c)).enviado, false, "sem novidade, sem aviso");
});
test("resumo: só o mercado também avisa; 2 dias sem ler o Confiança avisa uma vez; falha ao ler o mercado não derruba o resumo dos seus produtos", async () => {
  const B = bancoFalso(); B.mud = [{ nome: "Azeite", pct: -50, de: 40, para: 20, loja: "samsclub" }]; await resumoDoDono("dono", ctx(B, vazia).c); assert.equal(B.enviados[0].titulo, "Radar: maiores quedas do mercado"); assert.match(B.enviados[0].url, /#radar\/mudancas$/); assert.match(B.enviados[0].corpo, /Sam's Club/);
  const P = bancoFalso(); P.varr.x = { loja: "confianca", dia: "2027-01-08", parada: null, terminada_em: "x" }; const em = (d) => resumoDoDono("dono", ctx(P, vazia, { agora: Date.parse(d + "T11:03:00Z") }).c);
  assert.equal((await em("2027-01-09")).enviado, false); assert.equal((await em("2027-01-10")).enviado, true); assert.match(P.enviados[0].corpo, /não lê o Confiança desde 08\/01/); assert.equal((await em("2027-01-11")).enviado, false);
  P.varr.x = { loja: "confianca", dia: "2027-01-08", parada: "recusada", terminada_em: "x" }; assert.ok((await em("2027-01-10")).enviado, "loja que nunca foi lida também é dita"); assert.match(P.enviados[1].corpo, /não está conseguindo ler o Confiança/);
  const Q = bancoFalso({ itens: [item({ gtin: "7891021006125" })] }); await rodarTudo(ctx(Q, comCafe(20))); await rodarTudo(ctx(Q, comCafe(15), { agora: T0 + 864e5, dia: "2027-01-11" })); Q.api.mudancasFortes = async () => { throw new Error("fora"); };
  const ce = console.error; console.error = () => {}; try { assert.ok((await resumoDoDono("dono", ctx(Q, vazia, { agora: T0 + 9e7 }).c)).enviado); } finally { console.error = ce; }
});

test("resumo cheio: o mercado, as ofertas a confirmar e a loja sem leitura nunca são cortados; preço que caiu e já voltou não é anunciado", async () => {
  const lista = Array.from({ length: 6 }, (_, k) => ({ nome: "Produto de Nome Muito Comprido Para Caber no Aviso do Celular Número " + k + " com mais texto ainda 500g", loja: "Confiança", preco: 10, pct: -20, motivo: k > 3 ? "subiu" : "caiu", referencia: 12.5, kg: false }));
  const m = C.mensagemResumo(lista, { quedas: [0, 1, 2].map((k) => ({ nome: "Azeite de Oliva Extra Virgem Importado Exemplo " + k, loja: "Sam's Club", de: 400, para: 200, pct: -50 })), altas: 12, conferir: 9, semLeitura: "O vigia não lê o Confiança desde 08/01." });
  assert.ok(m.corpo.length <= 600); assert.match(m.corpo, /12 altas fortes\.\n9 ofertas a confirmar\.\nO vigia não lê o Confiança desde 08\/01\.$/); assert.match(m.corpo, /^Produto de Nome/); assert.match(m.corpo, /\n\+ \d no Radar\n/); assert.equal(m.titulo, "Radar: 6 mudanças no que você compra");
  const B = bancoFalso({ itens: [item({ gtin: "7891021006125" })] }); B.lojas.push({ id: "l", nome: "Confiança" }); B.ofertas.push({ id: "o", item_id: "i1", loja_id: "l" });
  const al = (id, motivo, preco, referencia, pct, quando) => ({ id, item_id: "i1", oferta_id: "o", tipo: "resumo", motivo, preco, referencia, pct, criado_em: quando, enviado_em: null }); B.alertas = [al("a", "caiu", 15, 20, -25, "2027-01-09T08:00:00Z"), al("b", "subiu", 20, 15, 33.3, "2027-01-10T08:00:00Z")];
  await resumoDoDono("dono", ctx(B, vazia).c); assert.match(B.enviados[0].corpo, /R\$ 20,00 no Confiança, subiu/); assert.ok(!/caiu/.test(B.enviados[0].corpo)); assert.ok(B.alertas.every((a) => a.enviado_em));
});

/* ---------------- ligações e SQL ---------------- */
test("ligações: o tipo varredura só entra com a senha da rotina; sem IA; o site não escreve; agendamento antes do resumo e fora da 124", () => {
  const idx = ler("supabase/functions/radar/index.ts"), v = ler("supabase/functions/radar/varredura.ts"), tela = ler("js/radar-precos.js");
  const i = idx.indexOf('if (corpo.tipo === "varredura")'); assert.ok(i > idx.indexOf("if (ok !== true)") && i < idx.indexOf('etapa = "login_jwt"')); assert.ok(!/anthropic|rac-ia|racIA|serpapi/i.test(semComent(v)), "sem IA nem serviço pago");
  assert.ok(!/SB\.from\("radar_(catalogo|mudancas|varreduras)"\)\.(insert|update|delete|upsert)/.test(tela));
  assert.ok(!/cron\.schedule/.test(semComent(S124)), "o agendamento só depois da função publicada"); assert.match(S125, /cron\.schedule\('radar-varredura', '\*\/6 8-9 \* \* \*'/); assert.match(S125, /vault\.decrypted_secrets where name = 'rac_rotina'/); assert.ok(!/x-rac-rotina', '[^(]/.test(S125));
  for (const t of ["radar_catalogo", "radar_mudancas", "radar_varreduras"]) { assert.match(S124, new RegExp(`'${t}', true, false, '124'`)); assert.ok(!N.SEG_TABELAS.some((x) => x.t === t), "dado público refeito todo dia: fora do backup"); }
  assert.ok(!/\bto (anon|public)\b/.test(semComent(S124)));
});

let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333";
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
async function banco() {
  const db = await PGlite.create();
  /* como em produção: nada do servidor por padrão; as tabelas do Mercado e das notas só com as colunas que a 124 lê */
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role; create table auth.users (id uuid primary key); create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$; insert into auth.users values ('${R}'), ('${F}'), ('${X}');`);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(`insert into public.membros (membro, dono) values ('${F}', '${R}'); create table public.seguranca_catalogo (tabela text primary key, trava_mfa boolean, backup boolean, origem text, motivo text);
    create table public.produtos (id uuid primary key default gen_random_uuid(), user_id uuid, nome text); create table public.itens (user_id uuid, nota_id uuid, produto_id uuid, descricao text);
    create table public.notas_fiscais_entradas (user_id uuid, nota_id uuid, mercado_nota_id uuid); create table public.notas_fiscais_itens (user_id uuid, nota_id uuid, descricao text, codigo text);`);
  for (const a of ["043_radar_precos", "047_radar_service_role", "093_radar_entrega1", "094_radar_entrega2"]) await db.exec(ler("supabase/" + a + ".sql"));
  await db.exec(S124); await db.exec(S124);   // roda duas vezes sem erro
  return db;
}
async function como(db, uid, sql, params = [], aal = "aal1") {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid === "service" ? null : uid, role: uid ? "authenticated" : "anon", aal })]);
  await db.exec(uid === "service" ? "set role service_role" : uid ? "set role authenticated" : "set role anon");
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const falha = async (p) => { try { await p; } catch (e) { return String(e.message); } assert.fail("era para dar erro"); };
test("no CI o PGlite está instalado: os testes de banco da 124 não podem ser pulados", () => { if (process.env.CI) assert.ok(PGlite); });

test("124 no Postgres: grava a página, anota a mudança de 5% ou mais, guarda o preço de antes; só o servidor escreve; casa lê; mfa; estranho e anon não", { skip: !PGlite, timeout: 60000 }, async () => {
  const db = await banco(), l = (codigo, preco, o = {}) => ({ codigo, nome: "Produto " + codigo, marca: null, ean: null, url: "https://www.confianca.com.br/p/x/" + codigo, por_kg: false, peso_kg: 0.5, preco, preco_normal: null, preco_clube: null, disponivel: true, ...o });
  const g = async (linhas) => (await como(db, "service", "select public.radar_catalogo_gravar($1, 'confianca', $2) r", [R, JSON.stringify(linhas)]))[0].r;
  assert.deepEqual(await g([l("1", 10), l("2", 20), l("3", 1), l("1", 10)]), { linhas: 3, mudancas: 0, novas: 3 }, "repetido na mesma página conta uma vez");
  assert.deepEqual(await g([l("1", 7, { preco_normal: 10 }), l("2", 20.5), l("3", 1.05), l("4", 5)]), { linhas: 4, mudancas: 1, novas: 1 }, "2,5% e 5 centavos não são mudança");
  const c = (await db.query("select codigo, preco::float p, preco_antes::float a, desconto_pct::float d, mudou_em is not null m from public.radar_catalogo order by codigo")).rows; assert.deepEqual(c[0], { codigo: "1", p: 7, a: 10, d: 30, m: true }); assert.equal(c[3].a, null);
  assert.deepEqual((await db.query("select codigo, de::float de, para::float para, pct::float pct from public.radar_mudancas")).rows, [{ codigo: "1", de: 10, para: 7, pct: -30 }]);
  assert.equal((await g([l("1", 20, { disponivel: false })])).mudancas, 0, "fora de estoque não vira alta"); assert.deepEqual(await g([]), { linhas: 0, mudancas: 0, novas: 0 });
  await como(db, "service", `insert into public.radar_varreduras (dono, loja, dia) values ('${R}', 'confianca', '2027-01-10') on conflict (dono, loja, dia) do update set paginas = 1`);
  for (const t of ["radar_catalogo", "radar_mudancas", "radar_varreduras"]) {
    assert.ok((await como(db, F, `select count(*)::int n from public.${t}`))[0].n > 0, t + ": a Fernanda vê"); assert.equal((await como(db, X, `select count(*)::int n from public.${t}`))[0].n, 0, t + ": estranho não vê nada");
    assert.match(await falha(como(db, null, `select * from public.${t}`)), /permission denied/); assert.match(await falha(como(db, R, `delete from public.${t}`)), /permission denied/); assert.match(await falha(como(db, R, `update public.${t} set loja = 'x1'`)), /permission denied/);
  }
  for (const t of ["radar_catalogo", "radar_mudancas"]) assert.match(await falha(como(db, "service", `delete from public.${t}`)), /permission denied/, "o servidor só escreve pela função");
  for (const f of [`radar_catalogo_gravar('${R}', 'x1', '[]')`, `radar_ean_das_notas('${R}')`, `radar_vigia_limpar('${R}')`]) for (const u of [R, F, null]) assert.match(await falha(como(db, u, "select public." + f)), /permission denied/, f);
  await db.exec(`insert into auth.mfa_factors values ('${R}', 'verified')`); assert.equal((await como(db, R, "select count(*)::int n from public.radar_catalogo"))[0].n, 0, "aal1 com MFA ligado não lê"); assert.equal((await como(db, R, "select count(*)::int n from public.radar_catalogo", [], "aal2"))[0].n, 4);
  await db.exec("update public.radar_mudancas set em = now() - interval '91 days'; update public.radar_catalogo set visto_em = now() - interval '61 days' where codigo = '4'"); await como(db, "service", `select public.radar_vigia_limpar('${R}')`);
  assert.deepEqual((await db.query("select (select count(*)::int from public.radar_mudancas) m, (select count(*)::int from public.radar_catalogo) c")).rows, [{ m: 0, c: 3 }]); await db.close();
});

test("124: o código de barras das notas só entra quando é certo: dígito verificador, um código para um produto, e nunca por cima do que já existe", { skip: !PGlite, timeout: 60000 }, async () => {
  const db = await banco(), nf = "a0000000-0000-4000-8000-000000000001", nm = "a0000000-0000-4000-8000-000000000002";
  await db.exec(`insert into public.notas_fiscais_entradas values ('${R}', '${nf}', '${nm}')`);
  const por = async (nome, codigos, gtin = null) => { const p = (await db.query(`insert into public.produtos (user_id, nome) values ('${R}', $1) returning id`, [nome])).rows[0].id, i = (await db.query(`insert into public.radar_itens (dono, nome, origem, gtin) values ('${R}', $1, 'comprado', $2) returning id`, [nome, gtin])).rows[0].id;
    await db.query(`insert into public.radar_origens (dono, item_id, chave, nome, unidade, compras) values ('${R}', $1, $2, $3, 'un', 1)`, [i, "n:" + nome.toLowerCase(), nome]);
    for (const [k, c] of codigos.entries()) { await db.query(`insert into public.notas_fiscais_itens values ('${R}', '${nf}', $1, $2)`, [nome + " " + k, c]); await db.query(`insert into public.itens values ('${R}', '${nm}', $1, $2)`, [p, (nome + " " + k).toUpperCase()]); } };
  await por("Certo", ["07891021006125"]); await por("Digito Errado", ["7891021006126"]); await por("Balanca", ["2000010000005"]); await por("Dois Codigos", ["7891000100103", "7896102000016"]); await por("Codigo Interno", ["4411"]); await por("Ja Tem", ["7894900011517"], "7891234567895");
  await por("Zeros", ["0049000006346"]); await por("Mesmo A", ["7891910000197"]); await por("Mesmo B", ["7891910000197"]);
  assert.equal((await como(db, "service", `select public.radar_ean_das_notas('${R}') n`))[0].n, 2); assert.deepEqual((await db.query("select nome, gtin from public.radar_itens where gtin is not null order by nome")).rows, [{ nome: "Certo", gtin: "7891021006125" }, { nome: "Ja Tem", gtin: "7891234567895" }, { nome: "Zeros", gtin: "049000006346" }]);
  assert.equal((await como(db, "service", `select public.radar_ean_das_notas('${R}') n`))[0].n, 0, "de novo, nada muda"); await db.close();
});

/* ---------------- tela ---------------- */
test("núcleo: a última mudança de cada oferta nos 7 dias; preço repetido não apaga; recusada, pausada, antiga e indisponível ficam fora", () => {
  const ag = Date.parse("2027-01-10T12:00:00Z"), d = (n) => new Date(ag - n * 864e5).toISOString(), p = (o, v, n, x = "disponivel") => ({ id: o + n, oferta_id: o, preco_produto: v, observado_em: d(n), disponibilidade: x });
  const itens = ["a", "b", "c", "d", "e"].map((id) => ({ id, nome: "P " + id, ativo: true, removido_em: null, prioridade_manual: id === "c" ? "pausada" : null }));
  const ofertas = ["a", "b", "c", "d", "e"].map((id) => ({ id: "o" + id, item_id: id, loja_id: "l", equivalencia: id === "d" ? "rejeitada" : id === "a" ? "confirmada" : "provavel", situacao: "ativa" }));
  const precos = [p("oa", 10, 9), p("oa", 8, 3), p("oa", 8, 1), p("ob", 10, 2), p("ob", 11, 0), p("oc", 10, 2), p("oc", 5, 1), p("od", 10, 2), p("od", 5, 1), p("oe", 10, 20), p("oe", 5, 10), p("oe", 50, 1, "indisponivel")];
  const M = N.rdiMudancas(N.rdiLista(itens, [], {}, "2027-01-10"), { ofertas, precos, lojas: [{ id: "l", nome: "Loja" }] }, ag, 7); assert.deepEqual(M.map((m) => [m.x.item.id, m.de, m.para, m.pct, m.confirmada]), [["a", 10, 8, -20, true], ["b", 10, 11, 10, false]]);
  assert.equal(N.rdiTextoAlerta({ motivo: "subiu", pct: 25, preco: 20, referencia: 16 }, true), "R$ 20,00/kg · subiu 25% (era R$ 16,00)"); assert.deepEqual(N.rdiMudancas(null, null, ag), []);
});
const tabelas = () => { const h = (n) => new Date(Date.now() - n * 864e5).toISOString(), i1 = "00000000-0000-4000-8000-000000000001", url = "https://www.confianca.com.br/p/x/1";
  return { radar_itens: [{ id: i1, nome: "Café Exemplo Tradicional 500g", origem: "comprado", ativo: true, removido_em: null, prioridade_sugerida: "alta", identificacao: "ok", medida_valor: 500, medida_unidade: "g" }],
    radar_origens: [{ id: "10000000-0000-4000-8000-000000000001", item_id: i1, chave: "n:cafe", nome: "Café Exemplo Tradicional 500g", unidade: "un", compras: 4, ultimo_preco: 20, ultima_compra: "2026-12-20", gasto_total: 80 }], radar_relacoes: [], radar_alertas: [],
    radar_lojas: [{ id: "l1", nome: "Confiança", dominio: "www.confianca.com.br", fonte_padrao: "api" }], radar_ofertas: [{ id: "o1", item_id: i1, loja_id: "l1", url, equivalencia: "confirmada", situacao: "ativa", evidencias: [] }],
    radar_precos: [{ id: "p1", oferta_id: "o1", observado_em: h(2), preco_produto: 20, disponibilidade: "disponivel", fonte: "coleta" }, { id: "p2", oferta_id: "o1", observado_em: h(0), preco_produto: 15, disponibilidade: "disponivel", fonte: "coleta" }],
    radar_mudancas: [...Array.from({ length: 14 }, (_, k) => ({ id: k + 1, loja: k % 3 ? "confianca" : "samsclub", codigo: "c" + k, nome: "Panetone Exemplo com Nome Bem Comprido de Frutas Cristalizadas e Chocolate " + k + " 500g", url, de: 50, para: 20 + k, pct: -60 + 2 * k, em: h(0) })), { id: 99, loja: "confianca", codigo: "z", nome: "Arroz Que Subiu 5kg", url, de: 20, para: 30, pct: 50, em: h(1) }],
    radar_catalogo: [{ loja: "confianca", codigo: "1", nome: "Ameixa Nacional 500g", url, preco: 5.95, preco_normal: 12.95, preco_clube: 5.5, desconto_pct: 54.1 }],
    radar_varreduras: [{ loja: "confianca", dia: h(0).slice(0, 10), linhas: 13861, parada: null, terminada_em: h(0) }, { loja: "atacadao", dia: h(0).slice(0, 10), linhas: 0, parada: "recusada", terminada_em: h(0) }] }; };
for (const [papel, tema] of [["dono", "light"], ["casa", "dark"]]) test(`tela Mudanças (${papel}, ${tema === "light" ? "claro" : "escuro"}, 440 × 956): seus produtos, mercado, promoções, filtros, loja que parou; sem rolagem lateral nem aba cortada`, { skip: pular, timeout: 180000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: 440, altura: 956, hash: "#radar/mudancas", tabelas: tabelas(), antesDeAbrir: (p) => p.addInitScript(() => { try { localStorage.setItem("rpz-sinc", String(Date.now())); } catch (e) {} }) });
  const tem = async (t, n = true) => assert.equal(await pag.locator(`#radar-view >> text=${t}`).count() > 0, n, t), chip = (t) => pag.locator("#radar-view .rpz-chips button", { hasText: t }).first().click();
  try {
    await pag.waitForSelector("#radar-view >> text=No mercado inteiro"); await pag.waitForSelector("#radar-view >> text=Ameixa Nacional 500g");
    for (const t of ["No que você compra", "R$ 20,00 → R$ 15,00 · Confiança", "−25%", "−60%", "de R$ 12,95 por R$ 5,95 · Clube R$ 5,50", "Mostrar mais (4)", "13.861 produtos", "Leitura incompleta: Atacadão", "a loja recusou a leitura"]) await tem(t); await tem("Arroz Que Subiu", false);
    assert.equal(await pag.locator('#radar-view .rpz-vigia a[target="_blank"]:not([rel~="noopener"])').count(), 0);
    const med = await pag.evaluate(() => ({ lat: document.documentElement.scrollWidth - window.innerWidth, abas: [...document.querySelectorAll("#radar-view .rpz-abas a")].map((a) => [a.textContent, a.scrollWidth - a.clientWidth, a.getBoundingClientRect().height]), fora: [...document.querySelectorAll("#radar-view .rpz-corpo *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > window.innerWidth + 1; }).length }));
    assert.ok(med.lat <= 0, "rolagem lateral"); assert.equal(med.abas.length, 5); for (const [t, sobra] of med.abas) assert.ok(sobra <= 0, "aba cortada: " + t); assert.equal(med.fora, 0);
    if (process.env.RAC_FOTOS) await pag.screenshot({ path: process.env.RAC_FOTOS + "/mudancas-" + tema + ".png", fullPage: true });
    await chip("Sam's Club"); await tem("Nenhum produto seu baixou de preço nos últimos 7 dias nesta loja."); await chip("Todas as lojas"); await chip("Subiu"); await tem("Arroz Que Subiu 5kg"); await tem("+50%"); await tem("Em promoção agora", false); await tem("Nenhum produto seu subiu de preço");
    await pag.click('.rpz-abas a[href="#radar/hoje"]'); await pag.waitForSelector("#radar-view >> text=Mudou de preço"); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
