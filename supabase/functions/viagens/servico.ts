// Viagens: o que a função faz com o banco, a SerpApi, o aviso e a IA, tudo injetado (tests/viagens_servidor.test.mjs). As regras (faixas, avisos, plano de consultas) são as do núcleo.
import { VI_PLANO, viAviso, viAvisoTexto, viBrasilia, viChave, viFaixa, viFalta, viMelhores, viPar, viParecerEntrada, viPendente, viPorDia, viProxima, viSerieGoogle, viTrecho, viVizinhas, viVoos } from "./nucleo_viagens.js";
import type { Params, Resposta } from "./serpapi.ts";

export type Viagem = {
  id: string; dono: string; titulo: string; origem: string[]; destino: string[]; ida: string; volta: string | null; adultos: number; criancas: number; bebes: number; malas: number;
  alvo: number | null; pref: Record<string, any>; estado: string; menor_visto: number | null; avisado: Record<string, any>; pendente: Record<string, any> | null; parecer: Record<string, any> | null;
};
export type Preco = { id: string; viagem_id: string; em: string; chave: string; tipo: string; origem: string; consultas: number; estado: string; menor: number | null; jeito?: number | null; aero_de?: string | null; aero_para?: string | null; opcoes?: any; serie?: any };
export type Limite = { restam: number; lida: string };                           // o que a SerpApi disse que resta, e quando
export type Banco = {
  viagens(dono: string): Promise<Viagem[]>;                                      // as ativas
  precos(dono: string, desde: string): Promise<Preco[]>;                         // sem as listas de voos
  ultimo(viagem: string, chave: string, tipo: string): Promise<Preco | null>;    // a última leitura ok, inteira
  usoHoje(dono: string, dia: string): Promise<number>;                           // buscas gastas no dia (não some quando a viagem é apagada)
  reservar(p: Record<string, unknown>, l: Limite): Promise<{ id?: string; erro?: string }>;   // confere o teto e a reserva e abre a linha, de uma vez (viagens_reservar, 116)
  atual(id: string): Promise<Viagem | null>;
  fechar(id: string, c: Record<string, unknown>): Promise<void>;
  mudar(v: Viagem, c: Record<string, unknown>): Promise<void>;                    // só as colunas do servidor, e só se a busca (trajeto, datas, pessoas) ainda for a mesma
};
export type Ctx = {
  banco: Banco; agora: () => number;
  buscar(p: Params, ms?: number): Promise<Resposta>; cota(): Promise<{ mes: number; restam: number } | null>;
  avisar(dono: string, tipo: "alvo" | "preco", m: { titulo: string; corpo: string; url?: string; tag?: string }): Promise<string>;   // dono e casa, cada um com a própria preferência
  rota(a: string, b: string): Promise<{ q: number[] } | null>;                    // percentis do ano (dados/voos/rotas)
  ia?(dono: string, chave: string, texto: string): Promise<{ id: string; resultado: any } | null>;
};
/* a chave leva um resumo da busca: mudou a data ou quem viaja no mesmo dia, o parecer é outro (a rac-ia recusa chave repetida) */
const resumoDe = (s: string) => { let n = 5381; for (const c of s) n = (n * 33 + c.charCodeAt(0)) >>> 0; return n.toString(36); };
const CHAVE_IA = (v: Viagem, dia: string) => "viagem-" + v.id.slice(0, 8) + "-" + resumoDe(viChave(v)) + "-" + dia;

export function parametros(v: Pick<Viagem, "origem" | "destino" | "ida" | "volta" | "adultos" | "criancas" | "bebes">, tipo: string): Params {
  const p: Params = { departure_id: v.origem.join(","), arrival_id: v.destino.join(","), outbound_date: v.ida, type: v.volta ? 1 : 2, currency: "BRL", gl: "br", hl: "pt-br" };
  if (v.volta) p.return_date = v.volta;
  if (tipo === "historico") p.adults = 1;   // o Google só manda os ~60 dias de histórico na busca de 1 adulto (teste de 27/12/2026)
  else { p.adults = v.adultos; if (v.criancas) p.children = v.criancas; if (v.bebes) p.infants_on_lap = v.bebes; p.deep_search = true; }
  return p;
}
const linkGoogle = (j: any): string | null => { const u = String(j?.search_metadata?.google_flights_url ?? ""); return u.startsWith("https://www.google.com/travel/flights") && u.length < 1500 ? u : null; };

/* uma consulta: abre a linha ANTES de chamar (se a função cair no meio, o crédito fica contado) e fecha com o que veio. Falta de resultado é "vazio", nunca preço */
async function consulta(v: Viagem, tipo: string, origem: string, ctx: Ctx, lim: Limite, extra: Params = {}, datas?: { ida: string; volta: string | null }, ms?: number) {
  const alvo = datas ? { ...v, ...datas } : v, chave = viChave(alvo);
  const ab = await ctx.banco.reservar({ dono: v.dono, viagem_id: v.id, chave, tipo, origem, ida: alvo.ida, volta: alvo.volta }, lim); if (!ab.id) return { id: "", ok: false as const, codigo: ab.erro ?? "sem_cota", chave };
  const id = ab.id;
  const r = await ctx.buscar({ ...parametros(alvo, tipo), ...extra }, ms ?? (tipo === "detalhe" ? 40_000 : undefined));   // o detalhe encadeia 3 buscas: não pode passar do tempo da função
  if (!r.ok) { await ctx.banco.fechar(id, { estado: "erro", erro: (r.codigo + ": " + r.mensagem).slice(0, 200), consultas: r.cobradas }); return { id, ok: false as const, codigo: r.codigo, chave }; }
  return { id, ok: true as const, json: r.json, chave, voos: viVoos(r.json) as any[] };
}

/* a leitura principal: preço do grupo, aviso e o menor já visto */
export async function lerGrupo(v: Viagem, origem: string, ctx: Ctx, lim: Limite) {
  const antes = await ctx.banco.ultimo(v.id, viChave(v), "grupo"), c = await consulta(v, "grupo", origem, ctx, lim);
  if (!c.ok) return { ok: false, erro: c.codigo };
  const m = viMelhores(c.voos, v.pref);
  await ctx.banco.fechar(c.id, m.menor ? { estado: "ok", menor: m.menor.p, jeito: m.jeito?.p ?? null, aero_de: m.menor.de, aero_para: m.menor.para, opcoes: { voos: c.voos.slice(0, 14), url: linkGoogle(c.json) } } : { estado: "vazio" });
  if (!m.menor) return { ok: true, vazio: true };
  /* a busca leva até um minuto: se nesse meio-tempo mudaram a viagem, o preço lido é da busca antiga e não avisa nem marca nada */
  const f = await ctx.banco.atual(v.id), agora = ctx.agora(), muda: Record<string, unknown> = {};
  if (!f || viChave(f) !== viChave(v)) return { ok: true, menor: m.menor.p, jeito: m.jeito?.p ?? null, mudou: true, json: c.json, voos: c.voos };
  v = f;
  /* menor_visto é a referência do "novo menor preço": nasce na primeira leitura e só baixa quando o aviso saiu. Se baixasse a cada leitura, uma queda lenta (ou um aviso que falhou) nunca avisaria */
  if (v.menor_visto == null) muda.menor_visto = m.menor.p;
  if (v.avisado?.alvo && v.alvo && m.menor.p > Number(v.alvo) * 1.05) { v = { ...v, avisado: { ...v.avisado, alvo: null } }; muda.avisado = v.avisado; }   // subiu de novo: a próxima chegada ao alvo avisa
  let aviso: string | undefined;
  const a = viAviso(v, m.menor.p, antes?.menor ?? null, agora);
  if (a && v.estado === "ativa") {
    const t = viAvisoTexto(v, a, m.menor);
    const e = a.agora ? await mandar(v, a, t, ctx, muda) : null; aviso = e ? e.texto : "guardado para as 7h";
    if (!e || (!e.ok && a.tipo === "preco")) muda.pendente = { ...a, em: new Date(agora).toISOString(), texto: t };   // de madrugada, ou se o envio falhou: a próxima rodada tenta
  }
  if (Object.keys(muda).length) await ctx.banco.mudar(v, muda);
  return { ok: true, menor: m.menor.p, jeito: m.jeito?.p ?? null, aviso, json: c.json, voos: c.voos };
}
async function mandar(v: Viagem, a: any, texto: any, ctx: Ctx, muda: Record<string, unknown>): Promise<{ ok: boolean; texto: string }> {
  let r: string; try { r = await ctx.avisar(v.dono, a.tipo, texto); } catch (e) { return { ok: false, texto: "falhou: " + String((e as Error)?.message ?? e).slice(0, 80) }; }   // aviso que falhou não marca como avisado
  const em = new Date(ctx.agora()).toISOString();
  muda.avisado = { ...(v.avisado ?? {}), ...(a.tipo === "alvo" ? { alvo: a.preco, alvo_de: Number(v.alvo), alvo_em: em } : {}), preco: a.preco, preco_em: em }; muda.pendente = null; if (v.menor_visto == null || a.preco < Number(v.menor_visto)) muda.menor_visto = a.preco;
  return { ok: true, texto: r };
}
/* os ~60 dias do Google só vêm com UM aeroporto de cada lado (prova real de 27/12/2026: VCP,CGH → 0 dias; VCP → 61): usa o par do voo mais barato já lido */
export async function lerHistorico(v: Viagem, origem: string, ctx: Ctx, lim: Limite) {
  const u = await ctx.banco.ultimo(v.id, viChave(v), "grupo"), de = u?.aero_de ?? v.origem[0], para = u?.aero_para ?? v.destino[0];
  const c = await consulta(v, "historico", origem, ctx, lim, { departure_id: de, arrival_id: para }, undefined, 40_000); if (!c.ok) return { ok: false, erro: c.codigo };
  const serie = viSerieGoogle(c.json?.price_insights), menor = c.voos[0]?.p ?? null;
  await ctx.banco.fechar(c.id, serie.length || menor ? { estado: "ok", menor, aero_de: de, aero_para: para, serie: { dias: serie, nivel: c.json?.price_insights?.price_level ?? null, tipico: c.json?.price_insights?.typical_price_range ?? null } } : { estado: "vazio" });
  return { ok: true, dias: serie.length };
}
const gastas = (l: Preco[], dia: string, origem?: string) => l.filter((p) => viBrasilia(Date.parse(p.em)).dia === dia && (!origem || p.origem === origem)).reduce((s, p) => s + Number(p.consultas || 0), 0);

/* a rotina de hora em hora: o aviso guardado da madrugada, no máximo uma consulta e, se o preço mudou, o parecer do dia */
export async function rodada(dono: string, ctx: Ctx): Promise<Record<string, unknown>> {
  const agora = ctx.agora(), b = viBrasilia(agora), out: Record<string, unknown> = {};
  let vs = (await ctx.banco.viagens(dono)).filter((v) => v.estado === "ativa" && v.ida > b.dia); if (!vs.length) return { viagens: 0 };
  out.viagens = vs.length;
  const ps = await ctx.banco.precos(dono, new Date(agora - 40 * 864e5).toISOString());
  for (const v of vs) if (v.pendente) {
    const u = await ctx.banco.ultimo(v.id, viChave(v), "grupo"), q = viPendente(v.pendente, u?.menor ?? null, agora); if (!q) continue;
    const muda: Record<string, unknown> = {}; if (q === "mandar") { const r = await mandar(v, v.pendente, v.pendente.texto, ctx, muda); out.guardado = r.texto; if (!r.ok) continue; } else muda.pendente = null;   // falhou: fica guardado e tenta na próxima rodada
    await ctx.banco.mudar(v, muda); Object.assign(v, muda);
  }
  const lida = new Date(ctx.agora()).toISOString(), c = await ctx.cota(); if (!c) { out.cota = "indisponível"; } else {
    const porDia = viPorDia(c.restam, agora), p = viProxima(vs, ps, porDia, gastas(ps, b.dia, "rotina"), agora) as { viagem: Viagem; tipo: string } | null;
    out.restam = c.restam; out.porDia = porDia;
    if (p) { const r: any = p.tipo === "historico" ? await lerHistorico(p.viagem, "rotina", ctx, { restam: c.restam, lida }) : await lerGrupo(p.viagem, "rotina", ctx, { restam: c.restam, lida }); delete r.json; delete r.voos; out.consulta = { tipo: p.tipo, ...r }; }
  }
  if (ctx.ia) { vs = (await ctx.banco.viagens(dono)).filter((v) => v.estado === "ativa" && v.ida > b.dia); for (const v of vs) { const r = await parecer(v, ctx).catch((e) => "falhou: " + String((e as Error)?.message ?? e).slice(0, 80)); if (r) { out.parecer = r; break; } } }
  return out;
}

/* "comprar ou esperar": no máximo um por dia por viagem, das 6h em diante, e só se o preço mudou desde o último */
export async function parecer(v: Viagem, ctx: Ctx): Promise<string | null> {
  const agora = ctx.agora(), b = viBrasilia(agora), p = v.parecer ?? null; if (!ctx.ia || b.hora < 6) return null;
  if (p?.dia === b.dia || p?.tentou === b.dia) return null;
  const chave = viChave(v), u = await ctx.banco.ultimo(v.id, chave, "grupo"), voo = u?.opcoes?.voos?.[0]; if (!u?.menor || !voo || agora - Date.parse(u.em) > 36 * 36e5) return null;
  if (p?.preco && Math.abs(u.menor / p.preco - 1) < 0.01) return null;
  const h = await ctx.banco.ultimo(v.id, chave, "historico"), par = viPar(voo.de, voo.para), rota = await ctx.rota(par[0], par[1]).catch(() => null);
  const faixa = rota ? viFaixa(rota.q, viTrecho(voo.p, v)) : null;
  await ctx.banco.mudar(v, { parecer: { ...(p ?? {}), tentou: b.dia } });   // uma tentativa por dia, mesmo que a IA falhe
  const r = await ctx.ia(v.dono, CHAVE_IA(v, b.dia), viParecerEntrada(v, voo, h?.serie?.dias ?? [], faixa, b.dia, h)); if (!r) return "sem resposta da IA";
  await ctx.banco.mudar(v, { parecer: { ...r.resultado, dia: b.dia, tentou: b.dia, preco: u.menor, ia_uso_id: r.id } });
  return "guardado";
}

/* ---------- pedidos da tela (dono e casa) ---------- */
/* a conferência de cara, para nem começar um pedido que não cabe inteiro; quem garante o limite é viagens_reservar, a cada busca */
async function podeGastar(dono: string, n: number, ctx: Ctx): Promise<Limite | string> {
  const agora = ctx.agora(); if (await ctx.banco.usoHoje(dono, viBrasilia(agora).dia) + n > VI_PLANO.maxDiaManual) return "limite_dia";
  const c = await ctx.cota(); if (!c) return "cota_indisponivel"; return c.restam - n < VI_PLANO.reserva ? "sem_cota" : { restam: c.restam, lida: new Date(agora).toISOString() };
}
const vencida = (v: Viagem, ctx: Ctx) => v.ida <= viBrasilia(ctx.agora()).dia || v.estado === "comprada" || v.estado === "arquivada";

export async function consultarAgora(v: Viagem, ctx: Ctx): Promise<Record<string, unknown>> {
  if (vencida(v, ctx)) return { ok: false, erro: "encerrada" };
  const chave = viChave(v), u = await ctx.banco.ultimo(v.id, chave, "grupo"); if (u && ctx.agora() - Date.parse(u.em) < 10 * 6e4) return { ok: true, recente: true };
  const ja = (await ctx.banco.precos(v.dono, new Date(ctx.agora() - 3 * 6e4).toISOString())).some((p) => p.viagem_id === v.id && p.chave === chave && p.tipo === "grupo" && p.estado === "andamento"); if (ja) return { ok: true, recente: true, andamento: true };
  const h = await ctx.banco.ultimo(v.id, chave, "historico"), n = h ? 1 : 2, lim = await podeGastar(v.dono, n, ctx); if (typeof lim === "string") return { ok: false, erro: lim };
  const g: any = await lerGrupo(v, "manual", ctx, lim); if (!h && g.ok && !g.vazio && !g.mudou) await lerHistorico(v, "manual", ctx, lim).catch(() => null);   // um depois do outro: o histórico precisa saber qual par é o mais barato
  const r: any = { ...g }; delete r.json; delete r.voos; return r;
}
/* a volta escolhida, quem vende e a bagagem do voo (3 consultas; só ida são 2) */
export async function detalhar(v: Viagem, voo: unknown, ctx: Ctx): Promise<Record<string, unknown>> {
  if (vencida(v, ctx)) return { ok: false, erro: "encerrada" };
  const lim = await podeGastar(v.dono, v.volta ? 3 : 2, ctx); if (typeof lim === "string") return { ok: false, erro: lim };
  const g: any = await lerGrupo(v, "manual", ctx, lim); if (!g.ok) return { ok: false, erro: g.erro }; if (g.vazio) return { ok: false, erro: "sem_voo" }; if (g.mudou) return { ok: false, erro: "mudou" };
  const cru: any[] = [...(g.json.best_flights ?? []), ...(g.json.other_flights ?? [])], m = viMelhores(g.voos, v.pref), quer = typeof voo === "string" ? voo : "";
  const ida = g.voos.find((x: any) => x.voo.join("+") === quer) ?? m.jeito ?? m.menor, f = cru.find((x) => (viVoos({ best_flights: [x] })[0] as any)?.voo.join("+") === ida.voo.join("+"));
  let token = f?.booking_token, voltas: any[] = [], volta: any = null;
  if (v.volta) {
    if (!f?.departure_token) return { ok: false, erro: "sem_volta" };
    const c = await consulta(v, "detalhe", "manual", ctx, lim, { departure_token: f.departure_token }); if (!c.ok) return { ok: false, erro: c.codigo };
    await ctx.banco.fechar(c.id, c.voos.length ? { estado: "ok", menor: c.voos[0].p, opcoes: { voos: c.voos.slice(0, 10) } } : { estado: "vazio" }); if (!c.voos.length) return { ok: false, erro: "sem_volta" };
    voltas = c.voos.slice(0, 10); volta = c.voos.find((x) => !viFalta(x, v.pref, true).length) ?? c.voos[0];
    token = [...(c.json.best_flights ?? []), ...(c.json.other_flights ?? [])].find((x) => (viVoos({ best_flights: [x] })[0] as any)?.voo.join("+") === volta.voo.join("+"))?.booking_token;
  }
  let vendas: any[] = [], bagagem: string[] = [];
  const monta = () => ({ em: new Date(ctx.agora()).toISOString(), ida, volta, voltas, vendas, bagagem, url: linkGoogle(g.json) }); await ctx.banco.mudar(v, { detalhe: monta() });   // a volta já fica guardada, mesmo se a próxima busca demorar demais
  if (token) {
    const c = await consulta(v, "detalhe", "manual", ctx, lim, { booking_token: token });
    if (c.ok) {
      vendas = (c.json.booking_options ?? []).map((o: any) => o.together ?? o).filter((o: any) => typeof o?.price === "number" && o.price > 0).map((o: any) => ({ quem: String(o.book_with ?? "").slice(0, 60), cia: o.airline === true, p: o.price })).sort((a: any, b: any) => a.p - b.p).slice(0, 8);
      const bg = c.json.baggage_prices?.together ?? c.json.baggage_prices?.departing; bagagem = (Array.isArray(bg) ? bg : []).slice(0, 4).map((x: unknown) => String(x).slice(0, 80));
      await ctx.banco.fechar(c.id, vendas.length ? { estado: "ok", menor: vendas[0].p } : { estado: "vazio" });
    }
  }
  const detalhe = monta();
  await ctx.banco.mudar(v, { detalhe }); return { ok: true, detalhe };
}
export async function vizinhas(v: Viagem, ctx: Ctx): Promise<Record<string, unknown>> {
  if (vencida(v, ctx)) return { ok: false, erro: "encerrada" };
  const l = viVizinhas(v, viBrasilia(ctx.agora()).dia) as { ida: string; volta: string | null }[]; if (!l.length) return { ok: false, erro: "sem_datas" };
  const lim = await podeGastar(v.dono, l.length, ctx); if (typeof lim === "string") return { ok: false, erro: lim };
  const r = await Promise.all(l.map(async (d) => {
    const c = await consulta(v, "vizinha", "manual", ctx, lim, {}, d); if (!c.ok) return { ...d, erro: c.codigo };
    const m = viMelhores(c.voos, v.pref); await ctx.banco.fechar(c.id, m.menor ? { estado: "ok", menor: m.menor.p, jeito: m.jeito?.p ?? null, opcoes: { voos: c.voos.slice(0, 3) } } : { estado: "vazio" });
    return { ...d, menor: m.menor?.p ?? null };
  }));
  return { ok: true, datas: r };
}
export async function usoCota(dono: string, ctx: Ctx): Promise<Record<string, unknown>> {
  const agora = ctx.agora(), b = viBrasilia(agora), c = await ctx.cota(), ps = await ctx.banco.precos(dono, b.mes + "-01T03:00:00Z");
  return { ok: true, mes: c?.mes ?? null, restam: c?.restam ?? null, reserva: VI_PLANO.reserva, porDia: c ? viPorDia(c.restam, agora) : null, hoje: await ctx.banco.usoHoje(dono, b.dia), viagens: ps.reduce((s, p) => s + Number(p.consultas || 0), 0) };
}
