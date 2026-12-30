---
titulo: Botão de ação que só abre um formulário parece não ter feito nada
tipo: erro
categoria: interface
tags: viagens, ux
estado: ativo
origem: docs/viagens.md
data: 2026-12-30
relacionados: estado/viagens-acompanhando-site-2026-12-30-1
---

## Causa

O dono tocou em Acompanhar este feriado e a viagem sumiu. O botão só abria a viagem nova preenchida e exigia salvar no fim da página; o teste confirmava esse desenho em vez do resultado que a pessoa espera.

## Solução

O toque grava com os dados já conhecidos, leva para a lista onde o item novo aparece e avisa; falha é dita junto do botão.

## Prevenção

Botão com verbo de ação faz a ação inteira, e o teste de tela verifica o item criado e visível na tela seguinte.
