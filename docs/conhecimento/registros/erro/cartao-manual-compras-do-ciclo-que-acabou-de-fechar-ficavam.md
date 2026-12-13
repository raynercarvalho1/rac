---
titulo: Cartão manual: compras do ciclo que acabou de fechar ficavam fora de qualquer fatura
tipo: erro
categoria: financas
tags: minhas-financas, faturas, cartao
estado: ativo
origem: 13/12/2026, Minhas Finanças
data: 2026-12-13
---

## Causa

NUCLEO.mfFaturas calculava só a fatura do ciclo atual; entre o fechamento e o vencimento, a fatura fechada (não entregue pela instituição) sumia.

## Solução

mfFaturas calcula também o ciclo que acabou de fechar (só se tiver valor e a instituição não tiver entregue a da mesma referência); mfAgenda ignora fatura com valor 0.

## Prevenção

Testar o cartão manual com a data de hoje entre o fechamento e o vencimento (teste em tests/minhas_financas.test.mjs).
