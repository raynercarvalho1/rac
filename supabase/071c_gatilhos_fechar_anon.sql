-- 071c · complementa a 071: remove EXECUTE direto de anon/public das funções usadas por triggers.
-- Aplicada em produção em 28/11/2026 (versão registrada: 20261128111437).
-- O PostgreSQL executa funções de trigger sem exigir EXECUTE do papel que dispara o trigger.
-- Reaplicável: REVOKE é idempotente.
begin;

revoke all on function public.cap_item_guarda() from public, anon;
revoke all on function public.bib_item_guarda() from public, anon;

commit;
