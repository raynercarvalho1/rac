---
titulo: Monitor M3 e M4: aplicado em produção, publicado e validado no iPhone (26/11/2026)
tipo: estado
categoria: monitor
tags: monitor, sinais, estado
estado: ativo
origem: Monitor M3 e M4, 26/11/2026
data: 2026-11-26
relacionados: decisao/monitor-m3-e-m4-tabela-sinais-generica-view-por-idade-e-vigi, erro/vigia-em-producao-deu-500-service-role-sem-select-nas-tabela
---

Em produção: migrations 067 (tabela sinais, view monitor_processos security_invoker, funções do ciclo), 068 (SELECT por coluna ao service_role) e 069 (pg_cron monitor-alerta */30), conferidas por leitura; Edge Function monitor-alerta v1 ativa (verify_jwt false). Ensaio (tipo ensaio) respondeu 200 sem gravar nada; a garmin não foi tocada. Ao implementar, o primeiro ensaio deu 500 por falta de SELECT do service_role (erro registrado; corrigido pela 068). Primeira rodada real verificada (14:00 UTC, pg_cron): 200, incidentes newsletter e noticias abertos (atrasados de verdade: robôs do GitHub parados desde 05:23 UTC) e 1 push consolidado aceito pelo serviço de push. Site 2026-11-26.2 (bloco Ocorrências recentes em #monitor) publicado e verificado: PR #108 mesclado (b850491), Pages #487 com sucesso e o domínio serve a versão e os arquivos novos. Limites: o vigia não avisa da própria falha; falha de workflow do GitHub não é visível ao servidor (só a data de coleta dos JSON). O dono validou no iPhone em 26/11/2026 (push, bloco Ocorrências recentes e conferência do noticias.yml: 'todos funcionam', sem detalhes). Às 14:43 UTC os robôs do GitHub seguiam parados (JSON com 11 h) e os 2 incidentes (newsletter e noticias) abertos e já avisados, como esperado; fecham sozinhos quando os robôs voltarem. Detalhes: docs/planejamento/05, seção 4.5. Supera estado/monitor-de-integracoes-m1-e-m2-concluido-em-codigo-26-11-202 (M1 e M2 seguem valendo como base do mesmo Monitor; o registro antigo continua guardado).
