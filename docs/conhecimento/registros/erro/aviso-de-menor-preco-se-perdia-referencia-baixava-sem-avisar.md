---
titulo: Aviso de "menor preço" se perdia porque a referência baixava sem o aviso ter saído
tipo: erro
categoria: servidor
tags: viagens, avisos, notificacoes, cota
estado: ativo
origem: revisão do diff de Viagens antes de publicar
data: 2026-12-27
---

Causa: o valor de comparação (menor_visto) era gravado a cada leitura. Queda lenta, envio que falhou ou aviso segurado por 24 h nunca mais avisavam. Solução: a referência só baixa quando o aviso sai; envio que falha fica pendente e é tentado na rodada seguinte. Prevenção: em todo aviso por comparação, testar queda lenta e falha de envio. No mesmo lote: contador de cota não pode morar em linha que o usuário apaga (viagens_uso) e a conferência do teto precisa ser feita no banco, com trava, junto da gravação (viagens_reservar).
