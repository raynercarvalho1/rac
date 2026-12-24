/* Arquivos pelo Atalhos do iPhone para a Caixa de entrada (Assistente, Entrega 5, 12/12/2026). Regras PURAS, testadas em tests/assistente_captura.test.mjs.
   O iOS não oferece "compartilhar com o site" (sem Web Share Target): o atalho "RAC guarda" recebe a foto ou o arquivo na folha de compartilhar, codifica em Base64
   e manda para a função garmin (x-rac-atalho, tipo captura, arquivo: {nome, tipo, base64}). Aqui só se confere: formato aceito pelo bucket "captura", tamanho e nome seguro. */
export const CAP_ARQ_MAX = 10 * 1024 * 1024;   /* 10 MB por arquivo (o pedido inteiro da função tem limite próprio) */
export const CAP_ARQ_TIPOS: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/heic": "heic", "image/heif": "heif", "image/webp": "webp", "image/gif": "gif",
  "application/pdf": "pdf", "text/plain": "txt", "text/csv": "csv", "video/mp4": "mp4", "video/quicktime": "mov",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
};
const POR_EXT: Record<string, string> = Object.fromEntries(Object.entries(CAP_ARQ_TIPOS).map(([t, e]) => [e, t]).concat([["jpeg", "image/jpeg"]]));

/* nome sem caminho, sem caractere de controle nem acento problemático, até 80 caracteres, sempre com a extensão do tipo */
export function nomeSeguro(nome: unknown, tipo: string): string {
  const ext = CAP_ARQ_TIPOS[tipo] ?? "bin";
  let n = String(nome ?? "").split(/[\\/]/).pop() ?? "";
  n = n.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._ -]+/g, "").replace(/\s+/g, "-").replace(/^[.-]+/, "").slice(0, 80);
  const base = n.replace(/\.[A-Za-z0-9]{1,5}$/, "") || "arquivo";
  return base.slice(0, 70) + "." + ext;
}

export type ArquivoAtalho = { ok: true; nome: string; tipo: string; bytes: Uint8Array } | { ok: false; erro: "sem_arquivo" | "tipo" | "grande" | "base64" };
export function arquivoAtalho(a: unknown): ArquivoAtalho {
  const o = (a && typeof a === "object" ? a : {}) as Record<string, unknown>;
  let b64 = typeof o.base64 === "string" ? o.base64 : "";
  if (!b64) return { ok: false, erro: "sem_arquivo" };
  const m = /^data:([^;,]+);base64,/.exec(b64); if (m) b64 = b64.slice(m[0].length);
  b64 = b64.replace(/\s+/g, "");
  if (b64.length > Math.ceil(CAP_ARQ_MAX / 3) * 4 + 8) return { ok: false, erro: "grande" };
  if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(b64)) return { ok: false, erro: "base64" };
  let tipo = String(o.tipo ?? m?.[1] ?? "").toLowerCase().trim();
  if (!CAP_ARQ_TIPOS[tipo]) { const ext = String(o.nome ?? "").toLowerCase().split(".").pop() ?? ""; tipo = POR_EXT[ext] ?? tipo; }
  if (!CAP_ARQ_TIPOS[tipo]) return { ok: false, erro: "tipo" };
  let bin: string;
  try { bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/")); } catch (_) { return { ok: false, erro: "base64" }; }
  if (!bin.length) return { ok: false, erro: "sem_arquivo" };
  if (bin.length > CAP_ARQ_MAX) return { ok: false, erro: "grande" };
  const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { ok: true, nome: nomeSeguro(o.nome, tipo), tipo, bytes };
}
/* o que o servidor já lê da foto ao chegar (data e ponto do EXIF): vai em captura_itens.leitura, para a Caixa abrir com tudo pronto. exif = memExif do núcleo (nucleo_exif.js) */
type Exif = { data: string | null; lat: number | null; lon: number | null } | null;
export function leituraFoto(tipo: string, bytes: Uint8Array, exif: (b: ArrayBuffer) => Exif): Record<string, unknown> | null {
  if (!tipo.startsWith("image/")) return null;
  let e: Exif = null; try { e = exif(bytes.slice(0, 262144).buffer as ArrayBuffer); } catch (_) { /* sem EXIF */ }
  return { v: 1, data: e?.data ?? null, lat: e?.lat ?? null, lon: e?.lon ?? null };
}
/* a frase que o atalho mostra: diz se a foto veio com data e local (o iPhone tira o local quando "Opções → Localização" está desligado ao compartilhar) */
export function fraseGuardado(nome: string, l: Record<string, unknown> | null): string {
  if (!l) return "Guardado na Caixa de entrada do RAC: " + nome;
  if (l.lat != null) return "Foto guardada na Caixa de entrada, com data e local.";
  return "Foto guardada na Caixa de entrada" + (l.data ? ", com data e sem local." : ", sem data nem local.") + " Para levar o local, toque em Opções na folha de compartilhar e ligue Localização.";
}
/* o aviso: nada do conteúdo aparece na tela bloqueada. Uma foto abre no item; várias abrem na Caixa (o aviso novo substitui o anterior pela tag) */
export function avisoGuardado(id: string, foto: boolean, recentes: number): { titulo: string; corpo: string; url: string; tag: string } {
  if (!foto) return { titulo: "Arquivo recebido", corpo: "Toque para ver o que fazer com ele.", url: "./#caixa/" + id, tag: "caixa-" + id };
  const varias = recentes > 1;
  return { titulo: varias ? recentes + " fotos recebidas" : "Foto recebida", corpo: "Toque para ver as opções.", url: varias ? "./#caixa" : "./#caixa/" + id, tag: "caixa-fotos" };
}
export const CAP_ARQ_MSG: Record<string, string> = {
  sem_arquivo: "Não recebi nenhum arquivo. No atalho, use \"Codificar em Base64\" na Entrada do atalho.",
  tipo: "Este tipo de arquivo não entra na Caixa (aceitos: fotos, PDF, texto, planilha, documento e vídeo).",
  grande: "O arquivo passa de 10 MB. Mande um menor ou guarde pelo site.",
  base64: "O arquivo chegou corrompido. Confira se o atalho usa \"Codificar em Base64\".",
};
