---
titulo: Somar a view compras não dá o gasto do mês da Central
tipo: erro
categoria: financas
tags: compras, central, gasto
estado: ativo
origem: 12/12/2026, tela Finanças
data: 2026-12-12
---

A view compras traz uma linha por item de nota com valor_total bruto (sem descontar itens.desconto) e não inclui os pedidos online.

## Causa

O gasto da Central sai de NUCLEO.cuResumo sobre a base da Central (descontos, frete, cancelados, duplicidade, pedidos online).

## Solução

Na tela Finanças o quadro Compras do mês virou atalho para a Central, sem número próprio.

## Prevenção

Valor de gasto do mês em tela nova: reusar a base e o cuResumo da Central ou linkar para ela; nunca somar compras.valor_total.
