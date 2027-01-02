// Radar de Preços, Entrega 2: a consulta dos catálogos na rotina do servidor, para UM dono, e o resumo das 8h (docs/radar.md, "Entrega 2").
// Lê os produtos devidos (frequência pela prioridade), consulta as lojas aprovadas (catalogo.ts), grava oferta, preço e alerta, e manda o push imediato
// (só o dono; nunca a casa; silêncio das 22h às 7h). Testado sem rede (tests/radar_entrega2.test.mjs): banco, leitura, espera, envio e relógio são injetados.
import { lerResultadoPush, type Msg } from "./avisos.ts";
import {
  FONTES_CATALOGO, HOSTS_CATALOGO, candidatosVtex, decidir, decidirMudanca, devidos, emSilencio, gtinValido, jaAvisado, melhor, mensagem, mensagemResumo, mudancaForte, precoComparavel, precoRepetido, prioridade, proximaConsulta,
  urlBusca, type AlertaMsg, type Candidato, type FonteCatalogo, type Item, type MercadoMsg,
} from "./catalogo.ts";
import type { LidaJson } from "./ssrf.ts";

export type OfertaCat = { id: string; item_id: string; loja_id: string; url: string | null; equivalencia: string; situacao: string; codigo_loja?: string | null };
export type AlertaNovo = { item_id: string; oferta_id: string; preco_id: string; tipo: "imediato" | "resumo" | "tela"; motivo: string; pct: number | null; preco: number; referencia: number | null; criado_em: string };
export type AlertaPend = { id: string; item_id: string; oferta_id: string; tipo: string; motivo: string; pct: number | null; preco: number; referencia: number | null; criado_em: string };
export type BancoCatalogo = {
  pushLigado(uid: string): Promise<boolean>;
  itens(uid: string): Promise<Item[]>;
  /* o que o dono pagou por último, por produto (radar_origens, a origem de maior gasto), e a unidade ("kg" nos a granel) */
  pagos(uid: string): Promise<Map<string, { ultimo_preco: number | null; unidade: string | null }>>;
  lojas(uid: string): Promise<{ id: string; dominio: string | null; nome?: string | null }[]>;
  criarLoja(uid: string, f: Pick<FonteCatalogo, "chave" | "nome" | "host" | "tipo">): Promise<string>;
  ofertas(uid: string, itemIds: string[]): Promise<OfertaCat[]>;
  criarOferta(uid: string, o: { item_id: string; loja_id: string; url: string; vendedor: string | null; codigo_loja: string | null; equivalencia: string; equivalencia_origem: "regra"; evidencias: unknown[]; confirmada_em: string | null }): Promise<string>;
  atualizarOferta(uid: string, id: string, campos: { vendedor: string | null; codigo_loja: string | null }): Promise<void>;
  ultimosPrecos(uid: string, ofertaIds: string[]): Promise<{ oferta_id: string; preco_produto: number | string; disponibilidade: string | null; observado_em: string }[]>;
  gravarPreco(uid: string, p: { oferta_id: string; coleta_id: string; observado_em: string; evidencia: string; preco_produto: number; disponibilidade: string }): Promise<string>;
  ultimosAlertas(uid: string, ofertaIds: string[]): Promise<{ oferta_id: string; preco: number; criado_em: string }[]>;
  gravarAlerta(uid: string, a: AlertaNovo): Promise<string>;
  marcarEnviados(uid: string, ids: string[], quando: string): Promise<void>;
  pendentes(uid: string, desde: string): Promise<AlertaPend[]>;
  nomes(uid: string, itemIds: string[]): Promise<Map<string, { nome: string; kg: boolean }>>;
  nomesLojas(uid: string, ofertaIds: string[]): Promise<Map<string, string>>;
  marcarConsulta(uid: string, itemId: string, proxima: string | null): Promise<void>;
  iniciarColeta(uid: string, lojaId: string, quando: string): Promise<string>;
  /* vigia de preços (124): as mudanças fortes do catálogo, quantas ofertas novas esperam conferência e a última leitura completa de cada loja */
  mudancasFortes?(uid: string, desde: string): Promise<{ nome: string; loja: string; de: number; para: number; pct: number }[]>;
  aConferir?(uid: string, desde: string): Promise<number>;
  ultimasLeituras?(uid: string): Promise<{ loja: string; dia: string; parada: string | null }[]>;
  terminarColeta(uid: string, id: string, c: { status: "ok" | "parcial" | "falha"; terminada_em: string; ofertas_lidas: number; precos_gravados: number; falhas: number; erro_codigo: string | null; erro_mensagem: string | null }): Promise<void>;
};
export type CtxCatalogo = {
  banco: BancoCatalogo; agora: () => number; lerJson: (url: string, dominios: string[], robots: Map<string, string | null>) => Promise<LidaJson>;
  enviar: (m: Msg) => Promise<string>; esperar?: (ms: number) => Promise<void>; limite?: number; orcamentoMs?: number; pausaMs?: number;
};
const PARAR = new Set(["recusada", "robots_nao", "robots_indisponivel", "url_barrada", "ip_privado"]);
const curto = (e: unknown) => String((e as Error)?.message ?? e).replace(/[\u0000-\u001f]/g, " ").slice(0, 160);

/* uma oferta lida de um produto: cria a oferta (se é nova), grava o preço (se mudou) e decide o alerta. A rotina por produto e o vigia de preços usam a mesma regra */
type Ultimo = { oferta_id: string; preco_produto: number | string; disponibilidade: string | null; observado_em: string };
export type Observacao = {
  it: Item; of: OfertaCat | null; cd: Candidato; motivo: string; confirmada: boolean; lojaId: string; loja: string; coleta: string; pago: number | null;
  ultimos: Map<string, Ultimo>; avisados: Map<string, { preco: number; criado_em: string }>; agora: number; repetirHoras?: number; semImediato?: boolean;
};
export async function observar(uid: string, b: BancoCatalogo, x: Observacao): Promise<{ of: OfertaCat; gravado: boolean; alerta: { id: string; tipo: AlertaNovo["tipo"]; msg: AlertaMsg } | null }> {
  const { it, cd } = x, agoraISO = new Date(x.agora).toISOString(), prio = prioridade(it), alvo = Number(it.preco_alvo) > 0 ? Number(it.preco_alvo) : null;
  let of = x.of;
  if (!of) {
    const eq = x.confirmada ? "confirmada" : "provavel";
    const id = await b.criarOferta(uid, { item_id: it.id, loja_id: x.lojaId, url: cd.url, vendedor: cd.vendedor, codigo_loja: cd.produto_id || null, equivalencia: eq, equivalencia_origem: "regra",
      evidencias: [{ tipo: x.confirmada ? "ean" : "regra", texto: x.motivo, em: agoraISO }], confirmada_em: x.confirmada ? agoraISO : null });
    of = { id, item_id: it.id, loja_id: x.lojaId, url: cd.url, equivalencia: eq, situacao: "ativa", codigo_loja: cd.produto_id || null };
  }
  const nada = { of, gravado: false, alerta: null }, preco = precoComparavel(it, cd);
  if (of.situacao !== "ativa" || preco == null) return nada;
  const disp = cd.disponivel ? "disponivel" : "indisponivel", ult = x.ultimos.get(of.id);
  if (precoRepetido(ult, preco, disp, x.agora, x.repetirHoras)) return nada;
  const pid = await b.gravarPreco(uid, { oferta_id: of.id, coleta_id: x.coleta, observado_em: agoraISO, preco_produto: preco, disponibilidade: disp,
    evidencia: "Catálogo público " + x.loja + " (produto " + (cd.produto_id || "?") + (cd.vendedor ? ", vendedor " + cd.vendedor : "") + "); preço padrão do site" + (it.venda_por_kg ? ", por kg" : "") + "; entrega à parte" });
  x.ultimos.set(of.id, { oferta_id: of.id, preco_produto: preco, disponibilidade: disp, observado_em: agoraISO });
  if (!cd.disponivel) return { of, gravado: true, alerta: null };
  /* contra o que você pagou ou o preço-alvo; se isso não avisa (ou fica só na tela), vale a mudança desde a leitura anterior. Queda já avisada não repete */
  const ja = jaAvisado(x.avisados.get(of.id), preco, x.agora), pago = ja ? null : decidir(prio, preco, x.pago, alvo), mud0 = decidirMudanca(prio, ult ? Number(ult.preco_produto) : null, preco), mud = mud0 && mud0.motivo === "caiu" && ja ? null : mud0;
  const d = pago && (pago.tipo !== "tela" || !mud) ? pago : mud; if (!d) return { of, gravado: true, alerta: null };
  /* push só com o mesmo produto CONFIRMADO (EAN ou você); "provável" fica na tela para conferir. Silêncio 22h–7h: o imediato vai para o resumo das 8h */
  const tipo = of.equivalencia !== "confirmada" ? "tela" : d.tipo === "imediato" && (x.semImediato || emSilencio(x.agora)) ? "resumo" : d.tipo;
  const id = await b.gravarAlerta(uid, { item_id: it.id, oferta_id: of.id, preco_id: pid, tipo, motivo: d.motivo, pct: d.pct, preco, referencia: d.referencia, criado_em: agoraISO });
  if (d.motivo !== "subiu") x.avisados.set(of.id, { preco, criado_em: agoraISO });
  return { of, gravado: true, alerta: { id, tipo, msg: { nome: it.nome, loja: x.loja, preco, pct: d.pct, motivo: d.motivo, referencia: d.referencia, kg: !!it.venda_por_kg } } };
}

export async function catalogoDaRotina(uid: string, c: CtxCatalogo) {
  const t0 = c.agora(), b = c.banco, esperar = c.esperar ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const itens = devidos(await b.itens(uid), t0, c.limite);
  if (!itens.length) return { consultados: 0, motivo: "nenhum produto devido agora" };
  const [pagos, lojasDb] = await Promise.all([b.pagos(uid), b.lojas(uid)]);
  const robots = new Map<string, string | null>();
  type Estado = { f: FonteCatalogo; loja: string; coleta: string; parada: string | null; lidas: number; gravados: number; falhas: number };
  const est: Estado[] = [];
  for (const f of FONTES_CATALOGO) {
    let loja = lojasDb.find((l) => l.dominio === f.host)?.id; if (!loja) loja = await b.criarLoja(uid, f);
    est.push({ f, loja, coleta: await b.iniciarColeta(uid, loja, new Date(c.agora()).toISOString()), parada: null, lidas: 0, gravados: 0, falhas: 0 });
  }
  const ofertas = await b.ofertas(uid, itens.map((i) => i.id));
  const ultimos = new Map((await b.ultimosPrecos(uid, ofertas.map((o) => o.id))).map((p) => [p.oferta_id, p]));
  const avisados = new Map<string, { preco: number; criado_em: string }>();
  for (const a of await b.ultimosAlertas(uid, ofertas.map((o) => o.id))) { const x = avisados.get(a.oferta_id); if (!x || a.criado_em > x.criado_em) avisados.set(a.oferta_id, a); }
  const agora1: AlertaMsg[] = [], idsAgora: string[] = [];
  let consultados = 0, alertas = 0;
  for (const it of itens) {
    if (c.agora() - t0 > (c.orcamentoMs ?? 80_000)) break; // o resto fica devido para a próxima rodada
    if (est.every((e) => e.parada)) break;
    const pago = pagos.get(it.id)?.ultimo_preco ?? null;
    for (const e of est) {
      if (e.parada) continue;
      let r = await c.lerJson(urlBusca(e.f, it), HOSTS_CATALOGO, robots);
      /* o código de barras não existe nesta loja: procura pelo nome, como antes de o produto ter código */
      if (r.ok && gtinValido(it.gtin) && Array.isArray(r.json) && !r.json.length) { await esperar(c.pausaMs ?? 1500); r = await c.lerJson(urlBusca(e.f, { ...it, gtin: null }), HOSTS_CATALOGO, robots); }
      if (!r.ok) { e.falhas++; if (PARAR.has(r.codigo)) e.parada = r.codigo; continue; }
      const cands = candidatosVtex(r.json, e.f); e.lidas += cands.length;
      const daLoja = ofertas.filter((o) => o.item_id === it.id && o.loja_id === e.loja);
      const m = melhor(it, cands, new Set(daLoja.filter((o) => o.equivalencia === "rejeitada" && o.url).map((o) => o.url as string)));
      if (!m) continue;
      try {
        const de = daLoja.find((o) => o.url === m.candidato.url) ?? null;
        const o = await observar(uid, b, { it, of: de, cd: m.candidato, motivo: m.motivo, confirmada: m.equivalencia === "confirmada", lojaId: e.loja, loja: e.f.nome, coleta: e.coleta, pago, ultimos, avisados, agora: c.agora() });
        if (!de) ofertas.push(o.of);
        if (o.gravado) e.gravados++;
        if (o.alerta) { alertas++; if (o.alerta.tipo === "imediato") { agora1.push(o.alerta.msg); idsAgora.push(o.alerta.id); } }
      } catch (err) { e.falhas++; console.error(JSON.stringify({ radar: "catalogo_gravar", erro: curto(err) })); }
    }
    await b.marcarConsulta(uid, it.id, proximaConsulta(it, c.agora())); consultados++;
    await esperar(c.pausaMs ?? 1500);
  }
  for (const e of est) {
    await b.terminarColeta(uid, e.coleta, { status: e.parada ? "falha" : e.falhas ? "parcial" : "ok", terminada_em: new Date(c.agora()).toISOString(), ofertas_lidas: e.lidas, precos_gravados: e.gravados, falhas: e.falhas,
      erro_codigo: e.parada ? e.parada.slice(0, 40) : null, erro_mensagem: e.parada ? "parei a consulta desta loja nesta rodada (" + e.parada + "); nada foi contornado" : null });
  }
  let push: unknown = null;
  const msg = mensagem(agora1, false);
  if (msg) push = await enviarEMarcar(uid, c, msg, idsAgora);
  return { consultados, alertas, imediatos: agora1.length, push, lojas: est.map((e) => ({ loja: e.f.chave, lidas: e.lidas, gravados: e.gravados, falhas: e.falhas, parada: e.parada })) };
}

async function enviarEMarcar(uid: string, c: Pick<CtxCatalogo, "banco" | "enviar" | "agora">, msg: Msg, ids: string[]) {
  if (!(await c.banco.pushLigado(uid))) return { enviado: false, motivo: "avisos do Radar desligados" };
  let texto = ""; try { texto = await c.enviar(msg); } catch (e) { return { enviado: false, motivo: curto(e) }; }
  const r = lerResultadoPush(texto);
  if (!r || r.ok === 0) return { enviado: false, motivo: r && r.total === 0 ? "nenhum aparelho inscrito" : "o envio não chegou a nenhum aparelho" }; // fica pendente: entra no próximo resumo
  await c.banco.marcarEnviados(uid, ids, new Date(c.agora()).toISOString());
  return { enviado: true, aparelhos: texto, alertas: ids.length };
}

/* resumo das 8h (cron próprio): os alertas confirmados ainda não enviados dos últimos 3 dias, numa mensagem só */
export async function resumoDoDono(uid: string, c: Pick<CtxCatalogo, "banco" | "enviar" | "agora">) {
  const desde = new Date(c.agora() - 3 * 864e5).toISOString();
  const pend = (await c.banco.pendentes(uid, desde)).filter((a) => a.tipo === "imediato" || a.tipo === "resumo");
  const mercado = await mercadoDoDia(uid, c);
  if (!pend.length && !mercado?.quedas.length && !mercado?.avisar) return { enviado: false, motivo: "nada novo para o resumo" };
  const [nomes, lojas] = await Promise.all([c.banco.nomes(uid, [...new Set(pend.map((a) => a.item_id))]), c.banco.nomesLojas(uid, [...new Set(pend.map((a) => a.oferta_id))])]);
  /* de cada oferta vale o último aviso (o preço que caiu e já voltou não conta); de cada produto, o menor preço */
  const porOferta = new Map<string, AlertaPend>(); for (const a of pend) { const x = porOferta.get(a.oferta_id); if (!x || String(a.criado_em ?? "") > String(x.criado_em ?? "")) porOferta.set(a.oferta_id, a); }
  const porItem = new Map<string, AlertaPend>(); for (const a of porOferta.values()) { const x = porItem.get(a.item_id); if (!x || Number(a.preco) < Number(x.preco)) porItem.set(a.item_id, a); }
  const lista: AlertaMsg[] = [...porItem.values()].sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0)).map((a) => ({ nome: nomes.get(a.item_id)?.nome ?? "Produto", loja: lojas.get(a.oferta_id) ?? "loja", preco: Number(a.preco), pct: a.pct == null ? null : Number(a.pct), motivo: a.motivo as AlertaMsg["motivo"], referencia: a.referencia == null ? null : Number(a.referencia), kg: !!nomes.get(a.item_id)?.kg }));
  return enviarEMarcar(uid, c, mensagemResumo(lista, mercado)!, pend.map((a) => a.id));
}

/* o que o vigia de preços achou nas últimas 24 horas no mercado inteiro. Falha aqui nunca impede o resumo dos seus produtos */
const LOJA_NOME: Record<string, string> = { confianca: "Confiança", atacadao: "Atacadão", samsclub: "Sam's Club" };
async function mercadoDoDia(uid: string, c: Pick<CtxCatalogo, "banco" | "agora">): Promise<(MercadoMsg & { avisar: boolean }) | null> {
  const b = c.banco; if (!b.mudancasFortes || !b.aConferir || !b.ultimasLeituras) return null;
  try {
    const desde = new Date(c.agora() - 864e5).toISOString(), [ms, conferir, lidas] = await Promise.all([b.mudancasFortes(uid, desde), b.aConferir(uid, desde), b.ultimasLeituras(uid)]);
    const fortes = ms.filter(mudancaForte).map((m) => ({ ...m, loja: LOJA_NOME[m.loja] ?? m.loja }));
    /* o Confiança sem leitura completa há 2 dias ou mais: diz no resumo; sozinho, avisa uma vez só (no 2º dia) */
    const conf = lidas.filter((l) => l.loja === "confianca"), ok = conf.filter((l) => !l.parada).map((l) => l.dia).sort().pop(), base = ok ?? conf.map((l) => l.dia).sort()[0], dias = base ? Math.floor((c.agora() - Date.parse(base + "T11:00:00Z")) / 864e5) : 0;
    return { quedas: fortes.filter((m) => m.pct < 0).sort((x, y) => x.pct - y.pct), altas: fortes.filter((m) => m.pct > 0).length, conferir, avisar: dias === 2,
      semLeitura: dias >= 2 ? (ok ? "O vigia não lê o Confiança desde " + ok.slice(8, 10) + "/" + ok.slice(5, 7) + "." : "O vigia não está conseguindo ler o Confiança.") : null };
  } catch (e) { console.error(JSON.stringify({ radar: "resumo_mercado", erro: curto(e) })); return null; }
}
