// Lote 5 · RAC Intelligence, níveis 1 e 2: as REGRAS PURAS de sinais (nucleo.js, sg*). Dados inventados; sem rede, sem banco e sem IA.
// Cobre: formato único do sinal e rastreabilidade (regra, versão, fonte, período), cada regra com os limites do catálogo, FALSOS POSITIVOS (o que NÃO dispara), deduplicação por id estável,
// prioridade e limite de quantidade, preferências (ligar/desligar, severidade mínima), dispensar e adiar (e quando voltam), hipóteses só de pares conhecidos, a sugestão da Caixa e o pacote mínimo para a IA.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, HOJE = "2026-11-28", dia = (n) => N.somaDiasISO(HOJE, n);
const ag = (dd, t = "Consulta", extra = {}) => ({ data: dia(dd), t, sub: "Família", tipo: "familia", href: "#familia", ...extra });
const dSaude = (f) => Array.from({ length: 40 }, (_, k) => { const i = k - 39; return { data: dia(i), dados: f(i) }; });
const base = (i) => ({ sono: { total: 7.5 * 3600 }, fcRepouso: 52, vfc: { noite: 50 } });
const ativ = (i, carga) => ({ id: 1000 - i, inicio: dia(i) + "T07:00:00", tipo: "running", dados: { carga, duracao: 1800 } });

test("catálogo: todo tipo declara regra, versão, fonte e área; saúde e finanças começam desligados; os outros ligados", () => {
  for (const [k, t] of Object.entries(N.SG_TIPOS)) { assert.match(k, /^[a-z]+\.[a-z_]+$/); assert.ok(t.regra.length > 20 && t.versao >= 1 && t.fonteRotulo && t.area && t.rotulo, k); }
  for (const k of ["saude.sono_curto", "saude.fc_elevada", "saude.carga_alta", "saude.relogio_parado", "financas.gasto_anormal"]) assert.equal(N.sgTipoLigado({}, k), false, k + " desligado por padrão");
  for (const k of ["agenda.vencendo", "casa.documento_vence", "captura.pendente", "monitor.processo"]) assert.equal(N.sgTipoLigado({}, k), true, k + " ligado por padrão");
  for (const k of Object.keys(N.SG_TIPOS).filter((x) => x.startsWith("saude."))) assert.equal(N.SG_TIPOS[k].sensivel, true);
  assert.equal(N.sgTipoLigado({}, "tipo.inexistente"), false);
});

test("o sinal tem formato único e rastreável: id estável, origem, regra+versão+fonte+período, fatos, data, estado, severidade e link válido", () => {
  const [s] = N.sgRegraAgenda([ag(1, "Consulta pediatra", { href: "#familia/olivia" })], HOJE);
  assert.equal(s.tipo, "agenda.vencendo"); assert.equal(s.natureza, "sinal"); assert.equal(s.estado, "aberto"); assert.equal(s.detectado_em, HOJE);
  assert.match(s.id, /^agenda\.vencendo\|/); assert.equal(s.origem.dominio, "agenda"); assert.equal(s.compartilhavel, false);
  assert.ok(s.porque.regra && s.porque.versao === 1 && s.porque.fonte && s.porque.periodo); assert.ok(s.fatos.length >= 2 && s.fatos.every((f) => f.r && f.v));
  assert.equal(s.link, "#familia/olivia"); assert.match(N.sgPorQue(s), /Regra: .*Fonte: Agenda.*Período: .*Versão da regra: 1/);
  assert.equal(N.sgRegraAgenda([ag(1, "x", { href: "javascript:alert(1)" })], HOJE)[0].link, "", "link fora do padrão de rota é descartado");
  assert.equal(N.sgNovo({ tipo: "x.y", entidade: "a", hoje: HOJE }), null, "sem tipo conhecido não existe sinal");
  assert.equal(N.sgNovo({ tipo: "agenda.vencendo", entidade: "", hoje: HOJE }), null); assert.equal(N.sgNovo({ tipo: "agenda.vencendo", entidade: "a", hoje: "ontem" }), null);
});

test("agenda.vencendo: atrasado urgente, hoje e amanhã atenção, 2 e 3 dias informativo; FORA: 4+ dias, sem data, feito (semRetorno), atrasado há mais de 30 dias, docs e veículos", () => {
  const r = (dd, extra) => N.sgRegraAgenda([ag(dd, "T" + dd, extra)], HOJE);
  assert.equal(r(-1)[0].severidade, "urgente"); assert.equal(r(0)[0].severidade, "atencao"); assert.equal(r(1)[0].severidade, "atencao"); assert.equal(r(2)[0].severidade, "info"); assert.equal(r(3)[0].severidade, "info");
  for (const f of [r(4), r(-31), r(0, { semRetorno: true }), r(0, { tipo: "docs" }), r(0, { tipo: "veiculo" }), N.sgRegraAgenda([{ t: "sem data", tipo: "familia" }, null, {}], HOJE), N.sgRegraAgenda(null, HOJE)]) assert.deepEqual(f, []);
  assert.match(r(-2)[0].resumo, /venceu há 2 dias/); assert.match(r(0)[0].resumo, /vence hoje/);
});

test("casa.documento_vence: só documentos e veículos, 30 dias à frente ou atrás; ≤ 7 dias atenção; atrasado urgente; longe fica de fora", () => {
  const d = (dd, tipo = "docs") => N.sgRegraDocumentos([ag(dd, "Seguro", { tipo })], HOJE);
  assert.equal(d(29)[0].severidade, "info"); assert.equal(d(7)[0].severidade, "atencao"); assert.equal(d(-3, "veiculo")[0].severidade, "urgente");
  assert.deepEqual(d(31), []); assert.deepEqual(d(-31), []); assert.deepEqual(N.sgRegraDocumentos([ag(1, "x", { tipo: "familia" })], HOJE), [], "compromisso comum não é documento");
});

test("deduplicação: o mesmo item gera sempre o mesmo id, ontem e hoje; itens diferentes, ids diferentes; rodar duas vezes não multiplica", () => {
  const a = N.sgRegraAgenda([ag(1, "Consulta")], HOJE)[0], b = N.sgRegraAgenda([ag(1, "Consulta")], HOJE)[0], c = N.sgRegraAgenda([ag(1, "Outra consulta")], HOJE)[0];
  assert.equal(a.id, b.id); assert.notEqual(a.id, c.id);
  const amanha = N.sgRegraAgenda([ag(1, "Consulta")], dia(1))[0]; assert.equal(amanha.id.split("|")[0], "agenda.vencendo"); assert.equal(amanha.dias, 0);
  const todos = N.sgRegraAgenda([ag(1, "A"), ag(1, "A")], HOJE); assert.equal(todos.length, 2, "a regra não dedupica entre linhas: quem agrupa usa o id");
  const por = {}; todos.forEach((s) => { por[s.id] = s; }); assert.equal(Object.keys(por).length, 1);
});

test("captura.pendente: um sinal só, só pendentes com mais de 3 dias; FORA: recentes e vazia; sugestões por destino vêm das regras da Caixa e nada é encaminhado", () => {
  const it = (id, texto, d) => ({ id, conteudo: texto, tipo: "texto", anexos: [], criado_em: dia(d) + "T10:00:00Z" });
  assert.deepEqual(N.sgRegraCaptura([it(1, "leite", -3), it(2, "x", -1)], HOJE), [], "3 dias exatos ainda não é antigo (mais de 3)");
  assert.deepEqual(N.sgRegraCaptura([], HOJE), []); assert.deepEqual(N.sgRegraCaptura(null, HOJE), []);
  const r = N.sgRegraCaptura([it(1, "comprar leite, pão e café", -4), it(2, "https://exemplo.com/artigo", -9), it(3, "recente", -1), it(4, "arroz, feijão", -5)], HOJE);
  assert.equal(r.length, 1); const s = r[0]; assert.equal(s.id, "captura.pendente|caixa"); assert.match(s.titulo, /^3 itens em Capturas há mais de 3 dias$/); assert.match(s.resumo, /9 dias/); assert.match(s.resumo, /Nada foi encaminhado/);
  assert.deepEqual(s.sugestoes.map((x) => x.rotulo + ":" + x.n), ["Biblioteca:2", "Lista:1"]); assert.equal(s.link, "#caixa");
  assert.equal(N.sgRegraCaptura([it(1, "a", -20)], HOJE)[0].severidade, "atencao", "20 dias parado = atenção"); assert.equal(N.sgRegraCaptura([it(1, "a", -5)], HOJE)[0].severidade, "info");
  const muitos = Array.from({ length: 10 }, (_, i) => it(i, "nota " + i, -5)); assert.equal(N.sgRegraCaptura(muitos, HOJE)[0].severidade, "atencao"); assert.match(N.sgRegraCaptura(muitos, HOJE)[0].marco, /10\+/);
});

test("financas.gasto_anormal: > 25%, > R$ 200 e base de R$ 200 no mesmo trecho; FORA: antes do dia 8, variação pequena, base pequena, queda", () => {
  const dm = "2026-10", compra = (d, v, n = "1") => ({ data: d, mercado: "A", numero: n, valor_total: v });
  const L = (atual, ant) => [compra("2026-11-03", atual), compra("2026-10-03", ant, "9")];
  const g = N.sgRegraGasto(L(800, 500), HOJE); assert.equal(g.length, 1); assert.match(g[0].titulo, /60% acima/); assert.equal(g[0].severidade, "atencao"); assert.ok(g[0].fatos.some((f) => /R\$ 800,00/.test(f.v)));
  assert.deepEqual(N.sgRegraGasto(L(800, 500), "2026-11-07"), [], "antes do dia 8 a comparação é fraca demais");
  assert.deepEqual(N.sgRegraGasto(L(600, 500), HOJE), [], "20%: abaixo do limite"); assert.deepEqual(N.sgRegraGasto(L(250, 150), HOJE), [], "base abaixo de R$ 200");
  assert.deepEqual(N.sgRegraGasto(L(540, 400), HOJE), [], "35% mas só R$ 140 de diferença"); assert.deepEqual(N.sgRegraGasto(L(300, 500), HOJE), [], "queda não é alerta"); assert.deepEqual(N.sgRegraGasto([], HOJE), []);
  assert.equal(N.sgRegraGasto(L(2000, 900), HOJE)[0].marco.endsWith("100+"), true); assert.equal(dm.length, 7);
});

test("saúde · sono curto: ≥ 3 de 5 noites abaixo de 6 h com ≥ 4 registradas; FORA: 2 noites curtas, poucas noites, sem dados", () => {
  const f = (curtas, faltam = []) => dSaude((i) => (faltam.includes(i) ? {} : { ...base(i), sono: { total: (curtas.includes(i) ? 5 : 7.5) * 3600 } }));
  const r = N.sgRegraSaude(f([0, -1, -2]), [], HOJE).find((s) => s.tipo === "saude.sono_curto"); assert.ok(r); assert.equal(r.severidade, "info"); assert.match(r.titulo, /3 das últimas 5 noites/); assert.equal(r.sensivel, true);
  assert.equal(N.sgRegraSaude(f([0, -1, -2, -3]), [], HOJE).find((s) => s.tipo === "saude.sono_curto").severidade, "atencao");
  assert.equal(N.sgRegraSaude(f([0, -1]), [], HOJE).find((s) => s.tipo === "saude.sono_curto"), undefined);
  assert.equal(N.sgRegraSaude(f([0, -1, -2], [-3, -4]), [], HOJE).find((s) => s.tipo === "saude.sono_curto"), undefined, "só 3 noites registradas: poucos dados");
  assert.deepEqual(N.sgRegraSaude([], [], HOJE), []); assert.doesNotThrow(() => N.sgRegraSaude(null, null, HOJE));
});

test("saúde · batimentos em repouso: 3 dias seguidos ≥ 5 bpm acima da mediana de 30 dias; FORA: só 2 dias, 4 bpm, base curta", () => {
  const f = (alto, extra = {}) => dSaude((i) => ({ ...base(i), fcRepouso: i > -3 ? alto : 52, ...extra }));
  const r = N.sgRegraSaude(f(58), [], HOJE).find((s) => s.tipo === "saude.fc_elevada"); assert.ok(r); assert.match(r.titulo, /6 bpm acima do normal/);
  assert.equal(N.sgRegraSaude(f(56), [], HOJE).find((s) => s.tipo === "saude.fc_elevada"), undefined, "4 bpm não basta");
  assert.equal(N.sgRegraSaude(dSaude((i) => ({ ...base(i), fcRepouso: i === 0 || i === -1 ? 60 : 52 })), [], HOJE).find((s) => s.tipo === "saude.fc_elevada"), undefined, "2 dias não basta");
  assert.equal(N.sgRegraSaude(dSaude((i) => ({ ...base(i), fcRepouso: i > -3 ? 60 : 52 })).slice(-12), [], HOJE).find((s) => s.tipo === "saude.fc_elevada"), undefined, "base de 30 dias com menos de 14 dias");
});

test("saúde · carga de treino > 1,5× a média de 4 semanas; FORA: 1,4×, poucas semanas com treino; relógio parado só com 2+ dias", () => {
  const sem = (cs) => cs.flatMap((c, w) => (c ? [ativ(-7 * w - 1, c)] : []));
  const rodar = (cs) => N.sgRegraSaude(dSaude(base), sem(cs), HOJE).find((s) => s.tipo === "saude.carga_alta");
  assert.match(rodar([400, 200, 200, 200, 200]).titulo, /2× a média/); assert.equal(rodar([400, 200, 200, 200, 200]).severidade, "atencao"); assert.equal(rodar([330, 200, 200, 200, 200]).severidade, "info");
  assert.equal(rodar([280, 200, 200, 200, 200]), undefined, "1,4× não basta"); assert.equal(rodar([400, 200, 200, 0, 0]), undefined, "só 2 semanas anteriores com treino");
  assert.equal(N.sgRegraSaude(dSaude(base), [{ id: 1, inicio: dia(-1) + "T07:00:00", tipo: "walking", dados: { carga: 900 } }], HOJE).find((s) => s.tipo === "saude.carga_alta"), undefined, "caminhada não conta como treino");
  const parado = (n) => N.sgRegraSaude(dSaude(base).filter((d) => d.data <= dia(-n)), [], HOJE).find((s) => s.tipo === "saude.relogio_parado");
  assert.equal(parado(0), undefined); assert.equal(parado(1), undefined); assert.equal(parado(2).severidade, "info"); assert.equal(parado(5).severidade, "atencao");
});

test("monitor: só incidentes abertos da tabela sinais já existente; fechado e sem entidade ficam de fora; link volta para o Monitor", () => {
  const r = N.sgRegraMonitor([{ entidade: "rotina", estado: "aberto", severidade: "urgente", porque: "A rotina das 6h não rodou há 30 horas.", fatos: { horas: 30, nome: "x", obj: { a: 1 } }, detectado_em: dia(-1) + "T06:00:00Z" },
    { entidade: "inbox", estado: "fechado", severidade: "info", porque: "ok" }, { estado: "aberto", severidade: "info", porque: "sem entidade" }], HOJE);
  assert.equal(r.length, 1); assert.equal(r[0].severidade, "urgente"); assert.equal(r[0].link, "#monitor"); assert.match(r[0].resumo, /30 horas/); assert.deepEqual(r[0].fatos.map((f) => f.r), ["horas", "nome"], "valor que não é simples não vira fato");
  assert.deepEqual(N.sgRegraMonitor(null, HOJE), []);
});

test("prioridade e limites: severidade manda, depois o peso do tipo e a proximidade; no máximo 7 e 3 por área; o resto fica contado, não perdido", () => {
  const A = N.sgRegraAgenda([ag(-1, "A1"), ag(0, "A2"), ag(1, "A3"), ag(2, "A4"), ag(3, "A5")], HOJE), D = N.sgRegraDocumentos([ag(5, "Doc", { tipo: "docs" })], HOJE);
  const o = N.sgOrdenar([...A, ...D]); assert.equal(o[0].titulo, "A1", "o atrasado vem primeiro"); assert.ok(o.indexOf(D[0]) < o.indexOf(A.find((s) => s.titulo === "A4")), "atenção de documento antes de informativo de agenda");
  assert.deepEqual(N.sgOrdenar(o.slice().reverse()).map((s) => s.id), o.map((s) => s.id), "ordem estável, independente da entrada");
  const l = N.sgLimitar([...A, ...D], 7, 3); assert.equal(l.mostrar.filter((s) => s.area === "agenda").length, 3); assert.equal(l.mostrar.length + l.resto.length, 6); assert.ok(l.resto.every((s) => s.area === "agenda"));
  const muitos = Array.from({ length: 12 }, (_, i) => N.sgNovo({ tipo: "monitor.processo", entidade: "p" + i, hoje: HOJE, severidade: "info" })); assert.equal(N.sgLimitar(muitos, 7, 20).mostrar.length, 7); assert.equal(N.sgLimitar(muitos, 7, 20).resto.length, 5);
  assert.deepEqual(N.sgLimitar([], 7, 3), { mostrar: [], resto: [] });
});

test("preferências: tipo desligado some (e é contado), severidade mínima, valores inválidos voltam ao padrão, estados com lixo são descartados", () => {
  const s = N.sgRegraAgenda([ag(2, "info")], HOJE).concat(N.sgRegraAgenda([ag(0, "atenção")], HOJE));
  let p = N.sgPrefs(null); assert.deepEqual([p.sevMin, p.max], ["info", 7]); assert.equal(N.sgAplicar(s, p, HOJE).visiveis.length, 2);
  assert.equal(N.sgAplicar(s, N.sgSevMinAlterar(p, "atencao"), HOJE).visiveis.length, 1); assert.equal(N.sgAplicar(s, N.sgSevMinAlterar(p, "atencao"), HOJE).ocultos.baixos, 1);
  assert.equal(N.sgSevMinAlterar(p, "xx").sevMin, "info");
  const off = N.sgTipoAlterar(p, "agenda.vencendo", false); assert.equal(N.sgAplicar(s, off, HOJE).visiveis.length, 0); assert.equal(N.sgAplicar(s, off, HOJE).ocultos.desligados, 2);
  assert.equal(N.sgTipoLigado(N.sgTipoAlterar(p, "saude.sono_curto", true), "saude.sono_curto"), true); assert.equal(N.sgTipoAlterar(p, "inventado.tipo", true).tipos["inventado.tipo"], undefined);
  const sujo = N.sgPrefs({ sevMin: "?", max: 999, tipos: { "agenda.vencendo": { ligado: "sim" } }, estados: { "agenda.vencendo|a": { e: "dispensado", marco: "info|" }, "lixo": { e: "dispensado" }, "agenda.vencendo|b": { e: "adiado" }, "agenda.vencendo|c": { e: "outro" } } });
  assert.equal(sujo.sevMin, "info"); assert.equal(sujo.max, 15); assert.deepEqual(Object.keys(sujo.tipos), []); assert.deepEqual(Object.keys(sujo.estados), ["agenda.vencendo|a"]);
  assert.deepEqual(N.sgPrefs("texto").tipos, {}); assert.deepEqual(N.sgPrefs([1]).estados, {});
});

test("aniversário vira sinal sem Adiar; um adiado antes da regra volta a aparecer", () => {
  const [s] = N.sgRegraAgenda([{ data: HOJE, t: "Fulano", tipo: "niver" }], HOJE), [o] = N.sgRegraAgenda([{ data: HOJE, t: "Reunião", tipo: "lembrete" }], HOJE); assert.equal(s.semAdiar, true); assert.equal(o.semAdiar, undefined);
  assert.equal(N.sgAplicar([s], N.sgAdiar(null, s, dia(3), HOJE), HOJE).visiveis.length, 1); assert.equal(N.sgAplicar([o], N.sgAdiar(null, o, dia(3), HOJE), HOJE).visiveis.length, 0);
});
test("dispensar volta só se a situação piorar; adiar volta na data ou antes se piorar; restaurar; limpeza; limite de 200 estados", () => {
  const [s] = N.sgRegraAgenda([ag(2, "Reunião")], HOJE); let p = N.sgDispensar(null, s, HOJE);
  assert.equal(N.sgAplicar([s], p, HOJE).visiveis.length, 0); assert.equal(N.sgAplicar([s], p, HOJE).ocultos.dispensados.length, 1);
  assert.equal(N.sgAplicar([s], p, dia(1)).visiveis.length, 0, "dias depois, o mesmo sinal continua dispensado");
  const [pior] = N.sgRegraAgenda([ag(2, "Reunião")], dia(2)); assert.equal(pior.id, s.id); assert.notEqual(pior.marco, s.marco, "hoje está 'vence hoje' (atenção): a severidade subiu"); assert.equal(N.sgAplicar([pior], p, dia(2)).visiveis.length, 1, "piorou: reaparece");
  p = N.sgAdiar(null, s, dia(3), HOJE); assert.equal(N.sgAplicar([s], p, HOJE).visiveis.length, 0); assert.equal(N.sgAplicar([s], p, HOJE).ocultos.adiados[0].adiadoAte, dia(3));
  assert.equal(N.sgAplicar([s], p, dia(3)).visiveis.length, 1, "chegou o dia: volta");
  assert.deepEqual(N.sgAdiar(null, s, HOJE, HOJE).estados, {}, "adiar para hoje ou para o passado não faz nada"); assert.deepEqual(N.sgAdiar(null, s, dia(61), HOJE).estados, {}, "máximo de 60 dias"); assert.deepEqual(N.sgAdiar(null, s, "amanhã", HOJE).estados, {});
  assert.deepEqual(N.sgRestaurar(N.sgDispensar(null, s, HOJE), s.id).estados, {});
  assert.deepEqual(Object.keys(N.sgLimpar(N.sgAdiar(null, s, dia(3), HOJE), dia(3)).estados), [], "adiamento vencido sai"); assert.equal(Object.keys(N.sgLimpar(N.sgDispensar(null, s, dia(-130)), HOJE).estados).length, 0, "estado com mais de 120 dias sai");
  let q = null; for (let i = 0; i < 230; i++) q = N.sgDispensar(q, { id: "agenda.vencendo|x" + i, marco: "info|" }, dia(-(i % 100))); assert.equal(Object.keys(q.estados).length, 200);
  assert.deepEqual(N.sgDispensar(null, null, HOJE).estados, {});
});

test("hipóteses: só pares CONHECIDOS e só quando os dois sinais existem; sempre marcadas como hipótese; sem relação inventada", () => {
  const sono = N.sgNovo({ tipo: "saude.sono_curto", entidade: "sono", hoje: HOJE }), carga = N.sgNovo({ tipo: "saude.carga_alta", entidade: "carga", hoje: HOJE }), fc = N.sgNovo({ tipo: "saude.fc_elevada", entidade: "fc", hoje: HOJE }), ag1 = N.sgRegraAgenda([ag(0)], HOJE)[0];
  assert.deepEqual(N.sgRelacoes([sono, ag1]), []); assert.deepEqual(N.sgRelacoes([]), []); assert.deepEqual(N.sgRelacoes(null), []);
  const r = N.sgRelacoes([sono, carga]); assert.equal(r.length, 1); assert.equal(r[0].natureza, "hipotese"); assert.deepEqual(r[0].sinais, [sono.id, carga.id]); assert.match(r[0].texto, /Pode haver relação; os números sozinhos não provam/);
  assert.equal(N.sgRelacoes([sono, carga, fc]).length, 3); for (const x of N.SG_RELACOES) assert.ok(N.SG_TIPOS[x.a] && N.SG_TIPOS[x.b] && x.regra && /pode|talvez/i.test(x.texto), "texto sempre cauteloso: " + x.id);
  assert.ok(N.SG_NATUREZAS.join() === "fato,sinal,hipotese,sugestao");
});

test("sugestão para a Caixa: só onde ajuda (gasto, documento), nunca saúde, nunca onde já está na Agenda; vira tarefa PENDENTE por um clique, nunca encaminhada", () => {
  const gasto = N.sgRegraGasto([{ data: "2026-11-03", mercado: "A", numero: "1", valor_total: 900 }, { data: "2026-10-03", mercado: "A", numero: "2", valor_total: 400 }], HOJE)[0];
  assert.deepEqual(N.sgSugestaoCaixa(gasto), { texto: "Revisar os gastos de compras do mês: estão acima do mesmo trecho do mês passado", tipo: "tarefa" });
  assert.match(N.sgSugestaoCaixa(N.sgRegraDocumentos([ag(5, "Seguro do carro", { tipo: "docs" })], HOJE)[0]).texto, /^Renovar ou resolver: Seguro do carro$/);
  assert.equal(N.sgSugestaoCaixa(N.sgRegraAgenda([ag(0)], HOJE)[0]), null); assert.equal(N.sgSugestaoCaixa(N.sgNovo({ tipo: "saude.sono_curto", entidade: "x", hoje: HOJE })), null); assert.equal(N.sgSugestaoCaixa(null), null);
});

test("pacote para a IA: só tipo, área, severidade e números; NUNCA título, resumo, conteúdo da Caixa, data nem link; ids genéricos; limites", () => {
  const sinais = [...N.sgRegraAgenda([ag(-1, "Consulta do Eddie com a Dra. Marta")], HOJE), ...N.sgRegraCaptura([{ id: 1, conteudo: "SENHA DO BANCO 1234 comprar leite", tipo: "texto", anexos: [], criado_em: dia(-6) + "T10:00:00Z" }], HOJE),
    ...N.sgRegraSaude(dSaude((i) => ({ ...base(i), sono: { total: (i > -4 ? 5 : 7.5) * 3600 } })), [], HOJE)];
  const p = N.sgPacoteIA(sinais, HOJE); assert.ok(p.n >= 3);
  assert.ok(!/Eddie|Marta|Consulta|SENHA|1234|leite|#|http|Dra\./i.test(p.texto), "nada que a pessoa escreveu sai: " + p.texto);
  for (const l of p.texto.split("\n")) assert.match(l, /^<fato id="f\d{2}" tipo="[a-z]+\.[a-z_]+" area="[a-z]+" severidade="(info|atencao|urgente)">[^<>]+<\/fato>$/);
  assert.deepEqual(Object.keys(p.mapa), p.texto.split("\n").map((l, i) => "f" + String(i + 1).padStart(2, "0"))); Object.values(p.mapa).forEach((id) => assert.ok(sinais.some((s) => s.id === id)));
  assert.ok(!/Sugestão:/.test(p.texto) && !/Data:/.test(p.texto));
  const m = Array.from({ length: 20 }, (_, i) => N.sgNovo({ tipo: "monitor.processo", entidade: "p" + i, hoje: HOJE })); assert.equal(N.sgPacoteIA(m, HOJE).n, 8); assert.ok(N.sgPacoteIA(m, HOJE).texto.length <= 4000);
  assert.deepEqual(N.sgPacoteIA([], HOJE), { texto: "", mapa: {}, n: 0, data: HOJE }); assert.doesNotThrow(() => N.sgPacoteIA(null, HOJE));
});

test("as regras só LEEM: não alteram a entrada e rodar duas vezes dá o mesmo resultado (determinismo)", () => {
  const entrada = [ag(-1, "A"), ag(1, "B"), ag(2, "C", { tipo: "docs" })], antes = JSON.stringify(entrada);
  const a = JSON.stringify([N.sgRegraAgenda(entrada, HOJE), N.sgRegraDocumentos(entrada, HOJE)]), b = JSON.stringify([N.sgRegraAgenda(entrada, HOJE), N.sgRegraDocumentos(entrada, HOJE)]);
  assert.equal(a, b); assert.equal(JSON.stringify(entrada), antes);
});

/* Lote 5.1: achados da validação com os dados reais (leitura do banco de produção, sem expor registros) */
test("5.1 · prazo calculado (backup, follow-up): o id NÃO leva a data (dispensar vale amanhã) e a severidade nunca passa de atenção", () => {
  const backup = (h) => N.sgRegraAgenda([{ data: h, t: "Baixar um backup do site", sub: "nunca foi feito", tipo: "sistema", href: "#sistema", prazo: "calculado" }], h)[0];
  const hoje = backup(HOJE), amanha = backup(dia(1));
  assert.equal(hoje.id, amanha.id, "mesmo id em dias diferentes"); assert.doesNotMatch(hoje.id, /\d{4}-\d{2}-\d{2}/);
  const p = N.sgDispensar(null, hoje, HOJE); assert.equal(N.sgAplicar([amanha], p, dia(1)).visiveis.length, 0, "dispensado hoje, continua dispensado amanhã");
  const adiado = N.sgAdiar(null, hoje, dia(3), HOJE); assert.equal(N.sgAplicar([backup(dia(1))], adiado, dia(1)).visiveis.length, 0, "adiado até o dia 3, não volta antes");
  const follow = N.sgRegraAgenda([{ data: dia(-6), t: "Vaga X", sub: "candidatura", tipo: "carreira", href: "#carreira", prazo: "calculado", id: "cand:1" }], HOJE)[0];
  assert.equal(follow.severidade, "atencao", "atraso de prazo calculado não é urgente"); assert.equal(follow.id, "agenda.vencendo|cand:1", "com id próprio, usa o id");
  const duro = N.sgRegraAgenda([ag(-6, "Pagar IPVA", { tipo: "lembrete", href: "" })], HOJE)[0]; assert.equal(duro.severidade, "urgente", "prazo de verdade atrasado segue urgente");
});

test("5.1 · cenário de validação (valores fictícios no formato dos reais: gasto 36% acima; sono, batimentos e carga normais; relógio em dia): só o gasto dispara; sem Caixa, Monitor, documentos e prazos, nenhum sinal", () => {
  const compras = [{ data: "2026-11-10", mercado: "A", numero: "1", valor_total: 3000 }, { data: "2026-10-10", mercado: "A", numero: "2", valor_total: 2200 }];
  const g = N.sgRegraGasto(compras, HOJE); assert.equal(g.length, 1); assert.equal(g[0].severidade, "info"); assert.match(g[0].titulo, /36% acima/); assert.ok(g[0].fatos.some((f) => /R\$ 800,00/.test(f.v)));
  const sono = [8, 6.5, 7, 7.5, null], fc = [50, 54, 49, 48, 50, 50, 52];
  const dias = dSaude((i) => ({ sono: { total: i > -5 ? (sono[i + 4] == null ? null : sono[i + 4] * 3600) : 25000 }, fcRepouso: i > -7 ? fc[i + 6] : 52 }));
  const A = (c) => Array.from({ length: 5 }, (_, w) => ativ(-7 * w - 1, c[w]));
  assert.deepEqual(N.sgRegraSaude(dias, A([110, 120, 100, 30, 140]), HOJE).map((s) => s.tipo), [], "nenhum sinal de saúde com números normais");
  assert.deepEqual([N.sgRegraCaptura([], HOJE), N.sgRegraMonitor([], HOJE), N.sgRegraDocumentos([], HOJE), N.sgRegraAgenda([], HOJE)].flat(), []);
});
