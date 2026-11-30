---
titulo: Remédios classificados como Mercearia na nota fiscal
tipo: erro
categoria: mercado
tags: mercado, classificacao, fiscal
estado: resolvido
origem: docs/planejamento/historico-diario.md (20/11/2026)
data: 2026-11-20
guarda: tests/mercado_classificacao.test.mjs
---

Nota da Drogasil entrou com os dois medicamentos em Mercearia.

## Causa

Não havia categoria Farmácia nem regra de medicamento, e a entrada automática trocava "sem classificação" por "Mercearia".

## Solução

Farmácia virou a 12ª categoria oficial; regra de medicamento por princípio ativo, marca, dose e forma farmacêutica; sem classificação segura o produto recebe etiqueta própria, nunca Mercearia.

## Prevenção

Nunca trocar "sem classificação" por uma categoria real; o estabelecimento nunca classifica sozinho.
