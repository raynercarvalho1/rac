---
titulo: Barra lateral do dono crescia até o tamanho do conteúdo e não rolava sozinha; hover do indicador em destaque apagava o texto
tipo: erro
categoria: visual
tags: metis, menu, hover
estado: ativo
origem: Registros e ícones
data: 2026-11-29
guarda: tests/menu_lateral.test.mjs, tests/registros_visual.test.mjs
---

Sintoma 1: no desktop do dono os últimos itens do menu ficavam inacessíveis sem reduzir o zoom (barra de ≈ 2.500 px, a roda do mouse rolava a página). Sintoma 2: ao passar o mouse no indicador azul (Compras: gasto do período) o conteúdo sumia.

## Causa

1) A regra do shell do dono deixou height:auto e max-height:none na barra fixa. 2) O hover genérico a.rac-kpi:hover trocava o fundo para cinza-claro e o indicador em destaque mantinha o texto branco.

## Solução

1) Altura explícita (100dvh − cabeçalho), overflow-y:auto e overscroll-behavior:contain. 2) O hover genérico exclui .rac-kpi--destaque.

## Prevenção

tests/menu_lateral.test.mjs e o teste do indicador em destaque em tests/registros_visual.test.mjs (dono e Fernanda, claro e escuro).
