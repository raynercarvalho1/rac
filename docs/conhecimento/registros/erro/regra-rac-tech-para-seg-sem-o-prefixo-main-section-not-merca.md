---
titulo: Regra RAC Tech para .seg sem o prefixo .main section:not(#mercado) não pega: o :not(#id) conta como id
tipo: erro
categoria: visual
tags: rac-tech, css, especificidade
estado: ativo
origem: 05/12/2026, Lote C
data: 2026-12-05
---

As abas da Newsletter (.seg.nltabs) continuaram com raio de 8 px depois de uma regra html.logado.rt .seg.nltabs.

## Causa

A regra genérica do RAC Tech html.logado.rt .main section:not(#mercado) .seg tem especificidade de id (o argumento do :not conta), então vence qualquer regra só com classes.

## Solução

Escrever a regra específica com o mesmo prefixo: html.logado.rt .main section:not(#mercado) .seg.nltabs.

## Prevenção

Ao estilizar abas, segmentos ou pílulas dentro das telas, partir do prefixo .main section:not(#mercado) (como a 4d faz com .famseg) e medir o estilo calculado no Chromium antes de dar por pronto.
