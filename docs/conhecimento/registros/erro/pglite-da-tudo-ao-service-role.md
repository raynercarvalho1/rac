---
titulo: No PGlite dos testes o service_role ganha tudo por padrão, diferente do banco real
tipo: erro
categoria: testes
tags: pglite, service_role, grants, testes, banco
estado: ativo
origem: Entrega 2 do Radar, 15/12/2026
data: 2026-12-15
relacionados: erro/check-com-nulo-passa
---

## Causa

O preparo dos testes de banco faz "alter default privileges ... grant all on tables to ... service_role", então tabelas antigas (ex.: radar_itens da 043) aceitam qualquer escrita do service_role no PGlite, e um teste de "o servidor só agenda" passou a falhar ao contrário (deixava atualizar o nome).

## Solução

Antes de aplicar as migrations que concedem grants ao servidor, o teste revoga select/insert/update/delete do service_role nessas tabelas, igual ao estado conferido no banco real (information_schema.role_table_grants).

## Prevenção

Ao testar grants do servidor, conferir primeiro no banco real o que o service_role tem e reproduzir isso no PGlite; nunca confiar no padrão do preparo.
