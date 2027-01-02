-- 125 · Radar de Preços: agendamento do vigia de preços (02/01/2027; docs/radar.md, "Vigia de preços").
-- APLICADA EM PRODUÇÃO em 02/01/2027 (conector Supabase, mesmo texto; conferida por leitura), depois da função `radar` v28 publicada com o tipo "varredura" (docs/conhecimento, erro "job do pg_cron que chama rotina nova").
-- Pode rodar de novo sem erro. Depende da 045/094 (pg_cron, pg_net e o segredo rac_rotina no Vault) e da 124.
-- Das 5h às 6h54 de Brasília (8h às 9h54 UTC), a cada 6 minutos: cada chamada lê uma fatia do catálogo e para; depois de tudo lido, as chamadas que sobram não fazem nada.
-- Termina antes do resumo das 8h (radar-resumo, 11h03 UTC). Sem IA e sem custo por consulta.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'radar-varredura';
    perform cron.schedule('radar-varredura', '*/6 8-9 * * *', $c$select net.http_post(url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/radar', headers := jsonb_build_object('Content-Type', 'application/json', 'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')), body := jsonb_build_object('tipo', 'varredura'), timeout_milliseconds := 150000)$c$);
  end if;
end $$;
-- Conferência (só leitura): select jobname, schedule, active from cron.job where jobname = 'radar-varredura';
