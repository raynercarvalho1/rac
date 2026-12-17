---
titulo: Inbox: e-mail formatado cortado, moldura presa em 240 px
tipo: erro
categoria: inbox
tags: inbox, html, iframe, iphone
estado: ativo
origem: relato do dono no iPhone, 17/12/2026, PR #285
data: 2026-12-17
relacionados: decisao/inbox-imagens-dos-e-mails-carregam-sempre
---

Alguns e-mails (ex.: Mercado Livre) abriam só pela metade: a moldura ficava com a altura padrão do CSS (240 px) e o resto só rolando dentro dela.

## Causa

A altura só era medida no evento load do iframe, que só chega quando TODAS as imagens terminam. Com imagens da internet liberadas, um pixel ou banner lento (ou que nunca responde) segura o load e a medida nunca acontece. E-mails com html/body height:100% ou overflow:hidden também prendiam a medida.

## Solução

inboxMolduraAltura mede o body (scrollHeight/offsetHeight, NUCLEO.inbHtmlAltura, 120 a 20000) logo que o texto existe, a cada imagem que chega ou falha (load/error em captura), por ResizeObserver e em tempos até 12 s; o documento da moldura força html:root,html:root>body{height:auto;overflow:visible} com !important.

## Prevenção

Nunca depender só do load para medir conteúdo com recursos externos. A validação visual do Inbox (scripts/validacao_visual_inbox.mjs) tem uma imagem que nunca responde e exige moldura com mais de 300 px.
