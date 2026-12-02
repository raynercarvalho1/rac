// RAC Memórias · assinatura AWS Signature Version 4 para o Cloudflare R2 (API compatível com S3), só com crypto.subtle (sem pacote). Testes: tests/arquivos_r2.test.mjs (exemplos oficiais da AWS).
// O R2 usa região "auto", serviço "s3" e endereço por caminho: <endpoint>/<bucket>/<chave>. As credenciais vêm dos Secrets da função e nunca saem dela.
export type Cred = { id: string; segredo: string };
const te = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (t: string) => hex(await crypto.subtle.digest("SHA-256", te.encode(t)));
async function hmac(chave: ArrayBuffer | Uint8Array, t: string): Promise<ArrayBuffer> {
  const k = await crypto.subtle.importKey("raw", chave, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return await crypto.subtle.sign("HMAC", k, te.encode(t));
}
export const VAZIO_SHA = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
/* RFC 3986: só letras, números e - _ . ~ ficam; o resto vira %XX (UTF-8). Na chave a barra é mantida. */
const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
export const codificarChave = (k: string) => k.split("/").map(enc).join("/");
const carimbo = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const consultaCanonica = (q: Record<string, string>) => Object.keys(q).sort().map((k) => enc(k) + "=" + enc(q[k])).join("&");
async function chaveAssinatura(segredo: string, dia: string, regiao: string, servico: string) {
  return await hmac(await hmac(await hmac(await hmac(te.encode("AWS4" + segredo), dia), regiao), servico), "aws4_request");
}

type Bruto = { metodo: string; host: string; caminho: string; consulta?: Record<string, string>; agora: Date; cred: Cred; regiao?: string; servico?: string };

/* URL pré-assinada (assinatura na consulta; só o cabeçalho host é assinado; corpo UNSIGNED-PAYLOAD) */
export async function assinarUrlBruta(o: Bruto & { expiraS: number }): Promise<string> {
  const regiao = o.regiao ?? "auto", servico = o.servico ?? "s3", ts = carimbo(o.agora), dia = ts.slice(0, 8), escopo = `${dia}/${regiao}/${servico}/aws4_request`;
  const q: Record<string, string> = { ...(o.consulta ?? {}), "X-Amz-Algorithm": "AWS4-HMAC-SHA256", "X-Amz-Credential": `${o.cred.id}/${escopo}`, "X-Amz-Date": ts, "X-Amz-Expires": String(o.expiraS), "X-Amz-SignedHeaders": "host" };
  const canon = [o.metodo, o.caminho, consultaCanonica(q), `host:${o.host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const assinar = ["AWS4-HMAC-SHA256", ts, escopo, await sha256(canon)].join("\n");
  const sig = hex(await hmac(await chaveAssinatura(o.cred.segredo, dia, regiao, servico), assinar));
  return `https://${o.host}${o.caminho}?${consultaCanonica(q)}&X-Amz-Signature=${sig}`;
}

/* pedido assinado por cabeçalho (o servidor fala com o R2: criar/concluir/abortar multipart, listar partes, HEAD, DELETE) */
export async function pedidoAssinadoBruto(o: Bruto & { corpo?: string; extras?: Record<string, string> }): Promise<{ url: string; headers: Record<string, string> }> {
  const regiao = o.regiao ?? "auto", servico = o.servico ?? "s3", ts = carimbo(o.agora), dia = ts.slice(0, 8), escopo = `${dia}/${regiao}/${servico}/aws4_request`;
  const corpoSha = o.corpo ? await sha256(o.corpo) : VAZIO_SHA, q = o.consulta ?? {};
  const h: Record<string, string> = { host: o.host, "x-amz-content-sha256": corpoSha, "x-amz-date": ts };
  for (const [k, v] of Object.entries(o.extras ?? {})) h[k.toLowerCase()] = v;
  const nomes = Object.keys(h).sort(), assinados = nomes.join(";");
  const canon = [o.metodo, o.caminho, consultaCanonica(q), nomes.map((k) => `${k}:${String(h[k]).trim()}\n`).join(""), assinados, corpoSha].join("\n");
  const assinar = ["AWS4-HMAC-SHA256", ts, escopo, await sha256(canon)].join("\n");
  const sig = hex(await hmac(await chaveAssinatura(o.cred.segredo, dia, regiao, servico), assinar));
  const headers: Record<string, string> = { ...h, authorization: `AWS4-HMAC-SHA256 Credential=${o.cred.id}/${escopo}, SignedHeaders=${assinados}, Signature=${sig}` };
  delete headers.host;
  const qs = consultaCanonica(q);
  return { url: `https://${o.host}${o.caminho}${qs ? "?" + qs : ""}`, headers };
}

type R2 = { metodo: string; endpoint: string; bucket: string; chave: string; consulta?: Record<string, string>; agora: Date; cred: Cred };
const hostDe = (endpoint: string) => new URL(endpoint).host;
const caminhoDe = (bucket: string, chave: string) => "/" + enc(bucket) + "/" + codificarChave(chave);
export const assinarUrl = (o: R2 & { expiraS: number }) => assinarUrlBruta({ ...o, host: hostDe(o.endpoint), caminho: caminhoDe(o.bucket, o.chave) });
export const pedidoAssinado = (o: R2 & { corpo?: string; extras?: Record<string, string> }) => pedidoAssinadoBruto({ ...o, host: hostDe(o.endpoint), caminho: caminhoDe(o.bucket, o.chave) });

/* XML do multipart */
const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const xmlDes = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&apos;/g, "'").replace(/&amp;/g, "&");
export const xmlConcluir = (partes: { n: number; etag: string }[]) =>
  "<CompleteMultipartUpload>" + [...partes].sort((a, b) => a.n - b.n).map((p) => `<Part><PartNumber>${p.n}</PartNumber><ETag>${xmlEsc(/^".*"$/.test(p.etag) ? p.etag : `"${p.etag}"`)}</ETag></Part>`).join("") + "</CompleteMultipartUpload>";
export const lerUploadId = (xml: string) => { const m = /<UploadId>([^<]{1,1024})<\/UploadId>/.exec(xml || ""); return m ? xmlDes(m[1]) : null; };
export const lerPartes = (xml: string) => [...(xml || "").matchAll(/<Part>([\s\S]*?)<\/Part>/g)].map((m) => ({
  n: Number(/<PartNumber>(\d+)<\/PartNumber>/.exec(m[1])?.[1]), etag: xmlDes(/<ETag>([^<]*)<\/ETag>/.exec(m[1])?.[1] ?? ""), tamanho: Number(/<Size>(\d+)<\/Size>/.exec(m[1])?.[1] ?? 0),
})).filter((p) => p.n > 0);
