---
titulo: Erro registrado ganha guarda automática: campo guarda no registro, aviso no verificar, ganchos de sessão e de commit
tipo: decisao
categoria: processo
tags: rac-knowledge, guarda, hooks, testes
estado: ativo
origem: Lote RAC Knowledge preventivo, 30/11/2026; scripts/conhecimento.mjs, scripts/hook_conhecimento.mjs, .claude/settings.json
data: 2026-11-30
---

Erro que já aconteceu deve virar teste sempre que dá. O registro de erro tem o campo opcional guarda: (um ou mais tests/x.test.mjs separados por vírgula, ou 'nenhuma: motivo' quando não há como automatizar). O arquivo apontado precisa existir (verificar reprova). verificar avisa de erro resolvido sem guarda e mostra 'erros com guarda automática: N de M'. antes mostra sempre o checklist das regras transversais e usa sinônimos (grupos em SINONIMOS) para achar registros por assunto; cada erro vem marcado com a guarda ou 'sem guarda automática'. Ganchos em .claude/settings.json: SessionStart roda o antes (resumo de abertura) e PreToolUse em Bash bloqueia git commit quando o verificar falha (scripts/hook_conhecimento.mjs). O campo guarda vive só no arquivo .md: o banco não ganhou coluna nem tabela (sem migration).

## Motivo

Pedido do dono (30/11/2026): prevenir repetição de erros por teste e não só por texto; guardas existentes foram verificadas pelo arquivo, não declaradas de memória.
