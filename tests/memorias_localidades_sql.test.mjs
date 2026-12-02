// RAC Memórias · migration 076: localidades estruturadas.
// Teste de contrato do SQL; a aplicação real e o schema são conferidos em produção.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const sql = fs.readFileSync(new URL("../supabase/076_memorias_localidades.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const semComentarios = sql.replace(/--.*$/gm, "");

test("076 é aditiva e preserva os campos textuais e os registros legados", () => {
  assert.match(sql, /add column if not exists pais_codigo char\(2\)/i);
  assert.match(sql, /add column if not exists uf_codigo char\(2\)/i);
  assert.match(sql, /add column if not exists municipio_codigo_ibge char\(7\)/i);
  assert.match(sql, /add column if not exists cidade text/i);
  assert.match(sql, /add column if not exists estado text/i);
  assert.match(sql, /add column if not exists pais text/i);
  assert.doesNotMatch(semComentarios, /\b(drop\s+table|truncate|delete\s+from)\b/i);
  assert.doesNotMatch(semComentarios, /\b(update|delete\s+from)\s+public\.(lugares|mem_momentos)\b/i);
});

test("076 valida formato e hierarquia dos códigos de país, UF e município", () => {
  assert.match(sql, /pais_codigo ~ '\^\[A-Z\]\{2\}\$'/);
  assert.match(sql, /uf_codigo ~ '\^\[A-Z\]\{2\}\$'/);
  assert.match(sql, /municipio_codigo_ibge ~ '\^\[0-9\]\{7\}\$'/);
  assert.match(sql, /municipio_codigo_ibge is null or uf_codigo is not null/i);
  assert.match(sql, /or pais_codigo = 'BR'/i);
});

test("076 sincroniza dados do lugar para o momento sem permitir vínculo entre espaços", () => {
  assert.match(sql, /create or replace function public\.mem_localidade_guarda\(\)/i);
  assert.match(sql, /where id = new\.lugar_id and espaco_id = new\.espaco_id/i);
  assert.match(sql, /pais_lugar_incompativel/);
  assert.match(sql, /uf_lugar_incompativel/);
  assert.match(sql, /municipio_lugar_incompativel/);
  assert.match(sql, /before insert or update of lugar_id, pais_codigo, uf_codigo, municipio_codigo_ibge/i);
});

test("076 preserva RLS e MFA existentes; não concede acesso a anon", () => {
  assert.match(sql, /revoke all on function public\.mem_localidade_guarda\(\) from public, anon/i);
  assert.doesNotMatch(semComentarios, /grant\s+[^;]+\s+to\s+anon/i);
});
