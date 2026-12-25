/* Arquivos pelo Atalhos do iPhone para a Caixa de entrada (Assistente, Entrega 5, 12/12/2026). Regras PURAS, testadas em tests/assistente_captura.test.mjs.
   O iOS não oferece "compartilhar com o site" (sem Web Share Target): o atalho "RAC guarda" recebe a foto ou o arquivo na folha de compartilhar, codifica em Base64
   e manda para a função garmin (x-rac-atalho, tipo captura, arquivo: {nome, tipo, base64}). Aqui só se confere: formato aceito pelo bucket "captura", tamanho e nome seguro.
   O envio é lido AOS POUCOS (25/12/2026): cada arquivo sai do Base64 e é guardado assim que termina, sem o pedido inteiro na memória da função (256 MB). */
export const CAP_ARQ_MAX = 25 * 1024 * 1024;   /* por arquivo, pela memória da função (o bucket aceita 50) */
export const CAP_ARQ_TOTAL = 150 * 1024 * 1024, CAP_ARQ_PRAZO = 110e3;   /* por envio, sem limite de quantidade: a plataforma encerra a função com 2 s de processamento ou 150 s de relógio; aqui se para antes, com o que já chegou guardado */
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
const comeca = (l: string) => { try { return !!tipoPeloConteudo(bytesDe(l.slice(0, 32))); } catch (_) { return false; } };

/* um arquivo já fora do Base64, em pedaços de 10 MiB (as mesmas partes do hash de Memórias) */
export type ArquivoLido = { pedacos: Uint8Array[]; tamanho: number; tipo: string; erro: "grande" | "base64" | null };
const PEDACO = 10 * 1024 * 1024, ESPACO = -1, IGUAL = -2, BARRA = -3, RUIM = -4;
const TAB = new Int8Array(256).fill(RUIM);
"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".split("").forEach((c, i) => { TAB[c.charCodeAt(0)] = i; });
TAB[45] = 62; TAB[95] = 63; TAB[61] = IGUAL; TAB[92] = BARRA; for (const c of [9, 10, 12, 13, 32]) TAB[c] = ESPACO;

const INICIOS = ["/9j/", "iVBO", "R0lG", "JVBE", "UklG", "AAAA"];   /* o Base64 das assinaturas de tipoPeloConteudo */
const LETRAS = new Set(INICIOS.map((x) => x.charCodeAt(0)));
/* o começo de linha "l" é um arquivo novo, sendo "fim" os últimos bytes do anterior? */
function emenda(l: string, fim: Uint8Array, tipo: string | null): boolean {
  try {
    const b = bytesDe(l.slice(0, 32)), novo = tipoPeloConteudo(b), txt = (x: Uint8Array) => String.fromCharCode(...x); if (!novo) return false;
    if (novo === "image/jpeg" && !/^(Exif|JFIF)/.test(txt(b.subarray(6, 10)))) return false;
    return tipo === "image/jpeg" ? fim[fim.length - 2] === 0xff && fim[fim.length - 1] === 0xd9 : tipo === "application/pdf" ? txt(fim).includes("%%EOF") : true;
  } catch (_) { return false; }
}

/* tira os arquivos do texto Base64 que chega em partes (com as fugas do JSON: \/ e \n). Várias fotos sem "Repetir com Cada": o Atalhos junta tudo num campo só, um Base64 depois do outro.
   Um arquivo novo começa onde há assinatura conhecida E o anterior terminou: linha única longa, "=", ou última linha mais curta que as outras (Base64 quebrado a cada 76).
   Se a última linha fechou certinho nas 76, decide o conteúdo (emenda): miniatura dentro de uma foto não pode virar arquivo.
   Se o primeiro não tem assinatura (texto, planilha), nada se separa: é um arquivo só */
class Separador {
  prontos: ArquivoLido[] = [];
  private atual: ArquivoLido | null = null; private separa = false;
  private buf = new Uint8Array(0); private o = 0; private acc = 0; private q = 0; private fim = false;
  private linha = 0; private anterior = 0; private primeira = 0;   /* tamanho da linha corrente, da última e da primeira do arquivo */
  private tipoAtual: string | null = null; private duvida = false;   /* a linha anterior veio cheia: só separa com prova */
  private cab: string | null = null;   /* começo de linha que pode ser um arquivo novo: junta até 128 letras antes de decidir */
  private fuga = ""; private segue = false;
  escrever(b: Uint8Array, i: number, n: number) {
    while (i < n) {
      if (this.fuga) { i = this.escape(b, i, n); continue; }
      if (this.cab !== null || (!this.linha && !this.segue) || !this.atual || this.atual.erro || this.fim) {
        const c = b[i++]; if (TAB[c] === BARRA) this.fuga = "\\"; else this.letra(c); continue;
      }
      /* o caminho rápido: o miolo de uma linha */
      const de = i; let acc = this.acc, q = this.q, o = this.o, buf = this.buf, v = 0;
      while (i < n && (v = TAB[b[i]]) >= 0) {
        acc = (acc << 6) | v; i++;
        if (++q === 4) {
          if (o + 3 > buf.length) { this.o = o; this.byte(acc >> 16); this.byte(acc >> 8); this.byte(acc); o = this.o; buf = this.buf; if (this.atual.erro) break; }
          else { buf[o] = acc >> 16; buf[o + 1] = acc >> 8; buf[o + 2] = acc; o += 3; }
          acc = 0; q = 0;
        }
      }
      this.acc = acc; this.q = q; this.o = o; this.linha += i - de; this.segue = false;
      if (i + 12 < n && b[i] === 92 && !this.atual.erro) {   /* atalhos para o comum: a barra com fuga e a quebra de uma linha cheia que não começa como arquivo novo */
        if (b[i + 1] === 47) { this.valor(47); this.linha++; i += 2; continue; }
        if (this.linha === this.primeira) {
          let j = i; while (j < i + 4 && b[j] === 92 && (b[j + 1] === 114 || b[j + 1] === 110)) j += 2;
          if (j > i && TAB[b[j]] >= 0 && !LETRAS.has(b[j])) { this.anterior = this.linha; this.linha = 0; this.segue = true; i = j; continue; }
        }
      }
      if (i < n && !this.atual.erro) { const c = b[i++]; if (TAB[c] === BARRA) this.fuga = "\\"; else this.letra(c); }
    }
  }
  private escape(b: Uint8Array, i: number, n: number): number {
    this.fuga += String.fromCharCode(b[i++]);
    if (this.fuga[1] === "u") { if (this.fuga.length < 6) return i; const c = parseInt(this.fuga.slice(2), 16); this.fuga = ""; this.letra(c < 256 ? c : 0); return i; }
    const c = this.fuga[1]; this.fuga = ""; this.letra("nrtfb".includes(c) ? 10 : c.charCodeAt(0)); return i;
  }
  private letra(c: number) {
    if (TAB[c] === ESPACO) { if (this.cab !== null) this.decidir(); if (this.linha) { if (!this.primeira) this.primeira = this.linha; this.anterior = this.linha; this.linha = 0; } return; }
    if (!this.linha++ && (!this.atual || this.separa)) { this.cab = ""; this.duvida = !!this.atual && !this.fim && this.anterior <= 100 && this.anterior >= this.primeira; }
    if (this.cab === null) { this.valor(c); return; }
    this.cab += String.fromCharCode(c); if (this.cab.length === 128 || (this.duvida && this.cab.length === 4 && !INICIOS.includes(this.cab))) this.decidir();
  }
  private decidir() {
    let l = this.cab!, tipo = ""; this.cab = null;
    if (!this.atual) { const m = /^data:([^;,]+);base64,/.exec(l); if (m) { tipo = m[1]; l = l.slice(m[0].length); } }
    const novo = this.duvida ? !this.q && emenda(l, this.buf.subarray(Math.max(0, this.o - 16), this.o), this.tipoAtual) : comeca(l);
    if (!this.atual || novo) { if (this.atual) this.fechar(); else this.separa = novo; this.atual = { pedacos: [], tamanho: 0, tipo, erro: null }; this.primeira = 0; this.duvida = false; try { this.tipoAtual = tipoPeloConteudo(bytesDe(l.slice(0, 32))); } catch (_) { this.tipoAtual = null; } }
    for (let k = 0; k < l.length; k++) this.valor(l.charCodeAt(k));
  }
  private valor(c: number) {
    const v = TAB[c], a = this.atual!; if (a.erro) return;
    if (v === IGUAL) { this.fim = true; return; }
    if (v < 0 || this.fim) { a.erro = "base64"; this.soltar(); return; }
    this.acc = (this.acc << 6) | v; if (++this.q === 4) { const x = this.acc; this.acc = this.q = 0; this.byte(x >> 16); this.byte(x >> 8); this.byte(x); }
  }
  private byte(x: number) {
    const a = this.atual!; if (a.erro) return;
    if (this.o === this.buf.length) {
      if (this.o === PEDACO) { a.pedacos.push(this.buf); a.tamanho += this.o; this.buf = new Uint8Array(0); this.o = 0; }
      if (a.tamanho + this.o >= CAP_ARQ_MAX) { a.erro = "grande"; this.soltar(); return; }
      const m = new Uint8Array(Math.min(PEDACO, CAP_ARQ_MAX - a.tamanho, Math.max(262144, this.buf.length * 2))); m.set(this.buf); this.buf = m;
    }
    this.buf[this.o++] = x;
  }
  private soltar() { this.atual!.pedacos = []; this.buf = new Uint8Array(0); this.o = 0; }
  private fechar() {
    const a = this.atual!;
    if (!a.erro && this.q === 1) { a.erro = "base64"; this.soltar(); }
    if (!a.erro && this.q) { const x = this.acc << (6 * (4 - this.q)), q = this.q; this.byte(x >> 16); if (q === 3) this.byte(x >> 8); }
    if (this.o) { a.pedacos.push(this.buf.subarray(0, this.o)); a.tamanho += this.o; }
    this.buf = new Uint8Array(0); this.o = this.acc = this.q = 0; this.fim = false; this.atual = null; this.prontos.push(a);
  }
  /* Base64 em linhas curtas custa mais processamento: cabe dois terços do total */
  get quebrado() { return this.primeira > 0 && this.primeira <= 100; }
  terminar() { if (this.cab !== null) this.decidir(); if (this.atual) this.fechar(); }
}

/* lê o JSON do atalho em fluxo. Tudo vai para "corpo", menos arquivo.base64, que vira arquivos. Com dois ou mais, cada um é entregue a aoArquivo ao terminar (a leitura espera);
   um só volta em "unico", porque o nome pode vir depois dele no JSON. "incompleto": passou do total ou do prazo, ou a conexão caiu; o que terminou antes foi entregue */
export type PedidoLido = { corpo: Record<string, unknown>; unico: ArquivoLido | null; varios: number; incompleto: boolean };
export async function lerPedido(fluxo: ReadableStream<Uint8Array> | null, aoArquivo: (a: ArquivoLido) => Promise<void>, lim = { total: CAP_ARQ_TOTAL, prazo: CAP_ARQ_PRAZO }): Promise<PedidoLido> {
  const r: PedidoLido = { corpo: {}, unico: null, varios: 0, incompleto: false }, t0 = Date.now();
  if (!fluxo) return r;
  const sep = new Separador(), leitor = fluxo.getReader(), dec = new TextDecoder();
  let resto = new Uint8Array(4096), m = 0, texto = false, fuga = false, ini = 0, chave = "", valor = false, nivel = 0, dentro = false, lidos = 0, cortado = false, guardado: ArquivoLido | null = null;
  const por = (c: number) => { if (m === resto.length) { if (m >= 2097152) throw new Error("pedido grande demais"); const x = new Uint8Array(m * 2); x.set(resto); resto = x; } resto[m++] = c; };
  const entregar = async () => { for (const a of sep.prontos.splice(0)) { r.varios++; if (r.varios === 1) { guardado = a; continue; } if (guardado) { const g = guardado; guardado = null; await aoArquivo(g); } await aoArquivo(a); } };
  try {
    for (;;) {
      /* o prazo vale também com a rede parada: a leitura disputa com o relógio */
      let relogio: ReturnType<typeof setTimeout> | undefined;
      const x = await Promise.race([leitor.read(), new Promise<null>((ok) => { relogio = setTimeout(() => ok(null), Math.max(0, t0 + lim.prazo - Date.now())); })]).finally(() => clearTimeout(relogio));
      if (!x) { r.incompleto = true; leitor.cancel().catch(() => {}); break; }
      const { done, value: b } = x; if (done) break;
      let i = 0; const n = b.length;
      while (i < n) {
        if (dentro) {
          let f = b.indexOf(34, i); if (f < 0) f = n;
          lidos += f - i;
          if (!cortado) { if (lidos * 0.75 * (sep.quebrado ? 1.5 : 1) > lim.total) { cortado = r.incompleto = true; } else sep.escrever(b, i, f); }   /* passou do total: o resto é só pulado, para o atalho receber a resposta */
          if (f < n) { dentro = false; por(34); f++; if (!cortado) sep.terminar(); }
          i = f; if (sep.prontos.length) await entregar(); continue;
        }
        const c = b[i++]; por(c);
        if (texto) { if (fuga) fuga = false; else if (c === 92) fuga = true; else if (c === 34) { texto = false; if (!valor) chave = dec.decode(resto.subarray(ini, m - 1)); } continue; }
        if (c === 34) { if (valor && nivel === 2 && chave === "base64") dentro = true; else { texto = true; ini = m; } }
        else if (c === 58) valor = true;
        else if (c === 44) valor = false;
        else if (c === 123 || c === 91) { nivel++; valor = false; }
        else if (c === 125 || c === 93) { nivel--; valor = false; }
      }
    }
  } catch (_) { r.incompleto = true; }
  if (dentro) r.incompleto = true;
  /* interrompido dentro dos arquivos: o que veio antes deles (nomes, observação) ainda se aproveita */
  try { const x = JSON.parse(dec.decode(resto.subarray(0, m)) + (dentro ? '"}}' : "")); if (x && typeof x === "object") r.corpo = x; } catch (_) { r.incompleto = r.incompleto || r.varios > 0; }
  if (r.incompleto && guardado) { const g = guardado; guardado = null; await aoArquivo(g); } else r.unico = guardado;
  return r;
}

/* lê e joga fora: responder sem ler o corpo deixa o envio pendurado na plataforma até dar 502, e o iPhone nunca vê a resposta */
export async function descartar(fluxo: ReadableStream<Uint8Array> | null): Promise<void> {
  try { const l = fluxo?.getReader(); while (l && !(await l.read()).done) { /* nada fica na memória */ } } catch (_) { /* a conexão caiu */ }
}
export const nomesDe = (nome: unknown) => String(nome ?? "").split(/[\r\n]+/).map((x) => x.trim()).filter(Boolean);
export type ArquivoAtalho = { ok: true; nome: string; tipo: string; pedacos: Uint8Array[]; tamanho: number } | { ok: false; erro: "sem_arquivo" | "tipo" | "grande" | "base64" };
/* confere um arquivo lido: o tipo vem do conteúdo, depois do nome, depois do que foi declarado */
export function arquivoAtalho(a: ArquivoLido | null, nome: unknown, declarado: unknown = ""): ArquivoAtalho {
  if (!a) return { ok: false, erro: "sem_arquivo" };
  if (a.erro) return { ok: false, erro: a.erro };
  if (!a.tamanho) return { ok: false, erro: "sem_arquivo" };
  let tipo = tipoPeloConteudo(a.pedacos[0]) ?? (String(declarado || a.tipo).toLowerCase().trim());
  if (!CAP_ARQ_TIPOS[tipo]) tipo = POR_EXT[String(nome ?? "").toLowerCase().split(".").pop() ?? ""] ?? tipo;
  if (!CAP_ARQ_TIPOS[tipo]) return { ok: false, erro: "tipo" };
  return { ok: true, nome: nomeSeguro(nome, tipo), tipo, pedacos: a.pedacos, tamanho: a.tamanho };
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
/* a identidade do arquivo pelo CONTEÚDO, igual à de Memórias (js/arquivos.js: SHA-256 da lista de SHA-256 das partes de 10 MiB, que são os pedaços lidos) */
export async function hashArquivo(pedacos: Uint8Array[]): Promise<string> {
  const sha = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b as BufferSource))].map((x) => x.toString(16).padStart(2, "0")).join("");
  let hs = ""; for (const p of pedacos) hs += await sha(p);
  return await sha(new TextEncoder().encode(hs));
}
/* o arquivo já estava no RAC (113, cap_repetido): nada foi guardado de novo, e a frase diz onde está */
export type JaGuardado = { onde?: string; id?: string; estado?: string };
export function fraseRepetido(foto: boolean, r: JaGuardado, texto: string): string {
  const onde = r.onde === "memorias" ? "em Memórias" : r.estado === "classificado" ? "na Caixa de entrada, em Encaminhados" : r.estado === "arquivado" ? "na Caixa de entrada, em Arquivados" : "na Caixa de entrada";
  return `${foto ? "Esta foto" : "Este arquivo"} já está ${onde}. Não guardei de novo.` + (texto.trim() ? " A observação não foi guardada." : "");
}
/* a frase de um envio com vários arquivos: quantos entraram, quantos com local, quantos já estavam no RAC e o que ficou de fora */
export function fraseVarios(leituras: (Record<string, unknown> | null)[], falhas: string[], repetidos = 0, texto = "", ate = 0): string {
  const n = leituras.length, fotos = leituras.filter(Boolean), local = fotos.filter((l) => l!.lat != null).length, nome = fotos.length === n ? "foto" : "arquivo";
  const p = [n ? `${n} ${nome}${n > 1 ? "s" : ""} na Caixa de entrada` + (fotos.length ? local === fotos.length ? ", com local." : local ? `, ${local} com local.` : ", sem local. Para levar o local, toque em Opções na folha de compartilhar e ligue Localização." : ".") : ""];
  if (repetidos) p.push(`${repetidos} já ${repetidos > 1 ? "estavam" : "estava"} no RAC e não ${repetidos > 1 ? "entraram" : "entrou"} de novo.` + (!n && texto.trim() ? " A observação não foi guardada." : ""));
  if (falhas.length) p.push(`${falhas.length} não ${falhas.length > 1 ? "entraram" : "entrou"}: ${falhas[0]}`);
  if (ate) p.push(`O envio não coube inteiro: só ${ate > 1 ? "os " + ate + " primeiros foram lidos" : "o primeiro foi lido"}. Mande os que vieram depois.`);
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
  grande: "O arquivo passa de 25 MB. Vídeo maior entra por Memórias, no site.",
  base64: "O arquivo chegou corrompido. Confira se o atalho usa \"Codificar em Base64\".",
};
