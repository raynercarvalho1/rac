---
titulo: Google Flights (SerpApi) só devolve os 60 dias de histórico com 1 adulto e um aeroporto de cada lado
tipo: erro
categoria: servidor
tags: viagens, serpapi, historico
estado: ativo
origem: primeira rodada real em produção, 27/12/2026
data: 2026-12-27
---

## Causa

A busca do histórico ia com todos os aeroportos da viagem (VCP,CGH). A resposta vem com preço, mas sem price_insights.price_history: 0 dias, sem erro. Os testes simulados não mostravam isso.

## Solução

lerHistorico usa o par do voo mais barato já lido (aero_de e aero_para da última leitura do grupo) e guarda o par na linha. Prova: VCP,CGH deu 0 dias; VCP deu 61.

## Prevenção

Parâmetro novo de API externa: provar com a combinação que o dono usa de verdade, não só com o caso mais simples.
