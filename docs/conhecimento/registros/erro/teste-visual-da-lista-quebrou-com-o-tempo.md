---
titulo: Teste visual da Lista quebrou sozinho com a passagem do tempo (compras fictícias com data fixa)
tipo: erro
categoria: testes
tags: testes, playwright, datas, lista, acabando
estado: ativo
origem: PR #286, 18/12/2026
data: 2026-12-18
---

## Causa

As compras de tests/_app_simulado.mjs vão até 28/11/2026 com datas fixas, e NUCLEO.previsaoCompras descarta produto sem compra há mais de 21 dias (ou 2,5 intervalos). A partir de 18/12/2026 o 'possivelmente acabando' ficou vazio e registros_visual esperou o item até estourar o tempo, também na main.

## Solução

O teste fixa o relógio do navegador em 01/12/2026 com antesDeAbrir: (p) => p.clock.setFixedTime(...).

## Prevenção

Teste que depende de 'hoje' e usa dados com data fixa deve fixar o relógio (page.clock) ou gerar as datas a partir de hoje.
