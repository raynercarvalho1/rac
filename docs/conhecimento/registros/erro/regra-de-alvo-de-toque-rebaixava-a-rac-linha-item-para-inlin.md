---
titulo: Regra de alvo de toque rebaixava a.rac-linha-item para inline-flex (larguras e leiaute dos registros quebrados)
tipo: erro
categoria: visual
tags: css
estado: ativo
origem: PR #140
data: 2026-11-29
guarda: tests/acabamento_metis.test.mjs
---

Sintoma: no celular, linhas com data ou situação não empilhavam e cartões de link encolhiam ao conteúdo, enquanto as linhas div funcionavam.

## Causa

html.logado:not(.casa) li>a:only-child (alvo de toque de 44 px) aplicava display:inline-flex a a.rac-linha-item, mais específico que as regras do componente.

## Solução

li>a:only-child:not(.rac-linha-item) e width:100% na linha.

## Prevenção

tests/acabamento_metis.test.mjs mede display e largura de linhas em link e em div, nos três tamanhos.
