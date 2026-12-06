// RAC Inbox · Lote 10: o endereço que o Gmail (Pub/Sub) e o Outlook (Graph) chamam quando chega e-mail (docs/inbox.md, "Lote 10"). PUBLICADA COM verify_jwt=false: quem chama não é o site
// (não há JWT do Supabase); a prova da origem é feita aqui (aviso.ts: clientState do Outlook, token OIDC do Google). Só lê duas tabelas privadas (inbox_cofre, migration 082) e chama
// inbox_cofre.disparar_rotina(), que pede a rotina de sincronização agora. Não lê e-mail, não lê credencial e não grava nada além do horário do disparo.
// Secrets (Edge Functions → Secrets; não são senhas): RAC_GMAIL_PUSH_CONTA (conta de serviço que assina o push do Pub/Sub) e, opcional, RAC_GMAIL_PUSH_AUDIENCIA (padrão: a URL do push).
import postgres from "npm:postgres@3.4.4";
import { atenderAviso, verificarOidc, type BancoAviso } from "./aviso.ts";

const CHAVES_GOOGLE = "https://www.googleapis.com/oauth2/v3/certs";
let chavesCache: { chaves: JsonWebKey[]; ate: number } | null = null;   // chaves PÚBLICAS do Google (nada secreto), 1 h por instância
async function chavesGoogle(): Promise<JsonWebKey[]> {
  if (chavesCache && chavesCache.ate > Date.now()) return chavesCache.chaves;
  const r = await fetch(CHAVES_GOOGLE, { redirect: "error", signal: AbortSignal.timeout(5000) });
  const j = await r.json() as { keys?: JsonWebKey[] };
  const chaves = Array.isArray(j.keys) ? j.keys : [];
  chavesCache = { chaves, ate: Date.now() + 3600_000 };
  return chaves;
}
const registrar = (e: { provedor: string; codigo: string; status: number }) => console.log(JSON.stringify({ rac_inbox_aviso: e }));   // só código fechado

Deno.serve(async (req) => {
  const url = new URL(req.url), base = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/+$/, "");
  const prov = url.searchParams.get("p") ?? "", cfg = { audienciaGmail: Deno.env.get("RAC_GMAIL_PUSH_AUDIENCIA") ?? base + "/functions/v1/rac-inbox-aviso?p=gmail", contaServicoGmail: Deno.env.get("RAC_GMAIL_PUSH_CONTA") ?? null };
  let sql: ReturnType<typeof postgres> | null = null;
  try {
    const teto = Number(req.headers.get("content-length") ?? 0);
    const corpo = teto > 65536 ? "" : await req.text();
    const conectar = () => (sql ??= postgres(Deno.env.get("SUPABASE_DB_URL") ?? "", { max: 1, prepare: false, idle_timeout: 5, connect_timeout: 5, onnotice: () => {}, debug: false }));
    const banco: BancoAviso = {
      async outlook(sub, hash) { const r = await conectar()`select conta_id from inbox_cofre.assinaturas where provedor = 'outlook' and externo_id = ${sub} and segredo_hash = ${hash}`; return r[0] ? String(r[0].conta_id) : null; },
      async gmail(end) { const r = await conectar()`select conta_id from inbox_cofre.assinaturas where provedor = 'gmail' and endereco = ${end} and expira_em > now() limit 1`; return r[0] ? String(r[0].conta_id) : null; },
      async renovar(conta) { await conectar()`update inbox_cofre.assinaturas set renovar = true where conta_id = ${conta}::uuid`; },
      async disparar() { const r = await conectar()`select inbox_cofre.disparar_rotina() as ok`; return r[0]?.ok === true; },
    };
    const resp = await atenderAviso({ metodo: req.method, consulta: url.searchParams, autorizacao: req.headers.get("authorization"), corpo: teto > 65536 ? "x".repeat(65537) : corpo },
      { banco, cfg, oidc: async (t) => cfg.contaServicoGmail ? await verificarOidc(t, await chavesGoogle(), { audiencia: cfg.audienciaGmail, conta: cfg.contaServicoGmail }, Math.floor(Date.now() / 1000)) : null });
    if (resp.codigo !== "validacao") registrar({ provedor: /^(gmail|outlook)$/.test(prov) ? prov : "outro", codigo: resp.codigo, status: resp.status });
    return new Response(resp.status === 204 ? null : resp.corpo, { status: resp.status, headers: resp.tipo ? { "Content-Type": resp.tipo, "Cache-Control": "no-store" } : { "Cache-Control": "no-store" } });
  } catch (_) {
    registrar({ provedor: /^(gmail|outlook)$/.test(prov) ? prov : "outro", codigo: "interno", status: 500 });
    return new Response(null, { status: 500 });   // o provedor tenta de novo; a rotina de 2 min cobre de qualquer jeito
  } finally {
    if (sql) { try { await (sql as ReturnType<typeof postgres>).end({ timeout: 2 }); } catch (_) { /* ignora */ } }
  }
});
