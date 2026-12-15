-- 095 · Radar de Preços, Entrega 2 (ajuste de 15/12/2026; docs/radar.md, "Entrega 2"): o servidor deixa de ler o CEP salvo.
-- MOTIVO: conferido na 1ª rodada real que a API pública de catálogo (VTEX) do Atacadão e do Sam's Club devolve só o preço padrão do site,
-- mesmo com a região do CEP; a região não muda o preço lido. Sem uso, o acesso do servidor ao CEP sai (o mínimo necessário, como na 047).
-- APLICADA EM PRODUÇÃO em 15/12/2026 (conector Supabase, mesmo texto; conferida: has_column_privilege do servidor em cep_padrao = false).
-- Pode rodar de novo sem erro. Depende da 094. Nada destrutivo: o CEP continua salvo e só o dono e a casa o leem (RLS da 043).
begin;
revoke select (dono, cep_padrao) on public.radar_config from service_role;
commit;
notify pgrst, 'reload schema';

-- Conferência (só leitura), depois de aplicar:
--   select column_name from information_schema.column_privileges where grantee = 'service_role' and table_name = 'radar_config';   -- nenhuma linha
