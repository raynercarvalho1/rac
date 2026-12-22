---
titulo: Fila sem internet apagava o que o banco recusava
tipo: erro
categoria: codigo
tags: fila, offline, app.js
estado: ativo
origem: auditoria de 22/12/2026
data: 2026-12-22
relacionados: decisao/regra-do-servidor-gerada-do-nucleo
---

Uma alteração feita sem internet e recusada pelo banco sumia sem aviso.

## Causa

processarFila tirava a operação depois das tentativas e seguia.

## Solução

A operação fica retida, à vista (Tentar de novo ou Descartar), e as da mesma linha esperam atrás dela.

## Prevenção

Nada sai da fila sem ter sido gravado ou descartado pela pessoa (tests/confianca_lote1.test.mjs).
