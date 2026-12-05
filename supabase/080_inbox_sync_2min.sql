-- APLICADA em produção em 05/12/2026 (Supabase MCP; conferido em cron.job: inbox-sync */2 * * * *, ativo).
-- 080 · RAC Inbox: a sincronização automática do servidor passa de 10 em 10 minutos para de 2 em 2 minutos (05/12/2026, pedido do dono: usar o
-- RAC Inbox no lugar do Spark, com os avisos de e-mail novo chegando logo também com o app fechado). Pode rodar de novo: só troca o horário.
-- Muda SÓ o horário do job "inbox-sync" (cron.alter_job): o comando (função rac-inbox no modo rotina_sync, com a chave pública e a senha da
-- rotina lidas do Vault) continua exatamente o que está em produção desde a proposta 055.
-- Por que 2 minutos é seguro: a rodada termina em no máximo 100 s (rotina.ts: 45 s sem conta nova, 90 s de prazo duro, 10 s para gravar), abaixo
-- dos 120 s entre rodadas, então rodadas não se sobrepõem; cada conta tem trava (uma operação por vez), e a sincronização feita pelo site ou
-- uma ação em curso só faz a rotina pular aquela conta. Custo: 720 chamadas por dia da função (antes 144), dentro da cota do plano; o iCloud
-- continua lendo só o cursor quando nada mudou.
-- Para voltar a 10 min (rollback): select cron.alter_job((select jobid from cron.job where jobname = 'inbox-sync'), schedule := '*/10 * * * *');
select cron.alter_job((select jobid from cron.job where jobname = 'inbox-sync'), schedule := '*/2 * * * *')
where exists (select 1 from cron.job where jobname = 'inbox-sync');

-- conferir depois (só leitura):
--   select jobname, schedule, active from cron.job where jobname = 'inbox-sync';   -- */2 * * * *, ativo
