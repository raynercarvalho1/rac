---
titulo: Auditoria de alinhamento entre repositório e produção em 06/12/2026
tipo: estado
categoria: arquitetura
tags: auditoria, producao, migrations, edge-functions, cloudflare, documentacao
estado: ativo
origem: docs/planejamento/24-auditoria-alinhamento-producao.md; GitHub Actions #47696620942; Supabase MCP
data: 2026-12-06
relacionados: erro/workflow-do-worker-barrado-pela-propria-tentativa-que-falhou, estado/inbox-lote-12-html-seguro-funcao-i4-11-site-2026-12-05-18
---

A auditoria de 06/12/2026 confirmou o Worker rac-inbox-worker@p9.6 publicado: run #47696620942, commit 71707b528627bbaeafcf45d27fa19452c0fcbcec, deployment 73b4b2bb-3738-44c0-9965-ce73a7956d5a, version ID 8f35cc50-bd5d-4b03-b2a0-6fcae0f38992, RAC_CANAL_K1 preservado e health check aprovado. O proprietário confirmou a leitura HTML do iCloud no RAC.

O código do site declara 2026-12-06.2 em sw.js e js/app.js; o domínio não pôde ser lido independentemente.

O histórico Supabase retornou 34 migrations aplicadas. Divergências: 071b e 071c aplicadas sem arquivos-fonte na main; 055 aplicada e mantida intencionalmente em supabase/propostas/ (exceção coberta por testes); 061 não aplicada conforme decisão.

Há 9 Edge Functions ACTIVE. garmin-sonda ativa v6 sem pasta na main (sonda encerrada/410); fiscal-consulta no repo e não publicada conforme decisão; comentário de radar/index.ts diz que não foi publicada, mas a produção lista radar ACTIVE v20. Não houve comparação byte a byte de todas as funções.

Pendências: recuperar fonte exata de 071b/071c; decidir destino de garmin-sonda; corrigir comentário do Radar; comparar bundles das Edge Functions; ler SW do domínio e validar Inbox no iPhone 16 Pro Max. Evidências em docs/planejamento/24-auditoria-alinhamento-producao.md.
