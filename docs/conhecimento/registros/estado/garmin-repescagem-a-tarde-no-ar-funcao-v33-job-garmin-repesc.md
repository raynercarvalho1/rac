---
titulo: Garmin: repescagem à tarde no ar (função v33, job garmin-repescagem)
tipo: estado
categoria: garmin
tags: garmin, estado, rotina
estado: ativo
origem: PR #247, 11/12/2026
data: 2026-12-11
relacionados: estado/garmin-sincronizacao-restabelecida-pelo-worker-funcao-v30
---

Supera estado/garmin-sincronizacao-restabelecida-pelo-worker-funcao-v30. Função garmin v33 publicada pelo MCP em 11/12/2026 (conferida arquivo por arquivo; só os escapes \u0300-\u036f e \u00a0 aparecem como caracteres literais, sem efeito). Migration 084 aplicada: job garmin-repescagem (15 16,21 * * * UTC, ativo) chama a função com {tipo: garmin_repescagem}; chamada de teste respondeu 200 'nada a fazer: a Garmin já sincronizou hoje'. Site 2026-12-11.1 servido. Pendente do dono: gravar SUPABASE_ACCESS_TOKEN no Environment supabase-producao (o workflow garmin-publicar falhou de novo em 11/12 por falta dele).
