---
titulo: SQL novo até a produção
tipo: procedimento
categoria: banco
tags: migration, sql, producao
estado: ativo
origem: CLAUDE.md; docs/nuvem.md (Operação de produção); docs/seguranca.md
data: 2026-11-20
relacionados: regra/tabela-pessoal-nova
---

Arquivo `supabase/NNN_nome.sql` numerado, que pode rodar de novo sem erro, começando por `-- status: pendente` até ser aplicada. Conferência só leitura em `supabase/conferencias/NNN_conferir_producao.sql`. O agente aplica antes do site ir ao ar, pelo conector Supabase (`apply_migration` com o mesmo texto do arquivo), confere por leitura (`list_migrations` e a conferência) e depois troca o cabeçalho para aplicada, com a data. `psql`, CLI do Supabase e API de gerenciamento também são liberados quando houver credencial, que nunca é impressa nem guardada. Atualizado em 09/12/2026: antes o dono aplicava no SQL Editor.
