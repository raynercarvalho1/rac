// Minhas Finanças · função minhas-financas (supabase/functions/minhas-financas): adaptador Pluggy (normalização, sinal, datas, paginação por cursor,
// novas tentativas e erros) e serviço (só o dono, 2ª etapa, sincronização idempotente, deduplicação, pendentes substituídas, reconexão, concorrência,
// desconexão com e sem apagar). Banco e provedor falsos: nenhuma chamada de rede, dados fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { centavos, dataLocal, categoria, normConta, normTransacao, normFatura, normItem, pluggy } from "../supabase/functions/minhas-financas/pluggy.ts";
import { atender, chavesNaturais, chaveInstituicao, dec } from "../supabase/functions/minhas-financas/servico.ts";
import { ErroMf, ERROS } from "../supabase/functions/minhas-financas/contrato.ts";

const ler = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const ITEM = "0d5a0de2-9c82-4ea2-af50-31643a632a33", ITEM2 = "7e1b0c11-1111-4ea2-af50-31643a632a99", DONO = "u-dono";

test("adaptador: centavos sem ponto flutuante, data de Brasília, categoria, sinal da conta e do cartão, parcelas e faturas", () => {
  assert.equal(centavos(1.15), 115); assert.equal(centavos(-45.9), -4590); assert.equal(centavos("1000.10"), 100010); assert.equal(centavos(0.1 + 0.2), 30); assert.equal(centavos(null), null);
  assert.equal(dataLocal("2026-04-12T00:00:00.000Z"), "2026-04-12", "meia-noite UTC é data pura");
  assert.equal(dataLocal("2026-04-12T02:30:00.000Z"), "2026-04-11", "02:30 UTC ainda é dia 11 em Brasília");
  assert.equal(categoria("Groceries", "saida"), "mercado"); assert.equal(categoria("Salary", "entrada"), "salario"); assert.equal(categoria("Salary", "saida"), "outros"); assert.equal(categoria(null, "saida"), "outros");
  /* categorias vistas na primeira conexão real (13/12/2026) */
  assert.equal(categoria("Gambling", "saida"), "lazer"); assert.equal(categoria("Credit card fees", "saida"), "impostos"); assert.equal(categoria("Late payment and overdraft costs", "saida"), "impostos");
  assert.equal(categoria("Same person transfer", "saida"), "transferencias"); assert.equal(categoria("Transfer - PIX", "entrada"), "transferencias");
  const conta = normTransacao({ id: "t1", amount: -50.25, type: "DEBIT", date: "2026-12-05T00:00:00.000Z", description: " PIX  enviado ", status: "POSTED" }, false);
  assert.equal(conta.sentido, "saida"); assert.equal(conta.valor, 5025); assert.equal(conta.descricao, "PIX enviado"); assert.equal(conta.situacao, "efetivada");
  const compra = normTransacao({ id: "t2", amount: 120, type: "DEBIT", date: "2026-12-06T00:00:00.000Z", description: "LOJA 2/6", status: "PENDING", creditCardMetadata: { installmentNumber: 2, totalInstallments: 6, billId: "b1", purchaseDate: "2026-11-06T00:00:00.000Z" } }, true);
  assert.equal(compra.sentido, "saida", "no cartão, positivo é gasto"); assert.equal(compra.parcela_numero, 2); assert.equal(compra.parcela_total, 6); assert.equal(compra.fatura_externo, "b1"); assert.equal(compra.situacao, "pendente"); assert.equal(compra.data_compra, "2026-11-06");
  assert.equal(normTransacao({ id: "t3", amount: -900, type: "CREDIT", date: "2026-12-10", description: "Pagamento recebido" }, true).sentido, "entrada", "no cartão, negativo é pagamento");
  assert.equal(normTransacao({ id: "t4", amount: 0, date: "2026-12-10" }, false), null, "valor zero não entra");
  const c = normConta({ id: "a1", type: "CREDIT", subtype: "CREDIT_CARD", name: "Ultravioleta", number: "1234", balance: 1500.5, creditData: { creditLimit: 10000, availableCreditLimit: 8499.5, brand: "MASTERCARD", balanceDueDate: "2026-12-15T00:00:00.000Z", holderType: "MAIN" } });
  assert.deepEqual([c.tipo, c.limite_total, c.limite_disponivel, c.saldo, c.dia_vencimento, c.dia_fechamento, c.numero_final, c.tipo_titular], ["cartao", 1000000, 849950, 150050, 15, null, "1234", "titular"]);
  const b = normConta({ id: "a2", type: "BANK", subtype: "CHECKING_ACCOUNT", name: "Conta", number: "0001/12345-6", balance: 200, bankData: { closingBalance: 250 } });
  assert.deepEqual([b.tipo, b.subtipo, b.saldo, b.saldo_disponivel, b.numero_final], ["conta", "corrente", 25000, 20000, "3456"]);
  assert.deepEqual(normFatura({ id: "b1", dueDate: "2026-12-15T00:00:00.000Z", totalAmount: 1499.45, minimumPaymentAmount: 150, financeCharges: [{ amount: 10.5 }] }), { externo_id: "b1", vencimento: "2026-12-15", fechamento: null, valor_total: 149945, valor_minimo: 15000, encargos: 1050 });
  const it = normItem({ id: ITEM, status: "UPDATED", executionStatus: "SUCCESS", connector: { id: 612, name: "Nubank" } }, [{ products: ["ACCOUNTS", "CREDIT_CARDS"], createdAt: "2026-01-01", expiresAt: "2027-01-01T00:00:00Z" }]);
  assert.deepEqual([it.situacao, it.instituicao, it.produtos[0], it.consentimento_expira_em], ["ok", "Nubank", "accounts", "2027-01-01T00:00:00Z"]);
  assert.equal(normItem({ id: ITEM, status: "LOGIN_ERROR", executionStatus: "USER_AUTHORIZATION_EXPIRED" }, []).situacao, "consentimento");
  assert.equal(normItem({ id: ITEM, status: "LOGIN_ERROR", executionStatus: "INVALID_CREDENTIALS" }, []).situacao, "login");
  assert.equal(chaveInstituicao("Mercado Pago"), "mercadopago"); assert.equal(chaveInstituicao("Banco Santander (Brasil)"), "santander"); assert.equal(chaveInstituicao("Itaú"), "outra");
  assert.equal(dec(-123456), "-1234.56"); assert.equal(dec(5), "0.05");
  const ch = chavesNaturais([{ data: "2026-12-01", valor: 1000, sentido: "saida", descricao: "Café" }, { data: "2026-12-01", valor: 1000, sentido: "saida", descricao: "CAFE" }]);
  assert.notEqual(ch[0], ch[1], "duas compras iguais no mesmo dia continuam duas");
});

/* ---------- Pluggy falsa (HTTP) ---------- */
function pluggyFalsa(o = {}) {
  const st = { auth: 0, chamadas: [], contas: o.contas, transacoes: o.transacoes || {}, bills: o.bills || {}, item: o.item || { id: ITEM, status: "UPDATED", executionStatus: "SUCCESS", connector: { id: 1, name: "Nubank" } }, falhar: o.falhar || {}, apagados: [] };
  const http = async (url, init = {}) => {
    const u = new URL(url), cam = u.pathname; st.chamadas.push(init.method === "DELETE" ? "DELETE " + cam : cam + u.search);
    const ok = (j) => new Response(JSON.stringify(j), { status: 200 });
    if (st.falhar[cam] && st.falhar[cam].length) return new Response("{}", { status: st.falhar[cam].shift() });
    if (cam === "/auth") { st.auth++; assert.equal(JSON.parse(init.body).clientSecret, "segredo-teste"); return ok({ apiKey: "chave-" + st.auth }); }
    assert.ok(init.headers["X-API-KEY"], "toda chamada autenticada leva a apiKey");
    if (cam.startsWith("/items/") && init.method === "DELETE") { st.apagados.push(cam.slice(7)); return new Response(null, { status: 204 }); }
    if (cam.startsWith("/items/")) return cam.slice(7) === st.item.id || cam.slice(7) === ITEM2 ? ok({ ...st.item, id: cam.slice(7) }) : new Response("{}", { status: 404 });
    if (cam === "/consents") return ok({ results: [{ products: ["ACCOUNTS"], createdAt: "2026-01-01T00:00:00Z", expiresAt: "2027-01-01T00:00:00Z" }] });
    if (cam === "/accounts") return ok({ results: st.contas });
    if (cam === "/bills") return ok({ results: st.bills[u.searchParams.get("accountId")] || [] });
    if (cam === "/v2/transactions") {
      const l = st.transacoes[u.searchParams.get("accountId")] || [], after = +(u.searchParams.get("after") || 0);
      return ok({ results: l.slice(after, after + 2), next: after + 2 < l.length ? String(after + 2) : null });   // páginas de 2 para provar o cursor
    }
    return new Response("{}", { status: 404 });
  };
  return { st, http };
}
const ENV = (k) => ({ PLUGGY_CLIENT_ID: "id-teste", PLUGGY_CLIENT_SECRET: "segredo-teste" })[k];

/* ---------- banco falso (RLS já garantida no banco; aqui as chaves únicas que importam) ---------- */
function bancoFalso({ membro = false } = {}) {
  const T = {}, tab = (t) => (T[t] = T[t] || []);
  let seq = 0;
  const casa = (r, f, o) => Object.entries(f).every(([k, v]) => (v === null ? r[k] == null : r[k] === v)) && (!o?.em || o.em[1].includes(r[o.em[0]])) && (!o?.desde || r[o.desde[0]] >= o.desde[1]) && (!o?.ate || r[o.ate[0]] <= o.ate[1]);
  const unico = (t, r) => {
    if (t === "mf_sincronizacoes" && r.situacao === "rodando" && tab(t).some((x) => x.conexao_id === r.conexao_id && x.situacao === "rodando")) throw new ErroMf("duplicado");
    if (t === "mf_transacoes" && r.externo_id && tab(t).some((x) => x.origem === r.origem && x.externo_id === r.externo_id)) throw new ErroMf("duplicado");
    if (t === "mf_conexoes" && tab(t).some((x) => x.provedor === r.provedor && x.externo_id === r.externo_id)) throw new ErroMf("duplicado");
  };
  const padrao = { mf_sincronizacoes: () => ({ situacao: "rodando", iniciada_em: new Date().toISOString() }), mf_transacoes: () => ({ categoria_manual: false, apagada_em: null }) };
  const b = {
    T,
    async listar(t, f, o) { let l = tab(t).filter((r) => casa(r, f, o)); if (o?.ordem) l = l.slice().sort((a, c) => (a[o.ordem[0]] < c[o.ordem[0]] ? -1 : 1) * (o.ordem[1] ? 1 : -1)); return o?.limite ? l.slice(0, o.limite) : l.map((x) => ({ ...x })); },
    async inserir(t, r) { const n = { id: "00000000-0000-4000-8000-" + String(++seq).padStart(12, "0"), ...(padrao[t] ? padrao[t]() : {}), ...r }; unico(t, n); tab(t).push(n); return { ...n }; },
    async inserirVarios(t, rs) { for (const r of rs) await b.inserir(t, r); return rs.length; },
    async atualizar(t, f, c, o) { let n = 0; for (const r of tab(t)) if (casa(r, f, o)) { Object.assign(r, c); n++; } return n; },
    async apagar(t, f) { const antes = tab(t).length; T[t] = tab(t).filter((r) => !casa(r, f)); if (t === "mf_conexoes") for (const k of ["mf_contas", "mf_cartoes"]) T[k] = tab(k).filter((r) => tab("mf_conexoes").some((c) => c.id === r.conexao_id)); return antes - tab(t).length; },
    async ehMembroDaCasa() { return membro; },
  };
  return b;
}
const CONTAS = [{ id: "acc-1", type: "BANK", subtype: "CHECKING_ACCOUNT", name: "Conta", number: "12345", balance: 1000.1 },
  { id: "card-1", type: "CREDIT", subtype: "CREDIT_CARD", name: "Cartão", number: "9876", balance: 300, creditData: { creditLimit: 5000, availableCreditLimit: 4700, balanceDueDate: "2026-12-15T00:00:00.000Z" } }];
const TX = () => ({
  "acc-1": [{ id: "t1", amount: -50, type: "DEBIT", date: "2026-12-01T00:00:00.000Z", description: "Mercado", category: "Groceries", status: "POSTED", providerId: "of-1" },
    { id: "t2", amount: 3000, type: "CREDIT", date: "2026-12-05T00:00:00.000Z", description: "Salário", category: "Salary", status: "POSTED" },
    { id: "t3", amount: -20, type: "DEBIT", date: "2026-12-10T00:00:00.000Z", description: "Pendente", status: "PENDING" }],
  "card-1": [{ id: "c1", amount: 100, date: "2026-12-02T00:00:00.000Z", description: "Loja 1/3", status: "POSTED", creditCardMetadata: { installmentNumber: 1, totalInstallments: 3, billId: "bill-1" } }],
});
const ctxDe = (banco, prov, o = {}) => ({ usuario: o.usuario === undefined ? { id: DONO, mfaOk: true } : o.usuario, banco, provedor: prov, agora: o.agora || (() => new Date("2026-12-13T15:00:00Z")), registrar: o.log || (() => {}) });

test("serviço: sem login, sem 2ª etapa, Fernanda (membro da casa) e operação desconhecida são recusados antes de qualquer leitura", async () => {
  const { http, st } = pluggyFalsa({ contas: CONTAS }), prov = pluggy(ENV, http);
  assert.equal((await atender({ operacao: "estado" }, ctxDe(bancoFalso(), prov, { usuario: null }))).status, 401);
  assert.equal((await atender({ operacao: "estado" }, ctxDe(bancoFalso(), prov, { usuario: { id: DONO, mfaOk: false } }))).corpo.erro, "mfa");
  const f = await atender({ operacao: "registrar", externo_id: ITEM }, ctxDe(bancoFalso({ membro: true }), prov));
  assert.equal(f.status, 403); assert.equal(f.corpo.erro, "so_dono");
  assert.equal((await atender({ operacao: "apagar_tudo" }, ctxDe(bancoFalso(), prov))).status, 400);
  assert.equal(st.chamadas.length, 0, "nenhuma chamada ao provedor");
  const sem = await atender({ operacao: "registrar", externo_id: ITEM }, ctxDe(bancoFalso(), pluggy(() => undefined, http)));
  assert.equal(sem.corpo.erro, "nao_configurado"); assert.equal(sem.status, 503);
  const e = await atender({ operacao: "estado" }, ctxDe(bancoFalso(), pluggy(() => undefined, http)));
  assert.deepEqual([e.corpo.ok, e.corpo.configurado, e.corpo.provedor], [true, false, "pluggy"], "estado honesto: não configurado, nada simulado");
});

test("serviço: registrar sincroniza contas, cartão, fatura e transações (com cursor); repetir não duplica; pendente que some é excluída de forma lógica", async () => {
  const pf = pluggyFalsa({ contas: CONTAS, transacoes: TX(), bills: { "card-1": [{ id: "bill-1", dueDate: "2026-12-15T00:00:00.000Z", totalAmount: 100 }] } });
  const b = bancoFalso(), log = [];
  let agora = new Date("2026-12-13T15:00:00Z");
  const ctx = ctxDe(b, pluggy(ENV, pf.http), { agora: () => agora, log: (e) => log.push(e) });
  const r = await atender({ operacao: "registrar", externo_id: ITEM }, ctx);
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.deepEqual(r.corpo.sincronizacao, { situacao: "ok", contas: 1, cartoes: 1, faturas: 1, transacoes_novas: 4, transacoes_atualizadas: 0, transacoes_removidas: 0 });
  assert.equal(b.T.mf_contas[0].saldo, "1000.10"); assert.equal(b.T.mf_cartoes[0].limite_total, "5000.00"); assert.equal(b.T.mf_cartoes[0].dia_vencimento, 15);
  assert.equal(b.T.mf_saldos.length, 1);
  const compra = b.T.mf_transacoes.find((x) => x.externo_id === "c1"); assert.equal(compra.fatura_id, b.T.mf_faturas[0].id, "a compra aponta para a fatura"); assert.equal(compra.parcela_total, 3);
  assert.equal(b.T.mf_transacoes.find((x) => x.externo_id === "t1").categoria, "mercado");
  assert.ok(pf.st.chamadas.some((c) => /after=2/.test(c)), "seguiu o cursor da Pluggy");
  assert.ok(pf.st.chamadas.every((c) => !/^\/transactions/.test(c)), "usa só /v2/transactions");
  assert.equal(b.T.mf_conexoes[0].estado, "ativa"); assert.equal(b.T.mf_conexoes[0].instituicao_chave, "nubank"); assert.ok(b.T.mf_conexoes[0].ultima_sync_ok_em);
  assert.ok(log.every((e) => Object.keys(e).every((k) => ["op", "codigo", "gatilho", "apagou"].includes(k))), "log só com operação e código");
  /* eu corrijo uma categoria; a sincronização seguinte respeita */
  const t1 = b.T.mf_transacoes.find((x) => x.externo_id === "t1"); t1.categoria = "alimentacao"; t1.categoria_manual = true;
  /* 2 min depois: t3 (pendente) foi substituída pela efetivada t3b; nova chamada não duplica nada */
  agora = new Date("2026-12-13T15:03:00Z");
  pf.st.transacoes["acc-1"] = TX()["acc-1"].filter((t) => t.id !== "t3").concat([{ id: "t3b", amount: -20, type: "DEBIT", date: "2026-12-10T00:00:00.000Z", description: "Pendente", status: "POSTED" }]);
  const cx = b.T.mf_conexoes[0].id;
  const s = await atender({ operacao: "sincronizar", conexao_id: cx }, ctx);
  assert.equal(s.status, 200, JSON.stringify(s.corpo));
  assert.equal(b.T.mf_transacoes.filter((x) => !x.apagada_em).length, 4, "4 vivas: nada duplicou");
  const t3 = b.T.mf_transacoes.find((x) => x.externo_id === "t3b");
  assert.deepEqual([t3.situacao, !!t3.apagada_em, b.T.mf_transacoes.some((x) => x.externo_id === "t3")], ["efetivada", false, false], "a pendente virou a efetivada na mesma linha (minhas edições ficam)");
  assert.equal(b.T.mf_transacoes.find((x) => x.externo_id === "t1").categoria, "alimentacao", "a sincronização não sobrescreve a minha categoria");
  assert.equal(s.corpo.sincronizacao.transacoes_removidas, 0);
  /* pendente que some sem substituta (compra cancelada): exclusão lógica */
  agora = new Date("2026-12-13T15:06:00Z");
  pf.st.transacoes["acc-1"] = pf.st.transacoes["acc-1"].concat([{ id: "t9", amount: -7, type: "DEBIT", date: "2026-12-12T00:00:00.000Z", description: "Cancelada", status: "PENDING" }]);
  await atender({ operacao: "sincronizar", conexao_id: cx }, ctx);
  agora = new Date("2026-12-13T15:09:00Z");
  pf.st.transacoes["acc-1"] = pf.st.transacoes["acc-1"].filter((t) => t.id !== "t9");
  const s2 = await atender({ operacao: "sincronizar", conexao_id: cx }, ctx);
  assert.equal(s2.corpo.sincronizacao.transacoes_removidas, 1);
  assert.ok(b.T.mf_transacoes.find((x) => x.externo_id === "t9").apagada_em, "a pendente cancelada saiu (exclusão lógica)");
  assert.equal(b.T.mf_transacoes.filter((x) => !x.apagada_em).length, 4);
  /* logo em seguida: intervalo mínimo */
  agora = new Date("2026-12-13T15:09:30Z");
  assert.equal((await atender({ operacao: "sincronizar", conexao_id: cx }, ctx)).corpo.erro, "cedo_demais");
  assert.equal((await atender({ operacao: "registrar", externo_id: ITEM }, ctx)).corpo.erro, "ja_existe");
});

test("serviço: uma sincronização por vez; a presa há mais de 10 min é fechada como tempo esgotado", async () => {
  const pf = pluggyFalsa({ contas: CONTAS, transacoes: TX() }), b = bancoFalso();
  const ctx = ctxDe(b, pluggy(ENV, pf.http), { agora: () => new Date("2026-12-13T15:00:00Z") });
  const cx = await b.inserir("mf_conexoes", { provedor: "pluggy", externo_id: ITEM, instituicao: "Nubank", estado: "ativa" });
  await b.inserir("mf_sincronizacoes", { conexao_id: cx.id, gatilho: "manual", iniciada_em: "2026-12-13T14:59:00Z" });
  assert.equal((await atender({ operacao: "sincronizar", conexao_id: cx.id }, ctx)).corpo.erro, "ja_sincronizando");
  b.T.mf_sincronizacoes[0].iniciada_em = "2026-12-13T14:40:00Z";
  const r = await atender({ operacao: "sincronizar", conexao_id: cx.id }, ctx);
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.deepEqual([b.T.mf_sincronizacoes[0].situacao, b.T.mf_sincronizacoes[0].erro], ["erro", "tempo_esgotado"]);
});

test("serviço: erros do provedor viram código (consentimento vencido, credencial recusada, limite) e a conexão mostra o estado certo", async () => {
  const b = bancoFalso();
  const pf = pluggyFalsa({ contas: CONTAS, item: { id: ITEM, status: "LOGIN_ERROR", executionStatus: "USER_AUTHORIZATION_EXPIRED", connector: { name: "Neon" } } });
  const ctx = ctxDe(b, pluggy(ENV, pf.http));
  const cx = await b.inserir("mf_conexoes", { provedor: "pluggy", externo_id: ITEM, instituicao: "Neon", estado: "ativa", falhas_seguidas: 0 });
  const r = await atender({ operacao: "sincronizar", conexao_id: cx.id }, ctx);
  assert.equal(r.corpo.erro, "consentimento_expirado"); assert.equal(r.status, 409);
  assert.deepEqual([b.T.mf_conexoes[0].estado, b.T.mf_conexoes[0].ultimo_erro, b.T.mf_conexoes[0].falhas_seguidas], ["atualizar_consentimento", "consentimento_expirado", 1]);
  assert.equal(b.T.mf_sincronizacoes[0].situacao, "erro");
  /* 429 três vezes: desiste com limite_provedor (sem laço infinito); 401 duas vezes: provedor_auth */
  const p429 = pluggyFalsa({ contas: CONTAS, falhar: { ["/items/" + ITEM]: [429, 429, 429] } });
  await assert.rejects(pluggy(ENV, p429.http).item(ITEM), (e) => e instanceof ErroMf && e.codigo === "limite_provedor");
  const p500 = pluggyFalsa({ contas: CONTAS, falhar: { ["/items/" + ITEM]: [503] } });
  assert.equal((await pluggy(ENV, p500.http).item(ITEM)).situacao, "ok", "um 503 passageiro: tenta de novo e segue");
  const p401 = pluggyFalsa({ contas: CONTAS, falhar: { ["/items/" + ITEM]: [401, 401] } });
  await assert.rejects(pluggy(ENV, p401.http, () => Date.now() + 9e9).item(ITEM), (e) => e.codigo === "provedor_auth");
  await assert.rejects(pluggy(ENV, pf.http).item("nao-e-id!"), (e) => e.codigo === "entrada_invalida");
  assert.equal((await atender({ operacao: "registrar", externo_id: "0d5a0de2-0000-4ea2-af50-000000000000" }, ctxDe(bancoFalso(), pluggy(ENV, pf.http)))).corpo.erro, "item_inexistente");
  assert.ok(Object.values(ERROS).every((s) => s >= 400));
});

test("serviço: renovar troca o item sem duplicar (casa contas pelos 4 dígitos e transações pelo id da instituição); desconectar revoga e apaga só se pedido", async () => {
  const pf = pluggyFalsa({ contas: CONTAS, transacoes: TX() }), b = bancoFalso();
  let agora = new Date("2026-12-13T15:00:00Z");
  const ctx = ctxDe(b, pluggy(ENV, pf.http), { agora: () => agora });
  await atender({ operacao: "registrar", externo_id: ITEM }, ctx);
  const cx = b.T.mf_conexoes[0].id, contaId = b.T.mf_contas[0].id;
  /* item novo (autorização renovada): ids novos de contas e transações; o providerId (Open Finance) continua */
  pf.st.contas = CONTAS.map((c) => ({ ...c, id: c.id + "-novo" }));
  pf.st.transacoes = { "acc-1-novo": TX()["acc-1"].map((t) => ({ ...t, id: t.id + "-n" })), "card-1-novo": TX()["card-1"].map((t) => ({ ...t, id: t.id + "-n" })) };
  agora = new Date("2026-12-13T16:00:00Z");
  const r = await atender({ operacao: "renovar", conexao_id: cx, externo_id: ITEM2 }, ctx);
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.equal(b.T.mf_contas.length, 1); assert.equal(b.T.mf_contas[0].id, contaId, "a mesma conta, com o id externo novo"); assert.equal(b.T.mf_contas[0].externo_id, "acc-1-novo");
  assert.equal(b.T.mf_transacoes.filter((x) => !x.apagada_em).length, 4, "nenhuma transação duplicada ao reconectar");
  assert.deepEqual(pf.st.apagados, [ITEM], "o item antigo foi apagado no provedor");
  /* desconectar sem apagar: dados ficam, conexão marcada */
  const d = await atender({ operacao: "desconectar", conexao_id: cx }, ctx);
  assert.equal(d.status, 200); assert.equal(b.T.mf_conexoes[0].estado, "desconectada"); assert.ok(b.T.mf_conexoes[0].desconectada_em); assert.equal(b.T.mf_contas.length, 1);
  assert.deepEqual(pf.st.apagados, [ITEM, ITEM2]);
  assert.equal((await atender({ operacao: "sincronizar", conexao_id: cx }, ctx)).corpo.erro, "conexao_desconectada");
  /* desconectar e apagar: a conexão sai com o que veio dela */
  const a = await atender({ operacao: "desconectar", conexao_id: cx, apagar_dados: true }, ctx);
  assert.equal(a.corpo.apagou, true); assert.equal(b.T.mf_conexoes.length, 0); assert.equal(b.T.mf_contas.length, 0);
});

test("função: só a apiKey de curta duração na memória; nada de service_role; credenciais só por Secrets; respostas sem texto do provedor", () => {
  const idx = ler("supabase/functions/minhas-financas/index.ts"), sv = ler("supabase/functions/minhas-financas/servico.ts"), pl = ler("supabase/functions/minhas-financas/pluggy.ts");
  assert.doesNotMatch(idx + sv + pl, /SERVICE_ROLE_KEY|SUPABASE_DB_URL|sb_secret_/i, "a função fala com o banco como o dono, nunca com chave de serviço");
  assert.match(idx, /global: \{ headers: \{ Authorization: "Bearer " \+ jwt \} \}/);
  assert.match(pl, /env\("PLUGGY_CLIENT_ID"\)/); assert.match(pl, /env\("PLUGGY_CLIENT_SECRET"\)/);
  assert.match(idx, /return erro\("interno"\);   \/\/ código fixo/);
  assert.doesNotMatch(sv, /e\.message|String\(e\)/, "a resposta nunca carrega a mensagem da exceção");
  assert.doesNotMatch(idx + sv + pl, /localStorage|console\.log\([^J]/);
});
