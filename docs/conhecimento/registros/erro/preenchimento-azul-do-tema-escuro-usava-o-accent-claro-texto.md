---
titulo: Preenchimento azul do tema escuro usava o accent claro (texto escuro sobre azul-claro) em vez do azul primário do Metis
tipo: erro
categoria: visual
tags: metis, tema-escuro
estado: ativo
origem: Metis Etapa 4
data: 2026-11-29
guarda: tests/acabamento_metis.test.mjs
---

Sintoma: botões sem classe, .filebtn e chips ativos ficavam azul-claro com texto escuro no tema escuro (Aniversários, Lista de compras), fora do padrão do Metis.

## Causa

As regras antigas usam background:var(--accent); no tema escuro do dono --accent é o azul claro de texto (#93C5FD), não o de preenchimento.

## Solução

Regras do dono para esses elementos usam var(--rac-dodger) com texto branco nos dois temas.

## Prevenção

Preenchimento usa --rac-dodger; --accent fica para texto e links. A varredura de capturas em tema escuro mostra o caso.
