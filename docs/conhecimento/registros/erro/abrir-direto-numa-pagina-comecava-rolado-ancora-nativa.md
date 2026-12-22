---
titulo: Abrir o app direto numa página começava rolado, com o topo sob o cabeçalho
tipo: erro
categoria: codigo
tags: ios, rolagem, rota, hash, css
estado: resolvido
origem: medição da Agenda no Chromium em 21/12/2026
data: 2026-12-22
---

Abrir o RAC direto em `#agenda` (endereço ou notificação tocada) começava 136 px abaixo do topo; navegando de outra tela, começava certo.

## Causa

O id da `<section>` é igual ao hash da rota: ao carregar, o navegador rola até essa âncora depois do `scrollTo(0,0)` de `route()`.

## Solução

`.main>section{scroll-margin-top:240px}` em `css/rac.css`: a âncora nativa cai no topo, sem repetir rolagem por tempo.

## Prevenção

`tests/agenda_iphone.test.mjs` abre direto em `#agenda` e exige rolagem 0.
