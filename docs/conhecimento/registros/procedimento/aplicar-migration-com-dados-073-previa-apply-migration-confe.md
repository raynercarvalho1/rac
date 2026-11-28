---
titulo: Aplicar migration com dados (073): prévia, apply_migration, conferência e origem intacta
tipo: procedimento
categoria: banco
tags: migration, producao, lugares
estado: ativo
origem: Lote 6
data: 2026-11-28
---

1) Prévia somente leitura (supabase/conferencias/073_previa_migracao.sql) com contagens sem coordenadas; 2) testar em PGlite duas vezes, com idempotência e reversão (tests/lugares_sql.test.mjs); 3) apply_migration com o corpo do arquivo (sem begin/commit); 4) conferir por leitura (073_conferir_producao.sql + comparação das coordenadas com a origem em SQL, sem imprimi-las) e rodar get_advisors; 5) trocar o cabeçalho do .sql para APLICADA com a versão. Reversão em supabase/propostas/. tests/banco.test.mjs (banco real) só passa depois do passo 3: aplicar o SQL antes de abrir o PR.
