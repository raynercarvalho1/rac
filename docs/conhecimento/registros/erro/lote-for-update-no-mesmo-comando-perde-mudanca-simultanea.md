---
titulo: Gravação em lote perdia mudança simultânea: FOR UPDATE no mesmo comando do UPDATE
tipo: erro
categoria: banco
tags: sql, concorrencia, memorias
estado: ativo
origem: Lote 27/12/2026
data: 2026-12-27
---

## Causa

Com o FOR UPDATE dentro do WITH do próprio UPDATE, o 'is distinct from' comparava com a versão antiga da linha: a segunda pessoa recebia 0 mudanças e a marcação se perdia.

## Solução

Travar antes, em comando separado e em ordem de id (perform ... order by id for update), e só então o UPDATE.

## Prevenção

Função que lê e regrava lista: provar com duas conexões num Postgres de verdade; o PGlite tem uma conexão só e não pega.
