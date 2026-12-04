---
titulo: Camada de tokens do dono: variaveis antigas apontam para --rac-* (Lote 7)
tipo: decisao
tags: design-system, tokens, icones
estado: ativo
origem: Lote 7 auditoria visual
data: 2026-12-04
---

## Motivo

O dono pediu a uniao das camadas. As variaveis antigas (--surface, --line, --accent...) dos tres blocos do dono viram var(--rac-*) com o mesmo valor; verificado por comparacao de 144 tokens resolvidos antes e depois. O :root da casa nao foi tocado. Emojis passam por RACcat.emoji (SVG so para o dono).
