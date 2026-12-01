---
titulo: Ícone da lista de notas esticava no desktop (1º span era o ícone da categoria)
tipo: erro
categoria: visual
tags: fiscal, css
estado: ativo
origem: sessão 01/12/2026
data: 2026-12-01
---

## Causa

A regra nova da lista de notas usou summary>span:first-of-type para dar espaço ao texto, mas categorias.js injeta o ícone rac-cat-ico como primeiro span do summary; o ícone cresceu e empurrou o texto para a direita no desktop.

## Solução

Regra no span sem as classes rac-cat-ico e fxchip, e flex:none no ícone.

## Prevenção

Nunca usar first-of-type em linha que recebe ícone injetado por categorias.js; validar a lista no desktop além do celular (teste em fiscal_tela).
