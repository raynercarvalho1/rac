---
titulo: Backup do servidor copiava só 11 tabelas fixas
tipo: erro
categoria: banco
tags: backup, garmin, catalogo
estado: ativo
origem: auditoria de 22/12/2026
data: 2026-12-22
relacionados: decisao/backup-do-servidor-pelo-catalogo-sem-financas-e-inbox
---

O backup automático de domingo dizia que deu certo, mas deixava de fora todas as tabelas criadas depois da lista fixa.

## Causa

A lista ficava escrita na função garmin e ninguém a atualizava ao criar tabela.

## Solução

Ler a lista de seguranca_catalogo (105).

## Prevenção

Lista de tabelas nunca fica fixa em função: vem do catálogo, e o resultado diz o que faltou.
