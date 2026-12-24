---
titulo: Redesenho de fundo apagava o que a pessoa digitava e reabilitava o botão no meio da gravação
tipo: erro
categoria: frontend
tags: caixa, formulario, concorrencia
estado: ativo
origem: Revisão da Caixa inteligente 24/12/2026
data: 2026-12-24
---

## Causa

A tela inteira é refeita quando uma leitura de fundo termina; o que foi digitado e a trava ficavam só nos elementos da tela, e a trava do grupo só na primeira foto.

## Solução

Digitação guardada em estado (CXI.form2), id do registro gerado no aparelho antes de gravar, trava por todos os itens do grupo e redesenho de fundo que espera o campo perder o foco (cxiDes).

## Prevenção

Tela que se redesenha sozinha: estado fora do DOM, trava em estado antes da gravação, id criado no aparelho, e teste com redesenho no meio e dois toques.
