---
titulo: Cor de fundo (--rac-tinta-*) usada como cor de texto some no tema escuro
tipo: erro
categoria: design
tags: css, tokens, tema-escuro, contraste
estado: ativo
origem: 13/12/2026, Minhas Finanças (captura 440 px)
data: 2026-12-13
---

## Causa

O valor das entradas usava color:var(--rac-tinta-ok); as tintas são fundos suaves e, no escuro, ficam quase da cor do cartão.

## Solução

Texto colorido usa --rac-ok/--rac-erro/--rac-info; selo e marcador cheio usam --rac-*-fill com --rac-sobre-fill.

## Prevenção

Nunca usar --rac-tinta-* em 'color'; conferir as capturas nos dois temas antes de fechar.
