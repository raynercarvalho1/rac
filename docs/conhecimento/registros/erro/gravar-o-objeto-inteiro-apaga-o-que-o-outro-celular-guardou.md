---
titulo: Gravar o objeto inteiro apaga o que o outro celular guardou
tipo: erro
categoria: dados
tags: jsonb, concorrencia, viagens
estado: ativo
origem: revisão do lote Viagens, 29/12/2026
data: 2026-12-29
---

## Causa

A tela montava pref e bilhete (jsonb) com a cópia em memória e gravava tudo. Com a viagem aberta em dois celulares, marcar um item apagava o código da reserva que o outro tinha acabado de guardar, sem erro.

## Solução

bilhete: função no banco que muda só a chave (viagens_bilhete). pref: vjPref relê do banco e junta só as chaves mudadas (null apaga).

## Prevenção

Coluna jsonb usada por duas pessoas nunca é gravada inteira a partir da memória. O teste muda o banco por fora entre a leitura e o toque.
