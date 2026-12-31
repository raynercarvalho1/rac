---
titulo: Teste de tela falha das 21h à meia-noite por causa do fuso
tipo: erro
categoria: testes
tags: playwright, fuso, data, ci
estado: ativo
origem: suíte local de 30/12/2026
data: 2026-12-31
relacionados: erro/teste-de-tela-travado-pela-fonte-do-google
---

`tests/rotina_pendencias.test.mjs` falhava das 21h à meia-noite de Brasília: esperava "hoje" em Brasília e a página gravava o dia seguinte. O site estava certo.

## Causa

O navegador do teste usa o fuso da máquina (UTC na nuvem e no GitHub); o teste calculava a data de Brasília.

## Solução

Teste que calcula data de Brasília abre a página com `contexto: { timezoneId: "America/Sao_Paulo" }` no `abrirApp`. Suíte longa que atravessa a meia-noite UTC pode acusar "há 2 dias" em vez de "há 1 dia": repetir o arquivo antes de concluir.
