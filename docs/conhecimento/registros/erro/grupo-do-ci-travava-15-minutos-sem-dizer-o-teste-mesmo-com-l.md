---
titulo: Grupo do CI travava 15 minutos sem dizer o teste, mesmo com limite por teste
tipo: erro
categoria: testes
tags: ci, playwright, flake
estado: ativo
origem: main, 23/12/2026
data: 2026-12-23
---

A parte 3 foi cancelada pelo limite do job, com um Chromium e um processo de teste ainda vivos. Nenhum teste reprovado.

## Causa

O --test-timeout do Node marca o teste, mas não encerra o arquivo se sobra processo aberto (padrão reproduzido com um processo filho). O teste exato que travou não foi identificado.

## Solução

1

## Prevenção

Se um grupo falhar por tempo, o nome agora aparece nas anotações: corrigir esse teste. Não aumentar o limite do job.
