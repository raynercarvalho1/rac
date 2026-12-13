// Minhas Finanças · função minhas-financas (docs/minhas-financas.md). Único arquivo da pasta com Deno e Supabase.
// Usuário: JWT conferido no Supabase (auth.getUser) e 2ª etapa como no banco (fator confirmado exige aal2). Banco: cliente do Supabase COM O JWT DO DONO,
// então toda leitura e gravação passa pela RLS da 091 (só o dono; a Fernanda e a chave de serviço não alcançam estas tabelas). Nenhuma service_role aqui.
// Provedor: Secrets PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET (valores nunca no repositório, no log nem na resposta). Sem eles, responde nao_configurado.
// Publicar: verify_jwt=true (o gateway exige um JWT; a autorização de verdade é feita aqui).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ErroMf, ERROS } from "./contrato.ts";
import { pluggy } from "./pluggy.ts";
import { atender, type Banco, type Filtro, type Linha, type Opc } from "./servico.ts";

const ORIGENS = ["https://raynercarvalho.com.br", "https://www.raynercarvalho.com.br", "https://raynercarvalho1.github.io"];
const origemPermitida = (o: string | null) => (o && (ORIGENS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) ? o : ORIGENS[0]);
const cabecalhos = (req: Request) => ({
  "Access-Control-Allow-Origin": origemPermitida(req.headers.get("Origin")), "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Content-Type": "application/json", "Cache-Control": "no-store",
});
const CORPO_MAX = 16384;
const registrar = (e: Record<string, unknown>) => console.log(JSON.stringify({ minhas_financas: e }));   // só operação, código e contagens
const payload = (jwt: string): Record<string, unknown> => { try { return JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch (_) { return {}; } };
const env = (k: string) => Deno.env.get(k);

/* o banco como o dono (PostgREST + RLS) */
function bancoDoUsuario(sb: SupabaseClient): Banco {
  const falhou = (error: { code?: string } | null) => { if (!error) return; throw new ErroMf(error.code === "23505" ? "duplicado" : "banco"); };
  // deno-lint-ignore no-explicit-any
  const aplicar = (q: any, f: Filtro, o?: Opc) => {
    for (const [k, v] of Object.entries(f)) q = v === null ? q.is(k, null) : q.eq(k, v);
    if (o?.em) q = q.in(o.em[0], o.em[1]);
    if (o?.desde) q = q.gte(o.desde[0], o.desde[1]);
    if (o?.ate) q = q.lte(o.ate[0], o.ate[1]);
    return q;
  };
  return {
    async listar(t, f, o) {
      const out: Linha[] = [];
      for (let de = 0; ; de += 1000) {
        let q = aplicar(sb.from(t).select("*"), f, o);
        if (o?.ordem) q = q.order(o.ordem[0], { ascending: o.ordem[1] });
        const ate = o?.limite ? Math.min(de + 999, o.limite - 1) : de + 999;
        const { data, error } = await q.range(de, ate);
        falhou(error);
        out.push(...(data ?? []));
        if ((data ?? []).length < 1000 || (o?.limite && out.length >= o.limite)) break;
      }
      return out;
    },
    async inserir(t, r) { const { data, error } = await sb.from(t).insert(r).select("*").single(); falhou(error); return data as Linha; },
    async inserirVarios(t, rs) { if (!rs.length) return 0; const { error } = await sb.from(t).insert(rs); falhou(error); return rs.length; },
    async atualizar(t, f, campos, o) { const { data, error } = await aplicar(sb.from(t).update(campos), f, o).select("id"); falhou(error); return (data ?? []).length; },
    async apagar(t, f) { const { data, error } = await aplicar(sb.from(t).delete(), f).select("id"); falhou(error); return (data ?? []).length; },
    async ehMembroDaCasa(uid) { const { data, error } = await sb.from("membros").select("membro").eq("membro", uid).limit(1); falhou(error); return (data ?? []).length > 0; },
  };
}

Deno.serve(async (req) => {
  const h = cabecalhos(req);
  const erro = (codigo: string) => new Response(JSON.stringify({ ok: false, erro: codigo }), { status: ERROS[codigo] ?? 500, headers: h });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return erro("metodo");
  try {
    if (Number(req.headers.get("content-length") ?? 0) > CORPO_MAX) return erro("muito_grande");
    const texto = await req.text();
    if (texto.length > CORPO_MAX) return erro("muito_grande");
    let corpo: unknown = null;
    try { corpo = JSON.parse(texto); } catch (_) { return erro("corpo_invalido"); }
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const url = env("SUPABASE_URL") ?? "", publica = env("SUPABASE_ANON_KEY") ?? env("SUPABASE_PUBLISHABLE_KEY") ?? "";
    let usuario: { id: string; mfaOk: boolean } | null = null, banco: Banco | null = null;
    if (jwt && url && publica) {
      const { data, error } = await createClient(url, publica, { auth: { persistSession: false } }).auth.getUser(jwt);
      if (!error && data.user) {
        const aal = String(payload(jwt).aal ?? "aal1");
        const comFator = ((data.user.factors ?? []) as Array<{ status?: string }>).some((f) => f?.status === "verified");
        usuario = { id: data.user.id, mfaOk: !comFator || aal === "aal2" };
        banco = bancoDoUsuario(createClient(url, publica, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: "Bearer " + jwt } } }));
      }
    }
    const r = await atender(corpo, { usuario, banco, provedor: pluggy(env, fetch), agora: () => new Date(), registrar });
    return new Response(JSON.stringify(r.corpo), { status: r.status, headers: h });
  } catch (_) {
    return erro("interno");   // código fixo: a exceção (que poderia conter dados) é descartada
  }
});
