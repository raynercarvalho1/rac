-- APLICADA em produção em 11/12/2026 (Supabase MCP; conferido em cron.job: 15 16,21 * * *, ativo)
-- 084 · Garmin: repescagem à tarde (faxina de 11/12/2026). Pode rodar de novo: troca o job pelo mesmo.
-- Por quê: de 06 a 08/12/2026 a Garmin respondeu 500/504 ao pedir o token pelos dois caminhos (Worker e direto) na rotina das 6h, e o dia ficava
-- sem sincronizar até a manhã seguinte. O job "garmin-repescagem" chama a função garmin às 13h15 e às 18h15 (America/Sao_Paulo; 16h15 e 21h15 UTC)
-- com {"tipo":"garmin_repescagem"}: se a Garmin já gravou algo hoje (garmin_dia.atualizado), a função não faz nada; se não, roda só os passos
-- da Garmin (sem chuva, agenda, push nem backup). Não escreve no rotina_log. A senha da rotina é lida do Vault, igual ao job "rac-rotina".
-- Para desfazer: select cron.unschedule('garmin-repescagem');
select cron.unschedule('garmin-repescagem') where exists (select 1 from cron.job where jobname = 'garmin-repescagem');
select cron.schedule('garmin-repescagem', '15 16,21 * * *', $cmd$
  select net.http_post(
    url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/garmin',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')),
    body := '{"tipo":"garmin_repescagem"}'::jsonb,
    timeout_milliseconds := 120000)
$cmd$);

-- conferir depois (só leitura):
--   select jobname, schedule, active from cron.job where jobname = 'garmin-repescagem';   -- 15 16,21 * * *, ativo
