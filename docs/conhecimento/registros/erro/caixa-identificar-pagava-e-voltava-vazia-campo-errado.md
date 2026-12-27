---
titulo: caixa.identificar pagava a IA e voltava vazia: validar() devolvia "dados" em vez de "resultado"
tipo: erro
categoria: ia
tags: ia, caixa, rac-ia, acoes
estado: ativo
origem: achado ao criar as ações de Viagens, 27/12/2026
data: 2026-12-27
---

## Causa

O contrato de Acao.validar é {ok, resultado, avisos}; a ação devolvia {ok, dados}. O servidor lê "resultado", então 4 identificações foram cobradas sem chegar à tela. O teste conferia o mesmo campo errado.

## Solução

acoes.ts devolve "resultado" e tests/caixa_inteligente.test.mjs confere esse campo. Precisa da rac-ia republicada.

## Prevenção

Ação nova: testar o campo que servico.ts lê, não o que a própria ação escreveu.
