-- 086 · Assistente pessoal (Entrega 1, 11/12/2026): agendamentos dos resumos e da repescagem Garmin. Depende da 085 e da função garmin com a rotina "resumo".
-- APLICADA em produção em 11/12/2026 (Supabase MCP, depois da função garmin v35; conferido em cron.job: rac-resumos 20 * * * * e garmin-repescagem 15 11,13,16,21 * * *, ativos; chamada de prova 200 "nada na hora").
-- Pode rodar de novo sem erro (troca cada job pelo mesmo nome).
-- ORDEM: só depois de publicada a função garmin com a rotina "resumo"; a versão anterior trataria {"tipo":"resumo"} como a rotina das 6h inteira.
--  1. Job rac-resumos: de hora em hora (minuto 20, depois da rotina das 6h terminar); a função decide pela preferência do dono se é hora.
--  2. garmin-repescagem passa de 2 para 4 tentativas por dia (8h15, 10h15, 13h15 e 18h15 de Brasília): cada uma só age se hoje ainda não sincronizou.
-- Para desfazer: select cron.unschedule('rac-resumos'); e a 084 de novo (repescagem 15 16,21).

select cron.unschedule('rac-resumos') where exists (select 1 from cron.job where jobname = 'rac-resumos');
select cron.schedule('rac-resumos', '20 * * * *', $cmd$
  select net.http_post(
    url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/garmin',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')),
    body := '{"tipo":"resumo"}'::jsonb,
    timeout_milliseconds := 60000)
$cmd$);

select cron.unschedule('garmin-repescagem') where exists (select 1 from cron.job where jobname = 'garmin-repescagem');
select cron.schedule('garmin-repescagem', '15 11,13,16,21 * * *', $cmd$
  select net.http_post(
    url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/garmin',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')),
    body := '{"tipo":"garmin_repescagem"}'::jsonb,
    timeout_milliseconds := 120000)
$cmd$);

-- conferir depois (só leitura):
--   select jobname, schedule, active from cron.job where jobname in ('rac-resumos', 'garmin-repescagem');
