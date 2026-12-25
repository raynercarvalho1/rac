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

/* o tipo pelos primeiros bytes: vale mais que o nome, que o Atalhos manda sem extensão ou com vários nomes juntos. null = formato sem assinatura (texto, planilha, documento): aí decide o nome */
export function tipoPeloConteudo(b: Uint8Array): string | null {
  const t = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && t(1, 3) === "PNG") return "image/png";
  if (t(0, 4) === "GIF8") return "image/gif";
  if (t(0, 5) === "%PDF-") return "application/pdf";
  if (t(0, 4) === "RIFF" && t(8, 4) === "WEBP") return "image/webp";
  if (t(4, 4) === "ftyp") { const m = t(8, 4); return /^(hei|hev|mif1|msf1)/.test(m) ? "image/heic" : m === "qt  " ? "video/quicktime" : /^(isom|iso[2-9]|mp4|avc1|M4V|MSNV)/.test(m) ? "video/mp4" : null; }
  return null;
}
const bytesDe = (b64: string) => { const s = atob(b64.replace(/-/g, "+").replace(/_/g, "/")), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
/* várias fotos sem "Repetir com Cada": o Atalhos junta tudo num campo só, um Base64 depois do outro (e um nome por linha). Só separa onde começa um arquivo reconhecido pelo conteúdo;
   Base64 de um arquivo só, quebrado em linhas curtas, continua sendo um arquivo */
export const CAP_ARQ_VARIOS = 20, CAP_ARQ_TOTAL = 40 * 1024 * 1024;
export function separarArquivos(a: unknown): Record<string, unknown>[] {
  const o = (a && typeof a === "object" ? a : {}) as Record<string, unknown>, nomes = String(o.nome ?? "").split(/[\r\n]+/).map((x) => x.trim()).filter(Boolean);
  const linhas = typeof o.base64 === "string" ? o.base64.split(/\s+/).filter(Boolean) : [];
  const comeca = (l: string) => { try { return !!tipoPeloConteudo(bytesDe(l.slice(0, 32))); } catch (_) { return false; } };
  /* um arquivo novo começa onde há assinatura E o anterior terminou: linha única longa, ou última linha mais curta que as outras (Base64 quebrado a cada 76) */
  const arq: string[][] = [];
  linhas.forEach((l, k) => {
    const at = arq[arq.length - 1], ant = linhas[k - 1];
    if (!at || (comeca(l) && (ant.length > 100 || ant.length < at[0].length))) arq.push([l]); else at.push(l);
  });
  if (arq.length < 2 || !comeca(arq[0][0])) return [nomes.length > 1 ? { ...o, nome: nomes[0] } : o];
  return arq.map((l, k) => ({ nome: nomes[k] ?? "arquivo-" + (k + 1), base64: l.join("") }));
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
  try { tipo = tipoPeloConteudo(bytesDe(b64.slice(0, 32))) ?? tipo; } catch (_) { /* decide pelo nome */ }
  if (!CAP_ARQ_TIPOS[tipo]) { const ext = String(o.nome ?? "").toLowerCase().split(".").pop() ?? ""; tipo = POR_EXT[ext] ?? tipo; }
  if (!CAP_ARQ_TIPOS[tipo]) return { ok: false, erro: "tipo" };
  let bytes: Uint8Array;
  try { bytes = bytesDe(b64); } catch (_) { return { ok: false, erro: "base64" }; }
  if (!bytes.length) return { ok: false, erro: "sem_arquivo" };
  if (bytes.length > CAP_ARQ_MAX) return { ok: false, erro: "grande" };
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
/* a identidade do arquivo pelo CONTEÚDO, igual à de Memórias (js/arquivos.js: SHA-256 da lista de SHA-256 das partes de 10 MiB; aqui nunca passa de uma parte) */
export async function hashArquivo(bytes: Uint8Array): Promise<string> {
  const sha = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b as BufferSource))].map((x) => x.toString(16).padStart(2, "0")).join("");
  return await sha(new TextEncoder().encode(await sha(bytes)));
}
/* o arquivo já estava no RAC (113, cap_repetido): nada foi guardado de novo, e a frase diz onde está */
const OBS_FORA = " A observação deste envio não foi acrescentada.";
export type JaGuardado = { onde?: string; id?: string; estado?: string };
export function fraseRepetido(foto: boolean, r: JaGuardado, texto: string): string {
  const onde = r.onde === "memorias" ? "em Memórias" : r.estado === "classificado" ? "na Caixa de entrada, em Encaminhados" : r.estado === "arquivado" ? "na Caixa de entrada, em Arquivados" : "na Caixa de entrada";
  return `${foto ? "Esta foto" : "Este arquivo"} já está ${onde}. Não guardei de novo.` + (texto.trim() ? OBS_FORA : "");
}
/* a frase de um envio com vários arquivos: quantos entraram, quantos com local, quantos já estavam no RAC e o que ficou de fora */
export function fraseVarios(leituras: (Record<string, unknown> | null)[], falhas: string[], repetidos = 0, texto = ""): string {
  const n = leituras.length, fotos = leituras.filter(Boolean), local = fotos.filter((l) => l!.lat != null).length, nome = fotos.length === n ? "foto" : "arquivo";
  const p = [n ? `${n} ${nome}${n > 1 ? "s" : ""} na Caixa de entrada` + (fotos.length ? local === fotos.length ? ", com local." : local ? `, ${local} com local.` : ", sem local. Para levar o local, toque em Opções na folha de compartilhar e ligue Localização." : ".") : ""];
  if (repetidos) p.push(`${repetidos} já ${repetidos > 1 ? "estavam" : "estava"} no RAC e não ${repetidos > 1 ? "entraram" : "entrou"} de novo.` + (!n && texto.trim() ? OBS_FORA : ""));
  if (falhas.length) p.push(`${falhas.length} não ${falhas.length > 1 ? "entraram" : "entrou"}: ${falhas[0]}`);
  return p.filter(Boolean).join(" ");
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
