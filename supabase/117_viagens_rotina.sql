-- 117 · Viagens: agendamento da rodada de hora em hora (27/12/2026; docs/viagens.md).
-- APLICADA em 27/12/2026 (conferida por leitura), DEPOIS da função viagens definitiva publicada (erro registrado: agendamento que chama rotina nova antes de a função existir). Pode rodar de novo sem erro. Depende da 116.
-- A função faz no máximo UMA consulta por rodada e só quando couber no plano grátis da SerpApi (250 por mês, 30 reservadas para o Radar de Preços): quem decide é NUCLEO.viProxima, não o horário.
-- Rollback: select cron.unschedule('viagens-rotina');
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'viagens-rotina';
    perform cron.schedule('viagens-rotina', '37 * * * *', $c$select net.http_post(url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/viagens', headers := jsonb_build_object('Content-Type', 'application/json', 'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')), body := '{"tipo":"rodada"}'::jsonb, timeout_milliseconds := 150000)$c$);
  end if;
end $$;

-- Conferência (só leitura): select jobname, schedule, active from cron.job where jobname = 'viagens-rotina';
