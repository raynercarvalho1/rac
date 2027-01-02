// Entrega 3 do assistente (Doc 26, seção 6) · IA dos Sinais: tendências de vários meses por regra determinística (mercado, sono, treino), cache de 7 dias por pacote de fatos,
// análise automática semanal (desligada por padrão) e o gasto do mês contra o teto de US$ 5 (o teto rígido é do banco: tests/ia_limite_modulo_sql.test.mjs).
// Parte 1: núcleo puro (Node). Parte 2: a página #sinais num Chromium de verdade com banco e IA simulados (nenhuma chamada paga, nenhuma rede), incluindo a validação visual 440 e 1280 × claro e escuro.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { pw, pular, abrir, iso, utc } from "./_timeline_comum.mjs";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, HOJE = "2026-12-11", dia = (n) => N.somaDiasISO(HOJE, n);
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");

/* ---------- Parte 1: núcleo ---------- */
test("meses fechados: o último é o anterior ao corrente; a leitura das tendências começa no 4º mês fechado", () => {
  assert.deepEqual(N.sgMesesFechados(HOJE, 4), ["2026-11", "2026-10", "2026-09", "2026-08"]);
  assert.deepEqual(N.sgMesesFechados("2026-02-03", 3), ["2026-01", "2025-12", "2025-11"], "vira o ano");
  assert.equal(N.sgTendDesde(HOJE), "2026-08-01");
});

const compra = (m, v, n = 1) => Array.from({ length: n }, (_, i) => ({ data: m + "-1" + i, mercado: "Mercado X", numero: m + i, valor_total: v / n }));
test("tendência do mercado: dispara acima de 20% e de R$ 150 sobre a média dos 3 meses anteriores; atenção a partir de 40%; números e link certos", () => {
  const base = compra("2026-08", 400).concat(compra("2026-09", 450), compra("2026-10", 350));
  const s = N.sgRegraTendMercado(base.concat(compra("2026-11", 700, 3)), HOJE);
  assert.equal(s.length, 1); const x = s[0];
  assert.equal(x.tipo, "financas.tendencia_mercado"); assert.equal(x.severidade, "atencao"); assert.equal(x.link, "#mercado"); assert.equal(x.id, "financas.tendencia_mercado|2026-11");
  assert.match(x.titulo, /^Mercado em novembro 75% acima da média dos 3 meses anteriores$/);
  assert.deepEqual(x.fatos.map((f) => f.v), ["R$ 700,00", "R$ 400,00", "R$ 300,00", "75%", "3"]);
  assert.equal(N.sgRegraTendMercado(base.concat(compra("2026-11", 555)), HOJE)[0].severidade, "info", "39%: informativo");
  assert.deepEqual(N.sgRegraTendMercado(base.concat(compra("2026-11", 555)).concat(compra("2026-12", 9999)), HOJE)[0].fatos[0].v, "R$ 555,00", "o mês corrente não entra");
  assert.deepEqual(N.sgRegraTendMercado(base.concat(compra("2026-11", 470)), HOJE), [], "17%: não dispara");
  assert.deepEqual(N.sgRegraTendMercado(compra("2026-08", 100).concat(compra("2026-09", 100), compra("2026-10", 100), compra("2026-11", 240)), HOJE), [], "140% mas só R$ 140 a mais: não dispara");
  assert.deepEqual(N.sgRegraTendMercado(compra("2026-09", 400).concat(compra("2026-10", 400), compra("2026-11", 900)), HOJE), [], "sem os 3 meses de base (agosto vazio): não há tendência");
  assert.deepEqual(N.sgRegraTendMercado([], HOJE), []);
});

const noite = (d, h) => ({ data: d, dados: { sono: { total: Math.round(h * 3600) } } });
const noites = (de, ate, h) => { const l = []; for (let i = de; i <= ate; i++) l.push(noite(dia(i), h)); return l; };
const treino = (d, tipo = "running") => ({ inicio: d + "T07:00:00", tipo, dados: {} });
test("tendência do sono: últimos 30 dias contra os 60 anteriores; queda de 30 min é informativa, de 1 h é atenção; pouca base não dispara", () => {
  const ant = noites(-89, -30, 7.5);
  const a = N.sgRegraTendSaude(ant.concat(noites(-29, 0, 6.9)), [], HOJE);
  assert.equal(a.length, 1); assert.equal(a[0].tipo, "saude.sono_tendencia"); assert.equal(a[0].severidade, "info"); assert.equal(a[0].sensivel, true); assert.match(a[0].titulo, /^Sono 36 min mais curto/);
  assert.equal(N.sgRegraTendSaude(ant.concat(noites(-29, 0, 6.4)), [], HOJE)[0].severidade, "atencao");
  assert.deepEqual(N.sgRegraTendSaude(ant.concat(noites(-29, 0, 7.2)), [], HOJE), [], "18 min: não dispara");
  assert.deepEqual(N.sgRegraTendSaude(ant.concat(noites(-18, 0, 5)), [], HOJE), [], "menos de 20 noites recentes");
  assert.deepEqual(N.sgRegraTendSaude(noites(-60, -30, 8).concat(noites(-29, 0, 5)), [], HOJE), [], "menos de 40 noites de base");
});
test("tendência dos treinos: últimos 28 dias contra a média por 28 dias dos 56 anteriores; caminhada não conta; base mínima de 6 treinos", () => {
  const base = [-80, -75, -70, -65, -60, -55, -50, -45, -40, -35, -32, -30].map((n) => treino(dia(n)));
  const a = N.sgRegraTendSaude([], base.concat([treino(dia(-3)), treino(dia(-10)), treino(dia(-5), "walking")]), HOJE);
  assert.equal(a.length, 1); assert.equal(a[0].tipo, "saude.treino_tendencia"); assert.equal(a[0].severidade, "atencao", "2 contra 6: 67% abaixo"); assert.match(a[0].titulo, /^2 treinos em 28 dias, 67% abaixo do habitual$/);
  assert.equal(N.sgRegraTendSaude([], base.concat([1, 2, 3].map((n) => treino(dia(-n)))), HOJE)[0].severidade, "info", "3 contra 6: 50%");
  assert.deepEqual(N.sgRegraTendSaude([], base.concat([1, 2, 3, 4].map((n) => treino(dia(-n)))), HOJE), [], "4 contra 6: 33%, não dispara");
  assert.deepEqual(N.sgRegraTendSaude([], base.slice(0, 5), HOJE), [], "menos de 6 treinos de base");
  assert.deepEqual(N.sgRegraTendSaude([], base.map((t) => ({ ...t, tipo: "walking" })), HOJE), [], "só caminhadas: sem base");
});
test("catálogo: os 3 tipos novos começam desligados, saúde é sensível; a hipótese sono × treino só aparece com os dois; a sugestão da Caixa só para o mercado", () => {
  for (const k of ["financas.tendencia_mercado", "saude.sono_tendencia", "saude.treino_tendencia"]) { assert.ok(N.SG_TIPOS[k], k); assert.equal(N.SG_TIPOS[k].padrao, false, k); assert.equal(N.sgTipoLigado(N.sgPrefs({}), k), false); }
  assert.equal(N.SG_TIPOS["saude.sono_tendencia"].sensivel, true); assert.equal(N.SG_TIPOS["saude.treino_tendencia"].sensivel, true); assert.equal(N.SG_TIPOS["financas.tendencia_mercado"].sensivel, false);
  const ss = N.sgRegraTendSaude(noites(-89, -30, 7.5).concat(noites(-29, 0, 6.2)), [-80, -75, -70, -65, -60, -55, -50, -45].map((n) => treino(dia(n))), HOJE);
  assert.deepEqual(ss.map((s) => s.tipo).sort(), ["saude.sono_tendencia", "saude.treino_tendencia"]);
  assert.deepEqual(N.sgRelacoes(ss).map((r) => r.id), ["sono-treino"]); assert.deepEqual(N.sgRelacoes(ss.slice(0, 1)), []);
  assert.equal(N.sgSugestaoCaixa(ss[0]), null, "saúde nunca vai à Caixa");
  const m = N.sgRegraTendMercado(compra("2026-08", 400).concat(compra("2026-09", 400), compra("2026-10", 400), compra("2026-11", 700)), HOJE)[0];
  assert.match(N.sgSugestaoCaixa(m).texto, /Revisar as compras de mercado/);
  const p = N.sgPacoteIA(ss.concat([m]), HOJE);
  assert.ok(!/Sono \d+ min mais curto|Mercado em novembro|treinos em 28 dias/.test(p.texto), "títulos não vão à IA: " + p.texto);
  assert.match(p.texto, /tipo="financas\.tendencia_mercado"[^>]*>Mercado acima da média dos meses anteriores\. Gasto no último mês fechado: R\$ 700,00/);
});

test("cache de 7 dias: a mesma chave para o mesmo pacote; vale 7 dias; guarda no máximo 5, sem repetir chave", () => {
  const k = N.sgIaChave('<fato id="f01">x</fato>'); assert.equal(k, N.sgIaChave('<fato id="f01">x</fato>')); assert.notEqual(k, N.sgIaChave('<fato id="f01">y</fato>'));
  const T = Date.parse("2026-12-11T12:00:00Z"), D = 864e5, r = { resumo: "ok", porId: {}, relacoes: [], sugestao: "" };
  let c = N.sgIaCacheGuardar([], k, r, T);
  assert.equal(N.sgIaCacheLer(c, k, T + 6.9 * D).r.resumo, "ok"); assert.equal(N.sgIaCacheLer(c, k, T + 7 * D), null, "no 7º dia já não vale"); assert.equal(N.sgIaCacheLer(c, "outra", T), null);
  for (let i = 0; i < 8; i++) c = N.sgIaCacheGuardar(c, "k" + i, r, T + i);
  assert.equal(c.length, 5); assert.equal(c[0].chave, "k7");
  c = N.sgIaCacheGuardar(c, "k5", r, T + 99); assert.equal(c.filter((x) => x.chave === "k5").length, 1);
  assert.deepEqual(N.sgIaCacheGuardar("lixo", k, r, T).length, 1, "cache inválido vira vazio"); assert.equal(N.sgIaCacheLer([{ chave: k, em: "x", r }], k, T), null);
});

test("automática: todas as travas na ordem; sem contagem do servidor não chama; 1 por semana; para no teto do mês", () => {
  const T = Date.parse("2026-12-11T12:00:00Z"), D = 864e5, ok = { ligado: true, sinais: 3, emCache: false, marca: null, agoraMs: T, ocupado: false, chamadas7d: 0, gastoMes: 0.01 };
  assert.deepEqual(N.sgIaAutoPode(ok), { ok: true, motivo: "" });
  const m = (o) => N.sgIaAutoPode({ ...ok, ...o }).motivo;
  assert.equal(m({ ligado: undefined }), "desligado", "desligada por padrão"); assert.equal(m({ ligado: "true" }), "desligado");
  assert.equal(m({ sinais: 0 }), "sem_sinais"); assert.equal(m({ emCache: true }), "em_cache");
  assert.equal(m({ marca: T - 6 * D }), "semana_ja_rodou"); assert.equal(m({ marca: T - 7 * D }), "", "depois de 7 dias pode de novo");
  assert.equal(m({ ocupado: true }), "em_voo"); assert.equal(m({ chamadas7d: null }), "contagem_indisponivel"); assert.equal(m({ chamadas7d: NaN }), "contagem_indisponivel");
  assert.equal(m({ chamadas7d: 1 }), "limite_semanal", "qualquer chamada dos Sinais nos últimos 7 dias (inclusive manual) segura a automática"); assert.equal(m({ gastoMes: 5 }), "teto_mes");
  assert.equal(N.sgPrefs({}).iaAuto, false); assert.equal(N.sgPrefs({ iaAuto: "sim" }).iaAuto, false); assert.equal(N.sgPrefs({ iaAuto: true }).iaAuto, true);
});
test("gasto do mês pelas linhas de ia_custos: concluída = estimado; aberta e incerta = reserva; reconciliada = valor conhecido; falha sem envio = 0", () => {
  assert.equal(N.sgIaGastoMes([{ estado: "concluido", estimado_usd: "0.0012", reservado_usd: 0.01 }, { estado: "incerto", reservado_usd: 0.01 }, { estado: "falhou_sem_envio", reservado_usd: 0.01 },
    { estado: "reconciliado", conhecido_usd: 0 }, { estado: "concluido", estimado_usd: null, reservado_usd: 0.002 }, null]), 0.0132);
  assert.equal(N.sgIaGastoMes([]), 0); assert.equal(N.SG_IA_TETO_USD, 5);
});
test("o servidor continua com o teto: a 087 está na pasta, a função rac-ia não muda e o site não chama outra ação", () => {
  assert.match(ler("supabase/087_ia_limite_sinais.sql"), /'\{"sinais":5\}'::jsonb/);
  const js = ler("js/sinais.js");
  assert.equal((js.match(/racIA\(/g) || []).length, 1, "uma única chamada de IA na tela"); assert.match(js, /racIA\("sinais","sinais\.explicar"/);
  assert.match(js, /if\(!sgxLocalGravar\(SGX_IA_MARCA,agora\)\|\|sgxLocal\(SGX_IA_MARCA,null\)!==agora\)\{SGX\.iaAutoMotivo="marca_nao_gravada";return\}/, "sem conseguir gravar a marca, não chama");
  assert.ok(!/setTimeout\([^)]*sgxExplicar|setInterval/.test(js), "nada de repetição automática");
});

/* ---------- Parte 2: a página num navegador de verdade ---------- */
const fonteTela = ler("tests/intelligence_tela.test.mjs");
const SRC_BANCO = fonteTela.slice(fonteTela.indexOf("function instalarBanco(cfg) {"), fonteTela.indexOf("const antigo ="));
const USR = "bbbbbbbb-0000-4000-8000-0000000000d1", ESP = "aaaaaaaa-0000-4000-8000-0000000000e1";
const ESPACOS = [{ id: ESP, tipo: "pessoal", nome: "Pessoal", papel: "proprietario", casa: false, arquivado: false }];
const mesesNode = (() => { const d = new Date(Date.now() - 3 * 3600e3), out = []; let a = d.getUTCFullYear(), m = d.getUTCMonth(); for (let i = 0; i < 4; i++) { m--; if (m < 0) { m = 11; a--; } out.push(a + "-" + String(m + 1).padStart(2, "0")); } return out; })();
const LIGA = (tipos, extra = {}) => ({ chave: "sinais-prefs", valor: { v: 1, tipos: Object.fromEntries(tipos.map((k) => [k, { ligado: true }])), ...extra } });
const SO_TEND = ["agenda.vencendo", "casa.documento_vence", "captura.pendente", "monitor.processo"].map((k) => [k, { ligado: false }]);
const REAL = (resumo) => ({ data: { ok: true, versao: 1, modo: "REAL", resultado: { resumo, sinais: [{ id: "f01", explicacao: "Vale olhar com calma." }], relacoes: [], sugestao: "" }, consumo: { estimado_rac_usd: 0.0004 } } });

async function ambiente(t = {}, opc = {}) {
  const pref = t.pessoal && t.pessoal[0] && t.pessoal[0].valor; t = { ...t, pessoal: [] };
  const a = await abrir({ tabelas: {} }, { hash: "#componentes", ...opc });
  try {
    await a.pag.evaluate(([src, cfg]) => { (0, eval)("(" + src.trim() + ")")(cfg); }, [SRC_BANCO, { espacos: ESPACOS, usuario: USR, t: { captura_itens: [], compras: [], garmin_dia: [], garmin_ativ: [], sinais: [], pessoal: [], ia_custos: [], ...t } }]);
    if (pref) await a.pag.evaluate((p) => { window.PESSOAL["sinais-prefs"] = p; }, pref);
    await a.pag.evaluate(async () => { localStorage.removeItem("rac-fila"); await precisa(["fonte-familia"]); Object.keys(FAM).forEach((k) => { if (FAM[k].veic && !/antigo/i.test(FAM[k].n)) FAM[k].n += " (antigo)"; }); });
  } catch (e) { await a.fechar(); throw e; }
  return a;
}
const abrirSinais = async (pag, hash = "#sinais") => { await pag.evaluate((h) => precisa(["sinais"]).then(() => { location.hash = h; route(); }), hash); await pag.waitForSelector("#sinais-view .rac-card, #sinais-view .rac-estado", { timeout: 15000 }); await pag.waitForFunction(() => (SGX.dados || SGX.erro) && !SGX.carregando && !document.querySelector("#sinais-view > .rac-estado[aria-busy]")); };
const invoc = (pag) => pag.evaluate(() => window.__bd.invocacoes.length);
const prefs = (valor) => [{ chave: "sinais-prefs", valor }];
const dadosTend = () => {
  const comp = [[mesesNode[3], 400], [mesesNode[2], 420], [mesesNode[1], 380], [mesesNode[0], 760]].map(([m, v], i) => ({ id: "c" + i, data: m + "-12", mercado: "Mercado X", numero: "n" + i, valor_total: v }));
  const dias = []; for (let i = 89; i >= 0; i--) dias.push({ data: iso(-i), dados: { sono: { total: (i >= 30 ? 7.6 : 6.4) * 3600 } }, atualizado: utc(-i, 9) });
  const ativs = [-80, -74, -68, -62, -56, -50, -44, -38, -34, -31].map((n, i) => ({ id: "a" + i, inicio: iso(n) + "T07:00:00", tipo: "running", dados: {} }));
  return { compras: comp, garmin_dia: dias, garmin_ativ: ativs };
};
const TEND_PREFS = { v: 1, tipos: Object.fromEntries(SO_TEND.concat(["financas.tendencia_mercado", "saude.sono_tendencia", "saude.treino_tendencia"].map((k) => [k, { ligado: true }]))) };

test("tela: com as tendências ligadas, os três sinais aparecem com os números, a hipótese sono × treino e a leitura das compras desde o 4º mês fechado", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente({ ...dadosTend(), pessoal: prefs(TEND_PREFS) });
  try {
    await abrirSinais(pag); const txt = await pag.textContent("#sinais-view");
    assert.match(txt, /Mercado em \S+ 90% acima da média dos 3 meses anteriores/); assert.match(txt, /R\$ 760,00[\s\S]*R\$ 400,00/);
    assert.match(txt, /Sono 72 min mais curto que nos 2 meses anteriores/); assert.match(txt, /0 treinos em 28 dias, 100% abaixo do habitual/);
    assert.match(txt, /O sono caiu no mesmo período em que os treinos diminuíram\. Pode haver relação/);
    assert.equal(await invoc(pag), 0, "nenhuma IA sem pedido");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("tela: o mesmo pacote explicado nos últimos 7 dias aparece do cache, sem chamada; 'Explicar de novo' pede confirmação e só então cobra; o gasto do mês aparece contra US$ 5", { skip: pular, timeout: 120000 }, async () => {
  const custos = [{ id: "u1", funcionalidade: "sinais", estado: "concluido", estimado_usd: 0.0123, reservado_usd: 0.02, mes: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 7) + "-01", criado_em: new Date().toISOString() /* agora: há 9 dias cairia no mês passado do dia 1 ao 9 */ }];
  const { pag, erros, fechar } = await ambiente({ ...dadosTend(), pessoal: prefs(TEND_PREFS), ia_custos: custos });
  try {
    await abrirSinais(pag);
    await pag.evaluate(() => { const v = sgxVisao(SGX.dados), p = NUCLEO.sgPacoteIA(v.visiveis, SGX.dados.hoje);
      localStorage.setItem("rac-sinais-ia:" + EU.id, JSON.stringify(NUCLEO.sgIaCacheGuardar([], NUCLEO.sgIaChave(p.texto), { resumo: "Explicação guardada de dias atrás.", porId: {}, relacoes: [], sugestao: "" }, Date.now() - 2 * 864e5))); SGX.ia = null; sgxDesenhar(); });
    await pag.waitForSelector("#sinais-view .sg-ia-card:has-text('guardada neste aparelho')");
    const card = await pag.textContent("#sinais-view .sg-ia-card");
    assert.match(card, /Explicação guardada de dias atrás\./); assert.match(card, /nada foi cobrado agora/); assert.match(card, /IA dos Sinais este mês: US\$ 0,01 de US\$ 5,00/); assert.match(card, /análise automática desligada/);
    assert.equal(await invoc(pag), 0);
    await pag.click("#sinais-view button:has-text('Explicar de novo (nova cobrança)')"); assert.equal(await invoc(pag), 0, "só pede confirmação");
    assert.match(await pag.textContent("#sinais-view .rac-alerta--aviso"), /limite de US\$ 5 por mês da IA dos Sinais/);
    await pag.evaluate((r) => { window.__ia = () => r; }, REAL("Explicação nova, paga."));
    await pag.click("#sinais-view button:has-text('Enviar')"); await pag.waitForSelector("#sinais-view .sg-ia-card:has-text('Explicação nova, paga.')");
    assert.equal(await invoc(pag), 1); assert.match(await pag.textContent("#sinais-view .sg-ia-card"), /Custo estimado: US\$ 0\.0004/);
    const cache = await pag.evaluate(() => JSON.parse(localStorage.getItem("rac-sinais-ia:" + EU.id)));
    assert.equal(cache.length, 1, "o mesmo pacote substitui a entrada antiga"); assert.equal(cache[0].r.resumo, "Explicação nova, paga.");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("tela: automática ligada roda UMA vez ao abrir (marca gravada antes); reabrir não chama; com uma chamada dos Sinais nos últimos 7 dias não roda e avisa", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente({ ...dadosTend(), pessoal: prefs({ ...TEND_PREFS, iaAuto: true }) });
  try {
    await pag.evaluate((r) => { window.__ia = () => r; }, REAL("Análise automática da semana."));
    await abrirSinais(pag); await pag.waitForSelector("#sinais-view .sg-ia-card:has-text('Análise automática da semana.')");
    assert.equal(await invoc(pag), 1); assert.ok(await pag.evaluate(() => typeof JSON.parse(localStorage.getItem("rac-sinais-ia-auto:" + EU.id)) === "number"), "marca da semana gravada");
    await pag.evaluate(() => { SGX.iaUso = null; SGX.ia = null; localStorage.removeItem("rac-sinais-ia:" + EU.id); sgxEsquecer(); sgxCarregar(true); }); await pag.waitForTimeout(1500);
    assert.equal(await invoc(pag), 1, "a marca da semana segura a segunda, mesmo sem cache");
    /* outra pessoa-aparelho: sem marca local, mas o servidor já tem uma chamada dos Sinais há 2 dias */
    await pag.evaluate(() => { localStorage.removeItem("rac-sinais-ia-auto:" + EU.id); window.__bd.t.ia_custos.push({ id: "u9", funcionalidade: "sinais", estado: "concluido", estimado_usd: 0.0004, reservado_usd: 0.002, mes: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 7) + "-01", criado_em: new Date(Date.now() - 2 * 864e5).toISOString() }); SGX.iaUso = null; SGX.ia = null; sgxDesenhar(); });
    await pag.waitForSelector("#sinais-view .sg-ia-rodape:has-text('Já houve uma análise dos sinais nos últimos 7 dias')");
    assert.equal(await invoc(pag), 1);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("tela: sem contagem do servidor a automática não roda; recusa por orçamento mostra o limite dos Sinais; Ajustes liga só com confirmação e grava só a preferência", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente({ ...dadosTend(), pessoal: prefs({ ...TEND_PREFS, iaAuto: true }) });
  try {
    await pag.evaluate(() => { window.__bd.falhar.ia_custos = "permission denied"; });
    await abrirSinais(pag); await pag.waitForSelector("#sinais-view .sg-ia-rodape:has-text('Não consegui contar')");
    assert.equal(await invoc(pag), 0, "na dúvida, não gasta"); assert.match(await pag.textContent("#sinais-view .sg-ia-rodape"), /lendo o gasto…|não/);
    await pag.evaluate(() => { delete window.__bd.falhar.ia_custos; window.__ia = () => ({ data: null, error: { message: "402", context: { json: () => Promise.resolve({ ok: false, versao: 1, modo: "REAL", mensagem: "O limite mensal da IA foi atingido.", erro: { codigo: "orcamento_esgotado", mensagem: "O limite mensal da IA foi atingido." } }) } } }); });
    await pag.click("#sinais-view button:has-text('Explicar com IA')"); await pag.click("#sinais-view button:has-text('Enviar')");
    await pag.waitForSelector("#sinais-view .sg-ia-card:has-text('a IA dos Sinais tem até US$ 5 por mês')"); assert.equal(await invoc(pag), 1);
    /* Ajustes: desligar e ligar de novo, com confirmação */
    await pag.evaluate(() => { location.hash = "#sinais/ajustes"; sgxDesenhar(); }); await pag.waitForSelector("#sinais-view .rac-card:has-text('IA dos Sinais')");
    await pag.click("#sinais-view button:has-text('Desligar a análise automática')"); assert.equal((await pag.evaluate(() => PESSOAL["sinais-prefs"].iaAuto)), false);
    await pag.click("#sinais-view button:has-text('Ligar a análise automática')"); assert.equal((await pag.evaluate(() => PESSOAL["sinais-prefs"].iaAuto)), false, "só depois de confirmar");
    assert.match(await pag.textContent("#sinais-view .rac-alerta--aviso"), /até 1 chamada paga por semana/);
    await pag.click("#sinais-view button:has-text('Confirmar e ligar')"); assert.equal((await pag.evaluate(() => PESSOAL["sinais-prefs"].iaAuto)), true);
    assert.ok((await pag.evaluate(() => window.__bd.escritas.slice())).every((x) => x.startsWith("pessoal.")), "nada além da preferência");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

const CAP = process.env.RAC_CAPTURAS || "";
test("validação visual: #sinais com tendências e o cartão da IA, e Ajustes, em 440 e 1280 × claro e escuro, sem rolagem lateral nem texto fora do cartão", { skip: pular, timeout: 180000 }, async () => {
  for (const [largura, altura] of [[440, 956], [1280, 900]]) for (const tema of ["light", "dark"]) {
    const { pag, erros, fechar } = await ambiente({ ...dadosTend(), pessoal: prefs(TEND_PREFS), ia_custos: [] }, { largura, altura, tema });
    try {
      await pag.evaluate((r) => { window.__ia = () => r; }, REAL("Os gastos de mercado subiram e o sono caiu no mesmo período; vale olhar os dois com calma."));
      await abrirSinais(pag); await pag.click("#sinais-view button:has-text('Explicar com IA')"); await pag.click("#sinais-view button:has-text('Enviar')"); await pag.waitForSelector("#sinais-view .sg-ia-card .sg-ia-rodape");
      for (const rota of ["#sinais", "#sinais/ajustes"]) {
        if (rota !== "#sinais") { await pag.evaluate((h) => { location.hash = h; sgxDesenhar(); }, rota); await pag.waitForSelector("#sinais-view .rac-card:has-text('IA dos Sinais')"); }
        const m = await pag.evaluate(() => { const doc = document.documentElement, fora = [];
          document.querySelectorAll("#sinais-view .rac-card").forEach((c) => { const r = c.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1) fora.push("cartão"); c.querySelectorAll("p,b,span,dd,button").forEach((e) => { if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== "visible") fora.push(e.textContent.slice(0, 30)); }); });
          return { lateral: doc.scrollWidth - innerWidth, fora }; });
        assert.ok(m.lateral <= 1, `${largura} ${tema} ${rota}: rolagem lateral ${m.lateral}`); assert.deepEqual(m.fora, [], `${largura} ${tema} ${rota}`);
        if (CAP) await pag.screenshot({ path: `${CAP}/sinais-${rota.includes("ajustes") ? "ajustes" : "lista"}-${tema}-${largura}.png`, fullPage: true });
      }
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
