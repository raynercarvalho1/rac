// RAC Inbox · Lote 10: AVISO INSTANTÂNEO do Gmail e do Outlook (docs/inbox.md, "Lote 10"). Lógica PURA (sem Deno, sem banco, sem rede): testada em tests/inbox_aviso_instantaneo.test.mjs.
// O provedor avisa "chegou e-mail" e esta função só faz UMA coisa: pede ao banco que dispare agora a rotina de sincronização (a mesma do pg_cron, que continua a cada 2 min como rede de segurança).
// Nada do aviso é confiado: o Outlook prova a origem pelo clientState (segredo aleatório por assinatura, guardado só como hash SHA-256); o Gmail (Pub/Sub) pelo token OIDC assinado pelo Google.
// O aviso não traz conteúdo de e-mail e nada dele é gravado; quem lê as mensagens continua sendo a rotina, pelo funil de sempre. Falha = código fechado; o corpo recebido nunca vai a log.

export interface BancoAviso {
  outlook(assinatura: string, segredoHash: string): Promise<string | null>;   // conta_id da assinatura do Outlook com este clientState, ou null
  gmail(endereco: string): Promise<string | null>;                            // conta_id do Gmail com aviso ativo para este endereço, ou null
  renovar(conta: string): Promise<void>;                                      // a assinatura precisa ser refeita na próxima rodada (aviso de ciclo de vida do Outlook)
  disparar(): Promise<boolean>;                                               // pede a rotina agora (o banco segura repetição em poucos segundos)
}
export interface ConfigAviso { audienciaGmail: string; contaServicoGmail: string | null }
export type Claims = Record<string, unknown>;
export interface Pedido { metodo: string; consulta: URLSearchParams; autorizacao: string | null; corpo: string }
export type Resposta = { status: number; corpo: string; tipo: "text/plain" | "application/json" | null; codigo: string };

export const CORPO_MAX = 65536;
const RE_TOKEN_VALIDACAO = /^[\x20-\x7e]{1,1024}$/;   // o eco do handshake da Graph: só texto visível e curto (a resposta é text/plain)
const RE_ASSINATURA = /^[A-Za-z0-9_.-]{1,200}$/, RE_ESTADO = /^[\x21-\x7e]{16,128}$/, RE_END = /^[^\s<>"@]{1,64}@[^\s<>"@]{1,185}$/;

const hex = (b: ArrayBuffer): string => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
export const hashSegredo = async (s: string): Promise<string> => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const b64urlBytes = (s: string): Uint8Array => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

/* ---- token OIDC do Pub/Sub (RS256, chaves públicas do Google): emissor, audiência, conta de serviço verificada e validade ---- */
export const EMISSORES_GOOGLE = ["https://accounts.google.com", "accounts.google.com"];
export async function verificarOidc(token: string, chaves: JsonWebKey[], cfg: { audiencia: string; conta: string }, agoraS: number): Promise<Claims | null> {
  const partes = token.split(".");
  if (partes.length !== 3 || token.length > 4096) return null;
  let cab: Claims | null, claims: Claims | null;
  try { cab = obj(JSON.parse(new TextDecoder().decode(b64urlBytes(partes[0])))); claims = obj(JSON.parse(new TextDecoder().decode(b64urlBytes(partes[1])))); } catch (_) { return null; }
  if (!cab || !claims || cab.alg !== "RS256" || typeof cab.kid !== "string") return null;
  const jwk = chaves.find((k) => (k as { kid?: string }).kid === cab!.kid && k.kty === "RSA");
  if (!jwk) return null;
  try {
    const k = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", k, b64urlBytes(partes[2]), new TextEncoder().encode(partes[0] + "." + partes[1])))) return null;
  } catch (_) { return null; }
  const exp = Number(claims.exp), iat = Number(claims.iat);
  if (!EMISSORES_GOOGLE.includes(String(claims.iss)) || claims.aud !== cfg.audiencia || claims.email !== cfg.conta || claims.email_verified !== true) return null;
  if (!Number.isFinite(exp) || exp < agoraS - 60 || !Number.isFinite(iat) || iat > agoraS + 300) return null;
  return claims;
}

const r = (status: number, codigo: string, corpo = "", tipo: Resposta["tipo"] = null): Resposta => ({ status, corpo, tipo, codigo });

/* ---- o atendimento: ?p=outlook (Graph) ou ?p=gmail (Pub/Sub). Só POST. ---- */
export async function atenderAviso(p: Pedido, d: { banco: BancoAviso; cfg: ConfigAviso; oidc: (token: string) => Promise<Claims | null> }): Promise<Resposta> {
  if (p.metodo !== "POST") return r(405, "metodo");
  const prov = p.consulta.get("p");
  if (prov === "outlook") {
    /* handshake da Graph ao criar a assinatura: devolve o token recebido, como texto puro, em até 10 s */
    const v = p.consulta.get("validationToken");
    if (v !== null) return RE_TOKEN_VALIDACAO.test(v) ? r(200, "validacao", v, "text/plain") : r(400, "validacao_invalida");
    if (p.corpo.length > CORPO_MAX) return r(413, "muito_grande");
    let j: Record<string, unknown> | null = null;
    try { j = obj(JSON.parse(p.corpo)); } catch (_) { return r(400, "corpo_invalido"); }
    const itens = Array.isArray(j?.value) ? (j!.value as unknown[]).slice(0, 50) : null;
    if (!itens) return r(400, "corpo_invalido");
    let validos = 0, renovar = 0;
    for (const it of itens) {
      const o = obj(it), sub = typeof o?.subscriptionId === "string" ? o.subscriptionId : "", est = typeof o?.clientState === "string" ? o.clientState : "";
      if (!RE_ASSINATURA.test(sub) || !RE_ESTADO.test(est)) continue;
      const conta = await d.banco.outlook(sub, await hashSegredo(est));
      if (!conta) continue;   // assinatura desconhecida ou segredo errado: ignorada (nada é disparado por ela)
      validos++;
      if (typeof o!.lifecycleEvent === "string") { renovar++; await d.banco.renovar(conta); }   // subscriptionRemoved, reauthorizationRequired, missed: a rotina refaz a assinatura
    }
    if (!validos) return r(202, "ignorado");   // 202 mesmo assim: a Graph não precisa insistir com o que nunca será aceito
    await d.banco.disparar();
    return r(202, renovar ? "ciclo_de_vida" : "disparado");
  }
  if (prov === "gmail") {
    if (!d.cfg.contaServicoGmail) return r(503, "gmail_nao_configurado");
    const tok = /^Bearer\s+([A-Za-z0-9._-]{20,4096})$/.exec(p.autorizacao ?? "")?.[1];
    if (!tok || !(await d.oidc(tok))) return r(401, "oidc_invalido");
    if (p.corpo.length > CORPO_MAX) return r(413, "muito_grande");
    let endereco = "";
    try {
      const m = obj(obj(JSON.parse(p.corpo))?.message), dados = typeof m?.data === "string" ? obj(JSON.parse(new TextDecoder().decode(b64urlBytes(m.data)))) : null;
      endereco = typeof dados?.emailAddress === "string" ? dados.emailAddress.trim().toLowerCase() : "";
    } catch (_) { return r(204, "corpo_invalido"); }   // 2xx: o Pub/Sub para de reenviar uma mensagem que nunca será válida
    if (!RE_END.test(endereco)) return r(204, "corpo_invalido");
    const conta = await d.banco.gmail(endereco);
    if (!conta) return r(204, "ignorado");
    await d.banco.disparar();
    return r(204, "disparado");
  }
  return r(404, "provedor_invalido");
}
