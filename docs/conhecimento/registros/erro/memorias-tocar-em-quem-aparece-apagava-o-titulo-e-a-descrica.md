---
titulo: Memórias: tocar em 'quem aparece' apagava o título e a descrição já digitados
tipo: erro
categoria: interface
tags: memorias, formulario, mobile
estado: ativo
origem: 11/12/2026, Lote 4 do RAC Mobile
data: 2026-12-11
---

## Causa

O chip chama mmDesenhar(), que redesenha a aba Adicionar inteira com campos novos e vazios; só as pessoas e o momento ficavam no estado (MMS).

## Solução

O rascunho (js/rascunho.js) guarda os campos e o controle antigo é salvo à força (ant.salvar(true)) antes de a tela nova restaurar em silêncio.

## Prevenção

Tela que se redesenha inteira com campos digitáveis precisa de estado ou de RACrascunho; teste em memorias_tela (último caso).
