// RAC Memórias · contrato da função rac-arquivos: operações, códigos fechados (nunca texto do R2 ou do banco) e validação do pedido. Testes: tests/arquivos_servico.test.mjs.
export const VERSAO_FUNCAO = "rac-arquivos@1.0";
export const PARTE = 10485760, TAMANHO_MAX = 21474836480, IDS_MAX = 120, EXPIRA_ENVIO_S = 900, EXPIRA_LEITURA_S = 7200;
export const ERROS: Record<string, number> = {
  metodo: 405, corpo_invalido: 400, muito_grande: 413, pedido_invalido: 400, operacao_invalida: 400, nao_autenticado: 401, sem_login: 401, mfa_exigida: 403, sem_permissao: 403,
  nao_encontrado: 404, momento_invalido: 400, fora_da_lixeira: 409, envio_incompleto: 409, r2_nao_configurado: 503, r2_indisponivel: 502, banco_indisponivel: 503, interno: 500,
};
export const OPERACOES = ["iniciar_envio", "estado_envio", "concluir_envio", "abortar_envio", "urls_leitura", "excluir_definitivo", "purgar_vencidos"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const ehUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
const int = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const opcional = (v: unknown, ok: (x: unknown) => boolean) => v === null || v === undefined || ok(v);
const pessoasOk = (v: unknown) => Array.isArray(v) && v.length <= 20 && v.every((p) => typeof p === "string" && p.trim().length >= 1 && p.length <= 40);
export const partesDe = (tamanho: number) => { const out: number[] = []; for (let i = 0, n = 1; i < tamanho; i += PARTE, n++) out.push(n); return out; };

/* devolve o pedido limpo ou null (pedido_invalido); nada além dos campos conhecidos passa adiante */
export function validar(c: unknown): Record<string, unknown> | null {
  if (!c || typeof c !== "object" || Array.isArray(c)) return null;
  const o = c as Record<string, unknown>, op = o.operacao;
  switch (op) {
    case "iniciar_envio":
      if (!ehUuid(o.espaco_id) || o.modulo !== "memorias" || typeof o.ext !== "string" || !/^[a-z0-9]{1,8}$/.test(o.ext) || typeof o.tipo !== "string" || !/^(image|video)\/[a-z0-9.+-]{1,60}$/.test(o.tipo)
        || !int(o.tamanho, 1, TAMANHO_MAX) || typeof o.hash !== "string" || !/^[0-9a-f]{64}$/.test(o.hash)
        || !opcional(o.capturado_em, (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(v)) || !["exif", "arquivo", "manual"].includes(String(o.origem_data ?? "arquivo"))
        || !opcional(o.largura, (v) => int(v, 1, 100000)) || !opcional(o.altura, (v) => int(v, 1, 100000)) || !opcional(o.duracao, (v) => typeof v === "number" && v >= 0 && v <= 86400)) return null;
      return { operacao: op, espaco_id: o.espaco_id, modulo: o.modulo, ext: o.ext, tipo: o.tipo, tamanho: o.tamanho, hash: o.hash, capturado_em: o.capturado_em ?? null,
        origem_data: o.origem_data ?? "arquivo", largura: o.largura ?? null, altura: o.altura ?? null, duracao: o.duracao ?? null };
    case "estado_envio": case "abortar_envio": case "excluir_definitivo":
      return ehUuid(o.id) ? { operacao: op, id: o.id } : null;
    case "concluir_envio":
      if (!ehUuid(o.id) || !Array.isArray(o.partes) || o.partes.length < 1 || o.partes.length > 2048 || !o.partes.every((p) => p && int((p as { n: unknown }).n, 1, 10000) && typeof (p as { etag: unknown }).etag === "string" && (p as { etag: string }).etag.length <= 200)
        || !opcional(o.pessoas, pessoasOk) || !opcional(o.momento_id, ehUuid)) return null;
      return { operacao: op, id: o.id, partes: (o.partes as { n: number; etag: string }[]).map((p) => ({ n: p.n, etag: p.etag })), pessoas: o.pessoas ?? [], momento_id: o.momento_id ?? null };
    case "urls_leitura":
      if (!Array.isArray(o.ids) || o.ids.length < 1 || o.ids.length > IDS_MAX || !o.ids.every(ehUuid) || !["mini", "leve", "original", "baixar"].includes(String(o.variante))) return null;
      return { operacao: op, ids: [...new Set(o.ids as string[])], variante: o.variante };
    case "purgar_vencidos":
      return ehUuid(o.espaco_id) ? { operacao: op, espaco_id: o.espaco_id } : null;
    default:
      return null;
  }
}
/* o erro do banco vira código fechado (a mensagem das funções arq_* É o código) */
export function erroDoBanco(e: unknown): string {
  const m = String((e as { message?: unknown })?.message ?? "");
  for (const c of ["nao_autenticado", "mfa_exigida", "sem_permissao", "nao_encontrado", "momento_invalido", "fora_da_lixeira"]) if (m.includes(c)) return c;
  return "banco_indisponivel";
}
