// Minhas Finanças (docs/minhas-financas.md): regras do núcleo (NUCLEO.mf*: centavos inteiros, datas, transferências, faturas, parcelas, compromissos,
// orçamento, recorrências, inteligência determinística, importação OFX/CSV, validações), ligações (rota só do dono, módulo, seção, versão),
// INDEPENDÊNCIA e NÃO-VAZAMENTO (nenhum outro arquivo do site ou função lê mf_*; o módulo não lê outras áreas) e a tela no Chromium: dono, Fernanda (casa)
// e iPhone 16 Pro Max (440 × 956) nos dois temas. Dados fictícios; nenhuma chamada de rede real.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../nucleo.js";
import { pular, abrirApp } from "./_app_simulado.mjs";

const N = globalThis.RACnucleo;
const ler = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const J = (x) => JSON.parse(JSON.stringify(x));

/* ---------------- núcleo ---------------- */
test("valores: centavos inteiros lendo o texto (nada de ponto flutuante), formato brasileiro e sinal", () => {
  assert.equal(N.mfCent("1000.10"), 100010); assert.equal(N.mfCent(1.15), 115); assert.equal(N.mfCent(0.1 + 0.2), 30); assert.equal(N.mfCent("-45.9"), -4590); assert.equal(N.mfCent(""), null); assert.equal(N.mfCent("abc"), null);
  assert.equal(N.mfCentBR("1.234,56"), 123456); assert.equal(N.mfCentBR("R$ 10"), 1000); assert.equal(N.mfCentBR("1234.5"), 123450); assert.equal(N.mfCentBR("1.000"), 100000); assert.equal(N.mfCentBR("-3,5"), -350);
  assert.equal(N.mfReais(-123456), "−R$ 1.234,56"); assert.equal(N.mfReais(5), "R$ 0,05"); assert.equal(N.mfReais(null), "—"); assert.equal(N.mfDec(-5), "-0.05"); assert.equal(N.mfDec(100010), "1000.10");
  let s = 0; for (let i = 0; i < 1000; i++) s += N.mfCent("0.10"); assert.equal(s, 10000, "mil vezes 0,10 = 100,00 exatos");
});

test("datas: dia de calendário, Brasília para carimbos com hora, meses e fim de mês", () => {
  assert.equal(N.mfDataLocal("2026-04-12T00:00:00.000Z"), "2026-04-12"); assert.equal(N.mfDataLocal("2026-04-12T02:00:00Z"), "2026-04-11"); assert.equal(N.mfDataLocal("2026-04-12"), "2026-04-12");
  assert.equal(N.mfSomaMes("2026-12", 1), "2027-01"); assert.equal(N.mfSomaMes("2026-01", -1), "2025-12"); assert.equal(N.mfDiaNoMes("2027-02", 31), "2027-02-28"); assert.equal(N.mfDias("2026-12-30", "2027-01-02"), 3);
  assert.ok(N.mfIsoValida("2028-02-29")); assert.ok(!N.mfIsoValida("2027-02-29"));
});

const tx = (o) => ({ apagada_em: null, situacao: "efetivada", categoria: "outros", ...o });
test("transferência entre minhas contas e pagamento de fatura não são receita nem despesa; estorno abate a despesa; a minha escolha manda", () => {
  const l = [tx({ id: "a", conta_id: "c1", sentido: "saida", valor: "1000.00", data: "2026-12-01", descricao: "PIX enviado" }), tx({ id: "b", conta_id: "c2", sentido: "entrada", valor: "1000.00", data: "2026-12-02", descricao: "PIX recebido" }),
    tx({ id: "c", conta_id: "c1", sentido: "saida", valor: "50.00", data: "2026-12-03", descricao: "Padaria" }), tx({ id: "d", conta_id: "c1", sentido: "entrada", valor: "50.00", data: "2026-12-03", descricao: "Devolução mesma conta" }),
    tx({ id: "e", conta_id: "c1", sentido: "saida", valor: "800.00", data: "2026-12-10", descricao: "PAGAMENTO FATURA CARTAO" }), tx({ id: "f", cartao_id: "k1", sentido: "entrada", valor: "800.00", data: "2026-12-10", descricao: "Pagamento recebido" }),
    tx({ id: "g", cartao_id: "k1", sentido: "entrada", valor: "30.00", data: "2026-12-11", descricao: "Estorno loja" }), tx({ id: "h", cartao_id: "k1", sentido: "saida", valor: "130.00", data: "2026-12-05", descricao: "Loja" }),
    tx({ id: "i", conta_id: "c1", sentido: "entrada", valor: "5000.00", data: "2026-12-05", descricao: "Salário" }), tx({ id: "j", conta_id: "c2", sentido: "saida", valor: "70.00", data: "2026-12-20", descricao: "x", natureza: "transferencia" }),
    tx({ id: "k", conta_id: "c2", sentido: "entrada", valor: "99.00", data: "2026-12-06", descricao: "Y" }), tx({ id: "l", conta_id: "c3", sentido: "saida", valor: "99.00", data: "2026-12-01", descricao: "Z" })];
  const nat = N.mfClassificar(l, []);
  assert.deepEqual([nat.a.natureza, nat.a.par, nat.b.par], ["transferencia", "b", "a"]);
  assert.equal(nat.c.natureza, "normal"); assert.equal(nat.d.natureza, "normal", "mesma conta não é transferência");
  assert.equal(nat.e.natureza, "pagamento_fatura"); assert.equal(nat.f.natureza, "pagamento_fatura"); assert.equal(nat.g.natureza, "estorno"); assert.equal(nat.j.natureza, "transferencia");
  assert.equal(nat.k.natureza, "normal", "5 dias de distância não é transferência"); assert.equal(nat.l.natureza, "normal");
  const r = N.mfResumoMes({ transacoes: l, nat }, "2026-12", "2026-12-31");
  assert.equal(r.receitas, 500000 + 5000 + 9900, "salário + devolução + entrada sem par"); assert.equal(r.despesas, 5000 + 13000 - 3000 + 9900, "padaria + loja − estorno + saída sem par");
  assert.equal(N.mfResumoMes({ transacoes: l, nat }, "2026-12", "2026-12-04").receitas, 5000, "lançamento de data futura não conta ainda");
  /* sem par no RAC, vale o que a instituição informou: "Same person transfer" é transferência; "Credit card payment" é pagamento de fatura (conta saindo, cartão entrando) */
  const prov = [tx({ id: "p1", conta_id: "c1", sentido: "saida", valor: "300.00", data: "2026-12-01", descricao: "PIX enviado", provedor_categoria: "Same person transfer" }),
    tx({ id: "p2", conta_id: "c1", sentido: "entrada", valor: "40.00", data: "2026-12-01", descricao: "PIX recebido", provedor_categoria: "Same person transfer" }),
    tx({ id: "p3", conta_id: "c1", sentido: "saida", valor: "900.00", data: "2026-12-02", descricao: "Débito automático", provedor_categoria: "Credit card payment" }),
    tx({ id: "p4", cartao_id: "k1", sentido: "entrada", valor: "900.00", data: "2026-12-02", descricao: "Crédito", provedor_categoria: "Credit card payment" }),
    tx({ id: "p5", conta_id: "c1", sentido: "saida", valor: "20.00", data: "2026-12-03", descricao: "PIX loja", provedor_categoria: "Transfer - PIX" }),
    tx({ id: "p6", conta_id: "c1", sentido: "saida", valor: "10.00", data: "2026-12-04", descricao: "x", provedor_categoria: "Same person transfer", natureza: "normal" })];
  const np = N.mfClassificar(prov, []);
  assert.deepEqual(["p1", "p2", "p3", "p4", "p5", "p6"].map((k) => np[k].natureza), ["transferencia", "transferencia", "pagamento_fatura", "pagamento_fatura", "normal", "normal"], "a minha escolha (p6) manda");
  assert.equal(np.p1.par, null);
  const rp = N.mfResumoMes({ transacoes: prov, nat: np }, "2026-12", "2026-12-31"); assert.equal(rp.receitas, 0); assert.equal(rp.despesas, 2000 + 1000, "só o PIX para a loja e o p6");
  /* desempenho: 6.000 lançamentos classificados rápido (o iPhone abre a tela sem travar) */
  const muitos = []; for (let i = 0; i < 6000; i++) muitos.push(tx({ id: "m" + i, conta_id: "c" + (i % 3), sentido: i % 2 ? "saida" : "entrada", valor: String(10 + (i % 97)) + ".00", data: "2026-" + String(1 + (i % 12)).padStart(2, "0") + "-" + String(1 + (i % 28)).padStart(2, "0"), descricao: "d" + i }));
  const t0 = Date.now(); N.mfClassificar(muitos, []); assert.ok(Date.now() - t0 < 1500, "classificar 6.000 lançamentos levou " + (Date.now() - t0) + " ms");
});

test("categoria: a minha > regra 'sempre assim' (a mais específica) > a da sincronização", () => {
  const regras = [{ padrao: "uber", categoria: "transporte" }, { padrao: "uber eats", categoria: "alimentacao" }];
  assert.equal(N.mfCategoriaEfetiva({ descricao: "UBER EATS *PEDIDO", categoria: "outros" }, regras), "alimentacao");
  assert.equal(N.mfCategoriaEfetiva({ descricao: "Uber viagem", categoria: "outros" }, regras), "transporte");
  assert.equal(N.mfCategoriaEfetiva({ descricao: "Uber viagem", categoria: "lazer", categoria_manual: true }, regras), "lazer");
  assert.equal(N.mfCategoriaEfetiva({ descricao: "Padaria", categoria: "alimentacao" }, regras), "alimentacao");
  assert.equal(N.MF_CATEGORIAS.length, 18); assert.ok(["Alimentação", "Mercado", "Moradia", "Transporte", "Saúde", "Educação", "Lazer", "Assinaturas", "Compras", "Serviços", "Impostos", "Transferências", "Salário", "Rendimentos", "Outros"].every((n) => N.MF_CATEGORIAS.some((c) => c[1] === n)));
});

test("patrimônio: saldo das contas menos o que se deve no cartão; limite de crédito nunca soma; disponível sem poupança e investimento", () => {
  const contas = [{ id: "1", saldo: "1000.00", saldo_disponivel: "900.00", tipo: "corrente" }, { id: "2", saldo: "5000.00", tipo: "investimento" }, { id: "3", saldo: "-200.00", tipo: "corrente" },
    { id: "4", saldo: "777.00", tipo: "corrente", incluir_patrimonio: false }, { id: "5", saldo: null, tipo: "corrente" }, { id: "6", saldo: "999.00", tipo: "corrente", arquivada_em: "2026-01-01" }];
  const p = N.mfPatrimonio(contas, 30000);
  assert.deepEqual([p.saldo, p.patrimonio, p.investido, p.semSaldo, p.contas], [580000, 550000, 500000, 1, 4]);
  assert.equal(p.disponivel, 90000 - 20000 + 77700, "disponível usa o saldo disponível; investimento fica fora");
  assert.deepEqual(J(N.mfLimite({ limite_total: "3000.00", limite_disponivel: "300.00" })), { total: 300000, disponivel: 30000, utilizado: 270000, pct: 90, informado: true });
  assert.equal(N.mfLimite({}).informado, false, "sem dado: sinaliza, não inventa");
});

test("faturas: pagamento meu e o da instituição não somam duas vezes; situação; a fatura do ciclo é calculada só quando falta", () => {
  const c = { id: "k1", nome: "Cartão", dia_fechamento: 5, dia_vencimento: 12 };
  const faturas = [{ id: "f1", cartao_id: "k1", referencia: "2026-11-01", fechamento: "2026-11-05", vencimento: "2026-11-12", valor_total: "800.00" }];
  const transacoes = [tx({ id: "p1", cartao_id: "k1", sentido: "entrada", valor: "800.00", data: "2026-11-11", descricao: "Pagamento recebido", fatura_id: null }),
    tx({ id: "q1", cartao_id: "k1", sentido: "saida", valor: "120.00", data: "2026-12-01", descricao: "Mercado" }), tx({ id: "q2", cartao_id: "k1", sentido: "saida", valor: "80.00", data: "2026-12-04", descricao: "Farmácia" })];
  const pagamentos = [{ id: "m1", fatura_id: "f1", valor: "800.00", data: "2026-11-10" }];
  const fs1 = N.mfFaturas(c, { transacoes, faturas, pagamentos }, "2026-12-04");
  const nov = fs1.find((f) => f.id === "f1");
  assert.equal(nov.pago, 80000, "o mesmo pagamento (registrado e sincronizado) conta uma vez"); assert.equal(nov.situacao, "paga"); assert.ok(nov.pagamentos.some((p) => p.duplicado));
  const atual = fs1[0]; assert.ok(atual.calculada); assert.equal(atual.valor, 20000); assert.equal(atual.vencimento, "2026-12-12"); assert.equal(atual.situacao, "aberta");
  assert.equal(N.mfDividaCartoes({ cartoes: [c], transacoes, faturas, pagamentos }, "2026-12-04"), 20000);
  const parc = N.mfFaturas(c, { transacoes: [], faturas: [{ ...faturas[0], id: "f2" }], pagamentos: [{ id: "x", fatura_id: "f2", valor: "300.00", data: "2026-11-12" }] }, "2026-12-04").find((f) => f.id === "f2");
  assert.deepEqual([parc.situacao, parc.aberto], ["parcial", 50000]);
  const man = N.mfFaturas(c, { transacoes: [tx({ id: "z1", cartao_id: "k1", sentido: "saida", valor: "200.00", data: "2026-12-01", descricao: "A" }), tx({ id: "z2", cartao_id: "k1", sentido: "saida", valor: "50.00", data: "2026-12-08", descricao: "B" })], faturas: [] }, "2026-12-13");
  assert.deepEqual(man.map((f) => [f.fechamento, f.vencimento, f.valor, f.situacao]), [["2027-01-05", "2027-01-12", 5000, "aberta"], ["2026-12-05", "2026-12-12", 20000, "vencida"]], "cartão manual: o ciclo que acabou de fechar também é calculado (a compra de 01/12 não some)");
  assert.equal(N.mfCiclo({ dia_fechamento: 28, dia_vencimento: 5 }, "2026-12-29").vencimento, "2027-02-05", "depois do fechamento, o ciclo é o próximo; vencimento no mês seguinte ao fechamento");
});

test("evolução: saldo das contas do patrimônio no fim de cada mês (falta sinalizada) e faturas por mês de vencimento, com as calculadas marcadas", () => {
  const contas = [{ id: "a", incluir_patrimonio: true }, { id: "b" }, { id: "x", incluir_patrimonio: false }, { id: "z", arquivada_em: "2026-01-01T00:00:00Z" }];
  const saldos = [{ conta_id: "a", data: "2026-12-01", saldo: "10.00" }, { conta_id: "a", data: "2026-10-31", saldo: "100.00" }, { conta_id: "a", data: "2026-11-15", saldo: "150.10" },
    { conta_id: "b", data: "2026-11-30", saldo: "50.00" }, { conta_id: "x", data: "2026-10-01", saldo: "999.00" }, { conta_id: "z", data: "2026-10-01", saldo: "5.00" }];
  assert.deepEqual(J(N.mfSaldosMensais(contas, saldos, ["2026-09", "2026-10", "2026-11", "2026-12"])), [
    { ym: "2026-10", saldo: 10000, contas: 1, faltam: 1 }, { ym: "2026-11", saldo: 20010, contas: 2, faltam: 0 }, { ym: "2026-12", saldo: 6000, contas: 2, faltam: 0 }],
    "mês sem nenhum saldo sai; conta fora do patrimônio e arquivada não entram; a falta de saldo é contada");
  assert.deepEqual(N.mfSaldosMensais([], [], ["2026-12"]), [], "sem dado, sem série");
  const d = { cartoes: [{ id: "k", dia_fechamento: 5, dia_vencimento: 12 }], pagamentos: [],
    faturas: [{ id: "f1", cartao_id: "k", referencia: "2026-11-01", vencimento: "2026-11-12", fechamento: "2026-11-05", valor_total: "300.00" }],
    transacoes: [tx({ id: "t", cartao_id: "k", data: "2026-11-20", valor: "80.00", sentido: "saida" })] };
  assert.deepEqual(J(N.mfFaturasMensais(d, "2026-12-13", ["2026-10", "2026-11", "2026-12", "2027-01"])), [
    { ym: "2026-11", valor: 30000, qtd: 1, calculadas: 0 }, { ym: "2026-12", valor: 8000, qtd: 1, calculadas: 1 }, { ym: "2027-01", valor: 0, qtd: 1, calculadas: 1 }]);
});

test("parcelas futuras: previstas a partir da parcela lançada, sem repetir as que a instituição já mandou", () => {
  const l = [tx({ id: "1", cartao_id: "k1", sentido: "saida", valor: "100.00", data: "2026-12-02", descricao: "TV 2/4", parcela_numero: 2, parcela_total: 4 }),
    tx({ id: "2", cartao_id: "k1", sentido: "saida", valor: "100.00", data: "2027-01-02", descricao: "TV 3/4", parcela_numero: 3, parcela_total: 4, situacao: "pendente" })];
  const p = N.mfParcelasFuturas({ transacoes: l }, "2026-12-13");
  assert.deepEqual(p.map((x) => [x.ym, x.n, x.projetada]), [["2027-01", 3, false], ["2027-02", 4, true]]);
});

test("compromissos: recorrência, baixa, achado no extrato e faturas sem duplicar; orçamento com projeção; recorrências", () => {
  const comp = [{ id: "a", tipo: "pagar", descricao: "Aluguel", valor: "2000.00", vencimento: "2026-10-10", recorrencia: "mensal", ativo: true },
    { id: "b", tipo: "pagar", descricao: "Escola", valor: "900.00", vencimento: "2026-12-05", recorrencia: "mensal", ativo: true }, { id: "c", tipo: "receber", descricao: "Freela", valor: "500.00", vencimento: "2026-12-20", recorrencia: "unica" }];
  assert.deepEqual(N.mfOcorrencias(comp[0], "2026-12-01", "2027-01-31"), ["2026-12-10", "2027-01-10"]);
  assert.deepEqual(N.mfOcorrencias({ vencimento: "2026-01-31", recorrencia: "mensal" }, "2026-02-01", "2026-03-31"), ["2026-02-28", "2026-03-31"]);
  const transacoes = [tx({ id: "t1", conta_id: "c1", sentido: "saida", valor: "900.00", data: "2026-12-06", descricao: "ESCOLA" })];
  const ag = N.mfAgenda({ compromissos: comp, baixas: [{ compromisso_id: "a", competencia: "2026-12-10" }], transacoes, cartoes: [], faturas: [] }, "2026-12-01", "2026-12-31", "2026-12-13");
  const sit = Object.fromEntries(ag.map((x) => [x.descricao, x.situacao]));
  assert.deepEqual(sit, { Aluguel: "baixada", Escola: "no_extrato", Freela: "aberta" });
  assert.ok(N.mfValidarCompromisso({ tipo: "pagar", descricao: "Fatura do cartão", valor: "10", vencimento: "2026-12-12" }, true).erros.descricao, "fatura de cartão não se cadastra: já aparece sozinha");
  const orc = N.mfOrcamento([{ id: "1", categoria: "mercado", limite: "1000.00", mes: null }, { id: "2", categoria: "mercado", limite: "600.00", mes: "2026-12-01" }, { id: "3", categoria: "lazer", limite: "300.00" }], { mercado: 40000, lazer: 15000 }, "2026-12", "2026-12-10");
  const m = orc.find((o) => o.categoria === "mercado"), lz = orc.find((o) => o.categoria === "lazer");
  assert.deepEqual([m.limite, m.especifico, m.pct, m.projecao, m.vaiPassar], [60000, true, 67, 124000, true]);
  assert.deepEqual([lz.pct, lz.projPct], [50, 155]);
  const rec = []; for (let i = 0; i < 4; i++) rec.push(tx({ id: "n" + i, conta_id: "c1", sentido: "saida", valor: i === 2 ? "56.90" : "55.90", data: N.mfSomaMes("2026-12", -i) + "-03", descricao: "NETFLIX.COM " + (100 + i) }));
  const r = N.mfRecorrencias({ transacoes: rec }, "2026-12-13"); assert.equal(r.length, 1); assert.equal(r[0].meses, 4); assert.ok(r[0].assinatura);
});

test("conexão: estados honestos (desconectada, sincronizando, renovar, desatualizada, em dia) e quando sincronizar sozinho", () => {
  const ag = "2026-12-13T12:00:00Z";
  assert.equal(N.mfEstadoConexao({ estado: "desconectada" }, ag).rotulo, "Desconectada");
  assert.equal(N.mfEstadoConexao({ estado: "atualizar_consentimento", ultimo_erro: "consentimento_expirado" }, ag).tipo, "erro");
  assert.equal(N.mfEstadoConexao({ estado: "ativa", consentimento_expira_em: "2026-12-20T00:00:00Z", ultima_sync_ok_em: ag }, ag).tipo, "aviso");
  assert.equal(N.mfEstadoConexao({ estado: "ativa", ultima_sync_ok_em: "2026-12-01T00:00:00Z" }, ag).rotulo, "Desatualizada");
  assert.equal(N.mfEstadoConexao({ estado: "ativa", ultima_sync_ok_em: "2026-12-13T08:00:00Z" }, ag).rotulo, "Em dia");
  assert.equal(N.mfEstadoConexao({ estado: "ativa" }, ag).rotulo, "Nunca sincronizada");
  assert.ok(N.mfPrecisaSync({ estado: "ativa", ultima_sync_ok_em: "2026-12-12T20:00:00Z" }, ag, 12));
  assert.ok(!N.mfPrecisaSync({ estado: "ativa", ultima_sync_ok_em: "2026-12-12T20:00:00Z", ultima_sync_em: "2026-12-13T11:50:00Z" }, ag, 12), "tentou há 10 min: espera");
  assert.ok(!N.mfPrecisaSync({ estado: "erro", ultima_sync_ok_em: "2026-01-01T00:00:00Z" }, ag, 12)); assert.ok(!N.mfPrecisaSync({ estado: "ativa" }, ag, 0), "0 = só quando eu pedir");
});

test("inteligência sem IA: limite perto do fim, cobrança duplicada, atrasados, dados incompletos; nada sai sem dado", () => {
  const hoje = "2026-12-13";
  assert.deepEqual(N.mfInsights({ transacoes: [], contas: [], cartoes: [], faturas: [], compromissos: [], conexoes: [] }, hoje, {}), [], "sem dado, sem alerta inventado");
  const d = { contas: [], faturas: [], pagamentos: [], baixas: [], orcamentos: [], regras: [], cartoes: [{ id: "k1", nome: "Cartão X", limite_total: "1000.00", limite_utilizado: "960.00" }],
    transacoes: [tx({ id: "1", cartao_id: "k1", sentido: "saida", valor: "39.90", data: "2026-12-10", descricao: "APP X" }), tx({ id: "2", cartao_id: "k1", sentido: "saida", valor: "39.90", data: "2026-12-10", descricao: "APP X" })],
    compromissos: [{ id: "c", tipo: "pagar", descricao: "Luz", valor: "150.00", vencimento: "2026-12-01", recorrencia: "unica" }],
    conexoes: [{ instituicao: "Neon", estado: "erro", ultimo_erro: "provedor_indisponivel" }] };
  const ch = N.mfInsights(d, hoje, { alerta_limite_pct: 80 }).map((x) => x.chave);
  for (const k of ["limite_k1", "dup_1", "incompleto"]) assert.ok(ch.includes(k), k);
  assert.ok(!/anthropic|racIA|rac-ia/.test(ler("js/minhas-financas.js")), "nenhuma IA nesta entrega: a análise é determinística");
});

test("importação OFX e CSV: lê, dá sinal certo, não duplica (FITID ou data|valor|descrição|ordem) e mantém duas compras iguais no mesmo dia", () => {
  const ofx = "OFXHEADER:100\n<OFX><CREDITCARDMSGSRSV1><CCSTMTRS><BANKTRANLIST><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261201120000<TRNAMT>-59.90<FITID>A1<MEMO>PADARIA</STMTTRN>" +
    "<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261202<TRNAMT>100,00<FITID>A2<MEMO>ESTORNO</STMTTRN></BANKTRANLIST></CCSTMTRS></CREDITCARDMSGSRSV1></OFX>";
  const o = N.mfLerOFX(ofx); assert.equal(o.cartao, true); assert.deepEqual(o.transacoes.map((t) => [t.data, t.cent, t.fitid]), [["2026-12-01", -5990, "A1"], ["2026-12-02", 10000, "A2"]]);
  const rg = N.mfParaImportar(o.transacoes, { cartao_id: "k1" }, "negativo_saida"); assert.deepEqual(rg.map((r) => [r.chave_natural, r.sentido, r.valor, r.origem]), [["ofx:A1", "saida", "59.90", "importada"], ["ofx:A2", "entrada", "100.00", "importada"]]);
  const csv = "Data;Descrição;Valor\n01/12/2026;Uber *Trip;23,50\n01/12/2026;Uber *Trip;23,50\n31/02/2026;inválida;1,00\n02/12/2026;Salário;-1.000,00";
  const c = N.mfLerCSV(csv); assert.equal(c.transacoes.length, 3, "data inválida fica de fora");
  const r = N.mfParaImportar(c.transacoes, { conta_id: "c1" }, "positivo_saida");
  assert.notEqual(r[0].chave_natural, r[1].chave_natural, "duas compras iguais no mesmo dia continuam duas"); assert.equal(r[0].sentido, "saida"); assert.equal(r[0].categoria, "transporte"); assert.equal(r[2].sentido, "entrada");
  assert.deepEqual(N.mfParaImportar(c.transacoes, { conta_id: "c1" }, "positivo_saida").map((x) => x.chave_natural), r.map((x) => x.chave_natural), "importar de novo gera as mesmas chaves (o banco recusa a repetição)");
  assert.match(N.mfLerCSV("a;b\n1;2").erro, /colunas/);
});

test("validações: valores em texto decimal, conta ou cartão obrigatório, parcela coerente, nunca número completo do cartão", () => {
  const v = N.mfValidarTransacao({ descricao: " Padaria ", valor: "59,90", data: "2026-12-01", sentido: "saida", conta_id: "c1", categoria: "alimentacao" });
  assert.ok(v.ok); assert.deepEqual([v.reg.valor, v.reg.descricao, v.reg.categoria_manual], ["59.90", "Padaria", true]);
  const e = N.mfValidarTransacao({ descricao: "", valor: "0", data: "2026-02-30", parcela_total: "1", parcela_numero: "1" }).erros; assert.deepEqual(Object.keys(e).sort(), ["data", "descricao", "onde", "parcela", "valor"]);
  const k = N.mfValidarCartao({ nome: "X", instituicao: "Y", numero_final: "1234567812345678", limite_total: "1.500,00", limite_utilizado: "500" });
  assert.equal(k.reg.numero_final, null, "número completo nunca é guardado"); assert.deepEqual([k.reg.limite_total, k.reg.limite_disponivel], ["1500.00", "1000.00"]);
  assert.equal(N.mfValidarConta({ nome: "a", instituicao: "b", saldo: "x" }).erros.saldo.length > 0, true);
  assert.deepEqual(J(N.mfMeta({ valor_alvo: "1000.00", valor_atual: "0", conta_id: "c2" }, [{ id: "c2", saldo: "250.00" }])).pct, 25);
});

test("instituições: matriz honesta (Brasilcard sem Open Finance de dados, via importação); nenhuma cobertura inventada", () => {
  const m = Object.fromEntries(N.MF_INSTITUICOES.map((i) => [i.chave, i]));
  assert.deepEqual(Object.keys(m).sort(), ["brasilcard", "mercadopago", "neon", "nubank", "picpay", "santander"]);
  assert.ok(["contas", "saldos", "extrato", "cartoes", "faturas", "limites"].every((k) => m.brasilcard[k] === "nao")); assert.match(m.brasilcard.via, /OFX ou CSV/);
  for (const i of N.MF_INSTITUICOES) for (const k of ["contas", "saldos", "extrato", "cartoes", "faturas", "limites"]) assert.ok(["sim", "nao", "confirmar"].includes(i[k]), i.chave + " " + k);
  assert.ok(N.MF_INSTITUICOES.filter((i) => i.chave !== "brasilcard").every((i) => i.faturas === "sim" && i.limites === "sim" && /conexão real de 13\/12\/2026/.test(i.nota)), "faturas e limites confirmados na conexão real de 13/12/2026, com a data na nota");
});

/* ---------------- ligações, independência e não-vazamento ---------------- */
test("rota só do dono, módulo sob demanda, seção, service worker e versão trocada junto", () => {
  const rotas = ler("js/rotas.js"), linha = rotas.split("\n").find((l) => l.includes('{id:"minhas-financas"'));
  assert.ok(linha, "rota registrada"); assert.ok(!/casa:true/.test(linha), "sem casa:true: a Fernanda não tem a rota"); assert.match(linha, /mods:\["minhas-financas"\]/); assert.match(linha, /renderMinhasFinancas\(p\[1\],p\[2\]\)/);
  assert.match(ler("index.html"), /<section id="minhas-financas" hidden><div id="minhas-financas-view" class="stack"><\/div><\/section>/);
  assert.match(ler("js/app.js"), /"minhas-financas":\["kit","graficos"\]/); assert.match(ler("sw.js"), /"\.\/js\/minhas-financas\.js"/);
  const v = /const VERSAO = "([^"]+)"/.exec(ler("sw.js"))[1]; assert.match(ler("js/app.js"), new RegExp('MOD_VERSAO="' + v.replace(/\./g, "\\.") + '"'));
  const js = ler("js/minhas-financas.js"); assert.ok(!/=>|`|\blet\s|\bconst\s|\bclass\s/.test(js), "JavaScript ES5 (sem arrow, template, let, const ou class)");
  assert.match(js, /if\(!isOwner\(\)\)\{MFI\.d=null;/, "a tela confere o papel além da rota");
});

test("independência: o módulo só lê e grava mf_*, não usa o Financeiro antigo, a Central de Compras, a Central Fiscal nem Minha Casa, e não tem IA, log ou armazenamento local", () => {
  const js = ler("js/minhas-financas.js");
  const tabelas = [...js.matchAll(/SB\.from\("([a-z_]+)"\)/g)].map((m) => m[1]).concat([...js.matchAll(/\["[a-z]+","(mf_[a-z_]+)"/g)].map((m) => m[1]));
  assert.ok(tabelas.length > 10 && tabelas.every((t) => /^mf_/.test(t)), "só tabelas mf_: " + tabelas.filter((t) => !/^mf_/.test(t)));
  assert.ok(!/mfiTodas\("(?!mf_)/.test(js) && /mfiTodas\(x\[1\],x\[2\]\)/.test(js), "a leitura passa só pela lista de tabelas mf_");
  assert.doesNotMatch(js, /renderFinancas|FNC\b|fnc[A-Z]|NUCLEO\.(ct|co|nf|fis|merc)[A-Z]|notas_fiscais|compras_online|renderCompras|renderFiscal|renderMercado|wsAbrir|copiaLer|\bPESSOAL\b/, "nada das outras áreas");
  assert.doesNotMatch(js, /localStorage|sessionStorage|indexedDB|console\.|racIA\(|provRegistrar|widgetRegistrar|sinalRegistrar|PLUGGY_CLIENT/, "sem armazenamento local, log solto, IA, provedor, widget, sinal ou credencial");
  assert.match(js, /function mfiLog\(e\)\{logErro\("minhas-financas",\{message:"falha "\+String\(e&&\(e\.erro\|\|e\.code\)/, "o registro de erro leva só o código");
  assert.doesNotMatch(ler("js/financas.js"), /mf_|minhas-financas/, "o Financeiro antigo não mudou de fonte");
});

test("não-vazamento: nenhum outro arquivo do site, provedor, widget, Timeline, Busca, RAC Hoje, sinal, resumo ou função do servidor lê mf_* ou chama a função minhas-financas", () => {
  const permitidos = new Set(["js/minhas-financas.js", "js/rotas.js", "js/app.js", "js/acoes.js"]);   /* acoes.js: só o endereço da tela no catálogo do + (21/12/2026) */
  const site = fs.readdirSync(new URL("../js/", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => "js/" + f).filter((f) => !permitidos.has(f)).concat(["mercado.js"]);
  for (const f of site) { const t = ler(f); assert.ok(!/\bmf_[a-z]/.test(t) && !/minhas-financas|renderMinhasFinancas|\bMFI\b/.test(t), f + " não pode tocar em Minhas Finanças"); }
  assert.doesNotMatch(ler("js/app.js").replace('"minhas-financas":["kit","graficos"],', ""), /mf_|minhas-financas|MFI/, "app.js só declara o módulo");
  const nuc = ler("nucleo.js"); assert.ok([...nuc.matchAll(/"mf_[a-z_]+"/g)].every((m) => nuc.indexOf("{t:" + m[0]) >= 0), "no núcleo, mf_ só aparece no backup do dono (SEG_TABELAS)");
  const fns = fs.readdirSync(new URL("../supabase/functions/", import.meta.url), { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "minhas-financas" && d.name !== "_shared");
  for (const d of fns) for (const f of fs.readdirSync(new URL("../supabase/functions/" + d.name + "/", import.meta.url)).filter((x) => /\.(ts|js)$/.test(x))) {
    const t = ler("supabase/functions/" + d.name + "/" + f); assert.ok(!/\bmf_[a-z]/.test(t) && !/minhas-financas/.test(t), d.name + "/" + f + " não pode ler Minhas Finanças");
  }
  const sql = ler("supabase/091_minhas_financas.sql"); assert.doesNotMatch(sql, /grant [^;]* to [^;]*(service_role|anon)/i, "nenhum grant ao servidor nem ao visitante: resumos, backup do servidor e IA não alcançam estas tabelas");
});

/* ---------------- tela (Chromium) ---------------- */
const hojeLocal = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const BASE = () => { const h = hojeLocal(), ym = h.slice(0, 7), d1 = ym + "-01", ant = N.mfSomaMes(ym, -1) + "-15", agora = new Date().toISOString();
  return {
    mf_conexoes: [{ id: "x1", provedor: "pluggy", externo_id: "item", instituicao: "Nubank", instituicao_chave: "nubank", estado: "ativa", produtos: ["ACCOUNTS", "TRANSACTIONS"], ultima_sync_em: agora, ultima_sync_ok_em: agora, consentimento_expira_em: N.mfSomaMes(ym, 10) + "-01T00:00:00Z", falhas_seguidas: 0, criado_em: agora }],
    mf_contas: [{ id: "c1", origem: "sincronizada", conexao_id: "x1", instituicao: "Nubank", nome: "Conta Nubank", tipo: "corrente", saldo: "2500.00", saldo_disponivel: "2500.00", incluir_patrimonio: true, saldo_em: agora },
      { id: "c2", origem: "manual", instituicao: "Santander", nome: "Poupança", tipo: "poupanca", saldo: "10000.50", incluir_patrimonio: true }],
    mf_cartoes: [{ id: "k1", origem: "manual", instituicao: "Brasilcard", nome: "Brasilcard", limite_total: "3000.00", limite_utilizado: "2700.00", limite_disponivel: "300.00", dia_fechamento: 5, dia_vencimento: 12, tipo_titular: "titular" }],
    mf_transacoes: [
      { id: "t1", conta_id: "c1", origem: "sincronizada", data: d1, descricao: "Salário Empresa", valor: "8000.00", sentido: "entrada", situacao: "efetivada", categoria: "salario" },
      { id: "t2", conta_id: "c1", origem: "sincronizada", data: d1, descricao: "Supermercado Bom Preço", valor: "300.00", sentido: "saida", situacao: "efetivada", categoria: "mercado" },
      { id: "t3", conta_id: "c1", origem: "sincronizada", data: d1, descricao: "PIX para poupança", valor: "1000.00", sentido: "saida", situacao: "efetivada", categoria: "transferencias" },
      { id: "t4", conta_id: "c2", origem: "manual", data: d1, descricao: "Depósito", valor: "1000.00", sentido: "entrada", situacao: "efetivada", categoria: "transferencias" },
      { id: "t5", cartao_id: "k1", origem: "importada", data: d1, descricao: "Loja de Móveis 2/5", valor: "200.00", sentido: "saida", situacao: "efetivada", categoria: "compras", parcela_numero: 2, parcela_total: 5 },
      { id: "t6", conta_id: "c1", origem: "sincronizada", data: d1, descricao: "PAGAMENTO FATURA BRASILCARD", valor: "500.00", sentido: "saida", situacao: "efetivada", categoria: "outros" },
      { id: "t7", conta_id: "c1", origem: "sincronizada", data: ant, descricao: "Supermercado Bom Preço", valor: "250.00", sentido: "saida", situacao: "efetivada", categoria: "mercado" },
      { id: "t8", conta_id: "c1", origem: "sincronizada", data: ant, descricao: "Salário Empresa", valor: "8000.00", sentido: "entrada", situacao: "efetivada", categoria: "salario" }],
    mf_compromissos: [{ id: "p1", tipo: "pagar", descricao: "Aluguel", categoria: "moradia", valor: "2000.00", vencimento: N.mfSomaDias(h, 3), recorrencia: "mensal", ativo: true, estimado: false, assinatura: false }],
    mf_orcamentos: [{ id: "o1", categoria: "mercado", limite: "1000.00", mes: null }],
    mf_metas: [{ id: "m1", nome: "Reserva de emergência", valor_alvo: "20000.00", valor_atual: "0", conta_id: "c2" }],
    mf_saldos: [{ id: "s1", conta_id: "c2", data: ant, saldo: "9000.00" }, { id: "s2", conta_id: "c2", data: h, saldo: "10000.50" }],
    mf_faturas: [], mf_pagamentos_fatura: [], mf_compromisso_baixas: [], mf_regras: [], mf_sincronizacoes: [], mf_config: [] };
};
const abrir = (o = {}) => abrirApp({ hash: "#minhas-financas", tabelas: BASE(), ...o });
const espiar = (pag) => pag.evaluate(() => { window.__grav = []; const f = SB.from.bind(SB);
  SB.from = (t) => { const b = f(t), ins = b.insert, upd = b.update; b.insert = (r) => { window.__grav.push({ t, op: "insert", r }); return ins.call(b, r); }; b.update = (r) => { window.__grav.push({ t, op: "update", r }); return upd.call(b, r); }; return b; }; });
const ABAS = ["visao", "contas", "cartoes", "movimentacoes", "planejamento", "compromissos", "relatorios", "instituicoes"];

test("tela (dono): indicadores iguais ao núcleo, sem número inventado, as 8 áreas, integração honesta e lançamento com erro no campo", { skip: pular, timeout: 180000 }, async () => {
  /* guarda o cliente falso do Supabase para trocar a resposta da função no meio do teste */
  const { pag, erros, fechar } = await abrir({ antesDeAbrir: (p) => p.addInitScript(() => { const c0 = window.supabase.createClient; window.supabase.createClient = (...a) => (window.__cli = c0(...a)); }) });
  try {
    await pag.waitForSelector("#minhas-financas-view .mfi-kpis");
    const kpi = Object.fromEntries(await pag.$$eval("#minhas-financas-view .mfi-kpis .rac-kpi", (l) => l.map((k) => [k.querySelector(".rac-t-rotulo").textContent, k.querySelector(".rac-t-num").textContent])));
    const ym = hojeLocal().slice(0, 7), nomeMes = Object.keys(kpi).find((k) => /^Receitas de /.test(k));
    assert.equal(kpi[nomeMes], "R$ 8.000,00", "salário; a transferência para a poupança não é receita");
    assert.equal(kpi[nomeMes.replace("Receitas", "Despesas")], "R$ 500,00", "mercado + parcela; pagamento de fatura e transferência não contam");
    assert.equal(kpi["Saldo em contas"], "R$ 12.500,50"); assert.equal(kpi["Disponível"], "R$ 2.500,00", "poupança fora do disponível");
    const d = BASE(); const div = N.mfDividaCartoes({ ...d, transacoes: d.mf_transacoes, cartoes: d.mf_cartoes, faturas: [], pagamentos: [] }, hojeLocal());
    assert.equal(kpi["Patrimônio"], N.mfReais(1250050 - div), "patrimônio = contas − faturas em aberto; o limite de R$ 3.000 não soma");
    assert.ok(await pag.locator("text=90% do limite usado").count() > 0, "alerta de limite (90%)");
    assert.ok(await pag.locator(".mfi-faixa").count() === 1, "faixa da sincronização");
    for (const a of ABAS) {
      await pag.click('.mfi-abas a[href="#minhas-financas/' + a + '"]');
      await pag.waitForFunction((x) => document.querySelector('.mfi-abas a[aria-current="page"]')?.getAttribute("href") === "#minhas-financas/" + x, a);
      await pag.waitForSelector("#minhas-financas-view .mfi-corpo > *:not(.rac-estado)");
    }
    await pag.click('.mfi-abas a[href="#minhas-financas/compromissos"]');
    await pag.waitForSelector(".mfi-cal");
    const hj = hojeLocal(), diasMes = new Date(+hj.slice(0, 4), +hj.slice(5, 7), 0).getDate();
    assert.equal(await pag.locator(".mfi-cal-dia").count(), diasMes, "calendário com todos os dias do mês");
    assert.equal(await pag.locator(".mfi-cal-hoje").count(), 1, "hoje marcado");
    await pag.click('.mfi-abas a[href="#minhas-financas/relatorios"]');
    await pag.waitForSelector("text=Evolução do saldo em contas");
    for (const t of ["Evolução das faturas", "Comprometimento da renda", "Despesas por cartão", "Despesas por instituição"]) assert.ok(await pag.locator("text=" + t).count() > 0, t);
    assert.ok(await pag.locator("text=conta(s) sem saldo registrado").count() > 0 || await pag.locator("text=o total desses meses está incompleto").count() > 0, "saldo incompleto sinalizado (a Conta Nubank não tem histórico)");
    await pag.click('.mfi-abas a[href="#minhas-financas/instituicoes"]');
    await pag.waitForSelector(".mfi-inst");
    assert.ok(await pag.locator("text=Serviço de integração indisponível").count() > 0, "sem servidor, diz que está indisponível: nada é simulado");
    assert.equal(await pag.locator("button:has-text('Conectar instituição')").isDisabled(), true);
    assert.ok(await pag.locator(".mfi-inst", { hasText: "Brasilcard Digital" }).locator("text=Extrato: não").count() === 1);
    /* com o servidor configurado: "Verificar integração" chama a operação verificar e mostra o aceite ou a recusa do provedor (só o código volta) */
    await pag.evaluate(() => { window.__ops = []; window.__cli.functions.invoke = (n, o) => { window.__ops.push(o.body.operacao); const op = o.body.operacao;
      return Promise.resolve({ data: op === "estado" ? { ok: true, configurado: true, provedor: "pluggy" } : window.__recusa ? { ok: false, erro: "provedor_auth" } : { ok: true, provedor: "pluggy" }, error: null }); }; });
    await pag.click("button:has-text('Tentar de novo')");
    await pag.waitForSelector("text=Integração configurada");
    assert.equal(await pag.locator("button:has-text('Conectar instituição')").isDisabled(), false);
    await pag.click("button:has-text('Verificar integração')");
    await pag.waitForSelector("text=O provedor aceitou as credenciais do servidor.");
    await pag.evaluate(() => { window.__recusa = true; });
    await pag.click("button:has-text('Verificar integração')");
    await pag.waitForSelector("text=O provedor recusou as credenciais do servidor.");
    assert.deepEqual(await pag.evaluate(() => window.__ops), ["estado", "verificar", "verificar"]);
    await pag.click('.mfi-abas a[href="#minhas-financas/movimentacoes"]');
    await pag.waitForSelector(".mfi-tx");
    assert.equal(await pag.locator(".mfi-tx", { hasText: "PIX para poupança" }).locator("text=Transferência entre contas").count(), 1);
    await espiar(pag);
    await pag.click("text=+ Lançamento >> nth=0");
    await pag.waitForSelector(".mfi-form-card");
    await pag.click(".mfi-form .rac-btn--pri");
    assert.equal(await pag.getAttribute("#mfi-tx-desc", "aria-invalid"), "true");
    assert.equal(await pag.evaluate(() => document.querySelector(".mfi-mais").open), false, "o resto do formulário fica recolhido"); await pag.fill("#mfi-tx-desc", "Padaria"); await pag.fill("#mfi-tx-val", "59,90"); await pag.selectOption("#mfi-tx-onde", "c:c2"); await pag.selectOption("#mfi-tx-cat", "alimentacao");
    await pag.click(".mfi-form .rac-btn--pri");
    await pag.waitForSelector(".rac-alerta--ok");
    const ins = (await pag.evaluate(() => window.__grav)).find((x) => x.op === "insert");
    assert.equal(ins.t, "mf_transacoes"); assert.deepEqual([ins.r.descricao, ins.r.valor, ins.r.conta_id, ins.r.origem, ins.r.sentido], ["Padaria", "59.90", "c2", "manual", "saida"]);
    assert.ok(!("dono" in ins.r), "o dono vem do banco (auth.uid()), nunca da tela");
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("tela (dono): cartão sincronizado sem fechamento avisa e aceita o dia informado por mim (só o dia é gravado)", { skip: pular, timeout: 120000 }, async () => {
  const b = BASE();
  b.mf_cartoes = b.mf_cartoes.concat([{ id: "k9", origem: "sincronizada", conexao_id: "x1", externo_id: "ext-k9", instituicao: "Nubank", nome: "Nubank", limite_total: "1000.00", limite_utilizado: "100.00", limite_disponivel: "900.00", dia_fechamento: null, dia_vencimento: 26 }]);
  const { pag, erros, fechar } = await abrir({ tabelas: b, hash: "#minhas-financas/cartoes/k9" });
  try {
    await pag.waitForSelector("text=Falta o dia de fechamento");
    assert.equal(await pag.locator("button:has-text('Editar')").count(), 0, "cartão sincronizado não se edita por inteiro");
    await espiar(pag);
    await pag.click("button:has-text('Informar fechamento')");
    await pag.fill("#mfi-fe-dia", "40"); await pag.click(".mfi-form .rac-btn--pri");
    assert.equal(await pag.getAttribute("#mfi-fe-dia", "aria-invalid"), "true");
    await pag.fill("#mfi-fe-dia", "19"); await pag.click(".mfi-form .rac-btn--pri");
    await pag.waitForSelector(".rac-alerta--ok");
    assert.deepEqual((await pag.evaluate(() => window.__grav)).filter((x) => x.op === "update"), [{ t: "mf_cartoes", op: "update", r: { dia_fechamento: 19 } }]);
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("tela (Fernanda, casa): sem item no menu, sem a seção e sem o módulo carregado; o endereço direto não abre nada", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrir({ papel: "casa" });
  try {
    await pag.waitForTimeout(1500);
    assert.equal(await pag.locator('.side a[data-k="minhas-financas"]:visible').count(), 0, "sem item visível no menu da casa");
    assert.equal(await pag.locator('.side a[data-k="minhas-financas"][data-casa]').count(), 0, "o item não é da casa");
    assert.equal(await pag.locator("#minhas-financas").isHidden(), true, "a seção não aparece");
    assert.equal(await pag.evaluate(() => typeof window.renderMinhasFinancas), "undefined", "o módulo nem é baixado");
    assert.equal(await pag.locator(".mfi").count(), 0);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

for (const [tema, largura, altura] of [["dark", 440, 956], ["light", 440, 956], ["light", 1280, 800]]) {
  test("tela " + largura + "×" + altura + " tema " + tema + ": todas as áreas sem rolagem lateral, sem texto cortado, alvos de 44 px", { skip: pular, timeout: 240000 }, async () => {
    const movel = largura < 800;
    const { pag, erros, fechar } = await abrir({ tema, largura, altura, contexto: movel ? { isMobile: true, hasTouch: true } : {} });
    try {
      await pag.waitForSelector("#minhas-financas-view .mfi-kpis");
      for (const a of ABAS.concat(["cartoes/k1", "contas/c2"])) {
        await pag.evaluate((x) => { location.hash = "#minhas-financas/" + x; }, a);
        await pag.waitForFunction(() => !document.querySelector("#minhas-financas-view .rac-estado[aria-busy]"));
        await pag.waitForTimeout(150);
        if (a === "movimentacoes") { await pag.click(".mfi-tx >> nth=0"); await pag.waitForSelector(".mfi-form-card"); }
        const med = await pag.evaluate(() => {
          const raiz = "#minhas-financas-view ";
          const cortados = [...document.querySelectorAll(raiz + ".rac-t-cartao, " + raiz + ".rac-t-num, " + raiz + ".rac-btn, " + raiz + ".rac-selo, " + raiz + ".rac-chip, " + raiz + ".mfi-v")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
          const pequenos = [...document.querySelectorAll(raiz + ".rac-btn, " + raiz + ".rac-chip, " + raiz + ".mfi-tx")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.slice(0, 40));
          const fora = [...document.querySelectorAll(raiz + "*")].filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className + ":" + e.textContent.slice(0, 30)).slice(0, 5);
          return { lateral: document.documentElement.scrollWidth - innerWidth, cortados, pequenos, fora };
        });
        assert.ok(med.lateral <= 0, a + ": sem rolagem lateral (" + med.lateral + " px a mais) " + med.fora.join(" | "));
        assert.deepEqual(med.cortados, [], a + ": texto cortado"); assert.deepEqual(med.pequenos, [], a + ": alvo menor que 44 px");
      }
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}
