// Séries da musculação por treino (redesenho da Saúde, Lote 2, 18/12/2026). Funções puras, sem rede e sem banco.
// As séries vêm do arquivo .FIT de cada treino (mensagem "set", só as ativas), já lidas por resumirFit em index.ts; aqui só viram o formato guardado em garmin_series.

export const MAX_SERIES = 200;
export const TIPOS_FORCA = ["strength_training"];

const ok = (v: unknown): v is number => typeof v === "number" && isFinite(v);

/* [{exercicio, reps, peso, tempo}] → [{e, r, p, t}] compacto, na ordem do treino; série sem nada útil sai; até MAX_SERIES */
export function seriesParaGuardar(series: unknown): { e: string; r?: number; p?: number; t?: number }[] {
  if (!Array.isArray(series)) return [];
  const out: { e: string; r?: number; p?: number; t?: number }[] = [];
  for (const s of series) {
    if (!s || typeof s !== "object") continue;
    const x = s as Record<string, unknown>, e = typeof x.exercicio === "string" && x.exercicio.trim() ? x.exercicio.trim().slice(0, 60) : "Musculação";
    const q: { e: string; r?: number; p?: number; t?: number } = { e };
    if (ok(x.reps) && x.reps > 0) q.r = Math.round(x.reps);
    if (ok(x.peso) && x.peso > 0) q.p = Math.round(x.peso * 10) / 10;
    if (ok(x.tempo) && x.tempo > 0) q.t = Math.round(x.tempo);
    if (q.r == null && q.t == null && q.p == null) continue;
    out.push(q);
    if (out.length >= MAX_SERIES) break;
  }
  return out;
}
