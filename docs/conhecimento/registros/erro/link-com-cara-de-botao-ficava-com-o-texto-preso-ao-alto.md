---
titulo: Link com cara de botão ficava com o texto preso ao alto
tipo: erro
categoria: visual
tags: css, botao, celular
estado: ativo
origem: validação de design de 30/12/2026
data: 2026-12-30
---

## Causa

As regras de alvo de toque deram min-height de 44 px a .ghostbtn, .seg a e .xacts a. O <button> centraliza o texto sozinho, o <a> não: o texto ficou 6 a 8 px acima do centro em nove telas, e cada tela remendava a sua.

## Solução

Uma regra só em css/rac-tech.css: inline-flex com align-items e justify-content no centro, com :not([hidden]) para não reabrir link escondido.

## Prevenção

min-height em <a> sempre junto de inline-flex. tests/acabamento_lote1.test.mjs mede a distância entre o centro do texto e o do alvo.
