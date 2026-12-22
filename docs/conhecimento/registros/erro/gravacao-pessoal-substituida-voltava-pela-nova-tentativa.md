---
titulo: Gravação pessoal substituída voltava pela nova tentativa e virava conflito consigo mesma
tipo: erro
categoria: codigo
tags: pessoal, sincronizacao, desfazer, rede, conflito
estado: resolvido
origem: revisão independente do lote da Agenda no iPhone (21/12/2026)
data: 2026-12-22
---

Em rede ruim, duas gravações seguidas da mesma chave da `pessoal` (Feito e Desfazer) podiam terminar com a primeira valendo na conta, ou com um conflito como se fosse outro aparelho.

## Causa

`pessoalGravar` só cancelava a espera de 400 ms: a nova tentativa (3 s depois da falha) de uma gravação já substituída continuava, e a segunda gravação lia a data da primeira antes de saber que era dela.

## Solução

Por chave (`GRAV`, js/app.js): uma gravação espera a anterior terminar, a tentativa substituída desiste e a data que este aparelho enviou não conta como mudança de outro. Quem espera o resultado recebe o desfecho da última, e rede pendurada é cancelada em 20 s para a chave não ficar presa.

## Prevenção

`tests/pessoal_gravar.test.mjs` simula falha, resposta lenta, resposta perdida e conflito verdadeiro.
