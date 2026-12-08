---
titulo: Para hoje do RAC Hoje contava sugestões e alertas com data de hoje, não só a Agenda
tipo: erro
categoria: hoje
tags: hoje, agenda, contador
estado: ativo
origem: branch claude/peaceful-knuth-hcu56q, 08/12/2026
data: 2026-12-08
---

## Causa

hjFaixa e hjResumoDia contavam todo item de x.itens com dias===0; sugestão de treino e alerta de orçamento são criados com data hoje (informativos), então o bloco dizia 1 e levava à Agenda, que mostrava 0.

## Solução

NUCLEO.hojePrazoHoje: só dias===0, prazo diferente de informativo e fonte agenda ou mba; usado na faixa e no resumo do dia. Teste em tests/hoje.test.mjs.

## Prevenção

Contador que leva a outra tela deve usar a mesma regra de fonte dessa tela; item gerado pelo Hoje com data de hoje não é compromisso.
