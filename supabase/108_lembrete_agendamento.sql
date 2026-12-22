-- 108 · Agendamento do lembrete com hora (22/12/2026). APLICADA em produção em 22/12/2026, depois da função garmin v49. Pode rodar de novo sem erro. Requer a 107.
-- ORDEM: só depois de publicada e conferida a função garmin com o tipo "lembretes"; a versão anterior trataria {"tipo":"lembretes"} como a rotina das 6h inteira.
-- O job confere no próprio banco de 5 em 5 minutos e só chama a função quando há um lembrete a avisar.
-- Rollback: select cron.unschedule('rac-lembretes');

select cron.unschedule('rac-lembretes') where exists (select 1 from cron.job where jobname = 'rac-lembretes');
select cron.schedule('rac-lembretes', '*/5 * * * *', $cmd$
  select net.http_post(
    url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/garmin',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')),
    body := '{"tipo":"lembretes"}'::jsonb,
    timeout_milliseconds := 60000)
  where public.lembretes_devidos() <> '[]'::jsonb
$cmd$);

-- conferir depois (só leitura):
--   select jobname, schedule, active from cron.job where jobname = 'rac-lembretes';
