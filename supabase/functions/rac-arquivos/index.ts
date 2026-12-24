// RAC Memórias · função rac-arquivos (docs/memorias.md): o site pede aqui autorizações TEMPORÁRIAS para enviar e ler arquivos no Cloudflare R2. Único arquivo da pasta com Deno, Supabase e Postgres.
// Usuário: JWT conferido no Supabase (auth.getUser) e 2ª etapa como no banco. Banco: conexão direta (SUPABASE_DB_URL) e, em cada chamada, uma transação com request.jwt.claims DO USUÁRIO,
// para auth.uid() e rac_pode_no_espaco valerem dentro das funções arq_* (074). R2: Secrets R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ENDPOINT (valores nunca no repositório nem em resposta).
// Diagnóstico (só servidor): cabeçalho x-rac-rotina com a senha da rotina (Vault, conferida por public.rac_rotina_ok) e {"operacao":"diagnostico_r2"} ou {"operacao":"gps_fotos","depois":<último id>} (lê o GPS das fotos já guardadas; responde só contagens).
// Publicar: verify_jwt=true (o gateway exige um JWT; a autorização de verdade é feita aqui).
import { createClient } from "npm:@supabase/supabase-js@2";
import postgres from "npm:postgres@3.4.4";
import { ehUuid, ERROS, VERSAO_FUNCAO } from "./contrato.ts";
import { atender, diagnosticoR2, gpsDasFotos, r2DoAmbiente, type Banco, type FotoSemPonto, type Linha } from "./servico.ts";
import { memExif } from "./nucleo_exif.js";

const ORIGENS = ["https://raynercarvalho.com.br", "https://www.raynercarvalho.com.br", "https://raynercarvalho1.github.io"];
const origemPermitida = (o: string | null) => (o && (ORIGENS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) ? o : ORIGENS[0]);
const cabecalhos = (req: Request) => ({
  "Access-Control-Allow-Origin": origemPermitida(req.headers.get("Origin")), "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Content-Type": "application/json", "Cache-Control": "no-store",
});
const CORPO_MAX = 262144;
const registrar = (e: Record<string, unknown>) => console.log(JSON.stringify({ rac_arquivos: e }));   // só operação e código
const payload = (jwt: string): Record<string, unknown> => { try { return JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch (_) { return {}; } };
const env = (k: string) => Deno.env.get(k);

/* o banco como o usuário: cada chamada é uma transação com os claims dele (auth.uid(), aal) */
function bancoDoUsuario(sql: ReturnType<typeof postgres>, claims: string): Banco {
  const q = async <T>(texto: string, params: unknown[]): Promise<T[]> => await sql.begin(async (tx) => {
    await tx.unsafe("select set_config('request.jwt.claims', $1, true)", [claims] as never[]);
    return await tx.unsafe(texto, params as never[]);
  }) as unknown as T[];
  return {
    async iniciar(p) {
      const r = await q<{ id: string; existente: boolean; upload_id: string | null }>("select * from public.arq_iniciar($1::uuid, $2, $3, $4, $5::bigint, $6, $7::timestamp, $8, $9::int, $10::int, $11::numeric)",
        [p.espaco_id, p.modulo, p.ext, p.tipo, p.tamanho, p.hash, p.capturado_em, p.origem_data, p.largura, p.altura, p.duracao]);
      return r[0];
    },
    async obter(ids) { return (await q<Linha>("select id, espaco_id, ext, tipo, tamanho::float8 as tamanho, estado, upload_id, excluido, criado_por from public.arq_obter($1::uuid[])", ["{" + ids.join(",") + "}"])); },
    async upload(id, up) { await q("select public.arq_upload($1::uuid, $2)", [id, up]); },
    async concluir(id, pessoas, momento) { await q("select public.arq_concluir($1::uuid, $2::text[], $3::uuid)", [id, "{" + pessoas.map((x) => '"' + x.replace(/["\\]/g, "") + '"').join(",") + "}", momento]); },
    async apagarLinha(id) { await q("select public.arq_apagar_linha($1::uuid)", [id]); },
    async vencidos(esp) { return await q("select * from public.arq_vencidos($1::uuid)", [esp]); },
    async exigirEditar(esp) { await q("select public.arq_exigir($1::uuid, 'editar')", [esp]); },
  };
}

Deno.serve(async (req) => {
  const h = cabecalhos(req);
  const erro = (codigo: string) => new Response(JSON.stringify({ ok: false, erro: codigo }), { status: ERROS[codigo] ?? 500, headers: h });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return erro("metodo");
  let sql: ReturnType<typeof postgres> | null = null;
  try {
    if (Number(req.headers.get("content-length") ?? 0) > CORPO_MAX) return erro("muito_grande");
    const texto = await req.text();
    if (texto.length > CORPO_MAX) return erro("muito_grande");
    let corpo: unknown = null;
    try { corpo = JSON.parse(texto); } catch (_) { return erro("corpo_invalido"); }
    const bd = env("SUPABASE_DB_URL");
    const conectar = () => (sql = postgres(bd!, { max: 1, prepare: false, idle_timeout: 5, connect_timeout: 10, onnotice: () => {}, debug: false }));

    /* diagnóstico do R2: só com a senha da rotina (mesma das outras rotinas do servidor) */
    const rotina = req.headers.get("x-rac-rotina");
    if (rotina) {
      const op = (corpo as Record<string, unknown>)?.operacao;
      if ((op !== "diagnostico_r2" && op !== "gps_fotos") || !bd) return erro("operacao_invalida");
      const s = conectar();
      const r = await s`select public.rac_rotina_ok(${rotina}::text) as ok`;
      if (r[0]?.ok !== true) { registrar({ operacao: op, codigo: "sem_login" }); return erro("sem_login"); }
      if (op === "gps_fotos") {
        const dep = (corpo as Record<string, unknown>).depois, depois = ehUuid(dep) ? dep : "00000000-0000-0000-0000-000000000000";
        const fotos = await s`select a.id::text as id, a.espaco_id::text as espaco_id, a.ext from public.arquivos a join public.mem_midias m on m.arquivo_id = a.id
          where a.estado = 'pronto' and a.tipo like 'image/%' and m.lat is null and a.id > ${depois}::uuid order by a.id limit 25` as unknown as FotoSemPonto[];
        const g = await gpsDasFotos({ cfg: r2DoAmbiente(env), http: fetch, agora: () => new Date(), fotos, exif: memExif,
          gravar: async (id, lat, lon) => { await s`update public.mem_midias set lat = ${lat}::numeric, lon = ${lon}::numeric where arquivo_id = ${id}::uuid and lat is null`; } });
        registrar({ operacao: op, codigo: "ok", lidas: g.lidas, com_ponto: g.com_ponto, falhas: g.falhas });
        return new Response(JSON.stringify({ ok: true, versao: VERSAO_FUNCAO, gps: g, fim: fotos.length < 25 }), { status: 200, headers: h });
      }
      const d = await diagnosticoR2(env, fetch as never, () => new Date());
      registrar({ operacao: "diagnostico_r2", codigo: "ok" });
      return new Response(JSON.stringify({ ok: true, versao: VERSAO_FUNCAO, diagnostico: d }), { status: 200, headers: h });
    }

    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const url = env("SUPABASE_URL") ?? "", publica = env("SUPABASE_ANON_KEY") ?? env("SUPABASE_PUBLISHABLE_KEY") ?? "";
    let usuario: { id: string; mfaOk: boolean } | null = null, aal = "aal1";
    if (jwt && url && publica) {
      const { data, error } = await createClient(url, publica, { auth: { persistSession: false } }).auth.getUser(jwt);
      if (!error && data.user) {
        aal = String(payload(jwt).aal ?? "aal1");
        const comFator = ((data.user.factors ?? []) as Array<{ status?: string }>).some((f) => f?.status === "verified");
        usuario = { id: data.user.id, mfaOk: !comFator || aal === "aal2" };
      }
    }
    if (usuario && !bd) return erro("banco_indisponivel");
    const banco = usuario ? bancoDoUsuario(conectar(), JSON.stringify({ sub: usuario.id, role: "authenticated", aal })) : null;
    const r = await atender(corpo, { usuario, banco, r2: r2DoAmbiente(env), http: fetch as never, agora: () => new Date(), registrar });
    return new Response(JSON.stringify(r.corpo), { status: r.status, headers: h });
  } catch (_) {
    return erro("interno");   // código fixo: a exceção (que poderia conter dados) é descartada
  } finally {
    if (sql) { try { await (sql as ReturnType<typeof postgres>).end({ timeout: 2 }); } catch (_) { /* ignora */ } }
  }
});
