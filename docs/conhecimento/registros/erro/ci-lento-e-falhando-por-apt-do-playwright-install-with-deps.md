---
titulo: CI lento e falhando por apt do playwright install --with-deps (e reparo por repetição)
tipo: erro
categoria: processo
tags: ci, playwright, github-actions
estado: ativo
origem: sessão 01/12/2026
data: 2026-12-01
relacionados: decisao/politica-de-testes-proporcional-ao-risco-e-ci-em-partes-para
---

## Causa

ubuntu-latest passou a ser Ubuntu 26.04, que já traz as bibliotecas do Chromium; o --with-deps rodava apt em cada runner so para 9 pacotes de fontes dos espelhos da Ubuntu, que oscilaram (7 min 28 s; conexão recusada em security.ubuntu.com). Foi tratado primeiro com 3 tentativas e com ciclos repetidos de medição, sem ler o log do job.

## Solução

playwright install chromium (cache de ~/.cache/ms-playwright) sem apt, checagem ldd e install-deps uma única vez só se faltar biblioteca; sem laço de tentativas.

## Prevenção

Ler o log do job (gh api actions/jobs/ID/logs) antes de propor correção; não esconder oscilação de infra com repetição; uma execução controlada por mudança de CI; tests/ci_particao.test.mjs barra --with-deps e laço de tentativas.
