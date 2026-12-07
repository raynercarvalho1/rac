---
titulo: Itens do dia e Agenda ignoravam registro da família finalizado em outra tela
tipo: erro
categoria: familia
tags: agenda, hoje, familia, eddie
estado: ativo
origem: Correção 07/12/2026
data: 2026-12-07
---

## Causa

NUCLEO.agendaItens gerava o aviso de próxima data (e vigência, garantia) a partir de registros.proxima sem olhar dados.cicloVida; o botão Finalizar da tela da família grava cicloVida.estado resolvido, mas a Agenda e o RAC Hoje continuavam mostrando a consulta do Eddie como atrasada.

## Solução

agendaItens pula registros com cicloVida resolvido ou arquivado (ainda contam como o mais novo do tipo); teste em nucleo_fase2.test.mjs.

## Prevenção

Toda fonte que lista pendências a partir de registros deve respeitar o ciclo de vida (famCiclo) antes de gerar aviso.
