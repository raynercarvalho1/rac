// Saúde, Lote 2 (18/12/2026): séries de força por treino guardadas a partir do .FIT. Fixtures fictícias, sem rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const S = await import(new URL("../supabase/functions/garmin/series.ts", import.meta.url));
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const idx = ler("supabase/functions/garmin/index.ts"), sql = ler("supabase/098_garmin_series.sql");

test("seriesParaGuardar: formato curto {ex, cat, reps, kg, seg}; peso 0 não vai; limite de 200; nunca lança", () => {
  const o = S.seriesParaGuardar([{ exercicio: "Supino", cat: 0, reps: 10, peso: 40, tempo: 35.2 }, { exercicio: "Musculação", reps: 12, peso: 0 }, null, { exercicio: "", cat: 65534 }]);
  assert.deepEqual(o, [{ ex: "Supino", cat: 0, reps: 10, kg: 40, seg: 35.2 }, { ex: "Musculação", reps: 12 }, { ex: "Musculação", cat: 65534 }]);
  assert.equal(S.seriesParaGuardar(Array.from({ length: 300 }, () => ({ reps: 1 }))).length, S.MAX_SERIES);
  assert.deepEqual(S.seriesParaGuardar(null), []); assert.deepEqual(S.seriesParaGuardar("x"), []);
  assert.deepEqual(S.TIPOS_FORCA, ["strength_training", "fitness_equipment"]);
});
test("função garmin: séries só acrescentam (ignoreDuplicates), nunca mexem nos ajustes do dono; rodam no site, na rotina, na repescagem e à parte pelo banco", () => {
  const f = idx.slice(idx.indexOf("async function sincSeries"), idx.indexOf("/* ---------- notificações push"));
  assert.match(f, /ignoreDuplicates: true/); assert.ok(!/ajustes/.test(f.replace(/\/\*[\s\S]*?\*\//g, "")), "a função não grava a coluna ajustes");
  assert.match(f, /\.in\("tipo", TIPOS_FORCA\)/); assert.match(f, /status === 429/);
  assert.match(idx, /corpo\.tipo === "series"/); assert.match(idx, /corpoRotina\?\.tipo === "garmin_series"/);
  assert.equal((idx.match(/passo\("garmin_series"/g) || []).length, 2, "rotina diária e repescagem");
  assert.match(idx, /cat: cat \?\? undefined/, "a categoria do exercício segue para o site");
});
test("migration 098: tabela nova só do dono, com mfa, sem anon, limites, aditiva", () => {
  assert.match(sql, /create table if not exists public\.garmin_series/);
  assert.match(sql, /jsonb_array_length\(series\) <= 200/); assert.match(sql, /jsonb_typeof\(ajustes\) = 'object'/);
  assert.match(sql, /not exists \(select 1 from public\.membros m where m\.membro = \(select auth\.uid\(\)\)\)/);
  assert.match(sql, /create policy "mfa" on public\.%I as restrictive/); assert.match(sql, /revoke all on public\.%I from public, anon/);
  assert.match(sql, /'garmin_series', true, true, '098'/);
  const so = sql.replace(/--.*$/gm, ""); assert.ok(!/drop table|delete from|truncate/i.test(so));
});
