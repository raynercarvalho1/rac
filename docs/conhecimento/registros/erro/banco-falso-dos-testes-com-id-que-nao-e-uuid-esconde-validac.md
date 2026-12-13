---
titulo: Banco falso dos testes com id que não é UUID esconde validação de entrada
tipo: erro
categoria: testes
tags: testes, edge-function, uuid
estado: ativo
origem: 13/12/2026, Minhas Finanças (servidor)
data: 2026-12-13
---

## Causa

O serviço valida conexao_id como UUID; o banco falso gerava ids simples e as operações respondiam entrada_invalida, parecendo erro do serviço.

## Solução

O banco falso gera UUIDs válidos (00000000-0000-4000-8000-<seq>).

## Prevenção

Os falsos dos testes devem produzir dados no mesmo formato do banco real.
