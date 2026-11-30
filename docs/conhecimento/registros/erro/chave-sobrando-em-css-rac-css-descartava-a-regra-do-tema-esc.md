---
titulo: Chave } sobrando em css/rac.css descartava a regra do tema escuro manual do dono
tipo: erro
categoria: visual
tags: css, tema-escuro, metis
estado: resolvido
origem: Lote RAC Knowledge preventivo, 30/11/2026; css/rac.css
data: 2026-11-30
relacionados: erro/bloco-media-duplicado-sem-a-chave-final-aninhou-a-regra-da-f
guarda: tests/guardas_erros.test.mjs
---

## Causa

A regra @media (prefers-color-scheme: dark) das variáveis do dono terminava em }}} (uma chave a mais). O } solto no topo do arquivo entra no seletor da regra seguinte, html.logado:not(.casa)[data-theme=dark], e o navegador descarta essa regra; com data-theme=dark escolhido à mão, o fundo seguia claro (medido no Chromium: --bg #F6F8FC em vez de #080D18).

## Solução

Removida a chave sobrando; medido de novo (--bg #080D18 no tema escuro manual).

## Prevenção

tests/guardas_erros.test.mjs confere o equilíbrio de chaves de css/*.css e de cada <style> do index.html. Depois de editar CSS por script, rodar esse teste.
