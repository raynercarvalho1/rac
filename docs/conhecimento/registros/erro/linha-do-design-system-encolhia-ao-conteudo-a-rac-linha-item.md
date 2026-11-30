---
titulo: Linha do Design System encolhia ao conteúdo (a.rac-linha-item inline-flex) e deixava cartões do mesmo widget com larguras diferentes
tipo: erro
categoria: visual
tags: css, cartoes
estado: ativo
origem: PR #140
data: 2026-11-29
guarda: tests/acabamento_metis.test.mjs
---

Sintoma: no celular, os cartões de 'Compras: últimos estabelecimentos' e do 'Agenda: próximos' tinham larguras diferentes (242 a 324 px) e os valores não alinhavam.

## Causa

Uma regra do shell fazia a.rac-linha-item display:inline-flex, que não estica até o li.

## Solução

width:100% e box-sizing:border-box em .rac-lista .rac-linha-item; valores tabulares e sem quebra.

## Prevenção

tests/acabamento_metis.test.mjs mede a largura de cada linha contra o li em três larguras e dois temas.
