// Viagens: preço das passagens das viagens da casa (docs/viagens.md). Único arquivo da pasta que usa Deno e o Supabase; o resto é lógica pura e testada (tests/viagens_servidor.test.mjs).
// Duas entradas:
//   1) a rotina (pg_cron de hora em hora, 117), com a senha x-rac-rotina conferida no banco: { tipo: "rodada" };
//   2) a tela, com o login do dono ou da casa: { tipo: "consultar" | "detalhe" | "calendario" | "hotel", viagem }, { tipo: "previa", busca } (preços sem criar a viagem) { tipo: "feriados" } (lê os feriados que faltam dos destinos da casa) e { tipo: "cota" }. A viagem é lida com o login de quem pediu, então valem a RLS da casa e a trava "mfa".
// O Secret SERPAPI_API_KEY é o mesmo do Radar de Preços e nunca sai da função. A IA (parecer) é pedida só pela rotina, pela função rac-ia.
import { createClient } from "npm:@supabase/supabase-js@2";
import { chavePublica, chaveServidor } from "./chaves.ts";
import { erroDoBanco, registroDeErro } from "./diag.ts";
import { pushPara, type BancoPush, type Destinos } from "./push.ts";
import { buscarVoos, cota } from "./serpapi.ts";
import { calendario, consultarAgora, detalhar, feriados, hoteis, previa, rodada, usoCota, type Banco, type Ctx, type Destino, type Preco, type Viagem } from "./servico.ts";
import { VI_PLANO } from "./nucleo_viagens.js";

const ORIGENS = ["https://raynercarvalho.com.br", "https://www.raynercarvalho.com.br", "https://raynercarvalho1.github.io"];
const origemPermitida = (o: string | null) => (o && (ORIGENS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) ? o : ORIGENS[0]);
const cabecalhos = (req: Request) => ({
  "Access-Control-Allow-Origin": origemPermitida(req.headers.get("Origin")), "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-rac-rotina",
  "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Content-Type": "application/json",
});
const ambiente = (n: string) => Deno.env.get(n);
/* as colunas que a função precisa. O bilhete fica de fora de propósito: o localizador da reserva nunca chega aqui */
const COLUNAS = "id,dono,titulo,origem,destino,ida,volta,adultos,criancas,bebes,malas,alvo,pref,estado,menor_visto,avisado,pendente,parecer,detalhe";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Adm = ReturnType<typeof createClient>;
const ler = async <T>(p: PromiseLike<{ data: T | null; error: any }>, nome: string): Promise<T> => { const { data, error } = await p; if (error) throw erroDoBanco(nome, error); return (data ?? []) as T; };

function bancoSupabase(adm: Adm): Banco {
  return {
    viagens: (dono) => ler(adm.from("viagens").select(COLUNAS).eq("dono", dono).eq("estado", "ativa").order("ida").limit(50) as any, "viagens") as Promise<Viagem[]>,
    compradas: (dono, dia) => ler(adm.from("viagens").select(COLUNAS + ",feito:bilhete->feito").eq("dono", dono).eq("estado", "comprada").or("ida.gte." + dia + ",volta.gte." + dia).order("ida").limit(50) as any, "viagens(compradas)") as Promise<Viagem[]>,
    precos: (dono, desde, tipo) => ler((tipo ? adm.from("viagens_precos").select("id,viagem_id,em,chave,tipo,origem,consultas,estado,menor").eq("tipo", tipo) : adm.from("viagens_precos").select("id,viagem_id,em,chave,tipo,origem,consultas,estado,menor")).eq("dono", dono).gte("em", desde).order("em", { ascending: false }).limit(1000) as any, "viagens_precos") as Promise<Preco[]>,
    async ultimo(viagem, chave, tipo) { const l = await ler(adm.from("viagens_precos").select("*").eq("viagem_id", viagem).eq("chave", chave).eq("tipo", tipo).eq("estado", "ok").order("em", { ascending: false }).limit(1) as any, "viagens_precos(ultimo)") as Preco[]; return l[0] ?? null; },
    async previa(dono, chave, desde) { const l = await ler(adm.from("viagens_precos").select("*").eq("dono", dono).eq("chave", chave).eq("tipo", "previa").eq("estado", "ok").gte("em", desde).order("em", { ascending: false }).limit(1) as any, "viagens_precos(previa)") as Preco[]; return l[0] ?? null; },
    async adotar(id, v, jeito) { const l = await ler(adm.from("viagens_precos").update({ viagem_id: v.id, tipo: "grupo", jeito } as never).eq("id", id).eq("dono", v.dono).eq("tipo", "previa").select("id") as any, "viagens_precos(adotar)") as unknown[]; return l.length === 1; },
    destinos: (dono) => ler(adm.from("viagens_destinos").select("id,nome,origem,destino,adultos,criancas,bebes,avisado").eq("dono", dono).order("criado_em").order("id").limit(VI_PLANO.destinos) as any, "viagens_destinos") as Promise<Destino[]>,
    async marcarDestino(id, avisado) { const { error } = await adm.from("viagens_destinos").update({ avisado } as never).eq("id", id); if (error) throw erroDoBanco("viagens_destinos(marcar)", error); },
    async usoHoje(dono, dia) { const { data, error } = await adm.from("viagens_uso").select("consultas").eq("dono", dono).eq("dia", dia).maybeSingle(); if (error) throw erroDoBanco("viagens_uso", error); return Number((data as any)?.consultas ?? 0); },
    async reservar(p, l) { const { data, error } = await adm.rpc("viagens_reservar", { p_linha: p, p_restam: l.restam, p_lida: l.lida, p_reserva: VI_PLANO.reserva, p_teto: VI_PLANO.maxDiaManual } as never); if (error || !data) throw erroDoBanco("viagens_reservar", error); return data as { id?: string; erro?: string }; },
    async atual(id) { const { data, error } = await adm.from("viagens").select(COLUNAS).eq("id", id).maybeSingle(); if (error) throw erroDoBanco("viagens(atual)", error); return data as unknown as Viagem | null; },
    async fechar(id, c) { const { error } = await adm.from("viagens_precos").update(c as never).eq("id", id); if (error) throw erroDoBanco("viagens_precos(fechar)", error); },
    async mudar(v, c) {   // o trajeto, as datas e as pessoas no filtro: se mudaram a viagem durante a consulta, não grava nada na busca nova
      const q = adm.from("viagens").update(c as never).eq("id", v.id).eq("origem", "{" + v.origem.join(",") + "}").eq("destino", "{" + v.destino.join(",") + "}").eq("ida", v.ida).eq("adultos", v.adultos).eq("criancas", v.criancas).eq("bebes", v.bebes);
      const { error } = await (v.volta ? q.eq("volta", v.volta) : q.is("volta", null)); if (error) throw erroDoBanco("viagens(mudar)", error); },
  };
}
function bancoPush(adm: Adm): BancoPush {
  return {
    async vapid() { const { data, error } = await adm.from("rac_segredos").select("valor").eq("chave", "vapid").maybeSingle(); if (error) throw erroDoBanco("rac_segredos", error); return ((data as any)?.valor as never) ?? null; },
    async destinos(uid, cat, tipo, msg) {
      const { data, error } = await adm.rpc("notif_destinos", { p_uid: uid, p_cat: cat, p_tipo: tipo, p_titulo: msg.titulo, p_corpo: msg.corpo, p_url: msg.url ?? null } as never); if (error) throw erroDoBanco("notif_destinos", error);
      const o = (data ?? {}) as Destinos; return { registro: o.registro ?? null, status: o.status ?? "bloqueado", motivo: o.motivo ?? null, aparelhos: o.aparelhos ?? [] };
    },
    async entregue(registro, enviados) { await adm.rpc("notif_entregue", { p_registro: registro, p_entregues: enviados } as never); },
    async apagarInscricao(uid, id) { await adm.from("push_inscricoes").delete().eq("id", id).eq("user_id", uid); },
  };
}
function contexto(adm: Adm, senha?: string, comIA = false): Ctx {
  const chave = ambiente("SERPAPI_API_KEY") ?? "", push = bancoPush(adm);
  return {
    banco: bancoSupabase(adm), agora: () => Date.now(), buscar: (p, ms) => buscarVoos(p, chave, (u, i) => fetch(u, i), ms), cota: () => cota(chave, (u, i) => fetch(u, i)),
    async avisar(dono, tipo, m) { /* o dono e quem é da casa; o carteiro do banco (notif_destinos) aplica a preferência de cada um. Um destino que falha não derruba o outro */
      const ms = await ler(adm.from("membros").select("membro").eq("dono", dono) as any, "membros") as { membro: string }[], out: string[] = []; let falhas = 0;
      for (const uid of [dono, ...ms.map((x) => x.membro)]) { try { out.push(await pushPara(push, uid, m, "viagens", tipo)); } catch (e) { falhas++; console.error(JSON.stringify(registroDeErro("avisar", e))); } }
      if (!out.length && falhas) throw new Error("nenhum destino recebeu"); return out.join(" · ");
    },
    async rota(a, b) { const r = await fetch(ORIGENS[0] + "/dados/voos/rotas/" + a + ".json", { signal: AbortSignal.timeout(8000) }); if (!r.ok) return null; const j = await r.json(); return j?.pares?.[b] ?? null; },
    ia: senha && comIA ? async (dono, k, texto) => {
      const r = await fetch(ambiente("SUPABASE_URL") + "/functions/v1/rac-ia", { method: "POST", headers: { "Content-Type": "application/json", "x-rac-rotina": senha }, signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({ dono, pedido: { versao: 1, modulo: "viagens", acao: "viagens.parecer", idempotencia: k, entrada: { texto }, contexto: {} } }) });
      const j = await r.json().catch(() => null); if (!j?.ok || j.modo !== "REAL" || !j.resultado || !j.id) { console.error(JSON.stringify({ evento: "viagens_ia", codigo: String(j?.erro?.codigo ?? r.status).slice(0, 60) })); return null; }
      return { id: j.id, resultado: j.resultado };
    } : undefined,
  };
}

Deno.serve(async (req) => {
  const h = cabecalhos(req), json = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: h });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ ok: false, erro: "metodo" }, 405);
  let etapa = "inicio";
  try {
    const url = ambiente("SUPABASE_URL"); if (!url || !chaveServidor(ambiente)) throw new Error("ambiente incompleto");
    const adm = createClient(url, chaveServidor(ambiente), { auth: { persistSession: false } });
    const texto = await req.text(); if (texto.length > 5000) return json({ ok: false, erro: "muito_grande" }, 413);
    let corpo: Record<string, unknown>; try { corpo = JSON.parse(texto); } catch (_) { return json({ ok: false, erro: "entrada_invalida" }, 400); }
    if (!corpo || typeof corpo !== "object") return json({ ok: false, erro: "entrada_invalida" }, 400);

    const senha = req.headers.get("x-rac-rotina");
    if (senha !== null) {
      etapa = "rotina_senha"; const { data: ok, error } = await adm.rpc("rac_rotina_ok", { segredo: senha } as never); if (error) throw erroDoBanco("rac_rotina_ok", error);
      if (!senha || (ok as unknown) !== true) return json({ ok: false, erro: "nao_autenticado" }, 401);
      if (corpo.tipo !== "rodada") return json({ ok: false, erro: "entrada_invalida" }, 400);
      etapa = "rotina_donos"; const donos = [...new Set((await ler(adm.from("viagens").select("dono").in("estado", ["ativa", "comprada"]).limit(1000) as any, "viagens(donos)") as { dono: string }[]).concat(await ler(adm.from("viagens_destinos").select("dono").limit(1000) as any, "viagens_destinos(donos)") as { dono: string }[]).map((x) => x.dono))], resultado: Record<string, unknown> = {};
      for (const d of donos) {
        etapa = "rodada"; const { data: cfg } = await adm.from("ia_config").select("modo,acoes_reais").eq("dono", d).maybeSingle();
        const comIA = (cfg as any)?.modo === "REAL" && ((cfg as any)?.acoes_reais ?? []).includes("viagens.parecer");
        try { resultado[d.slice(0, 8)] = await rodada(d, contexto(adm, senha, comIA)); } catch (e) { console.error(JSON.stringify(registroDeErro("rodada", e))); resultado[d.slice(0, 8)] = { erro: "interno" }; }
      }
      return json({ ok: true, resultado });
    }

    etapa = "login"; const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, ""); if (!jwt) return json({ ok: false, erro: "nao_autenticado" }, 401);
    const eu = createClient(url, chavePublica(ambiente), { auth: { persistSession: false }, global: { headers: { Authorization: "Bearer " + jwt } } });
    const { data: u, error: eU } = await eu.auth.getUser(jwt); if (eU || !u?.user?.id) return json({ ok: false, erro: "nao_autenticado" }, 401);
    const { data: aal, error: eA } = await eu.rpc("rac_aal_ok"); if (eA) throw erroDoBanco("rac_aal_ok", eA); if ((aal as unknown) !== true) return json({ ok: false, erro: "mfa" }, 403);
    if (corpo.tipo === "cota" || corpo.tipo === "previa" || corpo.tipo === "feriados") {
      etapa = corpo.tipo; const { data: dono, error } = await eu.rpc("dono_da_casa"); if (error) throw erroDoBanco("dono_da_casa", error); if (!dono) return json({ ok: false, erro: "sem_permissao" }, 403);
      const d = dono as unknown as string; return json(corpo.tipo === "cota" ? await usoCota(d, contexto(adm)) : corpo.tipo === "feriados" ? await feriados(d, contexto(adm)) : await previa(d, corpo.busca, contexto(adm)));
    }
    if (typeof corpo.viagem !== "string" || !UUID.test(corpo.viagem) || !["consultar", "detalhe", "calendario", "hotel"].includes(corpo.tipo as string)) return json({ ok: false, erro: "entrada_invalida" }, 400);
    etapa = "viagem"; const { data: v, error: eV } = await eu.from("viagens").select(COLUNAS).eq("id", corpo.viagem).maybeSingle(); if (eV) throw erroDoBanco("viagens(minha)", eV); if (!v) return json({ ok: false, erro: "nao_encontrada" }, 404);
    etapa = String(corpo.tipo); const ctx = contexto(adm);
    const m = v as unknown as Viagem;
    return json(corpo.tipo === "consultar" ? await consultarAgora(m, ctx) : corpo.tipo === "detalhe" ? await detalhar(m, corpo.voo, ctx) : corpo.tipo === "calendario" ? await calendario(m, corpo.noites, ctx) : await hoteis(m, corpo.lugar, ctx));
  } catch (e) {
    console.error(JSON.stringify(registroDeErro(etapa, e)));
    return json({ ok: false, erro: "interno" }, 500);
  }
});
