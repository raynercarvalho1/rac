// Testes do abastecimento e dos veículos: leitura das fotos (painel e bomba), conferência, duplicidade, edição, consumo de tanque
// cheio a tanque cheio, custo por km, preços e a entrada no Painel. Sem rede, sem banco e sem chamada paga (docs/veiculos.md).
// O registro da NMax de 31/10/2026 é só fixture: não existe no banco de produção.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { ACOES } from "../supabase/functions/rac-ia/acoes.ts";
import { respostaDemo } from "../supabase/functions/rac-ia/demo.ts";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const raiz = new URL("../", import.meta.url);
const FX = JSON.parse(fs.readFileSync(new URL("tests/fixtures/veiculos/nmax-2026-10-31.json", raiz), "utf8"));
const NMAX = FX.registro;
const famJs = fs.readFileSync(new URL("js/familia.js", raiz), "utf8");
const painelJs = fs.readFileSync(new URL("js/painel.js", raiz), "utf8");
const IA = ACOES["abastecimento.interpretar"];

/* um abastecimento no formato do banco */
let seq = 0;
const ab = (quem, data, km, litros, total, tanque, extra = {}) => ({ id: "r" + (++seq), quem, tipo: "abastecimento", data, valor: null,
  dados: { ...(km != null ? { km } : {}), ...(litros != null ? { litros } : {}), ...(total != null ? { custo: total } : {}), ...(tanque ? { tanque } : {}), ...extra } });
const perto = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
/* a mesma conta da tela: lê os campos de um registro como a conferência coleta */
const campos = (r) => { const A = N.abLer(r); return { quem: A.quem, data: A.data, hora: A.hora, km: A.km, litros: A.litros, preco: A.preco, total: A.total, combustivel: A.combustivel, tanque: A.tanque, pagamento: A.pagamento, origem: A.origem }; };

/* ---------- leitura das fotos (a ação da IA) ---------- */
test("foto da bomba: lê combustível, litros, preço e total; sem painel, a km fica vazia", () => {
  const v = IA.validar(FX.leituras.bomba, { veiculo_sugerido: "moto" });
  assert.equal(v.ok, true);
  assert.deepEqual([v.resultado.km, v.resultado.litros, v.resultado.preco_litro, v.resultado.total, v.resultado.combustivel], [null, 4.581, 6.39, 29.27, "gasolina"]);
  assert.deepEqual(v.avisos, [], "4,581 × 6,39 = 29,27: a conta da bomba fecha");
  const r = N.lerAbast(N.iaAbastTexto(v.resultado));
  assert.equal(r.km, null); assert.equal(r.litros, 4.581); assert.equal(r.total, 29.27); assert.equal(r.posto, "Posto dos Tropeiros");
});

test("foto do painel: lê o hodômetro e o veículo; sem bomba, litros e valores ficam vazios", () => {
  const v = IA.validar(FX.leituras.painel, { veiculo_sugerido: "moto", ultima_km: 18172 });
  assert.equal(v.ok, true);
  assert.deepEqual([v.resultado.veiculo, v.resultado.km, v.resultado.litros, v.resultado.total], ["moto", 18181, null, null]);
  const r = N.lerAbast(N.iaAbastTexto(v.resultado));
  assert.equal(r.veiculo, "moto"); assert.equal(r.km, 18181); assert.equal(r.litros, null); assert.equal(r.preco, null);
});

test("fotos ilegíveis: nada é inventado e a leitura é recusada; número que não é número também", () => {
  assert.equal(IA.validar(FX.leituras.ilegivel, {}).ok, false);
  assert.equal(IA.validar({ ...FX.leituras.bomba, litros: "4,58" }, {}).ok, false);
  assert.equal(IA.validar({ ...FX.leituras.painel, km: 18181.5 }, {}).ok, false);
  const r = N.lerAbast("não consegui ler a foto");
  assert.deepEqual([r.km, r.litros, r.preco, r.total], [null, null, null, null]);
});

test("painel com km menor que a última: avisa que pode ser o Trip", () => {
  const v = IA.validar({ ...FX.leituras.painel, km: 1818 }, { ultima_km: 18172 });
  assert.equal(v.ok, true); assert.match(v.avisos.join(" "), /Trip/);
});

test("DEMO nunca chega à conferência (a resposta simulada não vira texto) e a IA não grava", () => {
  const demo = { ...respostaDemo("abastecimento.interpretar", { veiculo_sugerido: "moto" }), _demo: true };
  assert.equal(N.iaAbastTexto(demo), "");
  assert.equal(IA.real, true, "o teto do código não mudou");
  const f = famJs.slice(famJs.indexOf("function abForm("), famJs.indexOf("/* \"Informar km\""));
  assert.match(f, /var t=r&&r\.ok&&r\.modo==="REAL"&&r\.resultado\?NUCLEO\.iaAbastTexto\(r\.resultado\):"";\s*if\(t\)\{var L=lerAbast\(t\);if\(r\.resultado\.preco_litro==null\)L\.preco=null;if\(r\.resultado\.total==null\)L\.total=null;aplicarIA\(L,r\.avisos\);return\}/, "só REAL validado preenche o formulário, sem preço ou total calculados");
  const ap = f.slice(f.indexOf("function aplicarIA("), f.indexOf("iaB.onclick="));
  assert.ok(ap.length > 100 && !/SB\.|insert|update\(|gravarAbast/.test(ap), "a resposta da IA não grava nada");
  const ia = f.slice(f.indexOf("iaB.onclick="), f.indexOf("function anexar("));
  assert.ok(!/SB\.|insert|update\(|gravarAbast/.test(ia), "o botão da IA não grava nada");
});

test("abastecimento sem modo demonstrativo: o botão de IA só aparece com leitura real; sem colar do Claude; o Salvar depende dos obrigatórios", () => {
  const f = famJs.slice(famJs.indexOf("function abForm("), famJs.indexOf("/* \"Informar km\""));
  assert.ok(!/DEMONSTRAÇÃO|PEDIDO_ABAST|abClaude|Colar a resposta|iaBotao\(/.test(famJs), "sem texto de demonstração, sem o caminho de colar a resposta do Claude");
  assert.match(f, /iaBox=h\("div",\{class:"abia",hidden:""\}/, "a caixa da IA nasce escondida");
  assert.match(f, /veicIaReal\(\)\.then\(function\(sim\)\{if\(sim&&f\.isConnected!==false\)iaBox\.hidden=false\}\)/, "só aparece quando a leitura é real");
  assert.match(famJs, /NUCLEO\.iaAcaoReal\(c,"abastecimento\.interpretar",isOwner\(\)\)/, "mesma regra do servidor");
  assert.match(f, /salvar\.disabled=!gravado&&r\.erros\.length>0/, "Salvar desabilitado enquanto houver erro");
  assert.match(f, /var exigir=\["litros","total"\]\.filter\(function\(k\)\{return novo\|\|A\[k\]!=null\}\)/, "obrigatórios: litros e total (a edição não piora o registro antigo)");
  assert.match(f, /exigirTanque:false,exigirComb:novo/, "tanque opcional; combustível obrigatório no lançamento novo");
  assert.ok(!/c\.total=Math\.round|c\.preco=Math\.round/.test(f), "a tela não grava o campo calculado");
  assert.match(f, /NUCLEO\.abPrecoCalc\(c\.litros,c\.total\)/, "o preço por litro é mostrado como conta");
  assert.ok(!/fFotos\.addEventListener\("change",function\(\)\{[^}]*(lit|tot|km)\.value/.test(f), "escolher foto não mexe nos campos");
  assert.match(f, /type:"file",multiple:"",accept:"image\/\*,application\/pdf","aria-label":"Fotos do abastecimento"/, "um campo único de fotos");
});

/* ---------- conferência e correção manual ---------- */
test("o abastecimento da NMax (31/10) passa na conferência sem erro nem aviso", () => {
  const A = N.abLer(NMAX);
  assert.deepEqual([A.km, A.litros, A.preco, A.total, A.tanque, A.combustivel, A.posto, A.pagamento], [18181, 4.581, 6.39, 29.27, "cheio", "gasolina comum", "Posto dos Tropeiros, Sorocaba", "Crédito Mastercard"]);
  const r = N.abConferir(campos(NMAX), { hoje: "2026-11-01", ultimaKm: 18172, exigirTanque: true, exigir: ["km", "litros", "preco", "total"] });
  assert.deepEqual(r, { erros: [], avisos: [] });
});

test("campos ausentes ou ilegíveis: a conferência pede o que falta e não salva", () => {
  const c = { quem: "moto", data: "2026-10-31", km: 18181, litros: null, preco: null, total: null, tanque: null };
  const r = N.abConferir(c, { hoje: "2026-11-01", exigirTanque: true });
  assert.ok(r.erros.some((e) => /litros e o total/.test(e)));
  assert.ok(r.erros.some((e) => /tanque/.test(e)), "tanque cheio ou parcial é obrigatório no lançamento novo");
  assert.ok(N.abConferir({ ...c, quem: "", litros: 4.58, total: 29.27, tanque: "cheio" }, {}).erros.some((e) => /veículo/.test(e)));
  assert.ok(N.abConferir({ ...c, data: "2026-11-05", litros: 4.58, total: 29.27, tanque: "cheio" }, { hoje: "2026-11-01" }).erros.some((e) => /futuro/.test(e)));
  assert.ok(N.abConferir({ ...c, km: 18181.5, litros: 4.58, total: 29.27, tanque: "cheio" }, {}).erros.some((e) => /inteiro/.test(e)));
  assert.ok(N.abConferir({ ...c, litros: 450, total: 29.27, tanque: "cheio" }, {}).erros.some((e) => /litros parecem/.test(e)));
  const semKm = N.abConferir({ ...c, km: null, litros: 4.58, total: 29.27, tanque: "cheio" }, {});
  assert.deepEqual(semKm.erros, []); assert.match(semKm.avisos.join(" "), /entra nos gastos, mas não no cálculo de consumo/);
  assert.ok(N.abConferir({ ...c, combustivel: "", litros: 4.58, total: 29.27 }, { exigirComb: true }).erros.some((e) => /combustível/.test(e)), "lançamento novo pede o combustível");
});

test("correção manual: a conta errada impede salvar, e o valor corrigido passa", () => {
  const base = { quem: "moto", data: "2026-10-31", km: 18181, litros: 4.58, preco: 6.39, total: 92.7, tanque: "cheio" };
  assert.match(N.abConferir(base, {}).erros.join(" "), /diferente do total/, "divergência relevante impede salvar");
  assert.deepEqual(N.abConferir({ ...base, total: 29.27 }, {}).avisos, []);
  assert.match(N.abConferir({ ...base, total: 29.27, km: 1818 }, { ultimaKm: 18172 }).avisos.join(" "), /Trip/);
  assert.match(N.abConferir({ ...base, total: 29.27, km: 28181 }, { ultimaKm: 18172 }).avisos.join(" "), /5\.000 km/);
});

test("gravação nova: dados com os campos da conferência, origem e custo; nada de atualizadoEm", () => {
  const d = N.abDados(campos(NMAX), null, "2026-11-01T12:00:00Z");
  assert.deepEqual(d, { ...NMAX.dados, itensCusto: [["4,581 l de gasolina comum", 29.27]] });
  assert.equal(d.atualizadoEm, undefined);
  assert.equal(N.abDados({ ...campos(NMAX), origem: "ia" }, null, "x").origem, "ia");
});

test("edição: atualiza atualizadoEm, guarda a versão anterior, preserva o resto e nunca mexe em criado_em", () => {
  const reg = { ...NMAX, dados: { ...NMAX.dados, alertas: ["injeção eletrônica (motor)"], origem: "ia" } };
  const d1 = N.abDados({ ...campos(reg), litros: 4.6, total: 29.39 }, reg, "2026-11-02T10:00:00Z");
  assert.equal(d1.atualizadoEm, "2026-11-02T10:00:00Z");
  assert.deepEqual(d1.alertas, ["injeção eletrônica (motor)"], "o que já estava no registro continua");
  assert.equal(d1.origem, "ia", "a origem do lançamento não muda na edição");
  assert.deepEqual(d1.versoes, [{ em: "2026-11-01T12:00:00Z", data: "2026-10-31", km: 18181, litros: 4.581, precoLitro: 6.39, custo: 29.27, combustivel: "gasolina comum", tanque: "cheio", pagamento: "Crédito Mastercard" }]);
  assert.ok(!("criado_em" in d1));
  const d2 = N.abDados({ ...campos({ ...reg, dados: d1 }), pagamento: null }, { ...reg, dados: d1 }, "2026-11-03T10:00:00Z");
  assert.equal(d2.versoes.length, 2); assert.equal(d2.versoes[1].em, "2026-11-02T10:00:00Z");
  assert.ok(!("pagamento" in d2), "campo apagado na correção sai do registro");
  assert.ok(famJs.includes('SB.from("registros").update(row).eq("id",id)'), "a edição atualiza o mesmo registro (não cria outro)");
});

test("lançamento novo (decisão do dono, 14/12/2026): só veículo, data, combustível, litros e total; sem km, sem tanque e sem foto salva", () => {
  const ex = { hoje: "2026-12-14", exigirComb: true, exigir: ["litros", "total"] };
  const min = { quem: "moto", data: "2026-12-14", combustivel: "gasolina comum", litros: 5, total: 30, km: null, preco: null, tanque: null };
  assert.deepEqual(N.abConferir(min, ex).erros, [], "o mínimo salva");
  for (const [k, nome] of [["litros", "litros"], ["total", "total pago"]]) {
    for (const v of [null, 0, -1]) assert.ok(N.abConferir({ ...min, [k]: v }, ex).erros.some((e) => e.includes(nome)), `${k}=${v} tem que impedir`);
  }
  assert.match(N.abConferir({ ...min, litros: null, total: null }, ex).erros.join(" "), /os litros e o total pago/);
  /* preço digitado à mão: confere com litros × total (a bomba arredonda centavos) */
  assert.deepEqual(N.abConferir({ ...min, litros: 4.581, preco: 6.39, total: 29.3 }, ex).erros, []);
  assert.ok(N.abConferir({ ...min, litros: 4.581, preco: 6.39, total: 29.9 }, ex).erros.some((e) => /diferente do total/.test(e)));
  /* os números simulados da DEMO (litros 1, preço 1, total 1) não passam: R$ 1 é total impossível só se < 0,50; aqui o limite dos litros pega 0 */
  assert.ok(N.abConferir({ ...min, litros: 0, total: 1 }, ex).erros.length);
  /* edição de registro antigo: só exige o que ele já tinha */
  assert.deepEqual(N.abConferir({ ...min, km: null, preco: null, total: 160, litros: 38, combustivel: null }, { exigir: ["litros", "total"] }).erros, []);
  /* a km nunca é inventada: abDados sem km não grava km */
  assert.ok(!("km" in N.abDados(min, null, "x")), "sem km no formulário, sem km no registro");
  assert.ok(!("precoLitro" in N.abDados(min, null, "x")), "o preço calculado não é gravado");
});

test("preço por litro calculado (total ÷ litros) quando não foi anotado; o anotado vale mais", () => {
  assert.equal(N.abPrecoCalc(5, 30), 6); assert.equal(N.abPrecoCalc(4.581, 29.27), 6.389); assert.equal(N.abPrecoCalc(null, 30), null); assert.equal(N.abPrecoCalc(5, 0), null);
  assert.equal(N.abLer(ab("moto", "2026-12-14", null, 5, 30, null)).precoEf, 6);
  assert.equal(N.abLer(ab("moto", "2026-12-14", null, 5, 30, null)).preco, null, "o campo anotado continua vazio");
  assert.equal(N.abLer(ab("moto", "2026-12-14", null, 4.581, 29.27, null, { precoLitro: 6.39 })).precoEf, 6.39);
  /* o registro sem km entra no gasto do mês, nos litros e no preço */
  const r = N.abResumo([ab("moto", "2026-12-14", null, 5, 30, null)], "2026-12-01", "2026-12-31");
  assert.deepEqual([r.n, r.gasto, r.litros, r.precos.ponderado, r.precos.simples, r.consumo.validos], [1, 30, 5, 6, 6, 0]);
});

/* ---------- duplicidade ---------- */
test("duplicidade: mesmo veículo e data com a mesma km, ou com o mesmo total e litros", () => {
  const l = [NMAX];
  assert.equal(N.abDuplicado(campos(NMAX), l, null).id, NMAX.id);
  assert.equal(N.abDuplicado(campos(NMAX), l, null).forte, true, "mesma km: é o mesmo abastecimento (não grava)");
  const fraco = N.abDuplicado({ ...campos(NMAX), km: null }, l, null);
  assert.ok(fraco, "sem km, total e litros iguais parecem o mesmo"); assert.equal(fraco.forte, false, "mas pode ser outro igual no mesmo dia: a tela pergunta");
  assert.equal(N.abDuplicado({ ...campos(NMAX), km: 18300, total: 30, litros: 5 }, l, null), null, "outro abastecimento no mesmo dia");
  assert.equal(N.abDuplicado({ ...campos(NMAX), quem: "civic" }, l, null), null, "outro veículo");
  assert.equal(N.abDuplicado({ ...campos(NMAX), data: "2026-11-01" }, l, null), null, "outro dia");
  assert.equal(N.abDuplicado(campos(NMAX), l, NMAX.id), null, "na edição, o próprio registro não conta");
});

test("toque duplo e nova tentativa não gravam duas vezes (id da tela, trava e consulta antes de gravar)", () => {
  const f = famJs.slice(famJs.indexOf("function abForm("), famJs.indexOf("/* \"Informar km\""));
  const clique = f.slice(f.indexOf("salvar.onclick=function(){"));
  assert.match(clique, /^salvar\.onclick=function\(\)\{\s*if\(salvando\)return;/, "a trava é a primeira coisa do clique");
  assert.ok(clique.indexOf("salvando=true;salvar.disabled=true;") < clique.indexOf("gravarAbast(c)"), "trava antes de qualquer gravação");
  assert.match(f, /id=reg\?reg\.id:abNovoId\(\)/, "um id por tela");
  assert.match(f, /row\.id=id;return inserir\(row\)/, "o insert leva o id da tela");
  assert.match(f, /r\.error\.code==="23505"/, "id repetido = mesma gravação, não outra");
  const g = f.slice(f.indexOf("function gravarAbast("));
  assert.ok(g.indexOf("abDuplicado") < g.indexOf("inserir(row)"), "procura no banco antes de gravar");
  assert.match(g, /dup\.forte\|\|!mesmoAssim/, "repetido forte sempre bloqueia; o fraco só passa com Salvar mesmo assim");
  assert.match(f, /navigator\.onLine===false/, "sem internet não tenta gravar");
});

/* ---------- consumo ---------- */
test("primeiro abastecimento completo, sem histórico: só referência, sem consumo", () => {
  const c = N.abConsumo([NMAX]);
  assert.deepEqual([c.trechos.length, c.cheios, c.kml, c.custoKm], [0, 1, null, null]);
});

test("cheio em 18.181 e o próximo cheio em 18.400: 219 km ÷ litros do segundo", () => {
  const c = N.abConsumo([NMAX, ab("moto", "2026-11-06", 18400, 5.1, 32.59, "cheio")]);
  assert.equal(c.validos, 1); assert.equal(c.km, 219); perto(c.kml, 219 / 5.1); perto(c.custoKm, 32.59 / 219);
});

test("parcial no meio: os litros dele entram no trecho até o próximo cheio", () => {
  const c = N.abConsumo([NMAX, ab("moto", "2026-11-03", 18290, 2, 12.78, "parcial"), ab("moto", "2026-11-06", 18400, 3.1, 19.81, "cheio")]);
  assert.equal(c.trechos.length, 1); perto(c.litros, 5.1); perto(c.kml, 219 / 5.1); perto(c.custoKm, (12.78 + 19.81) / 219);
});

test("completos e parciais em sequência: média ponderada ≠ média simples", () => {
  const L = [ab("moto", "2026-09-01", 18000, 4, 25, "cheio"), ab("moto", "2026-09-05", 18100, 2, 12.6, "parcial"), ab("moto", "2026-09-08", 18150, 1.5, 9.45, "parcial"),
    ab("moto", "2026-09-12", 18300, 3, 18.9, "cheio"), ab("moto", "2026-09-20", 18420, 2.5, 15.75, "parcial"), ab("moto", "2026-09-25", 18600, 5, 32, "cheio")];
  const c = N.abConsumo(L);
  assert.equal(c.validos, 2);
  perto(c.trechos[0].litros, 6.5); perto(c.trechos[0].kml, 300 / 6.5); perto(c.trechos[1].litros, 7.5); perto(c.trechos[1].kml, 40);
  perto(c.kml, 600 / 14, 1e-9); perto(c.kmlSimples, (300 / 6.5 + 40) / 2, 1e-9);
  perto(c.custoKm, (40.95 + 47.75) / 600, 1e-9);
  /* a ordem de entrada não importa */
  perto(N.abConsumo(L.slice().reverse()).kml, 600 / 14, 1e-9);
});

test("parcial antes do primeiro cheio e depois do último não geram média", () => {
  const c = N.abConsumo([ab("moto", "2026-10-01", 17900, 2, 12, "parcial"), NMAX, ab("moto", "2026-11-02", 18250, 2, 12.78, "parcial")]);
  assert.deepEqual([c.trechos.length, c.kml], [0, null]);
});

test("trecho com dado incompleto, incoerente ou km inválida é descartado (com o motivo), nunca estimado", () => {
  const caso = (meio, fim) => N.abConsumo([NMAX, ...meio, fim || ab("moto", "2026-11-06", 18400, 3.1, 19.81, "cheio")]).trechos[0];
  assert.match(caso([ab("moto", "2026-11-03", 18290, null, 12.78, "parcial")]).motivo, /litros/);
  /* abastecimento do meio sem marcação de tanque não corta o trecho: os litros dele entram (14/12/2026) */
  const semMarca = caso([ab("moto", "2026-11-03", 18290, 2, 12.78, null)]);
  assert.equal(semMarca.ok, true); perto(semMarca.litros, 5.1);
  assert.match(caso([ab("moto", "2026-11-03", 18100, 2, 12.78, "parcial")]).motivo, /fora de ordem/);
  assert.match(caso([], ab("moto", "2026-11-06", 18100, 3.1, 19.81, "cheio")).motivo, /não aumentou/);
  /* cheio sem km não é ponta de trecho: fica no meio do próximo trecho com km */
  assert.equal(N.abConsumo([NMAX, ab("moto", "2026-11-06", null, 3.1, 19.81, "cheio")]).trechos.length, 0);
  assert.match(caso([], ab("moto", "2026-11-06", 28400, 3.1, 19.81, "cheio")).motivo, /impossível/, "10.219 km com 3,1 l");
  for (const t of [caso([ab("moto", "2026-11-03", 18290, null, 12.78, "parcial")]), caso([], ab("moto", "2026-11-06", 28400, 3.1, 19.81, "cheio"))]) {
    assert.equal(t.ok, false); assert.equal(t.kml, null);
  }
  const c = N.abConsumo([NMAX, ab("moto", "2026-11-03", 18290, null, 12.78, "parcial"), ab("moto", "2026-11-06", 18400, 3.1, 19.81, "cheio")]);
  assert.deepEqual([c.validos, c.descartados, c.kml], [0, 1, null]);
});

test("registros sem km: entram nos gastos, ficam fora do consumo, e a km é informada depois, um por um e só com confirmação", () => {
  const L = [ab("civic", "2026-08-01", null, 40, 240, "cheio"), ab("civic", "2026-08-20", null, 38, 228, "cheio")];
  assert.deepEqual([N.abConsumo(L).ancoras, N.abConsumo(L).kml], [0, null]);
  assert.equal(N.abTopo(L, "2026-08-25").gastoMes, 468, "o gasto conta mesmo sem km");
  const m = famJs.slice(famJs.indexOf("function abInformarKm("), famJs.indexOf("/* histórico do veículo"));
  assert.equal((m.match(/SB\.from\("registros"\)\.update/g) || []).length, 1); assert.match(m, /\.eq\("id",r\.id\)/);
  assert.ok(m.indexOf("SB.from") > m.indexOf("ok.onclick"), "só grava no Salvar km");
  assert.match(m, /if\(av&&!conf\)\{conf=true;/, "km fora da ordem das vizinhas pede um segundo toque");
  assert.match(m, /NUCLEO\.abDados\(c,r,/, "grava com versão (os valores anteriores ficam no registro)");
  const hi = famJs.slice(famJs.indexOf("function abHistorico("), famJs.indexOf("function veicTopo("));
  assert.match(hi, /A\.km==null\?h\("small",\{class:"vp absemkm",text:"sem km"\}\)/, "marcação discreta sem km");
  assert.match(hi, /text:"Informar km"/);
  assert.ok(!/abMarcarTanque|Informar tanque/.test(famJs), "a marcação de tanque um por um saiu (o tanque é opcional)");
});

test("veículos separados: moto e carro intercalados não se misturam", () => {
  const L = [ab("moto", "2026-09-01", 18000, 4, 25, "cheio"), ab("civic", "2026-09-02", 103000, 40, 240, "cheio"), ab("moto", "2026-09-10", 18200, 5, 31, "cheio"), ab("civic", "2026-09-20", 103420, 35, 210, "cheio")];
  const c = N.abConsumo(L);
  assert.equal(c.validos, 2);
  perto(c.trechos.find((t) => t.ate.quem === "moto").kml, 40); perto(c.trechos.find((t) => t.ate.quem === "civic").kml, 12);
});

test("consumo por período: só trechos inteiros dentro do período", () => {
  const L = [ab("moto", "2026-08-25", 17800, 4, 25, "cheio"), ab("moto", "2026-09-05", 18000, 5, 31, "cheio"), ab("moto", "2026-09-20", 18200, 5, 31, "cheio")];
  assert.equal(N.abConsumo(L, "2026-09-01", "2026-09-30").validos, 1);
  assert.equal(N.abConsumo(L).validos, 2);
});

test("custo por km: trecho sem o total de algum abastecimento fica fora do custo, mas entra no consumo", () => {
  const c = N.abConsumo([NMAX, ab("moto", "2026-11-06", 18400, 5.1, null, "cheio"), ab("moto", "2026-11-12", 18600, 4.5, 28.76, "cheio")]);
  assert.equal(c.validos, 2); perto(c.kml, 419 / 9.6);
  perto(c.custoKm, 28.76 / 200); assert.deepEqual(c.custoKmBase, { km: 200, custo: 28.76, trechos: 1 });
});

/* ---------- preços e meses ---------- */
test("preço médio ponderado (total ÷ litros) é diferente da média simples dos preços", () => {
  const L = [ab("moto", "2026-09-01", null, 10, 60, "parcial", { precoLitro: 6 }), ab("moto", "2026-09-10", null, 2, 14, "parcial", { precoLitro: 7 })];
  const p = N.abPrecos(L);
  perto(p.ponderado, 74 / 12); perto(p.simples, 6.5); assert.deepEqual([p.n, p.litros, p.total], [2, 12, 74]);
  assert.deepEqual(N.abPrecos([]), { ponderado: null, simples: null, n: 0, litros: 0, total: 0 });
});

test("por mês: gasto, litros e preço ponderado; mês sem abastecimento fica zerado (sem preço)", () => {
  const o = N.abPorMes([NMAX, ab("moto", "2026-10-10", 18050, 3, 19.5, "parcial"), ab("civic", "2026-09-15", 103000, 40, 240, "cheio")], ["2026-09", "2026-10", "2026-11"]);
  assert.deepEqual(o["2026-09"], { gasto: 240, litros: 40, n: 1, preco: 6 });
  assert.equal(o["2026-10"].gasto, 48.77); perto(o["2026-10"].preco, 48.77 / 7.581);
  assert.deepEqual(o["2026-11"], { gasto: 0, litros: 0, n: 0, preco: null });
});

/* ---------- Painel ---------- */
test("Painel: cada abastecimento conta uma vez nos gastos e combustível fica separado de manutenção", () => {
  const regs = [NMAX, { id: "m1", quem: "moto", tipo: "oleo", data: "2026-10-20", dados: { custo: 80 } }, { id: "c1", quem: "civic", tipo: "seguro", data: "2026-10-05", dados: { custo: 900 } },
    { id: "x", quem: "moto", tipo: "abastecimento", data: "2026-10-30", dados: { custo: 30, compra: { id: "nota-1" } } }];
  const g = N.pnDespesas([], regs, [], (q) => (q === "moto" || q === "civic" ? "Veículos" : q));
  assert.equal(g.length, 3, "o que veio de uma compra do Mercado não conta de novo");
  assert.equal(g.filter((x) => x.cat === "abastecimento").reduce((s, x) => s + x.v, 0), 29.27);
  assert.deepEqual(["abastecimento", "oleo", "revisao", "pneu", "seguro", "documento", "outro"].map(N.pnVeicCat), ["Combustível", "Manutenção", "Manutenção", "Manutenção", "Seguro", "Impostos e licenciamento", "Outros"]);
  assert.match(painelJs, /x\.f==="Veículos"\?NUCLEO\.pnVeicCat\(x\.cat\)/, "as categorias do Painel separam combustível e manutenção");
  const r = N.abResumo(regs.slice(0, 1), "2026-10-01", "2026-10-31");
  assert.deepEqual([r.n, r.gasto, r.litros], [1, 29.27, 4.581]);
});

test("Painel: quadros de combustível, consumo e despesas dos veículos, com fonte e período", () => {
  const f = painelJs.slice(painelJs.indexOf("function pnVeiculos("), painelJs.indexOf("function fmtKm0("));
  for (const t of ['panel("Combustível"', 'panel("Consumo e custo por km"', 'panel("Despesas dos veículos"']) assert.ok(f.includes(t), "falta " + t);
  assert.equal((f.match(/pnFonte\(/g) || []).length, 3, "todo quadro diz a fonte e o período");
  assert.match(f, /abConsumo\(ab\.filter\(function\(r\)\{return r\.quem===q\}\),D\.ini,hoje\)/, "consumo por veículo e no período");
});


test("edição do abastecimento preserva anexos, permite remover e não reenvia arquivos já enviados", () => {
  const f = famJs.slice(famJs.indexOf("function abForm("), famJs.indexOf("/* \"Informar km\""));
  assert.match(f, /arquivosAtuais=\(reg&&reg\.arquivos\|\|\[\]\)\.slice\(\)/, "carrega os anexos existentes sem colocá-los no input");
  assert.match(f, /arquivosRemover\.push\(a\.path\)/, "permite marcar um anexo individual para remoção");
  assert.match(f, /text:removido\?"Desfazer":"Remover"/, "permite desfazer a remoção antes de salvar");
  assert.match(f, /update\(\{arquivos:final\}\)/, "grava a lista final de anexos antes da limpeza do Storage");
  assert.match(f, /storage\.from\("familia"\)\.remove\(rem\)/, "remove do Storage apenas os anexos excluídos");
  assert.match(f, /fFotos\.value=""/, "limpa o seletor após o upload confirmado para impedir reenvio ao salvar novamente");
  assert.match(f, /if\(!fs\.length&&!rem\.length\)return Promise\.resolve\(row\)/, "salvar sem novos arquivos nem remoções não altera anexos");
});


test("abastecimentos: a linha inteira abre a edição e a edição carrega prévias das fotos existentes", () => {
  const h = famJs.slice(famJs.indexOf("function abHistorico("), famJs.indexOf("/* ===== Olivia"));
  const e = famJs.slice(famJs.indexOf("function abForm("), famJs.indexOf("/* \"Informar km\""));
  assert.match(h, /li\.onclick=function\(e\).*editar\(r\)/, "a linha do abastecimento é clicável");
  assert.match(h, /li\.onkeydown=function\(e\)/, "a linha também abre por teclado");
  assert.match(e, /createSignedUrls\(caminhos,3600\)/, "a edição recupera URLs temporárias dos anexos existentes");
  assert.match(e, /class:"ab-anexo-link".*h\("img"/, "a edição mostra a foto do painel e da bomba");
  assert.match(e, /arquivosAtuais=\(reg&&reg\.arquivos\|\|\[\]\)\.slice\(\)/, "as fotos existentes permanecem na lista de anexos");
});

test("cheio sem km não quebra dois trechos: vira abastecimento do meio entre os cheios com km", () => {
  const L = [ab("moto", "2026-11-01", 18000, 4, 25, "cheio"), ab("moto", "2026-11-05", null, 4, 25, "cheio"), ab("moto", "2026-11-10", 18300, 3, 19, "cheio")];
  const c = N.abConsumo(L);
  assert.deepEqual([c.cheios, c.ancoras, c.trechos.length, c.validos], [3, 2, 1, 1]);
  assert.equal(c.trechos[0].km, 300); perto(c.trechos[0].litros, 7); perto(c.kml, 300 / 7);
  assert.equal(c.ultAncora.moto, L[2].id, "a última ponta é a referência do próximo trecho");
  /* informar a km depois (edição) recalcula: agora são dois trechos */
  const depois = N.abConsumo([L[0], ab("moto", "2026-11-05", 18150, 4, 25, "cheio"), L[2]]);
  assert.equal(depois.validos, 2);
});

test("topo do veículo: gasto do mês (com ou sem km), mês passado, último, consumo e 12 meses", () => {
  const L = [ab("moto", "2026-11-03", 18000, 4, 25, "cheio"), ab("moto", "2026-11-20", 18200, 5, 30, "cheio"), ab("moto", "2026-12-02", null, 5, 30, null), ab("moto", "2026-12-10", 18500, 6, 36, "cheio")];
  const t = N.abTopo(L, "2026-12-14");
  assert.deepEqual([t.mes, t.gastoMes, t.nMes, t.gastoAnt, t.nAnt, t.delta], ["2026-12", 66, 2, 55, 2, 20]);
  assert.equal(t.ultimo.data, "2026-12-10"); assert.equal(t.consumo.validos, 2);
  assert.equal(t.meses.length, 12); assert.equal(t.meses[0].m, "2026-01"); assert.equal(t.meses[11].m, "2026-12"); assert.equal(t.meses[11].gasto, 66);
  const vazio = N.abTopo([], "2026-01-05");
  assert.deepEqual([vazio.gastoMes, vazio.delta, vazio.ultimo, vazio.n, vazio.meses[0].m], [0, null, null, 0, "2025-02"]);
});

test("IA real só quando o servidor também rodaria real (mesma regra do decidirModo)", () => {
  const cfg = { modo: "REAL", acoes_reais: ["abastecimento.interpretar"], acoes_casa: ["abastecimento.interpretar"], acoes_reais_casa: ["abastecimento.interpretar"] };
  assert.equal(N.iaAcaoReal(cfg, "abastecimento.interpretar", true), true);
  assert.equal(N.iaAcaoReal(cfg, "abastecimento.interpretar", false), true, "a Fernanda usa (decisão do dono, 14/12/2026)");
  assert.equal(N.iaAcaoReal({ ...cfg, acoes_reais_casa: [] }, "abastecimento.interpretar", false), false);
  assert.equal(N.iaAcaoReal({ ...cfg, acoes_casa: [] }, "abastecimento.interpretar", false), false);
  assert.equal(N.iaAcaoReal({ ...cfg, modo: "DEMO" }, "abastecimento.interpretar", true), false);
  assert.equal(N.iaAcaoReal({ ...cfg, acoes_reais: [] }, "abastecimento.interpretar", true), false);
  assert.equal(N.iaAcaoReal(null, "abastecimento.interpretar", true), false);
});

test("km vizinha por data: a conferência compara com a anotada antes e depois do dia (inclusive ao informar a km depois)", () => {
  const L = [ab("moto", "2026-11-01", 18000, 4, 25, "cheio"), { id: "k", quem: "moto", tipo: "outro", data: "2026-11-10", dados: { km: 18300 } }, ab("moto", "2026-11-20", 18600, 4, 25, "cheio"), ab("civic", "2026-11-05", 104000, 30, 180, "cheio")];
  const v = N.abKmVizinhos(L, "moto", "2026-11-12", null);
  assert.deepEqual([v.ant.km, v.ant.data, v.dep.km, v.dep.data], [18300, "2026-11-10", 18600, "2026-11-20"]);
  assert.equal(N.abKmVizinhos(L, "moto", "2026-11-20", L[2].id).dep, null, "o próprio registro não conta");
  assert.deepEqual(N.abKmVizinhos(L, "civic", "2026-11-01", null), { ant: null, dep: { km: 104000, data: "2026-11-05" } }, "outro veículo não se mistura");
});


test("data e hora do Design System obedecem à coluna no iPhone (sem a aparência nativa, que invadia o campo vizinho)", () => {
  const css = fs.readFileSync(new URL("css/rac.css", raiz), "utf8");
  const m = css.match(/\.rac-campo-entrada\[type=date\],\.rac-campo-entrada\[type=time\]\{([^}]*)\}/);
  assert.ok(m, "regra de data e hora ausente");
  for (const p of ["-webkit-appearance:none", "appearance:none", "min-width:0", "max-width:100%", "box-sizing:border-box"]) assert.ok(m[1].includes(p), p);
  assert.match(css, /::-webkit-date-and-time-value\{text-align:left;min-height:1\.5em\}/);
});
