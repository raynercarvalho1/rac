---
titulo: Consolidação de 04/12/2026: PR 166 integrado, migration 079 aplicada, auditoria de robôs e banco
tipo: estado
categoria: producao
tags: consolidacao, migrations, vagas
estado: ativo
origem: Consolidação 04/12/2026
data: 2026-12-04
---

Pausa de Vagas integrada à main atual (versão 2026-12-04.7), substituindo o PR #166 desatualizado. Migration 079 aplicada e conferida por leitura: rls_auto_enable sem EXECUTE para anon/authenticated e ping com search_path fixo. Banco: migrations 050 a 079 aplicadas; funções garmin v28, rac-ia v25, rac-inbox v24, rac-arquivos v3, radar v18, monitor-alerta v4, rac-newsletter v14. Robôs (noticias, vagas) verdes. Pendências externas: ligar Leaked Password Protection no painel do Auth; avisos de performance (FKs sem índice, auth_rls_initplan) são INFO sem impacto na escala atual.
