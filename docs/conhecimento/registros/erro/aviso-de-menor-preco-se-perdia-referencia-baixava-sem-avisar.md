---
titulo: Aviso de "menor preço" se perdia porque a referência baixava sem o aviso ter saído
tipo: erro
categoria: servidor
tags: viagens, avisos, notificacoes, cota
estado: ativo
origem: revisão do diff de Viagens antes de publicar
data: 2026-12-27
---

## Causa

O valor de comparação (menor_visto) era gravado a cada leitura. Queda lenta, envio que falhou ou aviso segurado por 24 h nunca mais avisavam.

## Solução

A referência só baixa quando o aviso sai; envio que falha fica pendente e é tentado na rodada seguinte.

## Prevenção

Em todo aviso por comparação, testar queda lenta e falha de envio. No mesmo lote: contador de cota não mora em linha que o usuário apaga (viagens_uso), e a conferência do teto é feita no banco, com trava, junto da gravação (viagens_reservar).
