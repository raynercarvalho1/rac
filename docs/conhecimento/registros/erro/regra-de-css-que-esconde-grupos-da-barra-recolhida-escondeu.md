---
titulo: Regra de CSS que esconde grupos da barra recolhida escondeu a própria navegação (#navgrp também é .grp)
tipo: erro
categoria: visual
tags: metis, barra-lateral
estado: ativo
origem: Metis Etapa 3
data: 2026-11-29
guarda: tests/menu_lateral.test.mjs
---

Sintoma: no modo recolhido (64 px) a barra lateral ficava vazia.

## Causa

A regra .lado-mini .side .grp{display:none} atingia também a nav#navgrp, que tem a classe grp.

## Solução

Seletor passou a .grp:not(#navgrp).

## Prevenção

Ao esconder grupos por classe genérica, conferir a nav principal; o cabeçalho tem teste de interação (recolher, gaveta, busca, captura) fora da suíte, rodar a cada mudança de shell.
