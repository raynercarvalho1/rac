---
titulo: Publicar: SQL, depois função, depois site
tipo: procedimento
categoria: publicacao
tags: publicacao, ordem, versao
estado: ativo
origem: CLAUDE.md (Produção); docs/nuvem.md (Operação de produção)
data: 2026-11-20
---

Ordem sempre: 1) SQL (o agente aplica pelo conector Supabase, `apply_migration`, e confere por leitura); 2) Edge Function (o agente publica, `deploy_edge_function`, e confere a versão ativa); 3) site (PR com CI completo verde, merge na `main` e GitHub Pages). Antes: testes pertinentes passando (política de testes; na nuvem `bash scripts/nuvem_testes.sh`) e `VERSAO` (sw.js) e `MOD_VERSAO` (js/app.js) trocadas juntas. Depois do merge, conferir o CI da `main` e a versão realmente publicada. Atualizado em 09/12/2026: antes o dono rodava o SQL e republicava a função.

## Prevenção

Não trocar só uma das duas versões: `tests/estrutura.test.mjs` compara.
