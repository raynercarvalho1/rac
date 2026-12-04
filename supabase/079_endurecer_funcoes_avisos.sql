-- 079 · Endurecimento apontado pelo linter de segurança do Supabase (04/12/2026). Pode rodar de novo.
-- 1) rls_auto_enable() é função de gatilho de evento (liga RLS em tabela nova): quem dispara é o banco,
--    então ninguém precisa de EXECUTE; hoje anon e authenticated conseguiam chamá-la por /rest/v1/rpc.
-- 2) ping() (usada pelo robô de vagas para manter o banco acordado) passa a ter search_path fixo.
--    Continua pública de propósito: devolve só o número 1.
begin;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
alter function public.ping() set search_path = '';
commit;
