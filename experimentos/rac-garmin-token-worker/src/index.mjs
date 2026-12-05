// RAC · Worker que intermedeia SÓ o pedido de token da Garmin (Personal API). Criado em 05/12/2026: o endpoint de token respondia HTTP 500 para a chave
// do dono quando o pedido saía do Supabase; este Worker repete o MESMO pedido a partir da Cloudflare. Não guarda nada, não registra nada (observability desligada).
// Segurança:
//  - só aceita POST /token com um pedido ASSINADO pela função garmin (ECDSA P-256; a chave privada só existe no Supabase, em rac_segredos; a pública vai em GARMIN_RELAY_PUBLICA);
//  - a assinatura cobre "POST /token <segundos>" e vale 60 s (tolerância de relógio de 30 s para o futuro);
//  - a chave da Garmin vem no cabeçalho x-garmin-key (TLS, nunca em URL), é usada uma vez e NUNCA devolvida nem escrita em log;
//  - o destino é fixo no código: este Worker não é um proxy aberto.
export const VERSAO = "rac-garmin-token-worker@1";
export const DESTINO = "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token";
const JANELA_S = 60, FUTURO_S = 30;

const resp = (o, status) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const deB64u = (s) => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };

export async function assinaturaValida(env, ts, sig) {
  if (!/^\d{9,11}$/.test(ts || "") || !sig || sig.length > 200) return false;
  const agora = Math.floor(Date.now() / 1000), t = Number(ts);
  if (t < agora - JANELA_S || t > agora + FUTURO_S) return false;
  try {
    const pub = await crypto.subtle.importKey("jwk", JSON.parse(env.GARMIN_RELAY_PUBLICA), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, deB64u(sig), new TextEncoder().encode("POST /token " + ts));
  } catch (_) { return false; }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    /* qualquer coisa que não seja POST /token assinado é recusada do mesmo jeito (não revela se o Worker existe) */
    if (req.method !== "POST" || url.pathname !== "/token") return resp({ erro: "não autorizado" }, 401);
    if (!(await assinaturaValida(env, req.headers.get("x-rac-ts"), req.headers.get("x-rac-sig")))) return resp({ erro: "não autorizado" }, 401);
    const chave = (req.headers.get("x-garmin-key") || "").trim();
    if (!chave || chave.length > 400 || !/^[\x21-\x7e]+$/.test(chave)) return resp({ erro: "falta a chave da Garmin" }, 400);
    try {
      const r = await fetch(DESTINO, { method: "POST", headers: { Accept: "*/*", Authorization: "ApiKey " + chave } });
      if (!r.ok) return resp({ ok: false, status: r.status, versao: VERSAO }, 200);
      return resp({ ok: true, status: r.status, token: (await r.text()).trim(), versao: VERSAO }, 200);
    } catch (e) {
      return resp({ ok: false, status: 0, erro: "falha de rede até a Garmin", versao: VERSAO }, 200);
    }
  },
};
