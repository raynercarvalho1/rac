---
titulo: plpgsql: IF com CASE dentro da condição dá "syntax error at end of input"
tipo: erro
categoria: banco
tags: plpgsql, sql, migration, pglite, sintaxe
estado: ativo
origem: migration 087, 11/12/2026
data: 2026-12-11
relacionados: decisao/ia-dos-sinais-teto-por-modulo-no-banco-cache-de-7-dias-e-automatica-semanal
---

## Causa

O plpgsql lê a condição do IF até o primeiro THEN; "if case when X then Y else true end then" corta no THEN do CASE e o corpo da função fica incompleto ("syntax error at end of input" no CREATE FUNCTION inteiro). Também não confie em curto-circuito de OR para proteger um cast: o Postgres não garante a ordem.

## Solução

Calcular o valor numa variável antes (if jsonb_typeof(v) = 'number' then v_num := ...; end if;) e comparar a variável.

## Prevenção

Rodar a migration no PGlite (tests/*_sql.test.mjs) antes de aplicar em produção.
