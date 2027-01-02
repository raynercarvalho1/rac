// Radar de Preços · Entrega 2 (docs/radar.md, "Entrega 2"; decisões do Grill Me de 14/12/2026): catálogo público das lojas aprovadas (catalogo.ts:
// frequência pela prioridade, busca, leitura VTEX (preço padrão do site; preço por kg), casamento só por regras, preço por kg, decisão do aviso, silêncio), a rodada com
// banco falso (consulta.ts: oferta, preço, alerta, push só do confirmado, resumo das 8h, parar em bloqueio), a leitura de JSON com as travas (ssrf.ts),
// a migration 094 (texto e Postgres de verdade no PGlite) e a tela (Hoje, ficha, Alertas e Ajustes no iPhone 16 Pro Max 440 × 956).
// Dados fictícios; nenhuma chamada de rede real nem de IA.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import "../nucleo.js";
import * as C from "../supabase/functions/radar/catalogo.ts";
import { catalogoDaRotina, resumoDoDono } from "../supabase/functions/radar/consulta.ts";
import { lerJson } from "../supabase/functions/radar/ssrf.ts";
import { pular, abrirApp } from "./_app_simulado.mjs";

const N = globalThis.RACnucleo;
const ler = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const semComent = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/--.*$/gm, "");
const SQL = ler("supabase/094_radar_entrega2.sql");
const ATA = C.FONTES_CATALOGO.find((f) => f.chave === "atacadao"), SAMS = C.FONTES_CATALOGO.find((f) => f.chave === "samsclub");
const T0 = Date.parse("2026-12-15T13:00:00Z");   // 10h em Brasília
const it = (o) => Object.assign({ id: "i1", nome: "Maionese Heinz Pet 400g", medida_valor: 400, medida_unidade: "g", qtd_embalagem: null, venda_por_kg: false, identificacao: "ok", prioridade_manual: null, prioridade_sugerida: "alta", preco_alvo: null, proxima_consulta_em: null, removido_em: null, ativo: true, gtin: null }, o);
/* produto no formato da API pública de catálogo VTEX */
const vtex = (nome, preco, o = {}) => ({ productId: o.id ?? "77", productName: nome, brand: o.marca ?? "", linkText: o.link ?? nome.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  items: [{ ean: o.ean ?? "", measurementUnit: o.un ?? "un", unitMultiplier: o.mult ?? 1, sellers: o.sellers ?? [{ sellerId: "1", sellerName: "Loja", commertialOffer: { Price: preco, AvailableQuantity: o.qtd ?? 10 } }] }] });

/* ---------------- catálogo (puro) ---------------- */
test("frequência pela prioridade: Urgente 2 dias, Alta 7, Normal 15, Baixa 30, Pausada nunca; só o que dá para comparar; limite por rodada", () => {
  assert.equal(C.prioridade({ prioridade_manual: "urgente" }), "urgente");
  assert.equal(C.prioridade({ prioridade_sugerida: "urgente" }), "normal", "a sugestão nunca é Urgente");
  assert.equal(C.prioridade({}), "normal");
  assert.equal(C.proximaConsulta(it({ prioridade_manual: "urgente" }), T0), new Date(T0 + 2 * 864e5).toISOString());
  assert.equal(C.proximaConsulta(it({ prioridade_sugerida: "baixa" }), T0), new Date(T0 + 30 * 864e5).toISOString());
  assert.equal(C.proximaConsulta(it({ prioridade_manual: "pausada" }), T0), null);
  assert.ok(!C.consultavel(it({ medida_valor: null, medida_unidade: null })), "sem medida, sem kg e sem EAN: fica só com o histórico");
  assert.ok(C.consultavel(it({ medida_valor: null, medida_unidade: null, venda_por_kg: true })));
  assert.ok(C.consultavel(it({ medida_valor: null, medida_unidade: null, gtin: "7891000100103" })));
  assert.ok(!C.consultavel(it({ prioridade_manual: "pausada" })) && !C.consultavel(it({ removido_em: "2026-12-01" })) && !C.consultavel(it({ ativo: false })));
  const l = [it({ id: "a", prioridade_sugerida: "baixa" }), it({ id: "b", prioridade_manual: "urgente" }), it({ id: "c", proxima_consulta_em: new Date(T0 + 864e5).toISOString() }), it({ id: "d" }), it({ id: "e", medida_valor: null, medida_unidade: null })];
  assert.deepEqual(C.devidos(l, T0).map((x) => x.id), ["b", "d", "a"], "urgente primeiro; o que ainda não venceu e o que não dá para comparar ficam fora");
  assert.deepEqual(C.devidos(l, T0, 1).map((x) => x.id), ["b"]);
});

test("busca: palavras do nome + medida (sem genéricas); por EAN quando há código; sem CEP nem região", () => {
  assert.equal(C.termoDeBusca(it()), "maionese heinz pet 400g");
  assert.equal(C.termoDeBusca(it({ nome: "Acém Bovino (peça)", medida_valor: null, medida_unidade: null, venda_por_kg: true })), "acem bovino");
  assert.equal(C.termoDeBusca(it({ nome: "Refrigerante Coca-Cola 200ml 12un", medida_valor: 200, medida_unidade: "ml" })), "refrigerante coca cola 200ml");
  assert.equal(C.urlBusca(ATA, it()), "https://www.atacadao.com.br/api/catalog_system/pub/products/search/?ft=maionese%20heinz%20pet%20400g&_from=0&_to=9");
  assert.match(C.urlBusca(SAMS, it({ gtin: "7891000100103" })), /^https:\/\/www\.samsclub\.com\.br\/api\/catalog_system\/pub\/products\/search\/\?fq=alternateIds_Ean:7891000100103&/);
  assert.equal(C.urlRegiao, undefined, "a API pública devolve só o preço padrão do site, mesmo com a região (conferido em 15/12/2026): o CEP não é usado");
  assert.ok(C.HOSTS_CATALOGO.includes("www.atacadao.com.br") && C.HOSTS_CATALOGO.includes("www.samsclub.com.br") && !C.HOSTS_CATALOGO.some((h) => /carrefour|confianca/.test(h)), "só as lojas aprovadas no teste técnico");
});

test("leitura VTEX: vendedor padrão do site, preço > 0, link da loja, EAN, preço do quilo (Price) e do SKU (Price × unitMultiplier)", () => {
  const j = [vtex("Maionese Heinz 400g", 12.9, { ean: "7896102000016", sellers: [{ sellerId: "1", sellerName: "Padrão", commertialOffer: { Price: 14.5, AvailableQuantity: 5 } }, { sellerId: "loja12", sellerName: "Loja da região", commertialOffer: { Price: 12.9, AvailableQuantity: 5 } }] }),
    vtex("Sem preço", 0), vtex("Link estranho", 5, { link: "../../x" }), vtex("Batata Inglesa Kg", 4.99, { un: "kg", mult: 1 })];
  const pad = C.candidatosVtex(j, ATA);
  assert.deepEqual(pad.map((c) => [c.nome, c.preco, c.unidade]), [["Maionese Heinz 400g", 14.5, "un"], ["Batata Inglesa Kg", 4.99, "kg"]], "o primeiro vendedor com preço; sem preço e link estranho ficam fora");
  assert.deepEqual([pad[0].vendedor, pad[0].ean, pad[0].url], ["Padrão", "7896102000016", "https://www.atacadao.com.br/maionese-heinz-400g/p"]);
  const padrao = C.candidatosVtex([vtex("X 1kg", 9, { sellers: [{ sellerId: "7", commertialOffer: { Price: 9, AvailableQuantity: 1 } }, { sellerId: "1", sellerDefault: true, sellerName: "Site", commertialOffer: { Price: 8, AvailableQuantity: 1 } }] })], ATA);
  assert.equal(padrao[0].vendedor, "Site", "o vendedor padrão do site vem primeiro");
  /* casos reais de 15/12/2026: Limão (Atacadão) Price 7,90 por kg, fração de 0,1 kg; mussarela em peça (Sam's) Price 37,98 por kg, peça de 4 kg */
  const limao = C.candidatosVtex([vtex("Limão-taiti Quilo", 7.9, { un: "kg", mult: 0.1 })], ATA)[0], peca = C.candidatosVtex([vtex("Queijo Mussarela em Peça 4,0kg", 37.98, { un: "kg", mult: 4 })], ATA)[0];
  assert.deepEqual([limao.preco, peca.preco], [7.9, 37.98], "por kg: o Price já é o do quilo (nunca dividir pelo multiplicador)");
  assert.equal(C.candidatosVtex([vtex("Água 500ml 12un", 2.5, { mult: 12 })], ATA)[0].preco, 30, "por unidade: o SKU custa Price × unitMultiplier");
  assert.deepEqual(C.candidatosVtex({ nada: 1 }, ATA), []);
});

test("casamento só por regras: EAN confirma; medida, embalagem e palavras dão 'provável'; 400 g ≠ 300 g; 12 un ≠ 1; granel só com anúncio por kg", () => {
  const c = (nome, o = {}) => C.candidatosVtex([vtex(nome, o.preco ?? 10, o)], ATA)[0];
  assert.equal(C.casar(it({ gtin: "7896102000016" }), c("Qualquer nome", { ean: "7896102000016" })).equivalencia, "confirmada");
  const m = C.casar(it(), c("Maionese Heinz 400g"));
  assert.equal(m.equivalencia, "provavel"); assert.match(m.motivo, /mesma medida \(400 g\)/);
  assert.equal(C.casar(it(), c("Maionese Heinz 300g")), null, "outra medida");
  assert.equal(C.casar(it(), c("Maionese Hellmann's 400g")), null, "outra marca");
  assert.equal(C.casar(it(), c("Molho de Maionese Heinz 400g")), null, "o tipo do produto vem primeiro");
  assert.equal(C.casar(it(), c("Maionese Heinz 400g Kit 3 unidades")), null, "kit não é 1 unidade");
  const coca = it({ nome: "Refrigerante Coca-Cola 200ml 12un", medida_valor: 200, medida_unidade: "ml", qtd_embalagem: 12 });
  assert.equal(C.casar(coca, c("Refrigerante Coca-Cola Lata 200ml")), null, "1 lata não é o fardo de 12");
  assert.equal(C.casar(coca, c("Refrigerante Coca-Cola 200ml 12 unidades")).equivalencia, "provavel");
  const batata = it({ nome: "Batata Inglesa", medida_valor: null, medida_unidade: null, venda_por_kg: true });
  assert.equal(C.casar(batata, c("Batata Inglesa Kg", { un: "kg" })).equivalencia, "provavel");
  assert.equal(C.casar(batata, c("Batata Inglesa Bandeja 1kg")), null, "bandeja de peso fixo não é a granel");
  /* o melhor por loja; o recusado pelo dono nunca volta */
  const l = [c("Maionese Heinz 400g", { preco: 13, id: "1", link: "a" }), c("Maionese Heinz Pet 400g", { preco: 15, id: "2", link: "b" })];
  assert.equal(C.melhor(it(), l).candidato.url, "https://www.atacadao.com.br/b/p", "mais palavras em comum primeiro");
  assert.equal(C.melhor(it(), l, new Set(["https://www.atacadao.com.br/b/p"])).candidato.url, "https://www.atacadao.com.br/a/p");
  assert.equal(C.precoComparavel(batata, c("Batata Inglesa Kg", { un: "kg", mult: 0.5, preco: 4.99 })), 4.99, "preço por kg: o Price do anúncio por kg (a fração do multiplicador não muda o quilo)");
  const fatiado = it({ nome: "Queijo Mussarela Fatiado", medida_valor: null, medida_unidade: null, venda_por_kg: true });
  assert.equal(C.casar(fatiado, c("Queijo Mussarela em Peça Rohden Aprox. 4,0kg", { un: "kg", mult: 4 })), null, "fatiado não é peça (caso real de 15/12/2026)");
  assert.equal(C.casar(fatiado, c("Queijo Mussarela Fatiado Kg", { un: "kg", mult: 0.2 })).equivalencia, "provavel");
  assert.equal(C.casar(it({ nome: "Acém Bovino (peça)", medida_valor: null, medida_unidade: null, venda_por_kg: true }), c("Acém Bovino Kg", { un: "kg" })).equivalencia, "provavel", "\"peça\" nas notas é embalagem, não forma");
  assert.equal(C.casar(it({ nome: "Carne Moída Patinho", medida_valor: null, medida_unidade: null, venda_por_kg: true }), c("Carne Patinho Bife Kg", { un: "kg" })), null, "moída não é bife");
  assert.equal(C.precoComparavel(it(), c("Maionese Heinz 400g", { preco: 12.34 })), 12.34);
});

test("decisão do aviso (Q7, Q10, Q15): alvo sempre; Urgente a partir de 5%; Alta e Normal 10% e R$ 1 no resumo; Baixa só na tela; Pausada nunca; silêncio 22h–7h", () => {
  assert.deepEqual(C.decidir("normal", 9, 12, 9.5), { tipo: "imediato", motivo: "abaixo_do_alvo", pct: -25, referencia: 9.5 });
  assert.equal(C.decidir("baixa", 9, 12, 9.5).tipo, "tela");
  assert.equal(C.decidir("urgente", 9.4, 10, null), null, "Urgente com 6% mas só R$ 0,60: não avisa");
  assert.equal(C.decidir("urgente", 18.9, 20, null).tipo, "imediato", "Urgente 5,5% e R$ 1,10");
  assert.equal(C.decidir("urgente", 19.5, 20, null), null, "2,5% não avisa");
  assert.equal(C.decidir("alta", 17.9, 20, null).tipo, "resumo");
  assert.equal(C.decidir("alta", 18.5, 20, null), null, "7,5% não chega a 10%");
  assert.equal(C.decidir("normal", 4.4, 5, null), null, "12% mas só R$ 0,60");
  assert.equal(C.decidir("baixa", 15, 20, null).tipo, "tela");
  assert.equal(C.decidir("pausada", 1, 20, 30), null);
  assert.equal(C.decidir("alta", 21, 20, null), null);
  assert.ok(C.emSilencio(Date.parse("2026-12-15T02:00:00Z")), "23h em Brasília");
  assert.ok(C.emSilencio(Date.parse("2026-12-15T09:30:00Z")), "6h30 em Brasília");
  assert.ok(!C.emSilencio(Date.parse("2026-12-15T10:00:00Z")), "7h em Brasília");
  assert.ok(C.jaAvisado({ preco: 10, criado_em: new Date(T0 - 864e5).toISOString() }, 10, T0), "mesmo preço: não avisa de novo");
  assert.ok(!C.jaAvisado({ preco: 10, criado_em: new Date(T0 - 864e5).toISOString() }, 9.5, T0), "caiu mais: avisa");
  assert.ok(!C.jaAvisado({ preco: 10, criado_em: new Date(T0 - 16 * 864e5).toISOString() }, 10, T0), "depois de 15 dias: avisa");
  assert.ok(C.precoRepetido({ preco_produto: "10.00", disponibilidade: "disponivel", observado_em: new Date(T0 - 36e5).toISOString() }, 10, "disponivel", T0));
  assert.ok(!C.precoRepetido({ preco_produto: 10, disponibilidade: "disponivel", observado_em: new Date(T0 - 21 * 36e5).toISOString() }, 10, "disponivel", T0));
  const m = C.mensagem([{ nome: "Maionese Heinz Pet 400g", loja: "Atacadão", preco: 9.9, pct: -17.5, motivo: "abaixo_do_pago", referencia: 12, kg: false }], true);
  assert.equal(m.url, "./#radar/hoje"); assert.match(m.corpo, /Maionese Heinz Pet 400g: R\$ 9,90 no Atacadão, 17,5% abaixo do que você pagou/); assert.match(m.corpo, /entrega à parte/);
  assert.equal(C.mensagem([], false), null);
});

/* ---------------- rodada com banco falso ---------------- */
function bancoFalso(o = {}) {
  const B = { itens: o.itens ?? [], pagos: new Map(Object.entries(o.pagos ?? {})), lojas: o.lojas ?? [], ofertas: o.ofertas ?? [], precos: o.precos ?? [], alertas: o.alertas ?? [], coletas: [], marcados: {}, enviados: [], push: o.push ?? true, seq: 0 };
  const id = (p) => p + "-" + (++B.seq);
  B.api = {
    pushLigado: async () => B.push, itens: async () => B.itens, pagos: async () => B.pagos, lojas: async () => B.lojas,
    async criarLoja(_u, f) { const l = { id: id("loja"), dominio: f.host, nome: f.nome, fonte_padrao: "api" }; B.lojas.push(l); return l.id; },
    ofertas: async (_u, ids) => B.ofertas.filter((x) => ids.includes(x.item_id)),
    async criarOferta(_u, x) { assert.ok(x.equivalencia !== "confirmada" || (x.confirmada_em && x.evidencias.length), "confirmada só com evidência"); const n = { ...x, id: id("of"), situacao: "ativa" }; B.ofertas.push(n); return n.id; },
    async atualizarOferta() {}, ultimosPrecos: async () => [], async gravarPreco(_u, p) { const n = { ...p, id: id("p") }; B.precos.push(n); return n.id; },
    ultimosAlertas: async () => B.alertas.map((a) => ({ oferta_id: a.oferta_id, preco: a.preco, criado_em: a.criado_em })),
    async gravarAlerta(_u, a) { const n = { ...a, id: id("al"), enviado_em: null }; B.alertas.push(n); return n.id; },
    async marcarEnviados(_u, ids, q) { for (const a of B.alertas) if (ids.includes(a.id)) a.enviado_em = q; },
    pendentes: async (_u, desde) => B.alertas.filter((a) => !a.enviado_em && a.criado_em >= desde),
    nomes: async () => new Map(B.itens.map((i) => [i.id, { nome: i.nome, kg: !!i.venda_por_kg }])),
    nomesLojas: async () => new Map(B.ofertas.map((x) => [x.id, B.lojas.find((l) => l.id === x.loja_id)?.nome ?? "loja"])),
    async marcarConsulta(_u, i, p) { B.marcados[i] = p; }, async iniciarColeta(_u, l) { const c = { id: id("col"), loja: l }; B.coletas.push(c); return c.id; },
    async terminarColeta(_u, i, r) { Object.assign(B.coletas.find((c) => c.id === i), r); },
  };
  return B;
}
const ctx = (B, respostas, o = {}) => { const pedidos = [];
  return { pedidos, c: { banco: B.api, agora: () => o.agora ?? T0, esperar: async () => {}, enviar: async (m) => { B.enviados.push(m); return o.aparelhos ?? "1 de 1 aparelhos"; },
    lerJson: async (u) => { pedidos.push(u); for (const [re, r] of respostas) if (re.test(u)) return typeof r === "function" ? r(u) : r; return { ok: true, json: [] }; } } }; };

test("rodada: grava loja, oferta, preço e alerta; push na hora só do confirmado; 'provável' fica na tela; agenda a próxima consulta; sem CEP na evidência", async () => {
  const B = bancoFalso({ pagos: { i1: { ultimo_preco: 12, unidade: "un" }, i2: { ultimo_preco: 10, unidade: "un" } },
    itens: [it({ prioridade_manual: "urgente", gtin: "7896102000016" }), it({ id: "i2", nome: "Manteiga Aviação 200g", medida_valor: 200, prioridade_sugerida: "alta" })] });
  const { c, pedidos } = ctx(B, [[/atacadao.*Ean/, { ok: true, json: [vtex("Maionese Heinz 400g", 9.9, { ean: "7896102000016", sellers: [{ sellerId: "loja12", sellerName: "Atacadão Loja 12", commertialOffer: { Price: 9.9, AvailableQuantity: 3 } }] })] }],
    [/atacadao.*manteiga/, { ok: true, json: [vtex("Manteiga Aviação 200g", 8.5, { sellers: [{ sellerId: "loja12", sellerName: "x", commertialOffer: { Price: 8.5, AvailableQuantity: 3 } }] })] }]]);
  const r = await catalogoDaRotina("dono", c);
  assert.equal(r.consultados, 2); assert.equal(r.imediatos, 1);
  assert.deepEqual(B.lojas.map((l) => l.dominio).sort(), ["www.atacadao.com.br", "www.samsclub.com.br"], "as lojas de catálogo nascem na 1ª rodada");
  const ofM = B.ofertas.find((x) => x.item_id === "i1"), ofT = B.ofertas.find((x) => x.item_id === "i2");
  assert.deepEqual([ofM.equivalencia, ofM.equivalencia_origem, ofT.equivalencia], ["confirmada", "regra", "provavel"]);
  assert.equal(B.alertas.find((a) => a.oferta_id === ofM.id).tipo, "imediato");
  assert.equal(B.alertas.find((a) => a.oferta_id === ofT.id).tipo, "tela", "provável nunca vai por push");
  assert.equal(B.enviados.length, 1); assert.match(B.enviados[0].corpo, /Maionese Heinz Pet 400g: R\$ 9,90 no Atacadão/);
  assert.ok(B.alertas.find((a) => a.oferta_id === ofM.id).enviado_em, "marcado como enviado");
  assert.equal(B.marcados.i1, new Date(T0 + 2 * 864e5).toISOString()); assert.equal(B.marcados.i2, new Date(T0 + 7 * 864e5).toISOString());
  for (const p of B.precos) { assert.match(p.evidencia, /Catálogo público .*; preço padrão do site; entrega à parte/); }
  assert.ok(!pedidos.some((u) => /regions|checkout|postalCode/.test(u)) && pedidos.every((u) => C.HOSTS_CATALOGO.includes(new URL(u).host)), "só a busca do catálogo das lojas aprovadas; nada de checkout nem CEP");
  assert.ok(B.coletas.every((x) => x.status === "ok"));
  /* segunda rodada no mesmo preço: não grava de novo nem avisa duas vezes */
  const n = B.alertas.length; B.itens.forEach((x) => (x.proxima_consulta_em = null));
  B.api.ultimosPrecos = async () => B.precos.map((p) => ({ oferta_id: p.oferta_id, preco_produto: p.preco_produto, disponibilidade: p.disponibilidade, observado_em: p.observado_em }));
  await catalogoDaRotina("dono", ctx(B, [[/atacadao.*Ean/, { ok: true, json: [vtex("Maionese Heinz 400g", 9.9, { ean: "7896102000016", sellers: [{ sellerId: "loja12", commertialOffer: { Price: 9.9, AvailableQuantity: 3 } }] })] }]], { agora: T0 + 36e5 }).c);
  assert.equal(B.alertas.length, n, "a mesma oportunidade nunca é avisada duas vezes");
});

test("rodada: silêncio 22h–7h vira resumo das 8h; bloqueio para a loja (sem contorno); sem aparelho o alerta fica para o resumo", async () => {
  const B = bancoFalso({ pagos: { i1: { ultimo_preco: 20 } }, itens: [it({ prioridade_manual: "urgente", gtin: "7896102000016" }), it({ id: "i2", nome: "Manteiga Aviação 200g", medida_valor: 200 })] });
  const noite = Date.parse("2026-12-15T03:00:00Z");
  const { c, pedidos } = ctx(B, [[/samsclub/, { ok: false, codigo: "recusada", motivo: "403" }], [/atacadao.*Ean/, { ok: true, json: [vtex("Maionese Heinz 400g", 15, { ean: "7896102000016" })] }]], { agora: noite });
  const r = await catalogoDaRotina("dono", c);
  assert.equal(B.alertas[0].tipo, "resumo", "de madrugada não toca: vai para o resumo"); assert.equal(B.enviados.length, 0);
  assert.equal(pedidos.filter((u) => /samsclub/.test(u)).length, 1, "depois da recusa, a loja não é chamada de novo nesta rodada");
  assert.equal(r.lojas.find((l) => l.loja === "samsclub").parada, "recusada");
  assert.equal(B.coletas.find((x) => x.erro_codigo === "recusada").status, "falha");
  /* resumo das 8h: manda, marca e não repete */
  const s = await resumoDoDono("dono", { banco: B.api, enviar: async (m) => { B.enviados.push(m); return "2 de 2 aparelhos"; }, agora: () => noite + 5 * 36e5 });
  assert.equal(s.enviado, true); assert.match(B.enviados[0].titulo, /resumo das 8h/); assert.ok(B.alertas[0].enviado_em);
  assert.equal((await resumoDoDono("dono", { banco: B.api, enviar: async () => "1 de 1 aparelhos", agora: () => noite + 6 * 36e5 })).enviado, false);
  /* sem aparelho: não marca; avisos desligados: não envia */
  const B2 = bancoFalso({ pagos: { i1: { ultimo_preco: 20 } }, itens: [it({ prioridade_manual: "urgente", gtin: "7896102000016" })] });
  const r2 = await catalogoDaRotina("dono", ctx(B2, [[/atacadao.*Ean/, { ok: true, json: [vtex("Maionese Heinz 400g", 15, { ean: "7896102000016" })] }]], { aparelhos: "nenhum aparelho com notificações ativas" }).c);
  assert.equal(r2.push.enviado, false); assert.equal(B2.alertas[0].enviado_em, null, "fica pendente para o resumo");
  const B3 = bancoFalso({ push: false, pagos: { i1: { ultimo_preco: 20 } }, itens: [it({ prioridade_manual: "urgente", gtin: "7896102000016" })] });
  await catalogoDaRotina("dono", ctx(B3, [[/atacadao.*Ean/, { ok: true, json: [vtex("Maionese Heinz 400g", 15, { ean: "7896102000016" })] }]]).c);
  assert.equal(B3.enviados.length, 0, "avisos do Radar desligados");
  /* nada devido: não chama loja nenhuma */
  const B4 = bancoFalso({ itens: [it({ proxima_consulta_em: new Date(T0 + 864e5).toISOString() })] }), x = ctx(B4, []);
  assert.equal((await catalogoDaRotina("dono", x.c)).consultados, 0); assert.equal(x.pedidos.length, 0);
});

/* ---------------- leitura de JSON com as travas ---------------- */
test("lerJson: robots.txt conferido (e lido uma vez), 403 = parar, IP interno barrado, só domínios da lista, nunca contorna", async () => {
  const pedidos = [];
  const deps = (robots, status = 200, ip = "93.184.216.34") => ({ resolver: async () => [ip], fetch: async (u) => { pedidos.push(u);
    if (u.endsWith("/robots.txt")) return new Response(robots, { status: 200, headers: { "content-type": "text/plain" } });
    return new Response(JSON.stringify([{ ok: 1 }]), { status, headers: { "content-type": "application/json" } }); } });
  const H = ["www.atacadao.com.br"], cache = new Map(), url = "https://www.atacadao.com.br/api/catalog_system/pub/products/search/?ft=cafe";
  const r = await lerJson(url, H, deps("User-agent: *\nDisallow: /checkout\n"), cache);
  assert.deepEqual([r.ok, r.json], [true, [{ ok: 1 }]]);
  await lerJson(url, H, deps("User-agent: *\nDisallow: /checkout\n"), cache);
  assert.equal(pedidos.filter((u) => u.endsWith("robots.txt")).length, 1, "robots.txt lido uma vez por rodada");
  assert.equal((await lerJson(url, H, deps("User-agent: *\nDisallow: /api/\n"))).codigo, "robots_nao");
  assert.equal((await lerJson(url, H, deps("", 403))).codigo, "recusada");
  assert.equal((await lerJson(url, H, deps("", 200, "10.0.0.1"))).codigo, "ip_privado");
  assert.equal((await lerJson("https://outra.com.br/api", H, deps(""))).codigo, "url_barrada");
});

/* ---------------- migration 094 ---------------- */
test("094 (texto): reexecutável, uma transação, nada destrutivo, alertas só pelo servidor, casa só lê, mfa, sem anon, servidor com o mínimo, cron com o segredo do Vault", () => {
  const s = semComent(SQL);
  assert.match(s, /^begin;$/m); assert.match(s, /^commit;$/m);
  assert.ok(!/drop table|truncate|delete from|drop column/i.test(s), "nada destrutivo");
  assert.match(s, /create table if not exists public\.radar_alertas/);
  assert.match(s, /create policy "casa" on public\.radar_alertas for select to authenticated/);
  assert.match(s, /foreach t in array array\['radar_alertas'\] loop/); assert.match(s, /create policy "mfa" on public\.%I as restrictive/);
  assert.match(s, /revoke all on public\.radar_alertas from public, anon, authenticated, service_role/);
  assert.match(s, /grant select on public\.radar_alertas to authenticated;/);
  assert.ok(!/grant[^;]*(insert|update|delete)[^;]*radar_alertas to authenticated/i.test(s), "o site não escreve alerta");
  assert.match(s, /grant update \(vendedor, codigo_loja, atualizado_em\) on public\.radar_ofertas to service_role/);
  assert.ok(!/grant update[^;]*equivalencia[^;]*to service_role/.test(s), "a equivalência é só do dono");
  assert.match(s, /grant update \(proxima_consulta_em\) on public\.radar_itens to service_role/);
  assert.match(s, /grant select \(dono, cep_padrao\) on public\.radar_config to service_role/);   // a 095 retira (o CEP não muda o preço lido)
  const s95 = ler("supabase/095_radar_sem_cep.sql");
  assert.match(s95, /\nbegin;\nrevoke select \(dono, cep_padrao\) on public\.radar_config from service_role;\ncommit;/); assert.ok(!/\bgrant\b|\bdrop\b|\bdelete\b/i.test(s95.replace(/^--.*$/gm, "")), "a 095 só retira");
  assert.ok(!/anon/.test(s.replace(/from public, anon, authenticated, service_role/, "")), "nada para anon");
  assert.match(s, /cron\.schedule\('radar-rotina', '20 \*\/3 \* \* \*'/); assert.match(s, /cron\.schedule\('radar-resumo', '3 11 \* \* \*'/);
  assert.match(s, /vault\.decrypted_secrets where name = 'rac_rotina'/); assert.ok(!/x-rac-rotina', '[^(]/.test(s), "o segredo vem do Vault, nunca escrito no arquivo");
  assert.match(s, /'radar_alertas', true, true, '094'/);
  assert.ok(N.SEG_TABELAS.some((t) => t.t === "radar_alertas" && t.dep === "094"), "entra no backup");
});

let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333";
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
async function banco() {
  const db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key); create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
    insert into auth.users values ('${R}'), ('${F}'), ('${X}');
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(`insert into public.membros (membro, dono) values ('${F}', '${R}');
    create table public.seguranca_catalogo (tabela text primary key, trava_mfa boolean, backup boolean, origem text, motivo text);`);
  await db.exec(ler("supabase/043_radar_precos.sql"));
  await db.exec(trecho("supabase/057_casa_radar_fiscal.sql", "do $$", "end $$;"));
  /* como em produção (conferido em 15/12/2026): o servidor não tem leitura nem escrita nas tabelas do Radar além do que a 047/093/094 concedem */
  await db.exec("revoke select, insert, update, delete on public.radar_lojas, public.radar_ofertas, public.radar_itens, public.radar_precos, public.radar_coletas, public.radar_config from service_role");
  await db.exec(ler("supabase/047_radar_service_role.sql"));
  await db.exec(ler("supabase/093_radar_entrega1.sql"));
  await db.exec(SQL); await db.exec(SQL);   // roda duas vezes sem erro
  return db;
}
async function como(db, uid, sql, params = [], aal = "aal1") {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid === "service" ? null : uid, role: uid ? "authenticated" : "anon", aal })]);
  await db.exec(uid === "service" ? "set role service_role" : uid ? "set role authenticated" : "set role anon");
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const falha = async (p) => { try { await p; } catch (e) { return e; } assert.fail("era para dar erro"); };

test("no CI o PGlite está instalado: os testes de banco da 094 não podem ser pulados", () => { if (process.env.CI) assert.ok(PGlite); });

test("094 no Postgres: o servidor grava loja, oferta, preço e alerta; casa só lê os alertas; equivalência só do dono; mfa; estranho e anon não", { skip: !PGlite, timeout: 60000 }, async () => {
  const db = await banco();
  const i = (await como(db, R, "insert into public.radar_itens (nome, origem) values ('Maionese Heinz 400g', 'comprado') returning id"))[0].id;
  const l = (await como(db, "service", `insert into public.radar_lojas (dono, nome, dominio, tipo, fonte_padrao, coleta_permitida) values ('${R}', 'Atacadão', 'www.atacadao.com.br', 'atacado', 'api', false) returning id`))[0].id;
  const o = (await como(db, "service", `insert into public.radar_ofertas (dono, item_id, loja_id, url, equivalencia, equivalencia_origem, evidencias) values ('${R}', $1, $2, 'https://www.atacadao.com.br/x/p', 'provavel', 'regra', '[{"tipo":"regra"}]') returning id`, [i, l]))[0].id;
  const p = (await como(db, "service", `insert into public.radar_precos (dono, oferta_id, fonte, evidencia, modalidade, preco_produto, frete_situacao) values ('${R}', $1, 'coleta', 'Catálogo público', 'a_vista', 9.9, 'desconhecido') returning id`, [o]))[0].id;
  const a = (await como(db, "service", `insert into public.radar_alertas (dono, item_id, oferta_id, preco_id, tipo, motivo, pct, preco, referencia) values ('${R}', $1, $2, $3, 'resumo', 'abaixo_do_pago', -17.5, 9.9, 12) returning id`, [i, o, p]))[0].id;
  assert.ok(await falha(como(db, "service", `insert into public.radar_alertas (dono, item_id, oferta_id, preco_id, tipo, motivo, preco) values ('${R}', $1, $2, $3, 'tela', 'abaixo_do_pago', 9.9)`, [i, o, p])), "um alerta por preço");
  await como(db, "service", "update public.radar_alertas set enviado_em = now() + interval '1 minute' where id = $1", [a]);
  assert.ok(await falha(como(db, "service", "update public.radar_alertas set preco = 1 where id = $1", [a])), "o servidor só marca o envio");
  await como(db, "service", "update public.radar_itens set proxima_consulta_em = now() where id = $1", [i]);
  assert.ok(await falha(como(db, "service", "update public.radar_itens set nome = 'x' where id = $1", [i])), "do produto, o servidor só agenda");
  assert.ok(await falha(como(db, "service", "update public.radar_ofertas set equivalencia = 'confirmada', confirmada_em = now() where id = $1", [o])), "confirmar é só do dono");
  await como(db, "service", "update public.radar_ofertas set vendedor = 'Loja 12' where id = $1", [o]);
  assert.ok(await falha(como(db, "service", "delete from public.radar_alertas")), "sem apagar");
  /* dono e casa leem; ninguém do site escreve alerta; o dono confirma a oferta */
  assert.equal((await como(db, F, "select count(*)::int n from public.radar_alertas"))[0].n, 1, "a Fernanda vê os alertas");
  assert.ok(await falha(como(db, F, `insert into public.radar_alertas (item_id, oferta_id, preco_id, tipo, motivo, preco) values ($1, $2, $3, 'tela', 'abaixo_do_pago', 1)`, [i, o, p])));
  assert.ok(await falha(como(db, R, "update public.radar_alertas set enviado_em = null")));
  await como(db, F, "update public.radar_ofertas set equivalencia = 'confirmada', equivalencia_origem = 'dono', confirmada_em = now() where id = $1", [o]);
  assert.ok(await falha(como(db, "service", `insert into public.radar_alertas (dono, item_id, oferta_id, preco_id, tipo, motivo, preco) values ('${R}', $1, $2, $3, 'tela', 'outro', 1)`, [i, o, p])), "check do motivo");
  /* estranho, anon e mfa */
  assert.equal((await como(db, X, "select count(*)::int n from public.radar_alertas"))[0].n, 0);
  assert.match(String((await falha(como(db, null, "select * from public.radar_alertas"))).message), /permission denied/);
  await db.exec(`insert into auth.mfa_factors values ('${R}', 'verified')`);
  assert.equal((await como(db, R, "select count(*)::int n from public.radar_alertas", [], "aal1"))[0].n, 0, "aal1 com MFA ligado não lê");
  assert.equal((await como(db, R, "select count(*)::int n from public.radar_alertas", [], "aal2"))[0].n, 1);
  assert.equal((await db.query("select count(*)::int n from public.seguranca_catalogo where origem = '094'")).rows[0].n, 1);
  await db.close();
});

/* ---------------- ligações ---------------- */
test("ligações: a rodada chama o catálogo; o aviso antigo ignora as lojas de catálogo; resumo pela rotina; loja de catálogo fora da coleta genérica; sem IA", () => {
  const idx = ler("supabase/functions/radar/index.ts"), rot = ler("supabase/functions/radar/rotina.ts"), con = ler("supabase/functions/radar/consulta.ts"), cat = ler("supabase/functions/radar/catalogo.ts");
  assert.match(rot, /catalogoDaRotina\(uid, c\.catalogo\)/);
  assert.match(idx, /corpo\.tipo !== "rodada" && corpo\.tipo !== "resumo" && corpo\.tipo !== "varredura"/);
  assert.match(idx, /resumoDoDono\(d, catalogo\(d\)\)/);
  assert.match(idx, /HOSTS_VIGIA\.includes\(l\.dominio\)/, "o aviso antigo não repete o da Entrega 2");
  assert.match(idx, /coleta_permitida: false/, "o leitor genérico de páginas não lê as lojas de catálogo");
  for (const t of [idx, con, cat]) assert.ok(!/anthropic|rac-ia|racIA/i.test(semComent(t)), "sem IA");
  assert.ok(!/[^_]cep_padrao|"radar_config"/.test(semComent(idx + con + cat)), "a função não lê o CEP");
  assert.ok(!/equivalencia:\s*"confirmada"[^}]*equivalencia_origem:\s*"ia"/.test(con));
});

/* ---------------- tela ---------------- */
const tabelasTela = () => {
  const hoje = new Date().toISOString(), it1 = "00000000-0000-4000-8000-000000000001", it2 = "00000000-0000-4000-8000-000000000002";
  return {
    radar_itens: [{ id: it1, nome: "Maionese Heinz Pet 400g", origem: "comprado", ativo: true, removido_em: null, favorito: false, prioridade_sugerida: "alta", identificacao: "ok", medida_valor: 400, medida_unidade: "g", venda_por_kg: false },
      { id: it2, nome: "Batata Inglesa", origem: "comprado", ativo: true, removido_em: null, favorito: false, prioridade_manual: "urgente", identificacao: "ok", venda_por_kg: true }],
    radar_origens: [{ id: "10000000-0000-4000-8000-000000000001", item_id: it1, chave: "n:maionese", nome: "Maionese Heinz Pet 400g", unidade: "un", compras: 4, ultimo_preco: 12, ultima_compra: "2026-12-01", menor_preco: 11, preco_medio: 11.8, gasto_total: 48 },
      { id: "10000000-0000-4000-8000-000000000002", item_id: it2, chave: "n:batata", nome: "Batata Inglesa", unidade: "kg", compras: 6, ultimo_preco: 6.5, ultima_compra: new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10), intervalo_dias: 7, ultimo_local: "Confiança (Sorocaba)", menor_preco: 5.9, preco_medio: 6.2, gasto_total: 60 }],
    radar_relacoes: [],
    radar_lojas: [{ id: "l1", nome: "Atacadão", dominio: "www.atacadao.com.br", fonte_padrao: "api" }, { id: "l2", nome: "Sam's Club", dominio: "www.samsclub.com.br", fonte_padrao: "api" }],
    radar_ofertas: [{ id: "o1", item_id: it1, loja_id: "l1", url: "https://www.atacadao.com.br/maionese-heinz-400g/p", equivalencia: "provavel", situacao: "ativa", evidencias: [] },
      { id: "o2", item_id: it2, loja_id: "l2", url: "https://www.samsclub.com.br/batata/p", equivalencia: "confirmada", situacao: "ativa", evidencias: [{ tipo: "dono" }] }],
    radar_precos: [{ id: "p1", oferta_id: "o1", observado_em: hoje, preco_produto: 9.9, disponibilidade: "disponivel", fonte: "coleta" }, { id: "p2", oferta_id: "o2", observado_em: hoje, preco_produto: 4.99, disponibilidade: "disponivel", fonte: "coleta" }],
    radar_candidatos: [{ id: "c1", item_id: it1, provedor: "serpapi", engine: "google_shopping", titulo: "Maionese Heinz Tradicional 400g", loja: "Supermercado Exemplo", preco: 10.49, preco_por_medida: 2.62, base_medida: "100 g", medida_valor: 400, medida_unidade: "g", quantidade: 1, tipo_oferta: "individual", decisao: "pendente", frete_situacao: "desconhecido", observado_em: hoje, link: "https://www.google.com/shopping/product/1", link_tipo: "google", page_token: "t1", evidencias: [] },
      { id: "c2", item_id: it1, provedor: "serpapi", engine: "google_shopping", titulo: "Maionese Heinz 400g Pet", loja: "Loja Exemplo", avaliacao: 4.6, avaliacoes: 266, preco: 11.9, preco_original: 13.5, preco_por_medida: 2.98, base_medida: "100 g", medida_valor: 400, medida_unidade: "g", quantidade: 1, tipo_oferta: "individual", decisao: "pendente", frete_situacao: "desconhecido", observado_em: hoje, link: "https://www.google.com/shopping/product/2", link_tipo: "google", evidencias: [] }],
    radar_alertas: [{ id: "a1", item_id: it2, oferta_id: "o2", preco_id: "p2", tipo: "imediato", motivo: "abaixo_do_pago", pct: -23.2, preco: 4.99, referencia: 6.5, criado_em: hoje, enviado_em: hoje }],
  };
};
test("lista da semana por mercado (Entrega 3): perto da recompra vai para o mercado mais barato agora; o resto fica onde costuma comprar; economia estimada; oferta velha não conta", () => {
  const ag = Date.parse("2026-12-15T12:00:00Z"), dia = (n) => new Date(ag - n * 864e5).toISOString();
  const orig = (id, nome, preco, local, extra = {}) => ({ id: "o-" + id, item_id: id, nome, unidade: "un", compras: 5, ultimo_preco: preco, ultima_compra: "2026-12-07", intervalo_dias: 10, ultimo_local: local, gasto_total: 50, ...extra });
  const itens = ["a", "b", "c", "d", "e"].map((id) => ({ id, nome: "Produto " + id.toUpperCase(), ativo: true, removido_em: null, identificacao: "ok" }));
  itens[4].prioridade_manual = "pausada";
  const origens = [orig("a", "A", 10, "Confiança (Sorocaba)"), orig("b", "B", 20, "Confiança (Sorocaba)"), orig("c", "C", 5, "Chicarolli"), orig("d", "D", 8, "Confiança", { ultima_compra: "2026-11-01" }), orig("e", "E", 9, "Confiança")];
  const lojas = [{ id: "l1", nome: "Atacadão" }, { id: "l2", nome: "Sam's Club" }];
  const ofertas = [{ id: "fa1", item_id: "a", loja_id: "l1", equivalencia: "confirmada", situacao: "ativa" }, { id: "fa2", item_id: "a", loja_id: "l2", equivalencia: "provavel", situacao: "ativa" },
    { id: "fb", item_id: "b", loja_id: "l2", equivalencia: "provavel", situacao: "ativa" }, { id: "fc", item_id: "c", loja_id: "l1", equivalencia: "confirmada", situacao: "ativa" }, { id: "fe", item_id: "e", loja_id: "l1", equivalencia: "confirmada", situacao: "ativa" }];
  const precos = [{ id: "1", oferta_id: "fa1", preco_produto: 8, observado_em: dia(1), disponibilidade: "disponivel" }, { id: "2", oferta_id: "fa2", preco_produto: 8.5, observado_em: dia(1), disponibilidade: "disponivel" },
    { id: "3", oferta_id: "fb", preco_produto: 15, observado_em: dia(2), disponibilidade: "disponivel" }, { id: "4", oferta_id: "fc", preco_produto: 4, observado_em: dia(20), disponibilidade: "disponivel" }, { id: "5", oferta_id: "fe", preco_produto: 1, observado_em: dia(1), disponibilidade: "disponivel" }];
  const L = N.rdiLista(itens, origens, {}, "2026-12-15"), S = N.rdiSemana(L, { ofertas, precos, lojas }, ag);
  assert.equal(S.total, 3, "D parou de comprar (passou muito do intervalo) e E está pausado");
  assert.deepEqual(S.lojas.map((g) => [g.loja, g.itens.map((z) => z.x.item.nome), g.economia]), [["Sam's Club", ["Produto B"], 5], ["Atacadão", ["Produto A"], 2]], "cada produto no mais barato; maior economia primeiro");
  assert.deepEqual(S.costume.map((g) => [g.local, g.itens.map((z) => z.x.item.nome)]), [["Chicarolli", ["Produto C"]]], "oferta de 20 dias atrás não conta: fica onde costuma comprar");
  assert.equal(S.economia, 7); assert.equal(S.conferir, 1, "a do Sam's é provável");
  assert.deepEqual(N.rdiSemana([], {}, ag), { lojas: [], costume: [], economia: 0, total: 0, conferir: 0 });
});

test("núcleo da tela: ofertas por produto (sem a recusada), abaixo do pago ou do alvo, uma por produto, texto do alerta", () => {
  const T = tabelasTela(), d = { ofertas: T.radar_ofertas, precos: T.radar_precos, lojas: T.radar_lojas };
  const l = N.rdiLista(T.radar_itens, T.radar_origens, {}, "2026-12-15"), ab = N.rdiAbaixo(l, d);
  assert.deepEqual(ab.map((z) => [z.x.item.nome, z.o.loja, z.o.pct]), [["Batata Inglesa", "Sam's Club", -23.2], ["Maionese Heinz Pet 400g", "Atacadão", -17.5]]);
  const rec = Object.assign({}, d, { ofertas: d.ofertas.map((o) => (o.id === "o1" ? { ...o, equivalencia: "rejeitada" } : o)) });
  assert.equal(N.rdiOfertas(T.radar_itens[0], T.radar_origens[0], rec.ofertas, rec.precos, rec.lojas).length, 0, "a recusada some");
  /* correção (corrige_id): a observação errada sai da tela, nem como preço atual nem como anterior (caso real: limão a R$ 79/kg corrigido para R$ 7,90) */
  const errado = { id: "p9", oferta_id: "o2", observado_em: "2026-12-15T09:49:00Z", preco_produto: 79, disponibilidade: "disponivel" }, certo = { id: "p10", oferta_id: "o2", corrige_id: "p9", observado_em: "2026-12-15T09:49:01Z", preco_produto: 7.9, disponibilidade: "disponivel" };
  const ob = N.rdiOfertas(T.radar_itens[1], T.radar_origens[1], d.ofertas, [errado, certo], d.lojas)[0];
  assert.deepEqual([ob.preco, ob.anterior], [7.9, null]);
  assert.equal(N.rdiTextoAlerta(T.radar_alertas[0]), "R$ 4,99 · 23,2% abaixo do que você pagou");
  assert.equal(N.rdiTextoAlerta({ preco: 9, motivo: "abaixo_do_alvo", referencia: 9.5 }), "R$ 9,00 · abaixo do seu preço-alvo (R$ 9,50)");
});

for (const [papel, tema] of [["dono", "light"], ["casa", "dark"]]) {
  test(`tela Entrega 2 (${papel}, ${tema === "light" ? "claro" : "escuro"}, 440 × 956): ofertas abaixo do pago, conferir na ficha, alertas, lojas; sem rolagem lateral`, { skip: pular, timeout: 180000 }, async () => {
    const T = tabelasTela();
    const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: 440, altura: 956, hash: "#radar", tabelas: T, antesDeAbrir: (p) => p.addInitScript(() => { try { localStorage.setItem("rpz-sinc", String(Date.now())); } catch (e) {} }) });
    const semLateral = async (o) => { const l = await pag.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); assert.ok(l[0] <= l[1], o + ": rolagem lateral " + l); };
    try {
      await pag.waitForSelector("#radar-view >> text=Abaixo do que você pagou");
      for (const t of ["R$ 4,99/kg no Sam's Club", "23,2% abaixo", "R$ 9,90 no Atacadão", "Conferir", "Mesmo produto"]) assert.ok(await pag.locator(`#radar-view >> text=${t}`).count() > 0, t);
      for (const t of ["Lista da semana por mercado", "No Sam's Club · economia estimada R$ 1,51", "Só leitura: nada é comprado"]) assert.ok(await pag.locator(`#radar-view >> text=${t}`).count() > 0, t);
      await semLateral("Hoje");
      for (const v of ["todos", "caro", "recompra", "conferir"]) assert.equal(await pag.locator(`#radar-view .rpz-kpis a.rac-kpi[href="#radar/produtos/${v}"]`).count(), 1, "indicador clicável: " + v);
      await pag.click('#radar-view .rpz-kpis a[href="#radar/produtos/recompra"]');
      await pag.waitForSelector('#radar-view .rpz-chips button[aria-pressed="true"]'); await pag.waitForSelector("#radar-view >> text=costuma comprar a cada 7 dias");
      assert.equal(await pag.locator('#radar-view .rpz-chips button[aria-pressed="true"]').allTextContents().then((x) => x.join("|")), "Todas|Perto da recompra", "abre Produtos já filtrado");
      assert.ok(await pag.locator("#radar-view >> text=Batata Inglesa").count() > 0); await semLateral("Produtos · Perto da recompra");
      await pag.goto(pag.url().replace(/#.*/, "#radar/produtos/caro")); await pag.waitForSelector('#radar-view .rpz-chips button[aria-pressed="true"]');
      assert.equal(await pag.locator('#radar-view .rpz-chips button[aria-pressed="true"]').allTextContents().then((x) => x.join("|")), "Todas|Pagou mais caro");
      await pag.goto(pag.url().replace(/#.*/, "#radar/produtos/todos")); await pag.waitForSelector("#radar-view .rpz-chips");
      assert.equal(await pag.locator('#radar-view .rpz-chips button[aria-pressed="true"]').allTextContents().then((x) => x.join("|")), "Todas", "Produtos no Radar limpa os filtros");
      await pag.goto(pag.url().replace(/#.*/, "#radar/produto/" + T.radar_itens[0].id));
      await pag.waitForSelector("#radar-view >> text=Ofertas nas lojas");
      for (const t of ["É este produto", "Não é", "Abrir na loja", "17,5% abaixo do que você pagou"]) assert.ok(await pag.locator(`#radar-view >> text=${t}`).count() > 0, t);
      assert.equal(await pag.locator('#radar-view a[href="https://www.atacadao.com.br/maionese-heinz-400g/p"][rel~="noopener"]').count(), 1);
      assert.ok(await pag.locator("#radar-view >> text=Outras lojas da internet").count() > 0);
      assert.ok(await pag.locator(`#radar-view >> text=${papel === "casa" ? "Só o dono da conta faz esta busca" : "Procurar este produto na internet"}`).count() > 0, "busca na internet: só o dono");
      if (papel === "dono") { // os cartões da busca usam o estilo do Radar clássico também dentro do Radar novo (antes só valia em #mercado)
        await pag.locator("#radar-view .rac-card", { hasText: "Outras lojas da internet" }).locator("summary").first().click();
        await pag.waitForSelector("#radar-view .rtcard >> text=Maionese Heinz Tradicional 400g");
        const est = await pag.evaluate(() => { const q = (s) => document.querySelector("#radar-view " + s), cs = (s) => getComputedStyle(q(s)); return [cs(".rtc-acoes").display, cs(".rtc-precos").display, cs(".rtc-cab").display, cs(".rtc-img").width, cs(".rtcard").borderTopStyle]; });
        assert.deepEqual(est, ["flex", "flex", "grid", "72px", "solid"], "estilo dos cartões da busca no Radar");
      }
      await semLateral("ficha");
      await pag.click('.rpz-abas a[href="#radar/alertas"]'); await pag.waitForSelector("#radar-view >> text=Push na hora · enviado"); await semLateral("Alertas");
      await pag.click('.rpz-abas a[href="#radar/ajustes"]'); await pag.waitForSelector("#radar-view >> text=Lojas consultadas");
      for (const t of ["Confiança", "Google Shopping (SerpApi)", "Mercado Livre"]) assert.ok(await pag.locator(`#radar-view >> text=${t}`).count() > 0, t); await semLateral("Ajustes");
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}

/* ---------------- Entrega 4: fila "Confirmar ofertas" ---------------- */
test("fila Confirmar ofertas (Entrega 4): título vem do link; só ofertas não confirmadas; pausado e fora do Radar não entram; as mais baratas que o pago primeiro, depois quem você mais compra", () => {
  assert.equal(N.rdiTituloDoLink("https://www.samsclub.com.br/feijao-carioca-emporio-sao-joao-pacote-1kg-7896086421982/p"), "Feijao carioca emporio sao joao pacote 1kg");
  assert.equal(N.rdiTituloDoLink("https://www.atacadao.com.br/queijo-gorgonzola-quata-60028/p"), "Queijo gorgonzola quata", "código da loja sai");
  assert.equal(N.rdiTituloDoLink("https://www.atacadao.com.br/maionese-heinz-400g/p"), "Maionese heinz 400g", "a medida fica");
  for (const u of ["https://x.com/123456/p", "nada", null, "", "https://loja.com/p/%E0"]) assert.equal(N.rdiTituloDoLink(u), null, String(u));
  const ag = new Date().toISOString(), it = (id, extra = {}) => ({ id, nome: "Produto " + id.toUpperCase(), ativo: true, removido_em: null, identificacao: "ok", ...extra });
  const itens = [it("a"), it("b"), it("c"), it("d", { prioridade_manual: "pausada" }), it("e"), it("f", { removido_em: ag })];
  const origens = [["a", 2], ["b", 9], ["c", 5], ["d", 9], ["e", 9], ["f", 9]].map(([id, compras]) => ({ id: "o" + id, item_id: id, unidade: "un", compras, ultimo_preco: 10, gasto_total: compras * 10 }));
  const of = (id, item_id, equivalencia) => ({ id, item_id, loja_id: "l1", url: "https://www.atacadao.com.br/" + id + "/p", equivalencia, situacao: "ativa", evidencias: [] });
  const ofertas = [of("fa", "a", "provavel"), of("fb", "b", "provavel"), of("fc", "c", "provavel"), of("fd", "d", "provavel"), of("fe", "e", "confirmada"), of("fe2", "e", "rejeitada"), of("ff", "f", "provavel")];
  const pr = (oferta_id, preco) => ({ id: "p" + oferta_id, oferta_id, observado_em: ag, preco_produto: preco, disponibilidade: "disponivel", fonte: "coleta" });
  const d = { ofertas, lojas: [{ id: "l1", nome: "Atacadão" }], precos: [pr("fa", 9), pr("fb", 12), pr("fc", 8), pr("fd", 5), pr("fe", 5), pr("ff", 5)] };
  const F = N.rdiFilaConfirmar(N.rdiLista(itens, origens, {}, ag.slice(0, 10)), d);
  assert.deepEqual(F.map((f) => f.o.oferta.id), ["fc", "fa", "fb"], "−20% antes de −10%; depois a que está acima do pago");
  assert.deepEqual(N.rdiFilaConfirmar([], d), []);
});
for (const [papel, tema] of [["dono", "light"], ["casa", "dark"]]) {
  test(`tela Confirmar ofertas (${papel}, ${tema === "light" ? "claro" : "escuro"}, 440 × 956): Hoje leva à fila; É este, Desfazer, Pular e Não é; sem rolagem lateral`, { skip: pular, timeout: 180000 }, async () => {
    const T = tabelasTela();
    const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: 440, altura: 956, hash: "#radar", tabelas: T, antesDeAbrir: (p) => p.addInitScript(() => { try { localStorage.setItem("rpz-sinc", String(Date.now())); } catch (e) {} }) });
    const semLateral = async (o) => { const l = await pag.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); assert.ok(l[0] <= l[1], o + ": rolagem lateral " + l); };
    const tem = async (t) => assert.ok(await pag.locator(`#radar-view >> text=${t}`).count() > 0, t);
    const botao = (t) => pag.locator("#radar-view .rpz-fila-acoes button", { hasText: t }).first();
    try {
      await pag.waitForSelector("#radar-view >> text=1 oferta para confirmar");
      await pag.click('#radar-view a[href="#radar/confirmar"]');
      await pag.waitForSelector("#radar-view .rpz-fila-par");
      for (const t of ["Seu produto", "Maionese Heinz Pet 400g", "Você pagou R$ 12,00", "Anúncio no Atacadão", "Maionese heinz 400g", "17,5% abaixo do que você pagou", "Falta 1 oferta", "Abrir na loja para conferir"]) await tem(t);
      await semLateral("fila");
      await botao("É este").click(); await pag.waitForSelector("#radar-view >> text=Confirmada: Maionese Heinz Pet 400g");
      await tem("Nenhuma oferta para confirmar agora"); await semLateral("fila vazia");
      await pag.locator("#radar-view .rac-alerta button", { hasText: "Desfazer" }).click(); await pag.waitForSelector("#radar-view .rpz-fila-par");
      await botao("Pular").click(); await pag.waitForSelector("#radar-view >> text=Você pulou a última oferta.");
      await pag.locator("#radar-view button", { hasText: "Ver as puladas de novo" }).click(); await pag.waitForSelector("#radar-view .rpz-fila-par");
      await botao("Não é").click(); await pag.waitForSelector("#radar-view >> text=Recusada: Maionese Heinz Pet 400g");
      await tem("Nenhuma oferta para confirmar agora");
      await pag.click('#radar-view a[href="#radar/hoje"]'); await pag.waitForSelector("#radar-view >> text=Lista da semana por mercado");
      assert.equal(await pag.locator("#radar-view >> text=para confirmar").count(), 0, "Hoje sem aviso depois da fila");
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}

/* ---------------- publicação da função ---------------- */
test("publicação da função radar: manual, só main, CLI com versão exata, testes antes e sem segredo, só o job que publica usa o Environment", () => {
  const w = ler(".github/workflows/radar-publicar.yml");
  assert.match(w, /^on:\n  workflow_dispatch:/m); assert.ok(!/push:|pull_request|schedule:/.test(w), "nada publica sozinho");
  assert.match(w, /refs\/heads\/main/); assert.match(w, /\^\[0-9\]\+\\\.\[0-9\]\+\\\.\[0-9\]\+\$/);
  assert.match(w, /permissions: \{\}/); assert.equal((w.match(/environment: supabase-producao/g) || []).length, 1);
  const verificar = w.slice(w.indexOf("  verificar:"), w.indexOf("  publicar:"));
  assert.ok(!/secrets\.|environment:/.test(verificar), "o job de testes não tem segredo"); assert.match(verificar, /tests\/radar_entrega2\.test\.mjs/);
  assert.match(w, /functions deploy radar --project-ref hofnhbxnfebfnncwxrds --no-verify-jwt --yes/);
  assert.ok(!/echo[^\n]*SUPABASE_ACCESS_TOKEN\b(?!")/.test(w.replace(/test -n "\$SUPABASE_ACCESS_TOKEN"[^\n]*/, "")), "o segredo nunca é impresso");
  for (const u of w.match(/uses: \S+/g)) assert.match(u, /@[0-9a-f]{40}$/, "ações fixadas por SHA: " + u);
});
