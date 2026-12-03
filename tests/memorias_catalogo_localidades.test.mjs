import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const sql = fs.readFileSync(new URL("../supabase/077_memorias_catalogo_localidades.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const semComentarios = sql.replace(/--.*$/gm, "");

test("077 cria catálogo relacional próprio e sem códigos oficiais", () => {
  assert.match(sql, /create table if not exists public\.localidades_estados/i);
  assert.match(sql, /create table if not exists public\.localidades_municipios/i);
  assert.match(sql, /estado_id smallint not null references public\.localidades_estados/i);
  assert.match(sql, /unique \(estado_id,\s*nome\)/i);
  assert.match(sql, /add column if not exists estado_id smallint references public\.localidades_estados/i);
  assert.match(sql, /add column if not exists municipio_id integer references public\.localidades_municipios/i);
  assert.doesNotMatch(semComentarios, /municipio_codigo_ibge\s*=/i);
});

test("077 contém os 27 estados e 5.570 municípios sem duplicidade", () => {
  const bloco = sql.match(/insert into public\.localidades_municipios\(estado_id,nome\)[\s\S]*?as v\(uf,nome\)/i);
  assert.ok(bloco, "carga estática de municípios");
  const linhas = bloco[0].match(/^\s*\('[A-Z]{2}',\s*'(?:[^']|'')*'\),?$/gm) || [];
  assert.equal(linhas.length, 5570);
  const estados = sql.match(/^\s*\('[A-Z]{2}',\s*'(?:[^']|'')*'\),?$/gm) || [];
  assert.equal(estados.length, 5597);
  assert.match(sql, /insert into public\.localidades_estados/i);
});

test("077 mantém leitura autenticada e bloqueia anon", () => {
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /grant select on public\.localidades_estados, public\.localidades_municipios to authenticated/i);
  assert.match(sql, /revoke all on public\.localidades_estados, public\.localidades_municipios from anon, authenticated/i);
  assert.doesNotMatch(semComentarios, /grant\s+[^;]+\s+to\s+anon/i);
});

test("077 sincroniza município, estado e textos no momento", () => {
  assert.match(sql, /municipio_estado_incompativel/i);
  assert.match(sql, /new\.estado_id:=m\.estado_id/i);
  assert.match(sql, /new\.uf_codigo:=e\.sigla/i);
  assert.match(sql, /before insert or update of lugar_id,pais_codigo,uf_codigo,municipio_codigo_ibge,estado_id,municipio_id/i);
});
