---
titulo: Botão no pé da tela perde o toque quando a barra do celular reaparece ao sair do campo
tipo: erro
categoria: interface
tags: celular, barra, formulario, hoje
estado: ativo
origem: tests/ajustes_cartoes.test.mjs
data: 2026-12-30
relacionados: decisao/validacao-de-design-topo-do-hoje-capturas-e-voltar-flutuante
---

Sintoma: em 440 × 956, tocar em Salvar na nota do RAC Hoje não gravava.

## Causa

A barra inferior some com um campo de texto em foco e volta quando ele perde o foco; o toque começava no botão, o campo perdia o foco, a barra aparecia por cima e o fim do toque caía nela.

## Solução

Ao abrir a edição, `focus({preventScroll:true})` e `scrollIntoView({block:"center"})`.

## Prevenção

Formulário que abre no meio de uma página longa deve ir para o centro da tela, para os botões não ficarem na faixa da barra inferior. Medir com o toque completo (não só o clique por código).
