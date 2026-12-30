---
titulo: Teste de tela que usa a internet de verdade falha de vez em quando no CI
tipo: erro
categoria: testes
tags: testes, ci, rac-hoje
estado: ativo
origem: PR #365, tests/barra_ios_ajuste.test.mjs
data: 2026-12-30
---

## Causa

O app simulado troca o Supabase, mas deixa passar clima e placares. O RAC Hoje só se desenha quando essas fontes respondem; quando a resposta demorou, a página cresceu e rolou durante a medição do teste da barra do iPhone (7 rolagens em vez de 0). Reproduzido atrasando as respostas em 6,8 s.

## Solução

O teste corta tudo que não é local (antesDeAbrir com ctx.route e abort) e só mede depois que a altura da página fica parada.

## Prevenção

Teste de tela que mede posição, rolagem ou altura no app completo corta a rede externa e espera a página assentar. Falha intermitente se investiga atrasando a rede, não só freando o processador.
