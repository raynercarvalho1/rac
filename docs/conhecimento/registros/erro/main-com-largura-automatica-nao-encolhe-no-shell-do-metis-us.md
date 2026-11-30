---
titulo: Main com largura automática não encolhe no shell do Metis: use largura explícita e overflow-x:clip no app
tipo: erro
categoria: visual
tags: metis, layout, teste-visual
estado: ativo
origem: Metis Etapa 1
data: 2026-11-29
guarda: tests/acabamento_metis.test.mjs
---

Sintoma: rolagem lateral e mapa/cartões mais largos que a tela (main medido com 394 a 503 px num celular de 390 px) e conteúdo coberto pela barra no tablet.

## Causa

Com o shell fixo, a largura automática do main seguiu o conteúdo; um escalonamento de animação também estourava o documento.

## Solução

main com width:100% no celular e calc(100% - var(--rac-lado-w)) no computador, overflow-x:clip no .app e transition:none no celular.

## Prevenção

Rodar os testes visuais (workspace, mapa, timeline) em 3 larguras depois de mexer no shell.
