---
titulo: Hora gravada em UTC cortada como texto punha no dia seguinte o que aconteceu depois das 21h
tipo: erro
categoria: frontend
tags: data, fuso, bebe, utc
estado: ativo
origem: tests/rotina_pendencias.test.mjs
data: 2026-12-30
---

bebeDias usava os 10 primeiros caracteres do timestamptz devolvido pelo banco.

## Causa

O banco devolve timestamptz em UTC; os 10 primeiros caracteres são o dia de Greenwich, não o de Brasília.

## Solução

NUCLEO.bebeLocal converte para Brasília antes de separar por dia.

## Prevenção

Nunca separar por dia com slice(0,10) um timestamptz do banco: converter antes. Coluna date pode.
