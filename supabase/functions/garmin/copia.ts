/* Cópia cifrada fora do Supabase (Lote 8 da excelência, 22/12/2026; docs/seguranca.md). O backup de domingo, já conferido, é cifrado aqui e vai para o Cloudflare R2.
   Cifra: AES-256-GCM com chave nova a cada cópia, embrulhada com a chave PÚBLICA do dono (RSA-OAEP-SHA-256). A chave privada nasce no navegador e nunca passa pelo servidor: nem o Supabase,
   nem a Cloudflare, nem esta função conseguem abrir uma cópia pronta. Formato do arquivo: uma linha JSON (cabeçalho, também autenticado pela cifra) + "\n" + os bytes cifrados do JSON em gzip.
   Quem abre: js/copia.js. Aqui não há tela nem banco. */
export type ChavePublica = { id: string; publica: JsonWebKey };
export type ConfigR2 = { conta: string; chave: string; segredo: string; balde: string };
const b64 = (b: ArrayBuffer | Uint8Array) => { const u = b instanceof Uint8Array ? b : new Uint8Array(b); let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s); };
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const bytes = (t: string) => new TextEncoder().encode(t);
export const sha256 = async (b: Uint8Array) => hex(await crypto.subtle.digest("SHA-256", b as BufferSource));

/* a impressão digital da chave: SHA-256 do módulo (n), 16 letras; o site calcula igual */
export async function idDaChave(publica: JsonWebKey): Promise<string> { return (await sha256(bytes(String(publica?.n ?? "")))).slice(0, 16); }
export async function chaveValida(v: unknown): Promise<ChavePublica | null> {
  const o = v as { id?: unknown; publica?: JsonWebKey } | null, p = o?.publica;
  if (!p || p.kty !== "RSA" || typeof p.n !== "string" || p.n.length < 500 || p.e !== "AQAB" || (p as { d?: string }).d) return null;
  return o!.id === await idDaChave(p) ? { id: o!.id as string, publica: p } : null;
}
async function gzip(b: Uint8Array): Promise<Uint8Array> { return new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()); }
async function selar(tipo: "copia" | "arquivo", dados: Uint8Array, ch: ChavePublica, criado: string): Promise<Uint8Array> {
  const pub = await crypto.subtle.importKey("jwk", { kty: "RSA", n: ch.publica.n, e: ch.publica.e, alg: "RSA-OAEP-256", ext: true }, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
  const crua = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const aes = await crypto.subtle.importKey("raw", crua, "AES-GCM", false, ["encrypt"]);
  const cab = bytes(JSON.stringify({ rac: tipo, v: 1, chave: ch.id, criado, ek: b64(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, pub, crua)), iv: b64(iv) }));
  crua.fill(0);
  const fechado = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: cab }, aes, dados as BufferSource));
  const out = new Uint8Array(cab.length + 1 + fechado.length); out.set(cab); out[cab.length] = 10; out.set(fechado, cab.length + 1);
  return out;
}
export const cifrar = async (texto: string, ch: ChavePublica, criado: string): Promise<Uint8Array> => await selar("copia", await gzip(bytes(texto)), ch, criado);
/* uma foto, um PDF ou uma parte de vídeo (.racarq, só no Drive): dentro da cifra vão uma linha JSON com o caminho verdadeiro + "\n" + os bytes. Sem gzip: esses formatos já vêm comprimidos */
export type MetaArquivo = { origem: string; caminho: string; parte: number; partes: number; tamanho: number; versao: string | null };
export async function cifrarArquivo(dados: Uint8Array, m: MetaArquivo, ch: ChavePublica, criado: string): Promise<Uint8Array> {
  const cab = bytes(JSON.stringify({ origem: m.origem, caminho: m.caminho, parte: m.parte, partes: m.partes, tamanho: m.tamanho, versao: m.versao, enviado: criado })), t = new Uint8Array(cab.length + 1 + dados.length);
  t.set(cab); t[cab.length] = 10; t.set(dados, cab.length + 1);
  return await selar("arquivo", t, ch, criado);
}

/* ---- R2 pela API S3 (assinatura SigV4), sem biblioteca ---- */
/* nomes próprios (COPIA_R2_*): os R2_* são das Memórias (função rac-arquivos) e os segredos valem para todas as funções. Só a conta é aproveitada do R2_ENDPOINT delas */
export function configR2(env: (k: string) => string | undefined): ConfigR2 | null {
  const v = (k: string) => (env(k) ?? "").trim(), daConta = /^https:\/\/([a-f0-9]{32})\.r2\.cloudflarestorage\.com(?:\/|$)/.exec(v("R2_ENDPOINT"))?.[1] ?? "";
  const c = { conta: v("COPIA_R2_ACCOUNT_ID") || daConta, chave: v("COPIA_R2_ACCESS_KEY_ID"), segredo: v("COPIA_R2_SECRET_ACCESS_KEY"), balde: v("COPIA_R2_BUCKET") || "rac-backup" };
  return /^[a-f0-9]{32}$/.test(c.conta) && c.chave.length >= 16 && c.segredo.length >= 32 && /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(c.balde) ? c : null;
}
const enc = (t: string) => encodeURIComponent(t).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
export async function assinar(o: { metodo: string; host: string; caminho: string; consulta?: Record<string, string>; cabecalhos?: Record<string, string>; corpoSha: string; quando: Date; regiao: string; chave: string; segredo: string }) {
  const t = o.quando.toISOString().replace(/[-:]|\.\d{3}/g, ""), dia = t.slice(0, 8);
  const H: Record<string, string> = { host: o.host, "x-amz-content-sha256": o.corpoSha, "x-amz-date": t };
  for (const [k, v] of Object.entries(o.cabecalhos ?? {})) H[k.toLowerCase()] = v.trim();
  const ks = Object.keys(H).sort(), assinados = ks.join(";"), consulta = Object.keys(o.consulta ?? {}).sort().map((k) => enc(k) + "=" + enc(o.consulta![k])).join("&");
  const caminho = o.caminho.split("/").map(enc).join("/");
  const pedido = [o.metodo, caminho, consulta, ks.map((k) => k + ":" + H[k] + "\n").join(""), assinados, o.corpoSha].join("\n");
  const escopo = `${dia}/${o.regiao}/s3/aws4_request`, texto = ["AWS4-HMAC-SHA256", t, escopo, await sha256(bytes(pedido))].join("\n");
  const mac = async (k: Uint8Array, d: string) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", k as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), bytes(d)));
  let k = bytes("AWS4" + o.segredo); for (const p of [dia, o.regiao, "s3", "aws4_request"]) k = await mac(k, p);
  const { host: _, ...semHost } = H;
  return { url: `https://${o.host}${caminho}${consulta ? "?" + consulta : ""}`, cabecalhos: { ...semHost, Authorization: `AWS4-HMAC-SHA256 Credential=${o.chave}/${escopo}, SignedHeaders=${assinados}, Signature=${hex((await mac(k, texto)).buffer as ArrayBuffer)}` } };
}
async function pedir(c: ConfigR2, metodo: string, nome: string, consulta?: Record<string, string>, corpo?: Uint8Array): Promise<Response> {
  const a = await assinar({ metodo, host: `${c.conta}.r2.cloudflarestorage.com`, caminho: `/${c.balde}${nome ? "/" + nome : ""}`, consulta, corpoSha: await sha256(corpo ?? new Uint8Array()), quando: new Date(), regiao: "auto", chave: c.chave, segredo: c.segredo });
  const r = await fetch(a.url, { method: metodo, headers: a.cabecalhos, body: corpo as BodyInit | undefined, redirect: "error", signal: AbortSignal.timeout(60_000) }).catch(() => { throw new Error("o R2 não respondeu"); });   /* o erro de rede traria o endereço com a conta */
  /* só o código: o corpo do erro do S3 repete a chave de acesso e a assinatura */
  if (!r.ok) { await r.body?.cancel(); throw new Error(`o R2 respondeu ${r.status}${r.status === 403 ? " (confira a chave e a permissão do token)" : r.status === 404 ? " (balde ou arquivo não encontrado)" : ""}`); }
  return r;
}
/* a data do backup e a hora do envio: repetir a cópia do mesmo dia nunca passa por cima de uma boa */
export const NOME_COPIA = /^\d{4}-\d{2}-\d{2}-\d{6}\.racbkp$/;
export const COPIAS_GUARDADAS = 26;   /* seis meses de domingos */
const pasta = (uid: string) => `rac/${uid}/`;
export async function listarR2(c: ConfigR2, uid: string): Promise<{ nome: string; tamanho: number }[]> {
  const x = await (await pedir(c, "GET", "", { "list-type": "2", prefix: pasta(uid), "max-keys": "1000" })).text(), out: { nome: string; tamanho: number }[] = [];
  for (const m of x.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
    const k = /<Key>([^<]*)<\/Key>/.exec(m[1])?.[1] ?? "", nome = k.startsWith(pasta(uid)) ? k.slice(pasta(uid).length) : "";
    if (NOME_COPIA.test(nome)) out.push({ nome, tamanho: Number(/<Size>(\d+)<\/Size>/.exec(m[1])?.[1]) || 0 });
  }
  return out.sort((a, b) => (a.nome < b.nome ? 1 : -1));
}
export async function baixarR2(c: ConfigR2, uid: string, nome: string): Promise<Uint8Array> {
  if (!NOME_COPIA.test(nome)) throw new Error("nome de cópia inválido");
  return new Uint8Array(await (await pedir(c, "GET", pasta(uid) + nome)).arrayBuffer());
}
/* cifra, envia, lê de volta e compara; só depois apaga as que passaram do limite. Falha ao apagar não desfaz a cópia */
export async function copiar(c: ConfigR2, ch: ChavePublica, uid: string, dia: string, texto: string): Promise<{ nome: string; tamanho: number; guardadas: number }> {
  const nome = `${dia}-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}.racbkp`; if (!NOME_COPIA.test(nome)) throw new Error("data da cópia inválida");
  const arq = await cifrar(texto, ch, new Date().toISOString());
  await (await pedir(c, "PUT", pasta(uid) + nome, undefined, arq)).body?.cancel();
  if (await sha256(await baixarR2(c, uid, nome)) !== await sha256(arq)) throw new Error("a cópia no R2 não bateu ao ler de volta");
  let l = await listarR2(c, uid);
  try { for (const v of l.slice(COPIAS_GUARDADAS)) await (await pedir(c, "DELETE", pasta(uid) + v.nome)).body?.cancel(); l = l.slice(0, COPIAS_GUARDADAS); } catch (_) { /* sobra uma cópia antiga: sem prejuízo */ }
  return { nome, tamanho: arq.length, guardadas: l.length };
}
