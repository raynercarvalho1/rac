---
titulo: Id de sinal com a data do dia faz o sinal dispensado voltar no dia seguinte
tipo: erro
categoria: codigo
tags: rac-intelligence, sinais
estado: ativo
origem: Lote 5.1, 28/11/2026
data: 2026-11-28
guarda: tests/intelligence_nucleo.test.mjs
---

## Causa

O id do sinal de Agenda usava priId (tipo, data e título). Para item calculado sem id, como o aviso de backup, a data é sempre hoje, então o id muda todo dia e a preferência de dispensar ou adiar (guardada por id) não casa mais.

## Solução

Para prazo calculado sem id próprio o id usa só tipo e título (nucleo.js, sgRegraAgenda); com id próprio, usa o id.

## Prevenção

Todo tipo de sinal precisa de id estável entre dias: teste de dispensar e adiar atravessando dias (intelligence_nucleo); nunca colocar a data corrente na chave de entidade.
