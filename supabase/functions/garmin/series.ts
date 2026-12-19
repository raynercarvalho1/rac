// Séries de força por treino (Saúde, Lote 2). Funções puras, sem rede e sem banco.
// O arquivo .FIT do relógio traz cada série (mensagem 225): só as ATIVAS entram (descanso não é série). Guardamos o mínimo para a progressão por exercício.

export const MAX_SERIES = 200;
/* treinos que têm séries no .FIT (os outros não precisam do download) */
export const TIPOS_FORCA = ["strength_training", "fitness_equipment"];

const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : undefined);

/* séries do resumirFit ({exercicio, cat, reps, peso, tempo}) → o formato guardado em garmin_series.series: {ex, cat, reps, kg, seg}.
   Campo ausente não vai; peso 0 do relógio (não informado) não vai; nunca lança. */
export function seriesParaGuardar(series: unknown): Record<string, unknown>[] {
  if (!Array.isArray(series)) return [];
  return series.slice(0, MAX_SERIES).filter((s) => s && typeof s === "object").map((s: any) => {
    const o: Record<string, unknown> = { ex: typeof s.exercicio === "string" && s.exercicio ? s.exercicio : "Musculação" };
    const cat = num(s.cat), reps = num(s.reps), kg = num(s.peso), seg = num(s.tempo);
    if (cat != null) o.cat = cat;
    if (reps != null) o.reps = reps;
    if (kg != null && kg > 0) o.kg = kg;
    if (seg != null) o.seg = seg;
    return o;
  });
}
