---
titulo: Teste de tela reprovava ao acaso por esperar sites de fora
tipo: erro
categoria: testes
tags: ci, playwright, flake, rede
estado: ativo
origem: PR #342, 22/12/2026
data: 2026-12-22
---

page.goto estourou 30 s ao abrir o app simulado, num teste que não tinha relação com o lote.

## Causa

O index.html pede fontes do Google, escudos da MLB e da ESPN e o script do Google; nos testes esses pedidos iam para a internet e o evento load esperava por eles. É a causa mais provável, não reproduzida.

## Solução

tests/_app_simulado.mjs abre o Chromium com --host-resolver-rules apontando esses hosts para NOTFOUND.

## Prevenção

Recurso externo novo no index.html entra na lista FORA de tests/_app_simulado.mjs. Atrás de proxy (nuvem) a regra não vale; confira sem HTTPS_PROXY.
