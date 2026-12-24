// RAC Memórias · o serviço da função rac-arquivos, sem Deno (testável no Node): confere o pedido, chama o banco (como o usuário) e fala com o R2 (assinatura SigV4).
// O banco decide a permissão (funções arq_* da 074); o R2 só recebe chaves <espaco>/<id>/<variante> que o banco devolveu. As credenciais do R2 nunca saem daqui.
import { assinarUrl, pedidoAssinado, xmlConcluir, lerUploadId, lerPartes, type Cred } from "./r2.ts";
import { validar, erroDoBanco, partesDe, EXPIRA_ENVIO_S, EXPIRA_LEITURA_S, PARTE } from "./contrato.ts";

export type Linha = { id: string; espaco_id: string; ext: string; tipo: string; tamanho: number; estado: string; upload_id: string | null; excluido: boolean; criado_por: string };
export type Banco = {
  iniciar(p: Record<string, unknown>): Promise<{ id: string; existente: boolean; upload_id: string | null }>;
  obter(ids: string[]): Promise<Linha[]>;
  upload(id: string, uploadId: string): Promise<void>;
  concluir(id: string, pessoas: string[], momento: string | null): Promise<void>;
  apagarLinha(id: string): Promise<void>;
  vencidos(espaco: string): Promise<{ id: string; ext: string; upload_id: string | null; estado: string }[]>;
  exigirEditar(espaco: string): Promise<void>;   // lança sem_permissao/mfa_exigida: conferido ANTES de qualquer exclusão no R2
};
export type R2Cfg = { endpoint: string; bucket: string; cred: Cred };
type Http = (url: string, init?: RequestInit) => Promise<{ status: number; ok: boolean; text(): Promise<string>; headers: { get(n: string): string | null } }>;
export type Ctx = { usuario: { id: string; mfaOk: boolean } | null; banco: Banco | null; r2: R2Cfg | null; http: Http; agora: () => Date; registrar: (e: Record<string, unknown>) => void };
type Resp = { status: number; corpo: Record<string, unknown> };

const ok = (corpo: Record<string, unknown>): Resp => ({ status: 200, corpo: { ok: true, ...corpo } });
const falha = (erro: string, status = 400): Resp => ({ status, corpo: { ok: false, erro } });
const chave = (l: { espaco_id: string; id: string }, v: string) => `${l.espaco_id}/${l.id}/${v}`;
const derivadoDe = (tipo: string) => tipo.startsWith("video/") ? "capa" : "leve";
const variantes = (l: Linha) => [`original.${l.ext}`, "mini.jpg", "leve.jpg", "capa.jpg"];   // apagar o que não existe responde 204: sem depender do tipo
class ErroR2 extends Error {}

/* configuração do R2 a partir dos Secrets: o endpoint pode vir com o bucket no caminho */
export function r2DoAmbiente(env: (k: string) => string | undefined): R2Cfg | null {
  const id = env("R2_ACCESS_KEY_ID"), seg = env("R2_SECRET_ACCESS_KEY"), ep = env("R2_ENDPOINT");
  if (!id || !seg || !ep) return null;
  try { const u = new URL(ep); if (u.protocol !== "https:") return null; const b = u.pathname.split("/").filter(Boolean)[0]; return { endpoint: u.origin, bucket: env("R2_BUCKET") || b || "rac-arquivos", cred: { id, segredo: seg } }; }
  catch (_) { return null; }
}

async function r2(ctx: Ctx, metodo: string, k: string, consulta?: Record<string, string>, corpo?: string, extras?: Record<string, string>) {
  const cfg = ctx.r2!, p = await pedidoAssinado({ metodo, endpoint: cfg.endpoint, bucket: cfg.bucket, chave: k, consulta, corpo, extras, agora: ctx.agora(), cred: cfg.cred });
  let r; try { r = await ctx.http(p.url, { method: metodo, headers: { ...p.headers, ...(extras ?? {}) }, body: corpo }); } catch (_) { throw new ErroR2("rede"); }
  return r;
}
const url = (ctx: Ctx, metodo: string, k: string, expiraS: number, consulta?: Record<string, string>, agora?: Date) =>
  assinarUrl({ metodo, endpoint: ctx.r2!.endpoint, bucket: ctx.r2!.bucket, chave: k, consulta, expiraS, agora: agora ?? ctx.agora(), cred: ctx.r2!.cred });

async function urlsEnvio(ctx: Ctx, l: { espaco_id: string; id: string; ext: string; tipo: string }, uploadId: string, numeros: number[]) {
  const partes = [];
  for (const n of numeros) partes.push({ n, url: await url(ctx, "PUT", chave(l, `original.${l.ext}`), EXPIRA_ENVIO_S, { partNumber: String(n), uploadId }) });
  const d = derivadoDe(l.tipo);
  return { partes, derivados: { mini: await url(ctx, "PUT", chave(l, "mini.jpg"), EXPIRA_ENVIO_S), [d]: await url(ctx, "PUT", chave(l, d + ".jpg"), EXPIRA_ENVIO_S) } };
}
/* o envio no R2: partes já feitas com o tamanho certo (a última pode ser menor) e o ETag que o próprio R2 informa;
   uploadId inexistente (404) = ou o multipart JÁ foi concluído (o original inteiro existe: "completo") ou morreu ("morto": começar outro) */
async function situacao(ctx: Ctx, l: Linha): Promise<{ partes: Map<number, string>; completo: boolean; morto: boolean }> {
  const k = chave(l, `original.${l.ext}`), r = await r2(ctx, "GET", k, { uploadId: l.upload_id!, "max-parts": "1000" });
  if (r.ok) {
    const total = partesDe(l.tamanho).length, m = new Map<number, string>();
    for (const p of lerPartes(await r.text())) if (p.tamanho === (p.n === total ? l.tamanho - (total - 1) * PARTE : PARTE)) m.set(p.n, p.etag);
    return { partes: m, completo: false, morto: false };
  }
  if (r.status !== 404) throw new ErroR2("listar");
  const h = await r2(ctx, "HEAD", k), completo = h.ok && Number(h.headers.get("content-length")) === l.tamanho;
  return { partes: new Map(), completo, morto: !completo };
}
async function novoMultipart(ctx: Ctx, l: Linha) {
  const r = await r2(ctx, "POST", chave(l, `original.${l.ext}`), { uploads: "" }, undefined, { "content-type": l.tipo });
  const up = r.ok ? lerUploadId(await r.text()) : null;
  if (!up) throw new ErroR2("iniciar");
  await ctx.banco!.upload(l.id, up);
  return up;
}
/* conclui no banco; se o momento escolhido sumiu no meio do envio, a foto entra sem momento (o arquivo nunca se perde por isso) */
async function concluirNoBanco(ctx: Ctx, id: string, pessoas: string[], momento: string | null) {
  try { await ctx.banco!.concluir(id, pessoas, momento); }
  catch (e) { if (momento && erroDoBanco(e) === "momento_invalido") await ctx.banco!.concluir(id, pessoas, null); else throw e; }
}
async function apagarObjetos(ctx: Ctx, l: Linha) {
  if (l.estado === "enviando" && l.upload_id) { const a = await r2(ctx, "DELETE", chave(l, `original.${l.ext}`), { uploadId: l.upload_id }); if (!a.ok && a.status !== 404) throw new ErroR2("abortar"); }
  for (const v of variantes(l)) { const r = await r2(ctx, "DELETE", chave(l, v)); if (!r.ok && r.status !== 404) throw new ErroR2("apagar"); }
}
async function uma(ctx: Ctx, id: string): Promise<Linha | null> { return (await ctx.banco!.obter([id]))[0] ?? null; }

export async function atender(corpo: unknown, ctx: Ctx): Promise<Resp> {
  const p = validar(corpo);
  if (!p) return falha("pedido_invalido");
  if (!ctx.usuario) return falha("nao_autenticado", 401);
  if (!ctx.usuario.mfaOk) return falha("mfa_exigida", 403);
  if (!ctx.banco) return falha("banco_indisponivel", 503);
  if (!ctx.r2) return falha("r2_nao_configurado", 503);
  const op = p.operacao as string;
  try {
    if (op === "iniciar_envio") {
      const a = await ctx.banco.iniciar(p);
      if (a.existente) return ok({ id: a.id, existente: true });
      // retomada: a extensão e o tipo vêm do REGISTRO existente (o mesmo conteúdo pode chegar com outro nome), nunca do pedido
      const l: Linha | null = a.upload_id ? await uma(ctx, a.id) : { id: a.id, espaco_id: p.espaco_id as string, ext: p.ext as string, tipo: p.tipo as string, tamanho: p.tamanho as number, estado: "enviando", upload_id: null, excluido: false, criado_por: ctx.usuario.id };
      if (!l) return falha("nao_encontrado", 404);
      let up = a.upload_id, ja = new Set<number>();
      if (up) {
        const s = await situacao(ctx, l);
        if (s.completo) return ok({ id: l.id, existente: false, completo: true, feitas: partesDe(l.tamanho), ...(await urlsEnvio(ctx, l, up, [])) });
        if (s.morto) up = null; else ja = new Set(s.partes.keys());
      }
      if (!up) up = await novoMultipart(ctx, l);
      const faltam = partesDe(l.tamanho).filter((n) => !ja.has(n));
      return ok({ id: l.id, existente: false, feitas: [...ja], ...(await urlsEnvio(ctx, l, up, faltam)) });
    }
    if (op === "estado_envio") {
      const l = await uma(ctx, p.id as string);
      if (!l || l.criado_por !== ctx.usuario.id) return falha("nao_encontrado", 404);
      if (l.estado === "pronto") return ok({ pronto: true, faltam: [] });
      if (!l.upload_id) return falha("nao_encontrado", 404);
      const s = await situacao(ctx, l);
      if (s.completo) return ok({ pronto: false, completo: true, feitas: partesDe(l.tamanho), faltam: [], partes: [] });
      if (s.morto) return falha("envio_incompleto", 409);
      const ja = new Set(s.partes.keys()), faltam = partesDe(l.tamanho).filter((n) => !ja.has(n));
      return ok({ pronto: false, feitas: [...ja], faltam, ...(await urlsEnvio(ctx, l, l.upload_id, faltam)) });
    }
    if (op === "concluir_envio") {
      const l = await uma(ctx, p.id as string);
      if (!l) return falha("nao_encontrado", 404);
      if (l.estado !== "pronto") {
        if (!l.upload_id || l.criado_por !== ctx.usuario.id) return falha("nao_encontrado", 404);
        // as partes vêm da lista do PRÓPRIO R2 (não do aparelho): a retomada depois de fechar o app não depende de ETag guardado
        const s = await situacao(ctx, l), esperadas = partesDe(l.tamanho), k = chave(l, `original.${l.ext}`);
        if (s.morto) return falha("envio_incompleto", 409);
        if (!s.completo) {   // completo = o R2 já concluiu numa tentativa anterior (o banco é que falhou): só falta o banco
          if (!esperadas.every((n) => s.partes.has(n))) return falha("envio_incompleto", 409);
          const c = await r2(ctx, "POST", k, { uploadId: l.upload_id }, xmlConcluir(esperadas.map((n) => ({ n, etag: s.partes.get(n)! }))), { "content-type": "application/xml" });
          const txt = c.ok ? await c.text() : "";
          if (!c.ok || !/CompleteMultipartUploadResult/.test(txt)) return falha("envio_incompleto", 409);
          const h = await r2(ctx, "HEAD", k);
          if (!h.ok || Number(h.headers.get("content-length")) !== l.tamanho) return falha("envio_incompleto", 409);
        }
      }
      await concluirNoBanco(ctx, l.id, p.pessoas as string[], p.momento_id as string | null);
      return ok({ id: l.id });
    }
    if (op === "abortar_envio") {
      const l = await uma(ctx, p.id as string);
      if (!l || l.estado !== "enviando" || l.criado_por !== ctx.usuario.id) return falha("nao_encontrado", 404);
      await ctx.banco.exigirEditar(l.espaco_id);
      await apagarObjetos(ctx, l); await ctx.banco.apagarLinha(l.id);
      return ok({});
    }
    if (op === "urls_leitura") {
      const ls = await ctx.banco.obter(p.ids as string[]), v = p.variante as string, urls: Record<string, string> = {};
      const hora = new Date(Math.floor(ctx.agora().getTime() / 3600000) * 3600000);   // mesma URL dentro da hora: o navegador reaproveita o cache
      for (const l of ls) {
        if (l.estado !== "pronto") continue;
        const nome = v === "mini" ? "mini.jpg" : v === "leve" ? derivadoDe(l.tipo) + ".jpg" : `original.${l.ext}`;
        urls[l.id] = await url(ctx, "GET", chave(l, nome), EXPIRA_LEITURA_S, v === "baixar" ? { "response-content-disposition": `attachment; filename="memoria-${l.id.slice(0, 8)}.${l.ext}"` } : undefined, hora);
      }
      return ok({ urls });
    }
    if (op === "excluir_definitivo") {
      const l = await uma(ctx, p.id as string);
      if (!l) return falha("nao_encontrado", 404);
      if (!l.excluido) return falha("fora_da_lixeira", 409);
      await ctx.banco.exigirEditar(l.espaco_id);   // quem só LÊ o espaço nunca chega a apagar nada no R2
      await apagarObjetos(ctx, l); await ctx.banco.apagarLinha(l.id);   // o R2 primeiro: se falhar, a linha fica e a limpeza tenta de novo
      return ok({});
    }
    if (op === "purgar_vencidos") {
      const vs = await ctx.banco.vencidos(p.espaco_id as string);
      let apagados = 0, falhas = 0;
      for (const v of vs) {
        try { await apagarObjetos(ctx, { ...v, espaco_id: p.espaco_id as string, tipo: "image/jpeg", tamanho: 0, excluido: true, criado_por: "" }); await ctx.banco.apagarLinha(v.id); apagados++; }
        catch (_) { falhas++; }
      }
      return ok({ apagados, falhas });
    }
    return falha("operacao_invalida");
  } catch (e) {
    const codigo = e instanceof ErroR2 ? "r2_indisponivel" : erroDoBanco(e);
    ctx.registrar({ operacao: op, codigo });
    const st: Record<string, number> = { r2_indisponivel: 502, banco_indisponivel: 503, sem_permissao: 403, mfa_exigida: 403, nao_autenticado: 401, nao_encontrado: 404, fora_da_lixeira: 409 };
    return falha(codigo, st[codigo] ?? 400);
  }
}

/* diagnóstico real do R2 (só pela rotina do servidor): secrets presentes, CORS do bucket para o site, e escrita, leitura e exclusão de UM objeto temporário fora de qualquer espaço */
/* o ponto (GPS) das fotos que já estavam em Memórias (24/12/2026): lê só o começo do original no R2 e grava lat/lon onde faltam. Rotina do servidor, em lotes; devolve só contagens, nunca coordenadas. */
export const GPS_LEITURA = 262144;
export type FotoSemPonto = { id: string; espaco_id: string; ext: string };
export async function gpsDasFotos(o: { cfg: R2Cfg | null; http: (url: string, init?: RequestInit) => Promise<Response>; agora: () => Date; fotos: FotoSemPonto[]; exif: (b: ArrayBuffer) => { lat: number | null; lon: number | null } | null; gravar: (id: string, lat: number, lon: number) => Promise<void> }) {
  const r = { lidas: 0, com_ponto: 0, falhas: 0, ultimo: null as string | null };
  if (!o.cfg) return { ...r, erro: "r2_nao_configurado" };
  for (const f of o.fotos) {
    r.ultimo = f.id;
    try {
      const extras = { range: `bytes=0-${GPS_LEITURA - 1}` };
      const p = await pedidoAssinado({ metodo: "GET", endpoint: o.cfg.endpoint, bucket: o.cfg.bucket, chave: chave(f, `original.${f.ext}`), extras, agora: o.agora(), cred: o.cfg.cred });
      const x = await o.http(p.url, { method: "GET", headers: { ...p.headers, ...extras } });
      if (!x.ok) { r.falhas++; continue; }
      const e = o.exif(await x.arrayBuffer()); r.lidas++;
      if (e && e.lat !== null && e.lon !== null) { await o.gravar(f.id, e.lat, e.lon); r.com_ponto++; }
    } catch (_) { r.falhas++; }
  }
  return r;
}

export async function diagnosticoR2(env: (k: string) => string | undefined, http: Http, agora: () => Date, origem = "https://raynercarvalho.com.br") {
  const secrets = { R2_ACCESS_KEY_ID: !!env("R2_ACCESS_KEY_ID"), R2_SECRET_ACCESS_KEY: !!env("R2_SECRET_ACCESS_KEY"), R2_ENDPOINT: !!env("R2_ENDPOINT") };
  const cfg = r2DoAmbiente(env);
  if (!cfg) return { secrets, configurado: false };
  const ctx = { r2: cfg, http, agora } as unknown as Ctx, k = `diagnostico/${crypto.randomUUID()}.txt`, conteudo = "rac-arquivos diagnostico " + agora().toISOString();
  const res: Record<string, unknown> = { secrets, configurado: true, bucket: cfg.bucket, chave_teste: k };
  try {
    const pre = await http(await url(ctx, "PUT", k, 300), { method: "OPTIONS", headers: { Origin: origem, "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "content-type" } });
    res.cors_preflight = { status: pre.status, origem: pre.headers.get("access-control-allow-origin"), metodos: pre.headers.get("access-control-allow-methods"), cabecalhos: pre.headers.get("access-control-allow-headers") };
    const put = await http(await url(ctx, "PUT", k, 300), { method: "PUT", headers: { Origin: origem, "content-type": "text/plain" }, body: conteudo });
    res.escrita = { status: put.status, etag_exposto: (put.headers.get("access-control-expose-headers") ?? "").toLowerCase().includes("etag"), origem: put.headers.get("access-control-allow-origin") };
    const get = await http(await url(ctx, "GET", k, 300), { method: "GET", headers: { Origin: origem } });
    res.leitura = { status: get.status, conteudo_igual: (await get.text()) === conteudo };
    const del = await r2(ctx, "DELETE", k);
    res.exclusao = { status: del.status };
    const depois = await r2(ctx, "HEAD", k);
    res.apagado_confirmado = depois.status === 404;
  } catch (_) { res.erro = "r2_indisponivel"; }
  return res;
}
