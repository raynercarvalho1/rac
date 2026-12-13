---
titulo: Open Finance pela Pluggy sem dia de fechamento: cartão sincronizado escondia a fatura do ciclo atual
tipo: erro
categoria: financas
tags: minhas-financas, pluggy, faturas, cartao
estado: ativo
origem: 13/12/2026, primeira conexão real
data: 2026-12-13
---

## Causa

Pelo Open Finance a Pluggy entrega só as faturas fechadas (/bills) e não traz closeDate nem balanceCloseDate. Sem dia_fechamento, NUCLEO.mfFaturas não calcula a fatura do ciclo atual, e o cartão sincronizado não tinha como receber esse dia na tela.

## Solução

Botão Informar fechamento no cartão sincronizado, que grava só dia_fechamento. A sincronização só troca esse dia se a instituição mandar um. O aviso Falta o dia de fechamento aparece no cartão. Versão 2026-12-13.3.

## Prevenção

Antes de prometer um campo do provedor, confirmar com uma conexão real. Teste no Chromium: cartão sincronizado sem fechamento avisa e grava só o dia.
