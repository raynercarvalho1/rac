---
titulo: Token de legenda corrigido na camada errada: Metis redefinia 11,5 px
tipo: erro
tags: design-system, acessibilidade
estado: ativo
origem: Lote 5 auditoria visual
data: 2026-12-04
---

## Causa

O Lote 1 da auditoria visual subiu --rac-fs-legenda para 12px na camada base, mas a camada Metis (so dono) redefine o token para 11,5px; textos fixos de 11px no index.html tambem escapavam.

## Solução

Lote 5: token Metis para 12px, bloco do dono elevando textos fixos a 12px, .hb.cmp com grid-column 1/-1 (ocupava coluna de 12px).

## Prevenção

Ao ajustar token do design system, medir o valor computado no dono (getComputedStyle), nao so ler o CSS; ha duas camadas de tokens ate o Lote 6.
