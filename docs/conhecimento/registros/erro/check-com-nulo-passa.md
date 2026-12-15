---
titulo: CHECK do Postgres deixa passar valor nulo: 'valor e unidade juntos' precisa de is not null
tipo: erro
categoria: banco
tags: sql, check, constraint, nulo, radar
estado: ativo
origem: 093, 14/12/2026
data: 2026-12-14
---

## Causa

Em CHECK, uma expressão que dá NULL conta como aprovada. A regra (a is null and b is null) or (a > 0 and b in ('g','ml')) aceitava medida_valor = 500 com medida_unidade nula, porque b in (...) com b nulo dá NULL.

## Solução

Escrever os dois lados explicitamente: (a is not null and b is not null and a > 0 and b in (...)).

## Prevenção

Toda regra de campos que andam juntos ganha teste no PGlite com um preenchido e o outro nulo (tests/radar_entrega1.test.mjs pegou este antes da produção).
