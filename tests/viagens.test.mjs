// Viagens: as regras puras do núcleo (NUCLEO.vi*; docs/viagens.md). Trajetos, datas e preços inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, H = 36e5, T0 = Date.parse("2027-01-10T15:00:00Z"); /* meio-dia em Brasília */
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const V = (x = {}) => ({ id: "v1", titulo: "Recife em 10/04", origem: ["VCP", "CGH"], destino: ["REC"], ida: "2027-04-10", volta: "2027-04-15", adultos: 2, criancas: 0, bebes: 1, malas: 1, alvo: null, pref: {}, estado: "ativa", avisado: {}, menor_visto: null, ...x });
const Q = Array.from({ length: 21 }, (_, i) => 100 + i * 50); /* 100, 150, … 1100 */
const voo = (p, sai, chega, cia, n, esc = 0, dia = "2027-04-10") => ({ price: p, total_duration: 80, flights: Array.from({ length: esc + 1 }, (_, i) => ({ airline: cia, flight_number: n + i, departure_airport: { id: i ? "GIG" : "CGH", time: `${dia} ${sai}` }, arrival_airport: { id: i === esc ? "REC" : "GIG", time: `${dia} ${chega}` } })) });

test("conferir: o que falta aparece; o válido passa", () => {
  assert.deepEqual(N.viConferir(V(), "2027-01-10"), []);
  const e = N.viConferir(V({ origem: [], destino: ["CGH"], ida: "2027-01-01", volta: "2026-12-01", bebes: 3, alvo: -1 }), "2027-01-10").join("|"); for (const t of ["de onde sai", "já passou", "antes da ida", "bebê de colo", "preço-alvo"]) assert.ok(e.includes(t), t);
  assert.match(N.viConferir(V({ ida: "2027-01-10" }), "2027-01-10").join(), /partir de amanhã/); assert.deepEqual(N.viConferir(V({ ida: "2027-01-10" }), "2027-01-10", true), []); assert.deepEqual(N.viFalta({ cia: ["Gol"], esc: 0, sai: "10:00" }, { cias: 5 }), [], "preferência torta não derruba");
  assert.match(N.viConferir(V({ destino: ["CGH"] }), "2027-01-10").join(), /mesmo aeroporto/); assert.match(N.viConferir(V({ ida: "2028-06-01", volta: null }), "2027-01-10").join(), /11 meses/); assert.deepEqual(N.viConferir(V({ volta: null }), "2027-01-10"), []);
});
test("faixas do ano: ótimo (10%), bom (25%), normal e caro (25% mais caras), com a frase", () => {
  assert.deepEqual(N.viFaixas(Q), { menor: 100, otimo: 200, bom: 350, meio: 600, caro: 850 });
  assert.equal(N.viFaixa(Q, 200).faixa, "otimo"); assert.equal(N.viFaixa(Q, 350).faixa, "bom"); assert.equal(N.viFaixa(Q, 850).faixa, "normal"); assert.equal(N.viFaixa(Q, 851).faixa, "caro"); assert.equal(N.viFaixa(null, 200), null); assert.equal(N.viFaixa(Q, null), null);
  assert.equal(N.viPct(Q, 850), 75); assert.equal(N.viFrase(75), "3 em cada 4 passagens do ano saíram por menos"); assert.equal(N.viFrase(50), "metade das passagens do ano saiu por menos"); assert.equal(N.viFrase(0), "é o menor preço do ano"); assert.equal(N.viPct(Q, 50), 0); assert.equal(N.viPct(Q, 5000), 100);
});
test("por adulto e trecho: tira a taxa de embarque e conta 10% do bebê de colo; ida e volta ao grupo fecham", () => {
  const v = V(), t = N.viTrecho(1500, v); assert.equal(t, Math.round((750 - 2 * N.VI_TAXA) / 2.1)); assert.ok(Math.abs(N.viGrupo(t, v) - 1500) <= 3); assert.equal(N.viTrecho(349, V({ adultos: 1, bebes: 0, volta: null })), 300); assert.equal(N.viTrecho(0, v), null); assert.equal(N.viTrecho(null, v), null);
});
test("voos da fonte: sem preço sai fora (nunca zero), ordena, tira repetido; o mais barato e o do seu jeito", () => {
  const j = { best_flights: [voo(900, "18:30", "19:50", "LATAM", "LA1"), voo(0, "07:00", "08:20", "Gol", "G9")], other_flights: [voo(700, "06:10", "11:00", "Gol", "G2", 1), voo(900, "18:30", "19:50", "LATAM", "LA1"), { price: "x" }] }, l = N.viVoos(j);
  assert.deepEqual(l.map((x) => x.p), [700, 900]); assert.deepEqual([l[0].esc, l[0].de, l[0].para, l[1].sai, l[1].chega, l[1].cia[0]], [1, "CGH", "REC", "18:30", "19:50", "LATAM"]);
  const pref = { direto: true, ida_de: "16:00" }, m = N.viMelhores(l, pref); assert.equal(m.menor.p, 700); assert.equal(m.jeito.p, 900); assert.deepEqual(N.viFalta(l[0], pref), ["1 escala", "sai antes das 16:00"]); assert.equal(N.viMelhores(l, {}).jeito, null); assert.equal(N.viMelhores([], pref).menor, null);
  assert.equal(N.viMelhores(l, { cias: ["Azul"] }).jeito, null); assert.equal(N.viFalta(l[1], { ida_de: "20:00", volta_de: "16:00" }, true).length, 0, "a volta usa a preferência da volta");
  assert.deepEqual(N.viSerieGoogle({ price_history: [[T0 / 1000, 632], [0, 5], [T0 / 1000, null], "x"] }), [["2027-01-10", 632]]); assert.deepEqual(N.viVoos({}), []);
});
test("avisos: alvo a qualquer hora; menor preço e queda só das 7h em diante; sem repetir", () => {
  const madrugada = Date.parse("2027-01-10T05:00:00Z"), v = V({ alvo: 1000, menor_visto: 1400 });
  assert.deepEqual(N.viAviso(v, 990, 1400, madrugada), { tipo: "alvo", motivo: "alvo", preco: 990, agora: true });
  assert.equal(N.viAviso({ ...v, avisado: { alvo: 990, alvo_de: 1000 } }, 985, 990, T0), null, "já avisou este alvo"); assert.equal(N.viAviso({ ...v, avisado: { alvo: 990, alvo_de: 1000 } }, 900, 990, T0).tipo, "alvo", "caiu mais");
  assert.equal(N.viAviso({ ...v, alvo: 995, avisado: { alvo: 990, alvo_de: 1000 } }, 990, 990, T0).tipo, "alvo", "mudou o alvo");
  const a = N.viAviso(V({ menor_visto: 1400 }), 1300, 1500, madrugada); assert.deepEqual([a.tipo, a.motivo, a.agora, a.antes], ["preco", "menor", false, 1400]);
  assert.equal(N.viAviso(V({ menor_visto: 1000 }), 1300, 1500, T0).motivo, "queda"); assert.equal(N.viAviso(V({ menor_visto: 1000 }), 1400, 1500, T0), null); assert.equal(N.viAviso(V(), 1300, null, T0), null, "a primeira leitura não é novidade"); assert.equal(N.viAviso(v, null, 1400, T0), null);
  assert.equal(N.viAviso(V({ menor_visto: 1400, avisado: { preco: 1390, preco_em: new Date(T0 - 2 * H).toISOString() } }), 1380, 1400, T0), null); assert.equal(N.viAviso(V({ menor_visto: 1400, avisado: { preco: 1390, preco_em: new Date(T0 - 2 * H).toISOString() } }), 1300, 1400, T0).tipo, "preco");
  const p = { preco: 1300, em: new Date(T0 - 6 * H).toISOString() }; assert.equal(N.viPendente(p, 1310, T0), "mandar"); assert.equal(N.viPendente(p, 1500, T0), "descartar"); assert.equal(N.viPendente(p, 1300, madrugada), null); assert.equal(N.viPendente(null, 1, T0), null);
  const t = N.viAvisoTexto(V({ alvo: 1000 }), { tipo: "alvo", motivo: "alvo", preco: 990 }, N.viVoos({ best_flights: [voo(990, "18:30", "19:50", "LATAM", "LA1")] })[0]); assert.match(t.titulo, /chegou no seu preço/); assert.equal(t.corpo, "R$ 990 ida e volta, total do grupo (alvo R$ 1.000). LATAM, CGH às 18:30, direto."); assert.equal(N.viAvisoTexto(V({ titulo: "Recife em 10/04" }), { tipo: "preco", motivo: "menor", preco: 990 }, null).titulo.includes("10/04"), false, "tela bloqueada não mostra a data"); assert.equal(t.url, "./#viagens/v/v1");
});
test("consultas: reserva do Radar, teto por dia, viagem nova primeiro, espalhadas pelas 24 horas", () => {
  assert.equal(N.viPorDia(30, T0), 0); assert.equal(N.viPorDia(null, T0), 0); assert.equal(N.viPorDia(30 + 22 * 5, T0), 5); assert.equal(N.viPorDia(250, Date.parse("2027-01-31T15:00:00Z")), N.VI_PLANO.maxDia);
  const p = (tipo, h, x = {}) => ({ viagem_id: "v1", tipo, estado: "ok", em: new Date(T0 - h * H).toISOString(), chave: N.viChave(V()), consultas: 1, ...x });
  assert.deepEqual([N.viProxima([V()], [], 7, 0, T0).tipo, N.viProxima([V()], [], 7, 8, T0)], ["grupo", null], "viagem nova passa na frente, mas nunca além de 8 no dia"); assert.equal(N.viProxima([V({ estado: "pausada" })], [], 7, 0, T0), null); assert.equal(N.viProxima([V()], [], 0, 0, T0), null); assert.equal(N.viProxima([V({ ida: "2027-01-10" })], [], 7, 0, T0), null, "a ida é hoje: parou");
  assert.equal(N.viProxima([V()], [p("grupo", 5)], 7, 0, T0).tipo, "historico"); assert.equal(N.viProxima([V()], [p("grupo", 5), p("historico", 24)], 7, 0, T0).tipo, "grupo"); assert.equal(N.viProxima([V()], [p("grupo", 1), p("historico", 24)], 7, 0, T0), null, "leu há pouco"); assert.equal(N.viProxima([V()], [p("grupo", 5), p("historico", 24)], 7, 7, T0), null);
  /* um dia inteiro simulado: não passa do teto e usa a madrugada em algum dia do mês */
  let madrugada = 0; for (let d = 1; d <= 28; d++) { let u = 0; const l = [p("grupo", 999), p("historico", 1)]; for (let h = 0; h < 24; h++) { const ms = Date.parse(`2027-01-${String(d).padStart(2, "0")}T00:30:00-03:00`) + h * H, r = N.viProxima([V()], l, 7, u, ms); if (r) { u++; if (h < 6) madrugada++; l.push(p(r.tipo, 0, { em: new Date(ms).toISOString() })); } } assert.ok(u <= 7 && u >= 5, `dia ${d}: ${u}`); } assert.ok(madrugada >= 28);
});
test("custo: o escolhido vale mais que a estimativa; sem preço é falta cotar, nunca zero", () => {
  const v = V({ pref: { trajeto: "carro", aluga: true } }), x = { p: 1500, de: "CGH", para: "REC", cia: ["Gol"], sai: "10:00" }, o = N.viOrcamento(v, x, [], { kml: 12, litro: 6 }), L = Object.fromEntries(o.linhas.map((l) => [l.k, l]));
  assert.equal(L.combustivel.valor, 100); assert.equal(L.estacionamento.valor, 240, "6 diárias do mais barato"); assert.equal(L.pedagio.sit, "estimado"); assert.equal(L.malas.valor, null); assert.deepEqual(o.falta, ["Malas despachadas", "Carro alugado no destino"]); assert.equal(o.total, 1500 + 100 + 240 + N.VI_REF.CGH.pedagio);
  assert.ok(N.viOrcamento(v, x, [], null).falta.includes("Combustível"), "sem o preço do litro não inventa"); assert.match(N.viEstima("combustivel", "CGH", v, { litro: 6 }).obs, /suposto/);
  const c = (t, val, a = null, e = {}) => ({ id: t + val, tipo: t, valor: val, aero: a, titulo: t, situacao: "cotado", escolhido: true, visto_em: "2027-01-10", criado_em: "2027-01-10", ...e }), o2 = N.viOrcamento(v, x, [c("estacionamento", 180, "CGH"), c("estacionamento", 90, "VCP"), c("malas", 260), c("outro", 50), c("aluguel", 800, null, { escolhido: false })], { kml: 12, litro: 6 }), M = Object.fromEntries(o2.linhas.map((l) => [l.k, l]));
  assert.equal(M.estacionamento.valor, 180, "o do aeroporto do voo"); assert.equal(M.malas.valor, 260); assert.equal(M.outro.valor, 50); assert.deepEqual(o2.falta, ["Carro alugado no destino"]);
  const bus = N.viOrcamento(V({ pref: { trajeto: "onibus" }, malas: 0 }), { ...x, de: "VCP" }, [], null); assert.deepEqual(bus.linhas.map((l) => l.k), ["voo", "onibus"]); assert.equal(bus.linhas[1].valor, 144.6); assert.deepEqual(N.viOrcamento(V({ pref: { trajeto: "onibus" }, malas: 0 }), x, [], null).falta, ["Ônibus até o aeroporto"]);
  const pa = N.viPorAeroporto(V({ malas: 0 }), [x, { ...x, p: 1400, de: "VCP" }, { ...x, p: 1600 }], [], null); assert.deepEqual(pa.map((y) => y.aero), ["VCP", "CGH"]); assert.equal(pa[1].voo.p, 1500); assert.equal(N.viOrcamento(v, null, [], null).linhas[0].valor, null);
  assert.deepEqual(N.viCotaTotal({ valor: 40, unidade: "dia" }, v), { valor: 240, conta: "R$ 40,00 × 6 diárias" }); assert.equal(N.viCotaTotal({ valor: 36.15, unidade: "pessoa" }, v).valor, 72.3); assert.equal(N.viCotaTotal({ valor: 99, unidade: "total" }, v).conta, null);
});
test("comprei, agenda, datas vizinhas, bebê de colo e busca de aeroporto", () => {
  const e = N.viEconomia(V({ preco_pago: 1500 }), Q); assert.equal(e.meio, N.viGrupo(600, V())); assert.equal(e.dif, e.meio - 1500); assert.equal(e.faixa.faixa, "bom"); assert.equal(N.viEconomia(V(), Q), null);
  const ag = N.viNaAgenda([{ data: "2027-04-12", t: "x" }], [V({ estado: "comprada" }), V({ id: "v2" })], "2027-01-10"); assert.deepEqual(ag.map((x) => x.data), ["2027-04-10", "2027-04-12", "2027-04-15"]); assert.equal(ag[0].href, "#viagens/v/v1"); assert.deepEqual(N.viNaAgenda([], [V({ estado: "comprada" })], "2028-01-01"), []);
  assert.deepEqual(N.viVizinhas(V(), "2027-01-10").map((x) => x.ida + "/" + x.volta), ["2027-04-09/2027-04-14", "2027-04-11/2027-04-16", "2027-04-09/2027-04-15", "2027-04-10/2027-04-16"]); assert.equal(N.viVizinhas(V({ volta: null }), "2027-01-10").length, 4); assert.ok(N.viVizinhas(V(), "2027-04-09").every((x) => x.ida > "2027-04-09"));
  assert.deepEqual(N.viColo("2025-04-12", V()), { faz: "2027-04-12" }); assert.equal(N.viColo("2025-04-16", V()), null); assert.equal(N.viColo("2020-01-01", V({ bebes: 0 })), null); assert.equal(N.viColo(null, V()), null);
  const l = JSON.parse(ler("dados/voos/aeroportos.json")).lista; assert.equal(N.viAcharAero(l, "congonhas")[0][0], "CGH"); assert.equal(N.viAcharAero(l, "udi")[0][0], "UDI"); assert.equal(N.viAcharAero(l, "Uberlandia")[0][0], "UDI"); assert.deepEqual(N.viAcharAero(l, "x"), []); assert.deepEqual(N.viAcharAero(null, "rec"), []);
});
test("carro: consumo e litro pelos abastecimentos do Civic; sem abastecimento, nada inventado", () => {
  assert.deepEqual(N.viCarro([]), { kml: null, litro: null, em: null }); const r = (data, km, litros) => ({ quem: "civic", tipo: "abastecimento", data, dados: { km, litros, custo: litros * 6, tanque: "cheio" } }), c = N.viCarro([r("2027-01-01", 1000, 40), r("2027-01-08", 1480, 40), { ...r("2027-01-09", 9000, 5), quem: "moto" }]); assert.equal(c.kml, 12); assert.equal(c.litro, 6); assert.equal(c.em, "2027-01-08");
});
test("a resposta do topo: faixa das datas no total do grupo, conselho com motivo, alvos prontos e bagagem em português", () => {
  const v = V({ adultos: 2, criancas: 0, bebes: 1 }), h = (x = {}) => ({ tipico: [710, 2150], aero_de: "CGH", aero_para: "REC", ...x }), w = (p) => ({ p, de: "CGH", para: "REC" });
  const t = N.viTipico(v, w(1442), h()); assert.deepEqual([t.de, t.ate, t.nivel], [1420, 4300, "piso"]); assert.ok(t.pos >= 20 && t.pos < 25); assert.equal(N.viTipico(v, w(1400), h()).nivel, "abaixo"); assert.equal(N.viTipico(v, w(3000), h()).nivel, "normal"); assert.equal(N.viTipico(v, w(5000), h()).nivel, "acima");
  assert.equal(N.viTipico(v, w(1442), h({ aero_de: "VCP" })), null, "faixa de outro aeroporto não serve"); assert.equal(N.viTipico(v, w(1442), h({ tipico: null })), null); assert.equal(N.viTipico(v, w(1442), { serie: { tipico: [710, 2150] } }).de, 1420); assert.equal(N.viTipico(v, null, h()), null);
  for (const p of [1, 1420, 4300, 99999]) { const q = N.viTipico(v, w(p), h()).pos; assert.ok(q >= 3 && q <= 97, p + ": " + q); }
  const c = (p, hoje) => N.viConselho(v, N.viTipico(v, w(p), h()), null, hoje); assert.equal(c(1400, "2027-01-10").titulo, "Vale comprar"); assert.equal(c(1442, "2027-01-10").decisao, "comprar"); assert.equal(c(3000, "2027-01-10").titulo, "Dá para esperar"); assert.match(c(3000, "2027-04-09").motivo, /falta só 1 dia:/); assert.equal(c(5000, "2027-01-10").titulo, "Vale esperar"); assert.equal(c(5000, "2027-04-01").titulo, "Caro, e o prazo é curto");
  assert.equal(N.viConselho(v, null, null, "2027-01-10"), null, "sem comparação, sem conselho"); assert.match(N.viConselho(v, null, { faixa: "caro" }, "2027-01-10").motivo, /para esta rota/);
  const a = N.viAlvos(v, { hoje: 1442, menor: 1376, faixas: N.viFaixas(Q) }); assert.ok(a.length && a.every((x, i) => x.valor < 1442 && (!i || x.valor < a[i - 1].valor))); assert.ok(a.some((x) => x.valor === 1380)); assert.ok(N.viAlvos(v, { faixas: N.viFaixas(Q) }).length === 2); assert.deepEqual(N.viAlvos(v, {}), []);
  assert.deepEqual(N.viBagagem(["1 free carry-on", "2 free checked bags", "1st checked bag: R$ 120", "Something else"]), ["1 mala de mão incluída", "2 malas despachadas incluídas", "1ª mala despachada: R$ 120", "Something else"]); assert.equal(N.viDS("2027-03-25"), "qui 25/03");
  assert.match(N.viParecerEntrada(v, { ...w(1442), cia: ["Gol"] }, [], null, "2027-01-10", h()), /de R\$ 1\.420 a R\$ 4\.300\. O preço de hoje está dentro dela, perto do menor valor/);
});
test("parecer: a entrada leva só números já calculados", () => { const t = N.viParecerEntrada(V({ alvo: 1000 }), { p: 1500, de: "CGH", cia: ["Gol"] }, [["2027-01-08", 700], ["2027-01-09", 650]], N.viFaixa(Q, 312), "2027-01-10"); for (const x of ["Faltam 90 dias", "R$ 1.500", "menor R$ 650", "Preço-alvo do dono: R$ 1.000", "percentil 21"]) assert.ok(t.includes(x), x + "\n" + t); });
test("dados da ANAC: 12 meses, rotas e percentis em ordem; a cópia do servidor é a mesma regra", () => {
  const r = JSON.parse(ler("dados/voos/resumo.json")); assert.ok(r.rotas > 1500); const j = JSON.parse(ler("dados/voos/rotas/CGH.json")), p = j.pares.REC ?? j.pares.UDI; assert.equal(p.q.length, 21); assert.ok(p.q.every((x, i) => !i || x >= p.q[i - 1])); assert.equal(p.meses.length, 12); assert.ok(p.q[0] >= 30);
  assert.match(ler("supabase/functions/viagens/nucleo_viagens.js"), /^\/\/ GERADO de nucleo\.js/);
});
