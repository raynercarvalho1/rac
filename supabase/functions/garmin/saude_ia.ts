// Saúde Lote 3 (18/12/2026, decisão do dono): os fatos que a rotina manda à IA (rac-ia, porta da rotina) para o resumo do dia e a análise de cada treino de força.
// Puro e testado (tests/saude_ia.test.mjs). Só NÚMEROS agregados e rótulos fixos: nada de local, rota, nome do treino nem texto livre. A IA nunca grava; a função garmin
// guarda o resultado em saude_ia, e o banco só aceita com a chamada REAL concluída (099).

type Dia = { data: string; dados: Record<string, any> | null };
type Ativ = { id: number | string; inicio: string; tipo: string; dados: Record<string, any> | null };
type Serie = { ex?: string; reps?: number; kg?: number };
export type LinhaSeries = { id: number | string; series: Serie[] | null; ajustes?: Record<string, { kg?: number; ex?: string }> | null };

export const CAMINHADA = /^(walking|casual_walking|speed_walking)$/;
export const FORCA = /^(strength_training|fitness_equipment)$/;
export const chaveDia = (dia: string) => "saude-dia-" + dia;
export const chaveTreino = (id: number | string) => "saude-treino-" + id;

const NOMES: Record<string, string> = { strength_training: "musculação", fitness_equipment: "musculação", walking: "caminhada", casual_walking: "caminhada", speed_walking: "caminhada",
  running: "corrida", treadmill_running: "corrida", lap_swimming: "natação", open_water_swimming: "natação", cycling: "ciclismo", indoor_cycling: "ciclismo" };
const VFC: Record<string, string> = { BALANCED: "equilibrada", UNBALANCED: "desequilibrada", LOW: "baixa", POOR: "ruim" };
const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : null);
const r1 = (v: number) => Math.round(v * 10) / 10;
const media = (l: (number | null)[]) => { const x = l.filter((v): v is number => v != null); return x.length ? x.reduce((s, v) => s + v, 0) / x.length : null; };
const soma = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const linha = (k: string, v: unknown) => k + ": " + (v == null || v === "" ? "sem dado" : String(v));
const diaDe = (a: Ativ) => String(a.inicio).slice(0, 10);

/* resumo da manhã: a noite que terminou hoje, o dia de ontem e as médias dos 7 dias anteriores. null = o sono de hoje ainda não chegou (a rotina tenta na hora seguinte) */
export function fatosDia(hoje: string, dias: Dia[], ativs: Ativ[]): string | null {
  const por: Record<string, Record<string, any>> = {};
  for (const d of dias ?? []) if (d && d.data && d.dados) por[d.data] = d.dados;
  const h = por[hoje], sono = h?.sono;
  if (!h || !num(sono?.total)) return null;
  const ontem = por[soma(hoje, -1)] ?? {}, ant = Array.from({ length: 7 }, (_, i) => por[soma(hoje, -1 - i)]).filter(Boolean);
  const sonoMed = media(ant.map((d) => (num(d.sono?.total) != null ? d.sono.total / 3600 : null)));
  const fcMed = media(ant.map((d) => num(d.fcRepouso)));
  const treinos = (ativs ?? []).filter((a) => a && !CAMINHADA.test(String(a.tipo ?? "")));
  const ultimo = treinos.map(diaDe).filter((d) => d < hoje).sort().pop();
  const ini7 = soma(hoje, -7), sem = treinos.filter((a) => diaDe(a) >= ini7 && diaDe(a) < hoje);
  const deOntem = (ativs ?? []).filter((a) => a && diaDe(a) === soma(hoje, -1)).map((a) => {
    const d = a.dados ?? {}, min = num(d.duracao) != null ? Math.round(d.duracao / 60) : null, km = num(d.distancia) != null && d.distancia > 0 ? r1(d.distancia / 1000) : null;
    return (NOMES[a.tipo] ?? "outro") + (min != null ? " " + min + " min" : "") + (km != null && CAMINHADA.test(a.tipo) ? " " + km + " km" : "") + (num(d.carga) != null ? " carga " + Math.round(d.carga) : "");
  });
  return [
    linha("data", hoje),
    linha("sono_horas", r1(sono.total / 3600)), linha("sono_nota", num(sono.nota)),
    linha("sono_profundo_min", num(sono.profundo) != null ? Math.round(sono.profundo / 60) : null), linha("sono_rem_min", num(sono.rem) != null ? Math.round(sono.rem / 60) : null),
    linha("despertares", num(sono.despertares)), linha("sono_media_7_dias_horas", sonoMed != null ? r1(sonoMed) : null),
    linha("vfc_noite_ms", num(h.vfc?.noite)), linha("vfc_media_semana_ms", num(h.vfc?.semana)), linha("vfc_status", VFC[String(h.vfc?.status ?? "")] ?? null),
    linha("fc_repouso", num(h.fcRepouso)), linha("fc_repouso_media_7_dias", fcMed != null ? Math.round(fcMed) : null),
    linha("body_battery_ao_acordar", num(h.bbMax)),
    linha("passos_ontem", num(ontem.passos)), linha("meta_passos", num(ontem.metaPassos)), linha("estresse_medio_ontem", num(ontem.estresse)),
    linha("atividades_ontem", deOntem.length ? deOntem.join("; ") : "nenhuma"),
    linha("treinos_sem_caminhada_7_dias", sem.length), linha("carga_7_dias", sem.length ? Math.round(sem.reduce((s, a) => s + (num(a.dados?.carga) ?? 0), 0)) : 0),
    linha("dias_desde_ultimo_treino", ultimo ? Math.round((Date.parse(hoje) - Date.parse(ultimo)) / 864e5) : null),
  ].join("\n");
}

/* as séries como o dono as vê: o que ele digitou (peso e nome) vale sobre o relógio */
export function seriesEfetivas(l: LinhaSeries | null): { ex: string; reps: number | null; kg: number | null }[] {
  const aj = (l?.ajustes && typeof l.ajustes === "object" ? l.ajustes : {}) as Record<string, { kg?: number; ex?: string }>;
  return (Array.isArray(l?.series) ? l!.series! : []).map((s, i) => {
    const a = aj[String(i)] ?? {}, ex = typeof a.ex === "string" && a.ex.trim() ? a.ex.trim() : (s.ex || "Musculação");
    const kg = num(a.kg) != null && a.kg! > 0 ? a.kg! : num(s.kg) != null && s.kg! > 0 ? s.kg! : null;
    return { ex: ex.slice(0, 40), reps: num(s.reps), kg };
  });
}
type Resumo = { series: number; reps: number[]; kgMax: number | null };
function porExercicio(l: LinhaSeries | null): Map<string, Resumo> {
  const m = new Map<string, Resumo>();
  for (const s of seriesEfetivas(l)) {
    const r = m.get(s.ex) ?? { series: 0, reps: [], kgMax: null };
    r.series++; if (s.reps != null) r.reps.push(s.reps); if (s.kg != null) r.kgMax = Math.max(r.kgMax ?? 0, s.kg);
    m.set(s.ex, r);
  }
  return m;
}

/* análise do treino: o treino e, por exercício reconhecido, as 2 sessões anteriores com ele. null = sem séries guardadas */
export function fatosTreino(a: Ativ, l: LinhaSeries | null, anteriores: { data: string; linha: LinhaSeries }[]): string | null {
  const ex = porExercicio(l);
  if (!ex.size) return null;
  const d = a.dados ?? {}, todas = seriesEfetivas(l);
  const out = [
    linha("treino_data", diaDe(a)), linha("duracao_min", num(d.duracao) != null ? Math.round(d.duracao / 60) : null),
    linha("fc_media", num(d.fc)), linha("fc_max", num(d.fcMax)), linha("carga", num(d.carga) != null ? Math.round(d.carga) : null),
    linha("series_total", todas.length), linha("repeticoes_total", todas.reduce((s, x) => s + (x.reps ?? 0), 0)),
  ];
  const ant = (anteriores ?? []).filter((x) => x && x.data < diaDe(a)).sort((x, y) => (x.data < y.data ? 1 : -1));
  let n = 0;
  for (const [nome, r] of ex) {
    if (n++ >= 10) break;
    out.push("exercicio: " + nome + " | series: " + r.series + " | repeticoes: " + (r.reps.length ? r.reps.join(", ") : "sem dado") + " | repeticoes_total: " + r.reps.reduce((s, v) => s + v, 0) + " | peso_max_kg: " + (r.kgMax ?? "sem dado"));
    if (nome === "Musculação") continue;
    let k = 0;
    for (const p of ant) {
      const pr = porExercicio(p.linha).get(nome); if (!pr) continue;
      out.push("anterior: " + nome + " | data: " + p.data + " | series: " + pr.series + " | repeticoes_total: " + pr.reps.reduce((s, v) => s + v, 0) + " | peso_max_kg: " + (pr.kgMax ?? "sem dado"));
      if (++k >= 2) break;
    }
  }
  return out.join("\n").slice(0, 3400);
}

/* a linha da notificação da manhã: o que a IA escreveu, sem quebra e curta */
export function linhaManha(resultado: unknown): string | null {
  const t = resultado && typeof resultado === "object" ? (resultado as Record<string, unknown>).linha : null;
  if (typeof t !== "string") return null;
  const s = t.replace(/\s+/g, " ").trim();
  return s ? s.slice(0, 140) : null;
}
