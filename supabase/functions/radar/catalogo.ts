// Radar de Preços, Entrega 2 (docs/radar.md, "Entrega 2"): consulta dos catálogos públicos das lojas aprovadas no teste técnico (docs/radar-fontes.md),
// casamento com os produtos do Radar SÓ por regras (EAN, medida, embalagem e palavras; nunca IA), preço comparável e a decisão do aviso
// (decisões do dono no Grill Me de 14/12/2026: Q7, Q9, Q10, Q15). Puro e testado (tests/radar_entrega2.test.mjs): sem banco, sem rede, sem relógio próprio.
import { medidasDe, quantidadeDe, tokensDoNome } from "./ofertas.ts";

/* Lojas com catálogo público VTEX (lê preço e EAN sem login, liberado no robots.txt; teste de 14/12/2026). Hosts fixos: nada vem do usuário. */
export type FonteCatalogo = { chave: string; nome: string; host: string; tipo: "atacado" | "varejo"; plataforma: "vtex" };
export const FONTES_CATALOGO: FonteCatalogo[] = [
  { chave: "atacadao", nome: "Atacadão", host: "www.atacadao.com.br", tipo: "atacado", plataforma: "vtex" },
  { chave: "samsclub", nome: "Sam's Club", host: "www.samsclub.com.br", tipo: "atacado", plataforma: "vtex" },
];
export const HOSTS_CATALOGO = FONTES_CATALOGO.map((f) => f.host);
export const fonteDoHost = (host: string | null | undefined) => FONTES_CATALOGO.find((f) => f.host === String(host ?? "").toLowerCase()) ?? null;

export const PRIORIDADES = ["urgente", "alta", "normal", "baixa", "pausada"] as const;
export type Prioridade = typeof PRIORIDADES[number];
/* frequência por prioridade (Q15): Urgente a cada 2 dias, Alta semanal, Normal quinzenal, Baixa mensal, Pausada nunca */
export const INTERVALO_DIAS: Record<Prioridade, number | null> = { urgente: 2, alta: 7, normal: 15, baixa: 30, pausada: null };
export const LIMITE_ITENS_RODADA = 15;
export const RESULTADOS_POR_BUSCA = 10;

export type Item = {
  id: string; nome: string; marca?: string | null; gtin?: string | null; medida_valor?: number | string | null; medida_unidade?: string | null;
  qtd_embalagem?: number | null; venda_por_kg?: boolean | null; identificacao?: string | null; prioridade_manual?: string | null; prioridade_sugerida?: string | null;
  preco_alvo?: number | string | null; proxima_consulta_em?: string | null; removido_em?: string | null; ativo?: boolean | null; origem?: string | null;
};

/* prioridade efetiva: a do dono vale; sem ela, a sugerida (que nunca é Urgente); sem nada, Normal — igual a NUCLEO.rdiEfetiva */
export function prioridade(i: Pick<Item, "prioridade_manual" | "prioridade_sugerida">): Prioridade {
  const m = i.prioridade_manual as Prioridade, s = i.prioridade_sugerida as Prioridade;
  if (PRIORIDADES.includes(m)) return m;
  if (PRIORIDADES.includes(s) && s !== "urgente") return s;
  return "normal";
}

/* só entra na consulta o que dá para comparar sem chute: com EAN, com medida (g/ml) ou vendido por kg. O resto fica só com o histórico (Q3). */
export function consultavel(i: Item): boolean {
  if (i.removido_em || i.ativo === false || prioridade(i) === "pausada") return false;
  return !!(gtinValido(i.gtin) || i.venda_por_kg || (Number(i.medida_valor) > 0 && (i.medida_unidade === "g" || i.medida_unidade === "ml")));
}
/* forma única do código de barras (8, 12, 13 ou 14 números): sem os zeros de enchimento, mas nunca com 9 a 11 números, que o banco recusa ("0049000006346" → "049000006346") */
export const gtinValido = (g: unknown): string | null => { const s = String(g ?? "").replace(/\D/g, ""); if (!/^\d{8}$|^\d{12,14}$/.test(s)) return null; const c = s.replace(/^0+(?=\d{8})/, ""); return c.length > 8 && c.length < 12 ? c.padStart(12, "0") : c; };
/* o que pode ser procurado no site de uma loja: produto das compras que só dá para achar pelo código de barras da nota (sem medida, ex.: de farmácia) fica fora; o vigia o compara em casa */
const procuravel = (i: Item) => i.origem !== "comprado" || consultavel({ ...i, gtin: null });

/* os devidos agora, por prioridade e pela consulta mais antiga; no máximo `limite` por rodada (o resto fica para a próxima) */
export function devidos(itens: Item[], agora: number, limite = LIMITE_ITENS_RODADA): Item[] {
  const ordem = (p: Prioridade) => PRIORIDADES.indexOf(p);
  return itens.filter((i) => consultavel(i) && procuravel(i) && (!i.proxima_consulta_em || Date.parse(i.proxima_consulta_em) <= agora))
    .sort((a, b) => ordem(prioridade(a)) - ordem(prioridade(b)) || (Date.parse(a.proxima_consulta_em ?? "") || 0) - (Date.parse(b.proxima_consulta_em ?? "") || 0) || a.id.localeCompare(b.id))
    .slice(0, limite);
}
export function proximaConsulta(i: Item, agora: number): string | null {
  const d = INTERVALO_DIAS[prioridade(i)]; return d == null ? null : new Date(agora + d * 864e5).toISOString();
}

/* palavras que contam: as do nome, sem o que vem depois de "|", sem parênteses e sem genéricas de embalagem ("peça", "pacote"…) */
const GENERICAS = new Set(["peca", "pacote", "pct", "unidades", "unid", "bandeja", "granel", "aprox", "tradicional"]);
export function palavras(nome: unknown): string[] {
  const t = tokensDoNome(String(nome ?? "").replace(/\|.*$/, "").replace(/\([^)]*\)/g, " "), null), f = t.filter((w) => !GENERICAS.has(w));
  return f.length ? f : t;
}
/* termo de busca: as palavras do nome (sem números, unidades e ligações) e a medida, se houver ("maionese heinz pet 400g") */
export function termoDeBusca(i: Item): string {
  const p = palavras(i.nome).slice(0, 5);
  const m = Number(i.medida_valor) > 0 ? String(+Number(i.medida_valor)) + (i.medida_unidade === "ml" ? "ml" : "g") : "";
  return (p.join(" ") + (m ? " " + m : "")).trim().slice(0, 80);
}
export function urlBusca(f: FonteCatalogo, i: Item): string {
  const g = gtinValido(i.gtin), base = "https://" + f.host + "/api/catalog_system/pub/products/search/";
  const faixa = "_from=0&_to=" + (RESULTADOS_POR_BUSCA - 1);
  return g ? base + "?fq=alternateIds_Ean:" + g + "&" + faixa : base + "?ft=" + encodeURIComponent(termoDeBusca(i)) + "&" + faixa;
}
/* ---------- leitura da resposta VTEX ---------- */
export type Candidato = {
  produto_id: string; nome: string; marca: string | null; ean: string | null; url: string; vendedor_id: string | null; vendedor: string | null;
  preco: number; disponivel: boolean; unidade: "un" | "kg"; multiplicador: number; normal?: number | null;
};
/* um candidato por produto: o vendedor padrão do site (ou o primeiro com preço). A API pública de catálogo devolve só o preço padrão do site,
   mesmo com regionId (conferido em 15/12/2026 no Atacadão e no Sam's Club): o preço da loja da região não é lido, e a tela diz isso.
   Preço VTEX: `Price` vale por `measurementUnit` (por kg nos a granel); o SKU custa Price × unitMultiplier (FullSellingPrice). */
const precoNormal = (v: unknown, mult: number): number | null => { const n = Math.round(Number(v) * mult * 100) / 100; return n > 0 && n < 100000 ? n : null; };   // o preço "de", quando a loja informa
export function candidatosVtex(json: unknown, f: FonteCatalogo): Candidato[] {
  const out: Candidato[] = [];
  for (const p of Array.isArray(json) ? json.slice(0, 50) : []) {
    const it = Array.isArray(p?.items) ? p.items[0] : null; if (!it) continue;
    const vend = (Array.isArray(it.sellers) ? it.sellers : []).filter((s: any) => Number(s?.commertialOffer?.Price) > 0);
    const s = vend.find((x: any) => x.sellerDefault === true) ?? vend[0];
    if (!s) continue;
    const un = String(it.measurementUnit ?? "un").toLowerCase(), mult = Number(it.unitMultiplier) > 0 ? Number(it.unitMultiplier) : 1;
    const preco = Math.round(Number(s.commertialOffer.Price) * (un === "kg" ? 1 : mult) * 100) / 100; if (!(preco > 0 && preco < 100000)) continue; // kg: preço do quilo; un: preço do SKU
    const link = typeof p.linkText === "string" && /^[a-z0-9-]{1,200}$/i.test(p.linkText) ? "https://" + f.host + "/" + p.linkText + "/p" : null; if (!link) continue;
    out.push({
      produto_id: String(p.productId ?? "").slice(0, 40), nome: String(p.productName ?? "").slice(0, 200), marca: p.brand ? String(p.brand).slice(0, 80) : null,
      ean: gtinValido(it.ean), url: link, vendedor_id: s.sellerId ? String(s.sellerId).slice(0, 80) : null, vendedor: s.sellerName ? String(s.sellerName).slice(0, 120) : null,
      preco, disponivel: Number(s.commertialOffer.AvailableQuantity) > 0, unidade: un === "kg" ? "kg" : "un", multiplicador: mult, normal: precoNormal(s.commertialOffer.ListPrice, un === "kg" ? 1 : mult),
    });
  }
  return out;
}

/* ---------- casamento (Q14: só regras) ---------- */
export type Casamento = { candidato: Candidato; equivalencia: "confirmada" | "provavel"; motivo: string; palavras: number };
/* a forma do produto, quando o nome diz (queijo fatiado × em peça, carne moída × bife): formas diferentes nunca casam. "Peça" não conta: nas notas é embalagem */
const FORMAS: [RegExp, string][] = [[/\bfatiad[oa]s?\b/, "fatiado"], [/\bralad[oa]s?\b/, "ralado"], [/\bmoid[oa]s?\b/, "moido"], [/\bcubos?\b/, "cubos"], [/\bpo\b/, "po"]];
export function formaDe(nome: string): string {
  const n = String(nome ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ");
  return FORMAS.filter(([r]) => r.test(n)).map(([, f]) => f).sort().join("+");
}
const mesmaMedida = (a: number, b: number) => Math.abs(a - b) <= Math.max(1, b * 0.01);
export function casar(i: Item, c: Candidato): Casamento | null {
  const g = gtinValido(i.gtin);
  if (g && c.ean && c.ean === g) return { candidato: c, equivalencia: "confirmada", motivo: "mesmo código de barras (EAN)", palavras: 1 };
  const tk = palavras(i.nome), tc = tokensDoNome(c.nome + " " + (c.marca ?? ""), null);
  if (!tk.length) return null;
  const comuns = tk.filter((w) => tc.includes(w)).length, frac = comuns / tk.length;
  /* o tipo do produto vem primeiro no nome ("Maionese …", "Batata …"): o 1º termo tem de estar no anúncio, e a maior parte das palavras também */
  if (!tc.includes(tk[0]) || !tk.includes(tc[0]) || frac < 0.6) return null;
  if (formaDe(i.nome) !== formaDe(c.nome)) return null; // fatiado não é peça, moída não é bife
  const qtdItem = Number(i.qtd_embalagem) > 0 ? Number(i.qtd_embalagem) : 1, qtdCand = quantidadeDe(c.nome).qtd;
  if (i.venda_por_kg) {
    if (c.unidade !== "kg") return null; // item a granel só casa com anúncio vendido por kg (nunca com bandeja de peso fixo)
    return { candidato: c, equivalencia: "provavel", motivo: "vendido por kg e " + comuns + " de " + tk.length + " palavras iguais", palavras: frac };
  }
  const mv = Number(i.medida_valor), mu = i.medida_unidade;
  if (!(mv > 0) || (mu !== "g" && mu !== "ml") || c.unidade === "kg") return null;
  if (!medidasDe(c.nome).some((m) => m.unidade === mu && mesmaMedida(m.valor, mv))) return null;
  if (qtdCand !== qtdItem) return null; // 12 latas não é 1 lata
  return { candidato: c, equivalencia: "provavel", motivo: "mesma medida (" + (+mv) + " " + mu + (qtdItem > 1 ? ", " + qtdItem + " un" : "") + ") e " + comuns + " de " + tk.length + " palavras iguais", palavras: frac };
}
/* o melhor por loja: EAN primeiro, depois mais palavras em comum, depois disponível, depois o menor preço */
export function melhor(i: Item, cands: Candidato[], recusadas: Set<string> = new Set()): Casamento | null {
  const l = cands.filter((c) => !recusadas.has(c.url)).map((c) => casar(i, c)).filter((x): x is Casamento => !!x);
  l.sort((a, b) => (a.equivalencia === "confirmada" ? 0 : 1) - (b.equivalencia === "confirmada" ? 0 : 1) || b.palavras - a.palavras || Number(b.candidato.disponivel) - Number(a.candidato.disponivel) || a.candidato.preco - b.candidato.preco);
  return l[0] ?? null;
}
/* preço comparável ao que o dono pagou: por kg nos itens a granel (só anúncio vendido por kg; o `preco` dele já é o do quilo); por unidade nos demais */
export function precoComparavel(i: Item, c: Candidato): number | null {
  if (i.venda_por_kg) return c.unidade === "kg" ? c.preco : null;
  return c.preco;
}

/* ---------- decisão do aviso (Q7, Q10, Q15) ---------- */
export type Decisao = { tipo: "imediato" | "resumo" | "tela"; motivo: "abaixo_do_alvo" | "abaixo_do_pago" | "caiu" | "subiu"; pct: number | null; referencia: number | null };
const r2 = (x: number) => Math.round(x * 100) / 100;
export function decidir(prio: Prioridade, preco: number, pago: number | null, alvo: number | null): Decisao | null {
  if (prio === "pausada" || !(preco > 0)) return null;
  const pct = pago && pago > 0 ? r2(((preco - pago) / pago) * 100) : null, dif = pago && pago > 0 ? pago - preco : 0;
  if (alvo && alvo > 0 && preco <= alvo) return { tipo: prio === "baixa" ? "tela" : "imediato", motivo: "abaixo_do_alvo", pct, referencia: alvo };
  if (pct === null || dif < 1) return null;
  if (prio === "urgente" && pct <= -5) return { tipo: "imediato", motivo: "abaixo_do_pago", pct, referencia: pago };
  if (pct <= -10) return { tipo: prio === "baixa" ? "tela" : "resumo", motivo: "abaixo_do_pago", pct, referencia: pago };
  return null;
}
/* o preço mudou desde a leitura anterior (vigia de preços, pedido do dono em 02/01/2027): 10% ou mais (5% no Urgente) e R$ 0,50 ou mais, para cima ou para baixo.
   Vai no resumo das 8h em toda prioridade, menos Pausada; a referência é o preço de antes */
export function decidirMudanca(prio: Prioridade, antes: number | null, preco: number): Decisao | null {
  if (prio === "pausada" || !(Number(antes) > 0) || !(preco > 0)) return null;
  const a = Number(antes), pct = r2(((preco - a) / a) * 100);
  if (Math.abs(pct) < (prio === "urgente" ? 5 : 10) || Math.abs(preco - a) < 0.495) return null;
  return { tipo: "resumo", motivo: preco < a ? "caiu" : "subiu", pct: Math.min(pct, 1000), referencia: a };
}
/* silêncio das 22h às 7h (Brasília): o imediato vira resumo das 8h */
export function horaEmSaoPaulo(ms: number): number { return Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hourCycle: "h23" }).format(new Date(ms))); }
export const emSilencio = (ms: number) => { const h = horaEmSaoPaulo(ms); return h >= 22 || h < 7; };
/* a mesma oportunidade nunca é avisada duas vezes: só avisa de novo se o preço cair mais que o último aviso da oferta ou depois de 15 dias */
export function jaAvisado(ultimo: { preco: number; criado_em: string } | null | undefined, preco: number, agora: number): boolean {
  if (!ultimo) return false;
  return preco >= Number(ultimo.preco) - 0.005 && agora - Date.parse(ultimo.criado_em) < 15 * 864e5;
}
/* grava preço novo só se mudou ou se passou ~20 h (o histórico não enche com a mesma leitura) */
export function precoRepetido(ult: { preco_produto: number | string; disponibilidade?: string | null; observado_em: string } | null | undefined, preco: number, disp: string, agora: number, horas = 20): boolean {
  return !!ult && Math.abs(Number(ult.preco_produto) - preco) < 0.005 && (ult.disponibilidade ?? "") === disp && agora - Date.parse(ult.observado_em) < horas * 36e5;
}

/* ---------- mensagens ---------- */
export type AlertaMsg = { nome: string; loja: string; preco: number; pct: number | null; motivo: Decisao["motivo"]; referencia: number | null; kg: boolean };
const moeda = (v: number) => "R$ " + v.toFixed(2).replace(".", ",");
export function linhaAlerta(a: AlertaMsg): string {
  const p = moeda(a.preco) + (a.kg ? "/kg" : "");
  const pc = String(Math.abs(a.pct ?? 0)).replace(".", ",") + "%";
  const por = a.motivo === "caiu" || a.motivo === "subiu" ? a.motivo + " " + pc + (a.referencia ? " (era " + moeda(a.referencia) + ")" : "") : a.motivo === "abaixo_do_alvo" ? "abaixo do seu preço-alvo" + (a.referencia ? " (" + moeda(a.referencia) + ")" : "") : pc + " abaixo do que você pagou";
  return a.nome.slice(0, 60) + ": " + p + " no " + a.loja + ", " + por;
}
export const URL_RADAR_HOJE = "./#radar/hoje";
export function mensagem(lista: AlertaMsg[], resumo: boolean): { titulo: string; corpo: string; url: string; tag: string } | null {
  if (!lista.length) return null;
  return {
    titulo: resumo ? "Radar: resumo das 8h (" + lista.length + (lista.length === 1 ? " oferta)" : " ofertas)") : "Radar: " + (lista.length === 1 ? "oferta agora" : lista.length + " ofertas agora"),
    corpo: lista.slice(0, 4).map(linhaAlerta).join("\n") + (lista.length > 4 ? "\n+ " + (lista.length - 4) + " no Radar" : "") + "\nPreço do site; entrega à parte.",
    url: URL_RADAR_HOJE, tag: resumo ? "radar-resumo" : "radar-agora",
  };
}

/* ---------- resumo das 8h com o vigia de preços ---------- */
export type MudancaMsg = { nome: string; loja: string; de: number; para: number; pct: number };
export type MercadoMsg = { quedas: MudancaMsg[]; altas: number; conferir: number; semLeitura: string | null };
/* mudança forte no mercado inteiro, a ponto de entrar no aviso: 20% ou mais e R$ 2,00 ou mais */
export const mudancaForte = (m: { de: number; para: number; pct: number }) => Math.abs(m.pct) >= 20 && Math.abs(m.para - m.de) >= 2;
/* uma mensagem só: o que você compra (o que baixou, depois o que subiu) e, em seguida, as maiores quedas do mercado. Sem novidade do mercado, é o resumo de sempre */
export function mensagemResumo(lista: AlertaMsg[], m: MercadoMsg | null): { titulo: string; corpo: string; url: string; tag: string } | null {
  const q = m?.quedas ?? [], sobe = lista.filter((a) => a.motivo === "subiu"), baixa = lista.filter((a) => a.motivo !== "subiu");
  if (!q.length && !sobe.length && !m?.semLeitura) return mensagem(lista, true);
  /* o aviso cabe em 600 letras: o fim (mercado, a confirmar, loja sem leitura) tem lugar garantido, e os seus produtos entram até onde couber */
  const fim: string[] = [], linhas: string[] = [], tam = (ls: string[]) => ls.reduce((s, l) => s + l.length + 1, 0);
  if (q.length) fim.push("No mercado: " + q.slice(0, 3).map((x) => x.nome.slice(0, 40) + " −" + Math.round(Math.abs(x.pct)) + "% (" + moeda(x.para) + ", " + x.loja + ")").join("; ") + (m!.altas ? "; " + m!.altas + (m!.altas === 1 ? " alta forte" : " altas fortes") : "") + ".");
  if (m?.conferir) fim.push(m.conferir + (m.conferir === 1 ? " oferta a confirmar." : " ofertas a confirmar."));
  if (m?.semLeitura) fim.push(m.semLeitura);
  for (const a of [...baixa.slice(0, 3), ...sobe.slice(0, 2)]) { const l = linhaAlerta({ ...a, nome: a.nome.slice(0, 60) }); if (tam(linhas) + l.length + 20 + tam(fim) <= 600) linhas.push(l); }
  const resto = lista.length - linhas.length; if (resto > 0) linhas.push("+ " + resto + " no Radar");
  const n = lista.length;
  return { titulo: n ? "Radar: " + n + (n === 1 ? " mudança no que você compra" : " mudanças no que você compra") : q.length ? "Radar: maiores quedas do mercado" : "Radar: o vigia não leu a loja", corpo: [...linhas, ...fim].join("\n").slice(0, 600), url: n ? URL_RADAR_HOJE : "./#radar/mudancas", tag: "radar-resumo" };
}
