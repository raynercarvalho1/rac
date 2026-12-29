// Viagens: o que a função faz com o banco, a SerpApi, o aviso e a IA, tudo injetado (tests/viagens_servidor.test.mjs). As regras (faixas, avisos, plano de consultas) são as do núcleo.
import { VI_PLANO, viAviso, viAvisoTexto, viBrasilia, viCalChave, viCalCobre, viCalendario, viCalFaixa, viChave, viConferir, viDetalheDe, viDetalhes, viFaixa, viFalta, viFerAviso, viFerFila, viFerQuedas, viFerParte, viSobra, viGuardar, viHoteis, viLembretes, viLugar, viMelhores, viNoites, viPar, viParecerEntrada, viPendente, viPorDetalhe, viPorDia, viProxima, viSerieGoogle, viTrecho, viVendas, viVooId, viVoos } from "./nucleo_viagens.js";
import type { Params, Resposta } from "./serpapi.ts";

export type Viagem = {
  id: string; dono: string; titulo: string; origem: string[]; destino: string[]; ida: string; volta: string | null; adultos: number; criancas: number; bebes: number; malas: number;
  alvo: number | null; pref: Record<string, any>; estado: string; menor_visto: number | null; avisado: Record<string, any>; pendente: Record<string, any> | null; parecer: Record<string, any> | null; detalhe?: Record<string, any> | null; feito?: Record<string, any> | null;
};
export type Busca = Pick<Viagem, "origem" | "destino" | "ida" | "volta" | "adultos" | "criancas" | "bebes">;
export type Preco = { id: string; viagem_id: string | null; em: string; chave: string; tipo: string; origem: string; consultas: number; estado: string; menor: number | null; jeito?: number | null; aero_de?: string | null; aero_para?: string | null; opcoes?: any; serie?: any };
/* para onde a casa quer ir: o levantamento dos feriados lê cada um em cada feriado */
export type Destino = { id: string; nome: string; origem: string[]; destino: string[]; adultos: number; criancas: number; bebes: number; avisado?: Record<string, number> | null };
export type Limite = { restam: number; lida: string };                           // o que a SerpApi disse que resta, e quando
export type Banco = {
  viagens(dono: string): Promise<Viagem[]>;                                      // as ativas
  compradas(dono: string, dia: string): Promise<Viagem[]>;                       // as compradas que ainda não acabaram, com o que já foi marcado na lista (feito); nunca o localizador
  precos(dono: string, desde: string, tipo?: string): Promise<Preco[]>;                         // sem as listas de voos
  ultimo(viagem: string, chave: string, tipo: string): Promise<Preco | null>;    // a última leitura ok, inteira
  previa(dono: string, chave: string, desde: string): Promise<Preco | null>;     // a última prévia ok (sem viagem) desta mesma busca
  adotar(id: string, v: Viagem, jeito: number | null): Promise<boolean>;         // a prévia vira a primeira leitura da viagem; false = outra já levou
  destinos(dono: string): Promise<Destino[]>;                                    // os mais antigos primeiro
  marcarDestino(id: string, avisado: Record<string, number>): Promise<void>;      // o preço de referência de cada feriado (só o servidor escreve)
  usoHoje(dono: string, dia: string): Promise<number>;                           // buscas gastas no dia (não some quando a viagem é apagada)
  reservar(p: Record<string, unknown>, l: Limite): Promise<{ id?: string; erro?: string }>;   // confere o teto e a reserva e abre a linha, de uma vez (viagens_reservar, 116)
  atual(id: string): Promise<Viagem | null>;
  fechar(id: string, c: Record<string, unknown>): Promise<void>;
  mudar(v: Viagem, c: Record<string, unknown>): Promise<void>;                    // só as colunas do servidor, e só se a busca (trajeto, datas, pessoas) ainda for a mesma
};
export type Ctx = {
  banco: Banco; agora: () => number;
  buscar(p: Params, ms?: number): Promise<Resposta>; cota(): Promise<{ mes: number; restam: number } | null>;
  avisar(dono: string, tipo: "alvo" | "preco" | "checkin", m: { titulo: string; corpo: string; url?: string; tag?: string }): Promise<string>;   // dono e casa, cada um com a própria preferência
  rota(a: string, b: string): Promise<{ q: number[] } | null>;                    // percentis do ano (dados/voos/rotas)
  ia?(dono: string, chave: string, texto: string): Promise<{ id: string; resultado: any } | null>;
};
/* a chave leva um resumo da busca: mudou a data ou quem viaja no mesmo dia, o parecer é outro (a rac-ia recusa chave repetida) */
const resumoDe = (s: string) => { let n = 5381; for (const c of s) n = (n * 33 + c.charCodeAt(0)) >>> 0; return n.toString(36); };
const CHAVE_IA = (v: Viagem, dia: string) => "viagem-" + v.id.slice(0, 8) + "-" + resumoDe(viChave(v)) + "-" + dia;

export function parametros(v: Busca, tipo: string): Params {
  const p: Params = { departure_id: v.origem.join(","), arrival_id: v.destino.join(","), outbound_date: v.ida, type: v.volta ? 1 : 2, currency: "BRL", gl: "br", hl: "pt-br" };
  if (v.volta) p.return_date = v.volta;
  if (tipo === "historico") p.adults = 1;   // o Google só manda os ~60 dias de histórico na busca de 1 adulto (teste de 27/12/2026)
  else { p.adults = v.adultos; if (v.criancas) p.children = v.criancas; if (v.bebes) p.infants_on_lap = v.bebes; p.deep_search = true; }
  return p;
}
const linkGoogle = (j: any): string | null => { const u = String(j?.search_metadata?.google_flights_url ?? ""); return u.startsWith("https://www.google.com/travel/flights") && u.length < 1500 ? u : null; };

/* a porta de todas as buscas: abre a linha ANTES de chamar (se a função cair no meio, o crédito fica contado); se falhar, já fecha com o erro. Quem chamou fecha o que deu certo */
async function pedida(v: { id: string | null; dono: string; ida: string; volta: string | null }, tipo: string, chave: string, origem: string, p: Params, ctx: Ctx, lim: Limite, ms?: number) {
  const ab = await ctx.banco.reservar({ dono: v.dono, viagem_id: v.id, chave, tipo, origem, ida: v.ida, volta: v.volta }, lim); if (!ab.id) return { id: "", ok: false as const, codigo: ab.erro ?? "sem_cota", chave };
  const r = await ctx.buscar(p, ms);
  if (!r.ok) { await ctx.banco.fechar(ab.id, { estado: "erro", erro: (r.codigo + ": " + r.mensagem).slice(0, 200), consultas: r.cobradas }); return { id: ab.id, ok: false as const, codigo: r.codigo, chave }; }
  return { id: ab.id, ok: true as const, json: r.json, chave };
}
/* a busca de voos. Falta de resultado é "vazio", nunca preço */
async function consulta(v: Busca & { id: string | null; dono: string }, tipo: string, origem: string, ctx: Ctx, lim: Limite, extra: Params = {}, ms?: number) {
  const r = await pedida(v, tipo, viChave(v), origem, { ...parametros(v, tipo), ...extra }, ctx, lim, ms ?? (tipo === "detalhe" ? 40_000 : undefined));   // o detalhe encadeia 3 buscas: não pode passar do tempo da função
  return r.ok ? { ...r, voos: viVoos(r.json) as any[] } : r;
}

/* a leitura principal: preço do grupo, aviso e o menor já visto */
/* fica na lista guardada, mesmo caro: o voo que a pessoa tocou, o "do seu jeito" e os que já têm detalhe pago */
const manter = (v: Viagem, m: any, quer = "") => [quer, m.jeito && viVooId(m.jeito), ...(viDetalhes(v.detalhe) as any[]).map((d) => viVooId(d.ida))].filter(Boolean);
export async function lerGrupo(v: Viagem, origem: string, ctx: Ctx, lim: Limite, quer = "") {
  const antes = await ctx.banco.ultimo(v.id, viChave(v), "grupo"), c = await consulta(v, "grupo", origem, ctx, lim);
  if (!c.ok) return { ok: false, erro: c.codigo };
  const m = viMelhores(c.voos, v.pref);
  await ctx.banco.fechar(c.id, m.menor ? { estado: "ok", menor: m.menor.p, jeito: m.jeito?.p ?? null, aero_de: m.menor.de, aero_para: m.menor.para, opcoes: { voos: viGuardar(c.voos, manter(v, m, quer)), url: linkGoogle(c.json) } } : { estado: "vazio" });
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
  const c = await consulta(v, "historico", origem, ctx, lim, { departure_id: de, arrival_id: para }, 40_000); if (!c.ok) return { ok: false, erro: c.codigo };
  const serie = viSerieGoogle(c.json?.price_insights), menor = c.voos[0]?.p ?? null;
  await ctx.banco.fechar(c.id, serie.length || menor ? { estado: "ok", menor, aero_de: de, aero_para: para, serie: { dias: serie, nivel: c.json?.price_insights?.price_level ?? null, tipico: c.json?.price_insights?.typical_price_range ?? null } } : { estado: "vazio" });
  return { ok: true, dias: serie.length };
}
const gastas = (l: Preco[], dia: string, origem?: string) => l.filter((p) => viBrasilia(Date.parse(p.em)).dia === dia && (!origem || p.origem === origem)).reduce((s, p) => s + Number(p.consultas || 0), 0);

/* a rotina de hora em hora: o aviso guardado da madrugada, no máximo uma consulta e, se o preço mudou, o parecer do dia */
export async function rodada(dono: string, ctx: Ctx): Promise<Record<string, unknown>> {
  const agora = ctx.agora(), b = viBrasilia(agora), out: Record<string, unknown> = {};
  const lemb = await lembrar(dono, ctx).catch((e) => "falhou: " + String((e as Error)?.message ?? e).slice(0, 80)); if (lemb) out.lembretes = lemb;   // a falha aqui não pode parar o acompanhamento de preço
  let vs = (await ctx.banco.viagens(dono)).filter((v) => v.estado === "ativa" && v.ida > b.dia); out.viagens = vs.length; const ds = await ctx.banco.destinos(dono); if (!vs.length && !ds.length) return out;
  const ps = await ctx.banco.precos(dono, new Date(agora - 40 * 864e5).toISOString());
  for (const v of vs) if (v.pendente) {
    const u = await ctx.banco.ultimo(v.id, viChave(v), "grupo"), q = viPendente(v.pendente, u?.menor ?? null, agora); if (!q) continue;
    const muda: Record<string, unknown> = {}; if (q === "mandar") { const r = await mandar(v, v.pendente, v.pendente.texto, ctx, muda); out.guardado = r.texto; if (!r.ok) continue; } else muda.pendente = null;   // falhou: fica guardado e tenta na próxima rodada
    await ctx.banco.mudar(v, muda); Object.assign(v, muda);
  }
  const fs = ds.length ? await ctx.banco.precos(dono, new Date(agora - 120 * 864e5).toISOString(), "feriado") : [];
  const lida = new Date(ctx.agora()).toISOString(), c = await ctx.cota(); if (!c) { out.cota = "indisponível"; } else {
    /* os feriados têm a parte deles no dia e as viagens a delas: um não tira a vez do outro. Sem nada a ler nos feriados, o dia volta inteiro para as viagens */
    const porDia = viPorDia(c.restam, agora), hoje = gastas(ps, b.dia, "rotina"), f = ds.length ? (viFerFila(ds, fs, agora) as Item[])[0] : undefined, ja = gastas(fs, b.dia, "rotina"), parte = viFerParte(porDia, !!vs.length), separa = f ? Math.max(parte, ja) : ja;
    const p = viProxima(vs, ps, Math.max(0, porDia - separa), hoje - ja, agora) as { viagem: Viagem; tipo: string } | null;
    out.restam = c.restam; out.porDia = porDia;
    if (p) { const r: any = p.tipo === "historico" ? await lerHistorico(p.viagem, "rotina", ctx, { restam: c.restam, lida }) : await lerGrupo(p.viagem, "rotina", ctx, { restam: c.restam, lida }); delete r.json; delete r.voos; out.consulta = { tipo: p.tipo, ...r }; }
    else if (f && hoje < porDia && ja < Math.floor(parte * (b.hora + 1) / 24)) out.consulta = { tipo: "feriado", ...await lerFeriado(dono, f, "rotina", ctx, { restam: c.restam, lida }) };
  }
  if (ds.length && b.hora >= 7) { const r = await avisarQuedas(dono, ds, ctx).catch((e) => "falhou: " + String((e as Error)?.message ?? e).slice(0, 80)); if (r) out.queda = r; }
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
  let adotou = false;
  if (!u) {   // viu os preços no formulário e criou a viagem: aquela leitura vale, sem consultar de novo
    const p = await ctx.banco.previa(v.dono, chave, new Date(ctx.agora() - PREVIA_VALE).toISOString());
    if (p?.menor && await ctx.banco.adotar(p.id, v, (viMelhores(p.opcoes?.voos ?? [], v.pref) as any).jeito?.p ?? null)) { adotou = true; if (v.menor_visto == null) await ctx.banco.mudar(v, { menor_visto: p.menor }); }
  }
  const ja = (await ctx.banco.precos(v.dono, new Date(ctx.agora() - 3 * 6e4).toISOString())).some((p) => p.viagem_id === v.id && p.chave === chave && p.tipo === "grupo" && p.estado === "andamento"); if (ja) return { ok: true, recente: true, andamento: true };
  const h = await ctx.banco.ultimo(v.id, chave, "historico"), n = h || adotou ? 1 : 2; if (adotou && h) return { ok: true, adotou };
  const lim = await podeGastar(v.dono, n, ctx); if (typeof lim === "string") return adotou ? { ok: true, adotou } : { ok: false, erro: lim };
  if (adotou) { await lerHistorico(v, "manual", ctx, lim).catch(() => null); return { ok: true, adotou }; }
  const g: any = await lerGrupo(v, "manual", ctx, lim); if (!h && g.ok && !g.vazio && !g.mudou) await lerHistorico(v, "manual", ctx, lim).catch(() => null);   // um depois do outro: o histórico precisa saber qual par é o mais barato
  const r: any = { ...g }; delete r.json; delete r.voos; return r;
}
/* os preços de todas as companhias para uma busca que ainda não virou viagem: 1 consulta, e a mesma busca em 30 minutos não gasta outra */
const PREVIA_VALE = 30 * 6e4;
export function buscaDe(b: any): Busca | null {   // só o que a busca precisa, com tipos conferidos: nada além disso segue para o banco ou para a fonte
  if (!b || typeof b !== "object") return null; const n = (x: unknown) => (typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= 9 ? x : NaN), l = (x: unknown) => (Array.isArray(x) ? x.slice(0, 4).map(String) : []);
  const r = { origem: l(b.origem), destino: l(b.destino), ida: String(b.ida ?? ""), volta: b.volta ? String(b.volta) : null, adultos: n(b.adultos), criancas: n(b.criancas ?? 0), bebes: n(b.bebes ?? 0) };
  const dia = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + "T12:00:00Z")) && new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d;
  return Number.isNaN(r.adultos + r.criancas + r.bebes) || !dia(r.ida) || (r.volta && !dia(r.volta)) ? null : r;
}
export async function previa(dono: string, pedido: unknown, ctx: Ctx): Promise<Record<string, unknown>> {
  const b = buscaDe(pedido); if (!b || (viConferir(b, viBrasilia(ctx.agora()).dia) as string[]).length) return { ok: false, erro: "busca_invalida" };
  const chave = viChave(b), u = await ctx.banco.previa(dono, chave, new Date(ctx.agora() - PREVIA_VALE).toISOString()); if (u) return { ok: true, recente: true, chave, em: u.em, ...u.opcoes };
  const ja = (await ctx.banco.precos(dono, new Date(ctx.agora() - PREVIA_VALE).toISOString())).filter((p) => p.tipo === "previa" && p.chave === chave);   // a mesma busca em outro aparelho, ou que acabou de voltar vazia, não paga de novo
  if (ja.some((p) => p.estado === "andamento" && ctx.agora() - Date.parse(p.em) < 3 * 6e4)) return { ok: false, erro: "andamento" }; if (ja.some((p) => p.estado === "vazio")) return { ok: false, erro: "sem_voo" };
  const lim = await podeGastar(dono, 1, ctx); if (typeof lim === "string") return { ok: false, erro: lim };
  const em = new Date(ctx.agora()).toISOString(), c = await consulta({ ...b, id: null, dono }, "previa", "manual", ctx, lim); if (!c.ok) return { ok: false, erro: c.codigo };
  const m = c.voos[0], opcoes = { voos: viGuardar(c.voos), url: linkGoogle(c.json) };
  await ctx.banco.fechar(c.id, m ? { estado: "ok", menor: m.p, aero_de: m.de, aero_para: m.para, opcoes } : { estado: "vazio" });
  return m ? { ok: true, chave, em, ...opcoes } : { ok: false, erro: "sem_voo" };
}
/* ---------- feriados ---------- */
type Item = { busca: Busca; chave: string; novo: boolean };
/* um destino num feriado: 1 consulta. jeito = o mais barato que sai depois das 17h, porque a ida é na véspera da folga */
async function lerFeriado(dono: string, f: Item, origem: string, ctx: Ctx, lim: Limite): Promise<{ ok: boolean; erro?: string; menor?: number }> {
  const c = await consulta({ ...f.busca, id: null, dono }, "feriado", origem, ctx, lim); if (!c.ok) return { ok: false, erro: c.codigo };
  const m = c.voos[0], noite = c.voos.find((x) => String(x.sai) >= "17:00");
  await ctx.banco.fechar(c.id, m ? { estado: "ok", menor: m.p, jeito: noite?.p ?? null, aero_de: m.de, aero_para: m.para, opcoes: { voos: viGuardar(c.voos, noite ? [viVooId(noite)] : []), url: linkGoogle(c.json) } } : { estado: "vazio" });
  return m ? { ok: true, menor: m.p } : { ok: true };
}
/* a passagem de um feriado baixou 10% ou mais: das 7h em diante, um aviso por rodada, o da maior queda. A referência só baixa quando o aviso sai */
async function avisarQuedas(dono: string, ds: Destino[], ctx: Ctx): Promise<string | null> {
  const agora = ctx.agora(), r = viFerQuedas(ds, await ctx.banco.precos(dono, new Date(agora - 120 * 864e5).toISOString(), "feriado"), agora) as { refs: Record<string, Record<string, number>>; quedas: any[] }, x = r.quedas[0]; let out: string | null = null;
  if (x) try { out = await ctx.avisar(dono, "preco", viFerAviso(x) as any); r.refs[x.d.id] = { ...(r.refs[x.d.id] ?? x.d.avisado ?? {}), [x.chave]: x.p }; } catch (e) { out = "falhou: " + String((e as Error)?.message ?? e).slice(0, 80); }
  for (const id of Object.keys(r.refs)) await ctx.banco.marcarDestino(id, r.refs[id]); return out;
}
/* a tela pede de novo enquanto houver o que ler: até 3 feriados por vez, ao mesmo tempo, para caber no tempo da função. Só o que nunca foi lido; reler é da rotina */
export async function feriados(dono: string, ctx: Ctx): Promise<Record<string, unknown>> {
  const ds = await ctx.banco.destinos(dono), agora = ctx.agora(), fila = (viFerFila(ds, await ctx.banco.precos(dono, new Date(agora - 120 * 864e5).toISOString(), "feriado"), agora) as Item[]).filter((x) => x.novo); if (!fila.length) return { ok: true, feitos: 0, faltam: 0 };
  const cabe = VI_PLANO.maxDiaFeriados - await ctx.banco.usoHoje(dono, viBrasilia(agora).dia); if (cabe < 1) return { ok: false, erro: "limite_dia", faltam: fila.length };
  const lim = await podeGastar(dono, 1, ctx); if (typeof lim === "string") return { ok: false, erro: lim, faltam: fila.length };
  const tem = (await ctx.banco.viagens(dono)).some((v) => v.estado === "ativa" && v.ida > viBrasilia(agora).dia), sobra = tem ? viSobra(lim.restam, agora) as number : 3; if (sobra < 1) return { ok: false, erro: "guardadas", faltam: fila.length };
  const vez = fila.slice(0, Math.min(3, cabe, sobra)), r = await Promise.all(vez.map((f) => lerFeriado(dono, f, "manual", ctx, lim).catch(() => ({ ok: false, erro: "interno" } as { ok: boolean; erro?: string }))));
  const feitos = r.filter((x) => x.ok).length, erro = r.find((x) => !x.ok)?.erro; return feitos ? { ok: true, feitos, faltam: fila.length - feitos } : { ok: false, erro, faltam: fila.length };
}
/* a volta escolhida, quem vende e a bagagem do voo (3 consultas; só ida são 2). voo = os números do voo escolhido; sem ele, o mais barato */
export async function detalhar(v: Viagem, voo: unknown, ctx: Ctx): Promise<Record<string, unknown>> {
  if (vencida(v, ctx)) return { ok: false, erro: "encerrada" };
  const lim = await podeGastar(v.dono, v.volta ? 3 : 2, ctx); if (typeof lim === "string") return { ok: false, erro: lim };
  const quer = typeof voo === "string" ? voo : "", g: any = await lerGrupo(v, "manual", ctx, lim, quer); if (!g.ok) return { ok: false, erro: g.erro }; if (g.vazio) return { ok: false, erro: "sem_voo" }; if (g.mudou) return { ok: false, erro: "mudou" };
  const cru: any[] = [...(g.json.best_flights ?? []), ...(g.json.other_flights ?? [])], id = (x: any) => viVooId(viVoos({ best_flights: [x] })[0]);
  const ida = quer ? g.voos.find((x: any) => viVooId(x) === quer) : (viMelhores(g.voos, v.pref) as any).menor, f = ida && cru.find((x) => id(x) === viVooId(ida));
  if (!ida) return { ok: false, erro: "voo_sumiu" };   // nunca troca por outro calado: a tela mostra a lista nova e a pessoa escolhe
  let token = f?.booking_token, voltas: any[] = [], volta: any = null;
  if (v.volta) {
    if (!f?.departure_token) return { ok: false, erro: "sem_volta" };
    const c = await consulta(v, "detalhe", "manual", ctx, lim, { departure_token: f.departure_token }); if (!c.ok) return { ok: false, erro: c.codigo };
    await ctx.banco.fechar(c.id, c.voos.length ? { estado: "ok", menor: c.voos[0].p, opcoes: { voos: c.voos.slice(0, 10) } } : { estado: "vazio" }); if (!c.voos.length) return { ok: false, erro: "sem_volta" };
    voltas = c.voos.slice(0, 10); volta = c.voos.find((x) => !viFalta(x, v.pref, true).length) ?? c.voos[0];
    token = [...(c.json.best_flights ?? []), ...(c.json.other_flights ?? [])].find((x) => id(x) === viVooId(volta))?.booking_token;
  }
  /* o link de compra (até 12 mil letras por vendedor) fica na linha da consulta, não na viagem: a lista de viagens é lida inteira a toda hora */
  const antes = (await ctx.banco.atual(v.id))?.detalhe ?? null, velho = viDetalheDe(antes, ida) as any, serve = velho && viVooId(velho.volta) === viVooId(volta);
  /* se a última busca falhar, valem as tarifas de antes, com a data delas (só da mesma volta) */
  let vendas: any[] = serve ? velho.vendas ?? [] : [], leitura: string | null = serve ? velho.leitura ?? null : null, vendas_em: string | null = vendas.length ? velho.vendas_em ?? velho.em : null, novas = 0;
  const monta = () => viPorDetalhe(antes, { em: new Date(ctx.agora()).toISOString(), ida, volta, voltas, vendas, vendas_em, leitura, url: linkGoogle(g.json) }); await ctx.banco.mudar(v, { detalhe: monta() });   // a volta já fica guardada, mesmo se a próxima busca demorar demais
  if (token) {
    const c = await consulta(v, "detalhe", "manual", ctx, lim, { booking_token: token });
    if (c.ok) {
      const l = viVendas(c.json) as any[]; vendas = l.map(({ u, ...x }) => ({ ...x, link: !!u })); leitura = l.length ? c.id : null; vendas_em = l.length ? new Date(ctx.agora()).toISOString() : null; novas = l.length;
      await ctx.banco.fechar(c.id, l.length ? { estado: "ok", menor: l[0].p, opcoes: { links: l.map((x) => x.u) } } : { estado: "vazio" });
    }
  }
  await ctx.banco.mudar(v, { detalhe: monta() }); return { ok: true, voo: viVooId(ida), vendas: novas };
}
/* o mesmo pedido em outro aparelho (até 3 min) ou que acabou de voltar vazio não paga de novo */
async function jaPedida(v: Viagem, tipo: string, chave: string, ctx: Ctx, igual: (p: Preco) => boolean = () => true): Promise<string | null> {
  const l = (await ctx.banco.precos(v.dono, new Date(ctx.agora() - PREVIA_VALE).toISOString())).filter((p) => p.viagem_id === v.id && p.tipo === tipo && p.chave === chave);
  return l.some((p) => p.estado === "andamento" && ctx.agora() - Date.parse(p.em) < 3 * 6e4) ? "andamento" : l.some((p) => p.estado === "vazio" && igual(p)) ? "vazio" : null;
}
/* o calendário: o preço de cada dia de ida, com a mesma duração, numa consulta só. Usa o par de aeroportos do voo mais barato (a fonte não aceita mais de um de cada lado; prova real de 29/12/2026) */
export async function calendario(v: Viagem, noites: unknown, ctx: Ctx): Promise<Record<string, unknown>> {
  if (vencida(v, ctx)) return { ok: false, erro: "encerrada" };
  const n0 = viNoites(v) as number, n = v.volta ? (typeof noites === "number" && Number.isInteger(noites) ? noites : n0) : 0; if (v.volta && (n < 1 || n > 60 || Math.abs(n - n0) > 1)) return { ok: false, erro: "sem_calendario" };
  const g = await ctx.banco.ultimo(v.id, viChave(v), "grupo"), de = g?.aero_de ?? v.origem[0], para = g?.aero_para ?? v.destino[0], chave = viCalChave(v, de, para, n);
  const u = await ctx.banco.ultimo(v.id, chave, "calendario"); if (u && ctx.agora() - Date.parse(u.em) < 6 * 36e5 && viCalCobre(u.serie, v, viBrasilia(ctx.agora()).dia)) return { ok: true, recente: true };
  const f = viCalFaixa(v, viBrasilia(ctx.agora()).dia) as { de: string; ate: string }; if (f.ate <= f.de) return { ok: false, erro: "sem_calendario" };
  const ja = await jaPedida(v, "calendario", chave, ctx, (p) => p.serie?.de === f.de); if (ja) return { ok: false, erro: ja === "vazio" ? "sem_calendario" : ja };
  const lim = await podeGastar(v.dono, 1, ctx); if (typeof lim === "string") return { ok: false, erro: lim };
  const p: Params = { engine: "google_flights_calendar", departure_id: de, arrival_id: para, type: v.volta ? 1 : 2, date_range_start: f.de, date_range_end: f.ate, adults: v.adultos, currency: "BRL", gl: "br", hl: "pt-br" };
  if (v.volta) p.round_trip_days = n; if (v.criancas) p.children = v.criancas; if (v.bebes) p.infants_on_lap = v.bebes;
  const c = await pedida(v, "calendario", chave, "manual", p, ctx, lim); if (!c.ok) return { ok: false, erro: c.codigo };
  const dias = viCalendario(c.json) as [string, number, string | null][], menor = dias.length ? Math.min(...dias.map((x) => x[1])) : null;
  await ctx.banco.fechar(c.id, menor ? { estado: "ok", menor, aero_de: de, aero_para: para, serie: { dias, noites: n, de: f.de, ate: f.ate } } : { estado: "vazio", serie: { dias: [], de: f.de, ate: f.ate } });
  return menor ? { ok: true, dias: dias.length } : { ok: false, erro: "sem_calendario" };
}
/* hotéis nas datas da viagem (também depois de comprar as passagens): 1 consulta. Sai do RAC só a cidade ou o bairro, as datas e quantas pessoas; bebê conta como 1 ano e criança como 8 */
export async function hoteis(v: Viagem, onde: unknown, ctx: Ctx): Promise<Record<string, unknown>> {
  const lugar = viLugar(onde) as string | null; if (!lugar) return { ok: false, erro: "lugar_invalido" };
  if (v.ida < viBrasilia(ctx.agora()).dia || v.estado === "arquivada") return { ok: false, erro: "encerrada" }; if (!v.volta || (viNoites(v) as number) < 1) return { ok: false, erro: "sem_noites" };
  const chave = viChave(v) + "|H", u = await ctx.banco.ultimo(v.id, chave, "hotel"); if (u && u.opcoes?.lugar === lugar && ctx.agora() - Date.parse(u.em) < PREVIA_VALE) return { ok: true, recente: true };
  const ja = await jaPedida(v, "hotel", chave, ctx, (p) => p.opcoes?.lugar === lugar); if (ja) return { ok: false, erro: ja === "vazio" ? "sem_hotel" : ja };
  const lim = await podeGastar(v.dono, 1, ctx); if (typeof lim === "string") return { ok: false, erro: lim };
  const idades = [...Array(Number(v.criancas) || 0).fill(8), ...Array(Number(v.bebes) || 0).fill(1)];
  const p: Params = { engine: "google_hotels", q: "hotéis em " + lugar, check_in_date: v.ida, check_out_date: v.volta, adults: v.adultos, currency: "BRL", gl: "br", hl: "pt-br" }; if (idades.length) { p.children = idades.length; p.children_ages = idades.join(","); }
  const c = await pedida(v, "hotel", chave, "manual", p, ctx, lim); if (!c.ok) return { ok: false, erro: c.codigo };
  const l = viHoteis(c.json) as any[], url = String(c.json?.search_metadata?.google_hotels_url ?? "");
  await ctx.banco.fechar(c.id, l.length ? { estado: "ok", menor: l[0].t, opcoes: { lugar, hoteis: l, url: url.startsWith("https://www.google.com/travel/") && url.length < 1500 ? url : null } } : { estado: "vazio", opcoes: { lugar } });
  return l.length ? { ok: true, hoteis: l.length } : { ok: false, erro: "sem_hotel" };
}
/* depois da compra: check-in aberto e véspera. Não consulta preço nem gasta nada; o que falhou tenta na próxima hora */
async function lembrar(dono: string, ctx: Ctx): Promise<number> {
  const agora = ctx.agora(); let n = 0;
  for (const v of await ctx.banco.compradas(dono, viBrasilia(agora).dia)) for (const l of viLembretes(v, agora, v.feito ?? {}) as any[]) {
    try { await ctx.avisar(v.dono, "checkin", { titulo: l.titulo, corpo: l.corpo, url: l.url, tag: l.tag }); } catch (_) { continue; }
    v.avisado = { ...(v.avisado ?? {}), viagem: { ...(v.avisado?.viagem ?? {}), [l.k]: l.marca } }; await ctx.banco.mudar(v, { avisado: v.avisado }); n++;
  }
  return n;
}
export async function usoCota(dono: string, ctx: Ctx): Promise<Record<string, unknown>> {
  const agora = ctx.agora(), b = viBrasilia(agora), c = await ctx.cota(), ps = await ctx.banco.precos(dono, b.mes + "-01T03:00:00Z");
  return { ok: true, mes: c?.mes ?? null, restam: c?.restam ?? null, reserva: VI_PLANO.reserva, porDia: c ? viPorDia(c.restam, agora) : null, hoje: await ctx.banco.usoHoje(dono, b.dia), viagens: ps.reduce((s, p) => s + Number(p.consultas || 0), 0) };
}
