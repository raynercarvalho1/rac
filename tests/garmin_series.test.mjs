// Lote 2 do redesenho da Saúde (18/12/2026): séries da musculação por treino (garmin_series). Fixtures fictícias, sem rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const idx = ler("supabase/functions/garmin/index.ts"), sql = ler("supabase/098_garmin_series.sql"), sa = ler("js/saude.js"), nuc = ler("nucleo.js");

test("098: tabela só do dono (RLS, sem membro), trava mfa, nada para anon, service_role grava, catálogo e backup", () => {
  assert.match(sql, /create table if not exists public\.garmin_series/); assert.match(sql, /jsonb_array_length\(series\) <= 200/); assert.match(sql, /jsonb_typeof\(pesos\) = 'object'/);
  assert.match(sql, /foreach t in array array\['garmin_series'\] loop/); assert.match(sql, /not exists \(select 1 from public\.membros m/); assert.match(sql, /as restrictive for all to authenticated using \(\(select public\.rac_aal_ok\(\)\)\)/);
  assert.match(sql, /revoke all on public\.%I from public, anon/); assert.match(sql, /grant select, insert, update on public\.garmin_series to service_role/);
  assert.match(sql, /'garmin_series', true, true, '098'/); assert.match(nuc, /\{t:"garmin_series",pk:\["id"\],dep:"098"\}/, "entra no backup");
});

test("função: tipo 'series' e a rotina só acrescentam em garmin_series, nunca mandam pesos nem tocam garmin_ativ; ritmo das rotas (blocos, pausa, 429)", () => {
  const f = idx.slice(idx.indexOf("async function sincSeries"), idx.indexOf("/* ---------- notificações push"));
  assert.match(f, /from\("garmin_series"\)\.upsert\(\{ \.\.\.\(uid \? \{ user_id: uid \} : \{\}\), id, series: seriesParaGuardar\(fit\.series\) \}, \{ onConflict: "user_id,id" \}\)/);
  assert.ok(!/pesos/.test(f.replace(/\/\*[\s\S]*?\*\//g, "")), "o upsert da função nunca manda pesos"); assert.ok(!/from\("garmin_ativ"\)\.(upsert|update|insert|delete)/.test(f));
  assert.match(f, /\.in\("tipo", TIPOS_FORCA\)/); assert.match(f, /setTimeout\(ok, 900\)/); assert.match(f, /r\.status === 429/);
  assert.match(idx, /corpo\.tipo === "series"\) return responder\(\{ ok: true, \.\.\.\(await sincSeries\(sb, tok, null, corpo\)\) \}\)/);
  assert.equal((idx.match(/passo\("garmin_series", \(\) => sincSeries\(adm, tok!, uid, \{ max: 4 \}\)\)/g) || []).length, 2, "rotina diária e repescagem");
});

test("site: lê garmin_series paginado e grava só pesos (com as séries quando não há linha)", () => {
  assert.match(sa, /SB\.from\("garmin_series"\)\.select\("id,series,pesos"\)\.order\("id"\)\.range\(f,f\+499\)/);
  const g = sa.slice(sa.indexOf("function saudeSeriesPesos"), sa.indexOf("/* Resumo da semana com IA"));
  assert.match(g, /upsert\(linha,\{onConflict:"user_id,id"\}\)/); assert.match(g, /var linha=\{id:\+id,pesos:pesos\};if\(series\)linha\.series=NUCLEO\.sauSeriesCompactas\(series\)/);
});
