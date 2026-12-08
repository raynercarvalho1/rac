---
titulo: Zoom do iPhone ao tocar em campo: campos herdavam 15px (login e busca 14px)
tipo: erro
categoria: interface
tags: mobile, iphone, zoom, css
estado: ativo
origem: RAC Mobile Lote 1, 08/12/2026
data: 2026-12-08
---

## Causa

O Safari amplia a tela ao focar campo com fonte menor que 16px. No celular o corpo é 15px e input,select usam font:inherit (index.html); a busca do cabeçalho (rac-tech.css) e o login tinham 14px. Também não havia touch-action:manipulation (toque duplo ampliava).

## Solução

css/rac.css, fim: campos de digitação com font-size:max(16px,1em)!important em max-width:860px ou pointer:coarse; html{touch-action:manipulation}; pinça liberada. Versão 2026-12-08.2.

## Prevenção

tests/mobile_base.test.mjs percorre as rotas do dono e da casa a 440x956 e reprova campo abaixo de 16px ou rolagem lateral. Campo novo não precisa de regra própria; não usar user-scalable=no.
