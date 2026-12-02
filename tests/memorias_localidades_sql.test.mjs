import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const sql = fs.readFileSync(new URL("../supabase/076_memorias_localidades.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const semComentarios = sql.replace(/--.*$/gm, "");

test("076 é aditiva e preserva os dados legados", () => {
  for (const x of ["pais_codigo char(2)", "uf_codigo char(2)", "municipio_codigo_ibge char(7)", "cidade text", "estado text", "pais text"]) assert.ok(sql.includes(x), x);
  assert.doesNotMatch(semComentarios, /\b(drop\s+table|truncate|delete\s+from)\b/i);
  assert.doesNotMatch(semComentarios, /update\s+public\.(lugares|mem_momentos)\s+set\s+(cidade|estado|pais)\b/i);
  assert.match(sql, /set pais_codigo = 'BR'[\s\S]*?uf_codigo is not null/i);
});

test("076 valida o formato e a hierarquia dos códigos", () => {
  assert.match(sql, /pais_codigo ~ '\^\[A-Z\]\{2\}\$'/);
  assert.match(sql, /uf_codigo ~ '\^\[A-Z\]\{2\}\$'/);
  assert.match(sql, /municipio_codigo_ibge ~ '\^\[0-9\]\{7\}\$'/);
  assert.match(sql, /municipio_codigo_ibge is null or uf_codigo is not null/i);
  assert.match(sql, /or pais_codigo = 'BR'/i);
});

test("076 sincroniza localidade e exige lugar do mesmo espaço", () => {
  assert.match(sql, /create or replace function public\.mem_localidade_guarda\(\)/i);
  assert.match(sql, /where id = new\.lugar_id and espaco_id = new\.espaco_id/i);
  for (const x of ["pais_lugar_incompativel", "uf_lugar_incompativel", "municipio_lugar_incompativel"]) assert.ok(sql.includes(x));
  assert.match(sql, /before insert or update of lugar_id, pais_codigo, uf_codigo, municipio_codigo_ibge/i);
});

test("076 não concede acesso a anon", () => {
  assert.match(sql, /revoke all on function public\.mem_localidade_guarda\(\) from public, anon/i);
  assert.doesNotMatch(semComentarios, /grant\s+[^;]+\s+to\s+anon/i);
});
