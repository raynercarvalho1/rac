// Minhas Finanças · adaptador Pluggy (docs/minhas-financas.md, "Integração bancária"). Implementa a interface Provedor de contrato.ts.
// Credenciais SÓ nos Secrets da função: PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET (nunca no repositório, no site ou na resposta). A apiKey dura 2 h na Pluggy:
// fica só na memória desta instância por até 100 min. Endpoints: POST /auth, GET /items/{id}, GET /consents?itemId=, GET /accounts?itemId=, GET /bills?accountId=,
// GET /v2/transactions (cursor "next" → parâmetro "after"; /transactions paginado acaba em 31/12/2026), DELETE /items/{id}.
// Caminho de uso pessoal (gratuito): itens do conector MeuPluggy (meu.pluggy.ai), até 5 conexões, atualizados pela Pluggy a cada 24 h.
import { ErroMf, type ContaN, type FaturaN, type ItemN, type Provedor, type TransacaoN } from "./contrato.ts";

type Http = (url: string, init?: RequestInit) => Promise<Response>;
const BASE = "https://api.pluggy.ai";

/* centavos de um número JSON lendo o texto (nunca valor * 100) */
export function centavos(v: unknown): number | null {
  if (v == null || v === "") return null;
  let s = typeof v === "number" ? (Number.isFinite(v) ? String(v) : "") : String(v).trim();
  if (/e/i.test(s)) s = Number(s).toFixed(2);
  const m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (m[2] === "" && !m[3])) return null;
  const d = (m[3] ?? "") + "00";
  const c = parseInt(m[2] || "0", 10) * 100 + parseInt(d.slice(0, 2), 10) + (parseInt(d.charAt(2), 10) >= 5 ? 1 : 0);
  return m[1] ? -c : c;
}
/* dia de calendário: meia-noite UTC exata é data pura; outro horário vira o dia de Brasília (UTC−3). Mesma regra de NUCLEO.mfDataLocal. */
export function dataLocal(s: unknown): string | null {
  if (!s) return null;
  const t = String(s);
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const ms = Date.parse(t);
  if (Number.isNaN(ms)) return null;
  if (/T00:00:00(\.0+)?(Z|\+00:00)$/.test(t)) return t.slice(0, 10);
  return new Date(ms - 3 * 3600e3).toISOString().slice(0, 10);
}
const limpa = (t: unknown, max: number) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/* categoria da Pluggy (texto em inglês) → categoria do RAC. O que não reconhece vira "outros" (a minha escolha manual e as regras vêm por cima). */
const CATEGORIAS: Array<[string, RegExp]> = [
  ["mercado", /supermarket|groceries|grocery/], ["alimentacao", /eating out|restaurant|food delivery|food and drinks|bakery|food/],
  ["moradia", /housing|rent|utilities|electricity|water|gas\b|internet|telecommunication|mobile|condominium/],
  ["transporte", /transport|taxi|ride|fuel|gas station|parking|toll|public transportation|vehicle|automotive|airport/],
  ["saude", /health|pharmac|hospital|dentist|doctor|clinic|wellness/], ["educacao", /education|school|university|course|books/],
  ["assinaturas", /subscription|streaming|digital services/], ["lazer", /leisure|entertainment|travel|lodging|accommodation|tickets|gaming|gambling|lottery|sports|culture/],
  ["compras", /shopping|online shopping|clothing|electronics|department store|houseware|gifts/], ["impostos", /tax|fees|interest|fine|iof|overdraft|late payment/],
  ["transferencias", /transfer|pix|ted|doc\b|same ownership/], ["salario", /salary|wage|payroll/], ["rendimentos", /investment|income from|yield|dividend|interest income/],
  ["reembolsos", /refund|reimbursement|cashback/], ["servicos", /service/],
];
export function categoria(cat: unknown, sentido: "entrada" | "saida"): string {
  const c = String(cat ?? "").toLowerCase();
  if (!c) return "outros";
  for (const [k, re] of CATEGORIAS) {
    if (!re.test(c)) continue;
    if (sentido === "saida" && (k === "salario" || k === "rendimentos" || k === "reembolsos")) continue;
    if (sentido === "entrada" && !["salario", "rendimentos", "reembolsos", "transferencias", "outros"].includes(k)) continue;
    return k;
  }
  return sentido === "entrada" && /income/.test(c) ? "receitas_extras" : "outros";
}

/* ---------- normalização (puras: testadas em tests/minhas_financas_servidor.test.mjs) ---------- */
export function normItem(it: Record<string, any>, consents: Array<Record<string, any>>): ItemN {
  const st = String(it.status ?? ""), ex = String(it.executionStatus ?? "");
  const situacao: ItemN["situacao"] = /USER_AUTHORIZATION_(REVOKED|EXPIRED)|CONSENT/.test(ex) ? "consentimento"
    : st === "LOGIN_ERROR" || st === "WAITING_USER_INPUT" ? "login" : st === "UPDATING" ? "atualizando" : st === "OUTDATED" && /ERROR/.test(ex) ? "erro" : "ok";
  const vivo = consents.filter((c) => !c.revokedAt).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
  return {
    externo_id: String(it.id), instituicao: limpa(it.connector?.name ?? "Instituição", 80) || "Instituição", instituicao_codigo: it.connector?.id != null ? String(it.connector.id).slice(0, 64) : null,
    situacao, produtos: (vivo?.products ?? it.products ?? []).map((p: unknown) => String(p).toLowerCase().slice(0, 40)).slice(0, 20),
    consentimento_em: vivo?.createdAt ?? null, consentimento_expira_em: vivo?.expiresAt ?? it.consentExpiresAt ?? null,
  };
}
export function normConta(a: Record<string, any>): ContaN {
  const credito = a.type === "CREDIT", cd = a.creditData ?? {}, bd = a.bankData ?? {};
  const sub = credito ? "credito" : a.subtype === "SAVINGS_ACCOUNT" ? "poupanca" : a.subtype === "CHECKING_ACCOUNT" ? "corrente" : a.subtype === "PAYMENT_ACCOUNT" ? "pagamento" : a.type === "INVESTMENT" ? "investimento" : "outra";
  const num = String(a.number ?? "").replace(/\D/g, "");
  const venc = dataLocal(cd.balanceDueDate), fech = dataLocal(cd.balanceCloseDate);
  return {
    externo_id: String(a.id), tipo: credito ? "cartao" : "conta", subtipo: sub as ContaN["subtipo"],
    nome: limpa(a.marketingName || a.name || (credito ? "Cartão" : "Conta"), 80), numero_final: num ? num.slice(-4) : null, moeda: /^[A-Z]{3}$/.test(a.currencyCode ?? "") ? a.currencyCode : "BRL",
    saldo: credito ? centavos(a.balance) : (centavos(bd.closingBalance) ?? centavos(a.balance)), saldo_disponivel: credito ? null : centavos(a.balance),   // conta: balance = disponível; closingBalance = disponível + bloqueado
    limite_total: credito ? centavos(cd.creditLimit) : null, limite_disponivel: credito ? centavos(cd.availableCreditLimit) : null,
    bandeira: credito && cd.brand ? limpa(cd.brand, 30) : null, titular: a.owner ? limpa(a.owner, 80) : null,
    tipo_titular: credito ? (cd.holderType === "ADDITIONAL" ? "adicional" : cd.holderType === "MAIN" ? "titular" : null) : null,
    dia_fechamento: fech ? +fech.slice(8, 10) : null, dia_vencimento: venc ? +venc.slice(8, 10) : null,
  };
}
export function normFatura(b: Record<string, any>): FaturaN | null {
  const v = dataLocal(b.dueDate), tot = centavos(b.totalAmount);
  if (!v || tot == null) return null;
  const enc = Array.isArray(b.financeCharges) ? b.financeCharges.reduce((s: number, f: any) => s + Math.abs(centavos(f?.amount) ?? 0), 0) : null;
  return { externo_id: String(b.id), vencimento: v, fechamento: dataLocal(b.closeDate), valor_total: Math.max(0, tot), valor_minimo: centavos(b.minimumPaymentAmount), encargos: enc || null };
}
/* sinal: na conta, DEBIT é saída; no cartão, valor positivo é gasto (saída) e negativo é pagamento ou estorno (entrada) */
export function normTransacao(t: Record<string, any>, cartao: boolean): TransacaoN | null {
  const c = centavos(t.amount), data = dataLocal(t.date);
  if (c == null || c === 0 || !data || !t.id) return null;
  const sentido: "entrada" | "saida" = cartao ? (c > 0 ? "saida" : "entrada") : (t.type === "CREDIT" ? "entrada" : t.type === "DEBIT" ? "saida" : c < 0 ? "saida" : "entrada");
  const cc = t.creditCardMetadata ?? {}, pt = Number(cc.totalInstallments), pn = Number(cc.installmentNumber);
  const parc = Number.isInteger(pt) && Number.isInteger(pn) && pt > 1 && pt <= 99 && pn >= 1 && pn <= pt;
  return {
    externo_id: String(t.id).slice(0, 128), provedor_ref: t.providerId ? String(t.providerId).slice(0, 128) : null, data, data_compra: dataLocal(cc.purchaseDate),
    descricao: limpa(t.description || t.descriptionRaw || "Sem descrição", 200) || "Sem descrição", descricao_original: t.descriptionRaw ? limpa(t.descriptionRaw, 300) : null,
    valor: Math.abs(c), sentido, situacao: t.status === "PENDING" ? "pendente" : "efetivada", categoria: categoria(t.category, sentido), provedor_categoria: t.category ? limpa(t.category, 80) : null,
    parcela_numero: parc ? pn : null, parcela_total: parc ? pt : null, fatura_externo: cc.billId ? String(cc.billId) : null,
  };
}

/* ---------- o adaptador ---------- */
let chaveCache: { valor: string; ate: number; de: string } | null = null;
export function pluggy(env: (k: string) => string | undefined, http: Http, agora: () => number = Date.now): Provedor {
  const id = env("PLUGGY_CLIENT_ID") ?? "", segredo = env("PLUGGY_CLIENT_SECRET") ?? "";
  const tiposConta = new Map<string, boolean>();   // conta externa → é cartão (para o sinal das transações)

  async function chave(): Promise<string> {
    if (chaveCache && chaveCache.de === id && chaveCache.ate > agora()) return chaveCache.valor;
    const r = await chamar("/auth", { method: "POST", body: JSON.stringify({ clientId: id, clientSecret: segredo }) }, false);
    const k = String(r?.apiKey ?? "");
    if (!k) throw new ErroMf("provedor_auth");
    chaveCache = { valor: k, ate: agora() + 100 * 60e3, de: id };
    return k;
  }
  /* uma chamada com até 2 novas tentativas em 429/5xx/rede (espera 1 s e 2 s); 401/403 renova a chave uma vez */
  async function chamar(caminho: string, init: RequestInit = {}, autenticado = true, renovou = false): Promise<any> {
    for (let tent = 0; ; tent++) {
      let r: Response;
      try {
        const h: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
        if (autenticado) h["X-API-KEY"] = await chave();
        r = await http(caminho.startsWith("http") ? caminho : BASE + caminho, { ...init, headers: h, signal: AbortSignal.timeout(25000) });
      } catch (e) {
        if (e instanceof ErroMf) throw e;
        if (tent < 2) { await espera(1000 * (tent + 1)); continue; }
        throw new ErroMf("provedor_indisponivel");
      }
      if (r.ok) return r.status === 204 ? null : await r.json().catch(() => null);
      if ((r.status === 401 || r.status === 403) && autenticado && !renovou) { chaveCache = null; return await chamar(caminho, init, autenticado, true); }
      if (r.status === 401 || r.status === 403) throw new ErroMf("provedor_auth");
      if (r.status === 404) throw new ErroMf("item_inexistente");
      if ((r.status === 429 || r.status >= 500) && tent < 2) { await espera(1000 * (tent + 1)); continue; }
      throw new ErroMf(r.status === 429 ? "limite_provedor" : "provedor_indisponivel");
    }
  }
  const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
  const lista = (r: any): any[] => (Array.isArray(r?.results) ? r.results : Array.isArray(r) ? r : []);
  const uuid = (s: string) => /^[0-9a-f-]{8,64}$/i.test(s);

  return {
    nome: "pluggy",
    configurado: () => !!(id && segredo),
    async verificar() { await chave(); },
    async item(externo) {
      if (!uuid(externo)) throw new ErroMf("entrada_invalida");
      const it = await chamar("/items/" + encodeURIComponent(externo));
      let cons: any[] = [];
      try { cons = lista(await chamar("/consents?itemId=" + encodeURIComponent(externo))); } catch (e) { if (!(e instanceof ErroMf) || e.codigo === "provedor_auth") throw e; }
      return normItem(it ?? {}, cons);
    },
    async contas(externo) {
      const l = lista(await chamar("/accounts?itemId=" + encodeURIComponent(externo))).map(normConta);
      l.forEach((c) => tiposConta.set(c.externo_id, c.tipo === "cartao"));
      return l;
    },
    async faturas(conta) {
      try { return lista(await chamar("/bills?accountId=" + encodeURIComponent(conta))).map(normFatura).filter((f): f is FaturaN => !!f); }
      catch (e) { if (e instanceof ErroMf && e.codigo === "item_inexistente") return []; throw e; }   // instituição sem faturas: lista vazia, sem falhar a sincronização
    },
    async transacoes(conta, opc) {
      const cartao = tiposConta.get(conta) ?? false, out: TransacaoN[] = [];
      let url = "/v2/transactions?accountId=" + encodeURIComponent(conta) + (opc.criadasDesde ? "&createdAtFrom=" + encodeURIComponent(opc.criadasDesde) : opc.desde ? "&dateFrom=" + opc.desde : "");
      for (let pag = 0; pag < 60; pag++) {   // até 30 mil transações por conta numa sincronização
        const r = await chamar(url);
        for (const t of lista(r)) { const n = normTransacao(t, cartao); if (n) out.push(n); }
        if (!r?.next) break;
        url = String(r.next).startsWith("http") ? String(r.next) : url.replace(/&after=[^&]*/, "") + "&after=" + encodeURIComponent(String(r.next));
      }
      return out;
    },
    async revogar(externo) {
      try { await chamar("/items/" + encodeURIComponent(externo), { method: "DELETE" }); }
      catch (e) { if (!(e instanceof ErroMf && e.codigo === "item_inexistente")) throw e; }   // já não existia: nada a revogar
    },
  };
}
