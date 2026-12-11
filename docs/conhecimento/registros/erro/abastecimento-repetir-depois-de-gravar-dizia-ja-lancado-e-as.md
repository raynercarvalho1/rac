---
titulo: Abastecimento: repetir depois de gravar dizia 'já lançado' e as fotos nunca subiam
tipo: erro
categoria: dados
tags: veiculos, abastecimento, fotos, duplicidade
estado: ativo
origem: 11/12/2026, Lote 4 do RAC Mobile
data: 2026-12-11
---

## Causa

Na repetição (resposta perdida ou app recarregado), abDuplicado comparava o lançamento com o próprio registro gravado na primeira tentativa (ignorar=null no novo) e, se passasse, o insert repetido (23505) pulava o envio das fotos.

## Solução

O id da tela vai no rascunho; abDuplicado ignora o próprio id; o 23505 atualiza o mesmo registro e devolve os anexos que ele já tem; as fotos sobem só se ainda não subiram.

## Prevenção

Gravação idempotente com id do aparelho deve tratar o repetido como o mesmo registro (atualizar e completar), nunca como duplicado.
